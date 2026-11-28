import os
import json
import logging
from abc import ABC, abstractmethod
from typing import Any, Dict, List, Optional, AsyncGenerator
from dataclasses import dataclass
from tenacity import retry, stop_after_attempt, wait_exponential
import openai
import anthropic
import google.generativeai as genai

logger = logging.getLogger(__name__)


@dataclass
class LLMMessage:
    role: str
    content: str


@dataclass
class LLMResponse:
    content: str
    model: str
    usage: Optional[Dict[str, int]] = None
    finish_reason: Optional[str] = None


class LLMProvider(ABC):
    @abstractmethod
    async def complete(
        self,
        messages: List[LLMMessage],
        model: str,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
        tools: Optional[List[Dict]] = None,
        tool_choice: Optional[str] = None,
    ) -> LLMResponse:
        pass

    @abstractmethod
    async def stream_complete(
        self,
        messages: List[LLMMessage],
        model: str,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
    ) -> AsyncGenerator[str, None]:
        pass


class OpenAIProvider(LLMProvider):
    def __init__(self, api_key: str):
        self.client = openai.AsyncOpenAI(api_key=api_key)

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=10))
    async def complete(
        self,
        messages: List[LLMMessage],
        model: str,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
        tools: Optional[List[Dict]] = None,
        tool_choice: Optional[str] = None,
    ) -> LLMResponse:
        formatted_messages = [{"role": m.role, "content": m.content} for m in messages]
        kwargs = {
            "model": model,
            "messages": formatted_messages,
            "temperature": temperature,
        }
        if max_tokens:
            kwargs["max_tokens"] = max_tokens
        if tools:
            kwargs["tools"] = tools
            kwargs["tool_choice"] = tool_choice or "auto"

        response = await self.client.chat.completions.create(**kwargs)
        choice = response.choices[0]
        return LLMResponse(
            content=choice.message.content or "",
            model=response.model,
            usage={
                "prompt_tokens": response.usage.prompt_tokens if response.usage else 0,
                "completion_tokens": response.usage.completion_tokens if response.usage else 0,
                "total_tokens": response.usage.total_tokens if response.usage else 0,
            } if response.usage else None,
            finish_reason=choice.finish_reason,
        )

    async def stream_complete(
        self,
        messages: List[LLMMessage],
        model: str,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
    ) -> AsyncGenerator[str, None]:
        formatted_messages = [{"role": m.role, "content": m.content} for m in messages]
        stream = await self.client.chat.completions.create(
            model=model,
            messages=formatted_messages,
            temperature=temperature,
            max_tokens=max_tokens,
            stream=True,
        )
        async for chunk in stream:
            if chunk.choices[0].delta.content:
                yield chunk.choices[0].delta.content


class AnthropicProvider(LLMProvider):
    def __init__(self, api_key: str):
        self.client = anthropic.AsyncAnthropic(api_key=api_key)

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=10))
    async def complete(
        self,
        messages: List[LLMMessage],
        model: str,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
        tools: Optional[List[Dict]] = None,
        tool_choice: Optional[str] = None,
    ) -> LLMResponse:
        system_prompt = ""
        formatted_messages = []
        for m in messages:
            if m.role == "system":
                system_prompt = m.content
            else:
                formatted_messages.append({"role": m.role, "content": m.content})

        kwargs = {
            "model": model,
            "messages": formatted_messages,
            "temperature": temperature,
            "max_tokens": max_tokens or 4096,
        }
        if system_prompt:
            kwargs["system"] = system_prompt
        if tools:
            kwargs["tools"] = tools

        response = await self.client.messages.create(**kwargs)
        content = " ".join([block.text for block in response.content if hasattr(block, "text")])
        return LLMResponse(
            content=content,
            model=response.model,
            usage={
                "prompt_tokens": response.usage.input_tokens if response.usage else 0,
                "completion_tokens": response.usage.output_tokens if response.usage else 0,
                "total_tokens": (response.usage.input_tokens + response.usage.output_tokens) if response.usage else 0,
            } if response.usage else None,
            finish_reason=response.stop_reason,
        )

    async def stream_complete(
        self,
        messages: List[LLMMessage],
        model: str,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
    ) -> AsyncGenerator[str, None]:
        system_prompt = ""
        formatted_messages = []
        for m in messages:
            if m.role == "system":
                system_prompt = m.content
            else:
                formatted_messages.append({"role": m.role, "content": m.content})

        stream = await self.client.messages.create(
            model=model,
            messages=formatted_messages,
            temperature=temperature,
            max_tokens=max_tokens or 4096,
            system=system_prompt if system_prompt else None,
            stream=True,
        )
        async for chunk in stream:
            if chunk.type == "content_block_delta" and chunk.delta.text:
                yield chunk.delta.text


