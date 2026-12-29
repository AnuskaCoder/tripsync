package com.tripsync.ai.provider;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
@Slf4j
public class AnthropicProvider implements AiProvider {
    private static final Logger log = LoggerFactory.getLogger(AnthropicProvider.class);

    private final WebClient webClient;
    private final ObjectMapper objectMapper;

    @Value("${app.ai.anthropic.api-key:}")
    private String apiKey;

    @Value("${app.ai.anthropic.base-url:https://api.anthropic.com/v1}")
    private String baseUrl;

    @Value("${app.ai.anthropic.default-model:claude-3-5-sonnet-20241022}")
    private String defaultModel;

    @Override
    public String getName() {
        return "anthropic";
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
            throw new IllegalStateException("Anthropic API key not configured");
        }

        String model = request.model() != null ? request.model() : defaultModel;
        
        // Separate system message from user messages
        String systemPrompt = request.messages().stream()
                .filter(m -> "system".equals(m.role()))
                .map(ChatMessage::content)
                .collect(Collectors.joining("\n\n"));
        
        List<ChatMessage> userMessages = request.messages().stream()
                .filter(m -> !"system".equals(m.role()))
                .toList();

        Map<String, Object> body = Map.of(
            "model", model,
            "system", systemPrompt,
            "messages", convertMessages(userMessages),
            "temperature", request.temperature() != null ? request.temperature() : 0.7,
            "max_tokens", request.maxTokens() != null ? request.maxTokens() : 2000,
            "top_p", request.topP() != null ? request.topP() : 1.0
        );

        if (request.functions() != null && !request.functions().isEmpty()) {
            body = Map.ofEntries(
                Map.entry("model", model),
                Map.entry("system", systemPrompt),
                Map.entry("messages", convertMessages(userMessages)),
                Map.entry("temperature", request.temperature() != null ? request.temperature() : 0.7),
                Map.entry("max_tokens", request.maxTokens() != null ? request.maxTokens() : 2000),
                Map.entry("top_p", request.topP() != null ? request.topP() : 1.0),
                Map.entry("tools", convertFunctions(request.functions())),
                Map.entry("tool_choice", request.functionCall() != null ? request.functionCall() : "auto")
            );
        }

        try {
            Map<String, Object> response = webClient.post()
                    .uri(baseUrl + "/messages")
                    .header("x-api-key", apiKey)
                    .header("anthropic-version", "2023-06-01")
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block(Duration.ofSeconds(60));

            return parseChatResponse(response);
        } catch (Exception e) {
            log.error("Anthropic chat completion failed", e);
            throw new AiProviderException("Anthropic chat completion failed: " + e.getMessage());
        }
    }

    @Override
    public EmbeddingResponse embeddings(EmbeddingRequest request) {
        // Anthropic doesn't have embeddings API yet
        throw new UnsupportedOperationException("Anthropic does not support embeddings");
    }

    private List<Map<String, Object>> convertMessages(List<ChatMessage> messages) {
        return messages.stream().map(msg -> {
            if (msg.contentParts() != null && !msg.contentParts().isEmpty()) {
                List<Map<String, Object>> parts = msg.contentParts().stream().map(part -> {
                    if ("text".equals(part.type())) {
                        Map<String, Object> textPart = new HashMap<>();
                        textPart.put("type", "text");
                        textPart.put("text", part.text());
                        return textPart;
                    } else if ("image_url".equals(part.type())) {
                        Map<String, Object> source = new HashMap<>();
                        source.put("type", "base64");
                        source.put("media_type", "image/jpeg");
                        source.put("data", part.imageUrl().url().replace("data:image/jpeg;base64,", ""));
                        Map<String, Object> imagePart = new HashMap<>();
                        imagePart.put("type", "image");
                        imagePart.put("source", source);
                        return imagePart;
                    }
                    return new HashMap<String, Object>();
                }).toList();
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
        return functions.stream().map(fn -> Map.of(
            "name", fn.name(),
            "description", fn.description(),
            "input_schema", fn.parameters()
        )).toList();
    }

    private ChatCompletionResponse parseChatResponse(Map<String, Object> response) {
        String id = (String) response.get("id");
        String model = (String) response.get("model");
        
        List<Map<String, Object>> content = (List<Map<String, Object>>) response.get("content");
        String textContent = content.stream()
                .filter(c -> "text".equals(c.get("type")))
                .map(c -> (String) c.get("text"))
                .collect(Collectors.joining("\n"));

        List<FunctionCall> functionCalls = content.stream()
                .filter(c -> "tool_use".equals(c.get("type")))
                .map(c -> new FunctionCall(
                    (String) c.get("name"),
                    serializeJson(c.get("input"))
                ))
                .toList();

        ChatMessage message = new ChatMessage(
            "assistant",
            textContent,
            null,
            null,
            functionCalls.isEmpty() ? null : functionCalls
        );

        ChatChoice choice = new ChatChoice(0, message, (String) response.get("stop_reason"));
        
        Map<String, Object> usage = (Map<String, Object>) response.get("usage");
        Usage parsedUsage = new Usage(
            (Integer) usage.get("input_tokens"),
            (Integer) usage.get("output_tokens"),
            (Integer) usage.get("input_tokens") + (Integer) usage.get("output_tokens")
        );

        return new ChatCompletionResponse(id, model, List.of(choice), parsedUsage, null);
    }

    private String serializeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            throw new IllegalArgumentException("Unable to serialize function input", e);
        }
    }
}