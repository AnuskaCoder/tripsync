package com.tripsync.ai.provider;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class OpenAiProvider implements AiProvider {

    private static final Logger log = LoggerFactory.getLogger(OpenAiProvider.class);

    private final WebClient webClient;
    private final ObjectMapper objectMapper;

    @Value("${app.ai.openai.api-key:}")
    private String apiKey;

    @Value("${app.ai.openai.base-url:https://api.openai.com/v1}")
    private String baseUrl;

    @Value("${app.ai.openai.default-model:gpt-4o}")
    private String defaultModel;

    @Override
    public String getName() {
        return "openai";
    }

    @Override
    public boolean supportsFunctionCalling() {
        return true;
    }

    @Override
    public boolean supportsVision() {
        return true;
    }

    @Override
    public ChatCompletionResponse chatCompletion(ChatCompletionRequest request) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("OpenAI API key not configured");
        }

        String model = request.model() != null ? request.model() : defaultModel;
        
        Map<String, Object> body = Map.of(
            "model", model,
            "messages", convertMessages(request.messages()),
            "temperature", request.temperature() != null ? request.temperature() : 0.7,
            "max_tokens", request.maxTokens() != null ? request.maxTokens() : 2000,
            "top_p", request.topP() != null ? request.topP() : 1.0
        );

        if (request.functions() != null && !request.functions().isEmpty()) {
            body = Map.ofEntries(
                Map.entry("model", model),
                Map.entry("messages", convertMessages(request.messages())),
                Map.entry("temperature", request.temperature() != null ? request.temperature() : 0.7),
                Map.entry("max_tokens", request.maxTokens() != null ? request.maxTokens() : 2000),
                Map.entry("top_p", request.topP() != null ? request.topP() : 1.0),
                Map.entry("tools", convertFunctions(request.functions())),
                Map.entry("tool_choice", request.functionCall() != null ? request.functionCall() : "auto")
            );
        }

        try {
            Map<String, Object> response = webClient.post()
                    .uri(baseUrl + "/chat/completions")
                    .header("Authorization", "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block(Duration.ofSeconds(60));

            return parseChatResponse(response);
        } catch (Exception e) {
            log.error("OpenAI chat completion failed", e);
            throw new AiProviderException("OpenAI chat completion failed: " + e.getMessage());
        }
    }

    @Override
    public EmbeddingResponse embeddings(EmbeddingRequest request) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("OpenAI API key not configured");
        }

        String model = request.model() != null ? request.model() : "text-embedding-3-small";

        Map<String, Object> body = Map.of(
            "model", model,
            "input", request.input()
        );

        try {
            Map<String, Object> response = webClient.post()
                    .uri(baseUrl + "/embeddings")
                    .header("Authorization", "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block(Duration.ofSeconds(30));

            return parseEmbeddingResponse(response);
        } catch (Exception e) {
            log.error("OpenAI embeddings failed", e);
            throw new AiProviderException("OpenAI embeddings failed: " + e.getMessage());
        }
    }

    private List<Map<String, Object>> convertMessages(List<ChatMessage> messages) {
        return messages.stream().map(msg -> {
            if (msg.contentParts() != null && !msg.contentParts().isEmpty()) {
                // Multimodal message
                List<Map<String, Object>> parts = new ArrayList<>();
                msg.contentParts().forEach(part -> {
                    Map<String, Object> partBody = new HashMap<>();
                    if ("text".equals(part.type())) {
                        partBody.put("type", "text");
                        partBody.put("text", part.text());
                    } else if ("image_url".equals(part.type())) {
                        Map<String, Object> image = new HashMap<>();
                        image.put("url", part.imageUrl().url());
                        image.put("detail", part.imageUrl().detail() != null ? part.imageUrl().detail() : "auto");
                        partBody.put("type", "image_url");
                        partBody.put("image_url", image);
                    }
                    parts.add(partBody);
                });
                Map<String, Object> message = new HashMap<>();
                message.put("role", msg.role());
                message.put("content", parts);
                return message;
            }
            Map<String, Object> message = new HashMap<>();
            message.put("role", msg.role());
            message.put("content", msg.content());
            return message;
        }).toList();
    }

    private List<Map<String, Object>> convertFunctions(List<FunctionDefinition> functions) {
        List<Map<String, Object>> tools = new ArrayList<>();
        for (FunctionDefinition fn : functions) {
            Map<String, Object> function = new HashMap<>();
            function.put("name", fn.name());
            function.put("description", fn.description());
            function.put("parameters", fn.parameters());
            Map<String, Object> tool = new HashMap<>();
            tool.put("type", "function");
            tool.put("function", function);
            tools.add(tool);
        }
        return tools;
    }

    private ChatCompletionResponse parseChatResponse(Map<String, Object> response) {
        String id = (String) response.get("id");
        String model = (String) response.get("model");
        String created = String.valueOf(response.get("created"));
        
        List<Map<String, Object>> choices = (List<Map<String, Object>>) response.get("choices");
        List<ChatChoice> parsedChoices = choices.stream().map(choice -> {
            Map<String, Object> message = (Map<String, Object>) choice.get("message");
            List<FunctionCall> functionCalls = null;
            if (message.get("tool_calls") != null) {
                List<Map<String, Object>> toolCalls = (List<Map<String, Object>>) message.get("tool_calls");
                functionCalls = toolCalls.stream().map(tc -> {
                    Map<String, Object> fn = (Map<String, Object>) tc.get("function");
                    return new FunctionCall(
                        (String) fn.get("name"),
                        (String) fn.get("arguments")
                    );
                }).toList();
            }
            return new ChatChoice(
                (Integer) choice.get("index"),
                new ChatMessage(
                    (String) message.get("role"),
                    (String) message.get("content"),
                    (String) message.get("name"),
                    null,
                    functionCalls
                ),
                (String) choice.get("finish_reason")
            );
        }).toList();

        Map<String, Object> usage = (Map<String, Object>) response.get("usage");
        Usage parsedUsage = new Usage(
            (Integer) usage.get("prompt_tokens"),
            (Integer) usage.get("completion_tokens"),
            (Integer) usage.get("total_tokens")
        );

        return new ChatCompletionResponse(id, model, parsedChoices, parsedUsage, created);
    }

    private EmbeddingResponse parseEmbeddingResponse(Map<String, Object> response) {
        List<Map<String, Object>> data = (List<Map<String, Object>>) response.get("data");
        List<EmbeddingData> parsedData = data.stream().map(d -> 
            new EmbeddingData(
                (Integer) d.get("index"),
                (List<Float>) d.get("embedding")
            )
        ).toList();

        Map<String, Object> usage = (Map<String, Object>) response.get("usage");
        Usage parsedUsage = new Usage(
            (Integer) usage.get("prompt_tokens"),
            0,
            (Integer) usage.get("total_tokens")
        );

        return new EmbeddingResponse(parsedData, parsedUsage);
    }
}

class AiProviderException extends RuntimeException {
    public AiProviderException(String message) {
        super(message);
    }
}