class GeminiProvider(LLMProvider):
    def __init__(self, api_key: str):
        genai.configure(api_key=api_key)
        self.client = genai.GenerativeModel

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=10))
    async def complete(
        self,
        messages: List[LLMMessage],
        model: str,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
        tools: Optional[List[Dict]] = None,
        tool_choice: Optional[str] = None,
    ) -> LLMResponse:
        formatted_messages = []
        for m in messages:
            if m.role == "user":
                formatted_messages.append({"role": "user", "parts": [m.content]})
            elif m.role == "assistant":
                formatted_messages.append({"role": "model", "parts": [m.content]})
            elif m.role == "system":
                formatted_messages.insert(0, {"role": "user", "parts": [f"System: {m.content}"]})
                formatted_messages.insert(1, {"role": "model", "parts": ["Understood."]})

        generation_config = genai.GenerationConfig(
            temperature=temperature,
            max_output_tokens=max_tokens,
        )

        model_instance = self.client(model_name=model, generation_config=generation_config)
        response = await model_instance.generate_content_async(formatted_messages)
        return LLMResponse(
            content=response.text or "",
            model=model,
            finish_reason=response.candidates[0].finish_reason.name if response.candidates else None,
        )

    async def stream_complete(
        self,
        messages: List[LLMMessage],
        model: str,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
    ) -> AsyncGenerator[str, None]:
        formatted_messages = []
        for m in messages:
            if m.role == "user":
                formatted_messages.append({"role": "user", "parts": [m.content]})
            elif m.role == "assistant":
                formatted_messages.append({"role": "model", "parts": [m.content]})

        generation_config = genai.GenerationConfig(temperature=temperature, max_output_tokens=max_tokens)
        model_instance = self.client(model_name=model, generation_config=generation_config)
        response = await model_instance.generate_content_async(formatted_messages, stream=True)
        async for chunk in response:
            if chunk.text:
                yield chunk.text


class LLMClient:
    def __init__(self):
        self.providers: Dict[str, LLMProvider] = {}
        self._initialize_providers()

    def _initialize_providers(self):
        from app.core.config import get_settings
        settings = get_settings()

        if settings.openai_api_key:
            self.providers["openai"] = OpenAIProvider(settings.openai_api_key)
        if settings.anthropic_api_key:
            self.providers["anthropic"] = AnthropicProvider(settings.anthropic_api_key)
        if settings.gemini_api_key:
            self.providers["gemini"] = GeminiProvider(settings.gemini_api_key)

    def get_provider(self, provider_name: str) -> LLMProvider:
        provider = self.providers.get(provider_name)
        if not provider:
            raise ValueError(f"Provider {provider_name} not available. Available: {list(self.providers.keys())}")
        return provider

    def get_default_provider(self) -> LLMProvider:
        from app.core.config import get_settings
        settings = get_settings()
        provider_name = settings.default_llm_provider
        if provider_name in self.providers:
            return self.providers[provider_name]
        if self.providers:
            return next(iter(self.providers.values()))
        raise ValueError("No LLM providers configured")

    async def complete(
        self,
        messages: List[LLMMessage],
        provider: Optional[str] = None,
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
        tools: Optional[List[Dict]] = None,
        tool_choice: Optional[str] = None,
    ) -> LLMResponse:
        from app.core.config import get_settings
        settings = get_settings()

        provider_name = provider or settings.default_llm_provider
        model_name = model or settings.default_llm_model

        llm_provider = self.get_provider(provider_name)
        return await llm_provider.complete(
            messages=messages,
            model=model_name,
            temperature=temperature,
            max_tokens=max_tokens,
            tools=tools,
            tool_choice=tool_choice,
        )

    async def stream_complete(
        self,
        messages: List[LLMMessage],
        provider: Optional[str] = None,
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
    ) -> AsyncGenerator[str, None]:
        from app.core.config import get_settings
        settings = get_settings()

        provider_name = provider or settings.default_llm_provider
        model_name = model or settings.default_llm_model

        llm_provider = self.get_provider(provider_name)
        async for chunk in llm_provider.stream_complete(
            messages=messages,
            model=model_name,
            temperature=temperature,
            max_tokens=max_tokens,
        ):
            yield chunk


llm_client = LLMClient()