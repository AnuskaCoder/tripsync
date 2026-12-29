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
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class GeminiProvider implements AiProvider {

    private static final Logger log = LoggerFactory.getLogger(GeminiProvider.class);

    private final WebClient webClient;
    private final ObjectMapper objectMapper;

    @Value("${app.ai.gemini.api-key:}")
    private String apiKey;

    @Value("${app.ai.gemini.base-url:https://generativelanguage.googleapis.com/v1beta}")
    private String baseUrl;

    @Value("${app.ai.gemini.default-model:gemini-1.5-pro}")
    private String defaultModel;

    @Override
    public String getName() {
        return "gemini";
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
            throw new IllegalStateException("Gemini API key not configured");
        }

        String model = request.model() != null ? request.model() : defaultModel;
        
        Map<String, Object> body = Map.of(
            "contents", convertMessages(request.messages()),
            "generationConfig", Map.of(
                "temperature", request.temperature() != null ? request.temperature() : 0.7,
                "maxOutputTokens", request.maxTokens() != null ? request.maxTokens() : 2000,
                "topP", request.topP() != null ? request.topP() : 1.0
            )
        );

        if (request.functions() != null && !request.functions().isEmpty()) {
            body = Map.ofEntries(
                Map.entry("contents", convertMessages(request.messages())),
                Map.entry("generationConfig", Map.of(
                    "temperature", request.temperature() != null ? request.temperature() : 0.7,
                    "maxOutputTokens", request.maxTokens() != null ? request.maxTokens() : 2000,
                    "topP", request.topP() != null ? request.topP() : 1.0
                )),
                Map.entry("tools", convertFunctions(request.functions()))
            );
        }

        try {
            Map<String, Object> response = webClient.post()
                    .uri(baseUrl + "/models/" + model + ":generateContent?key=" + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block(Duration.ofSeconds(60));

            return parseChatResponse(response);
        } catch (Exception e) {
            log.error("Gemini chat completion failed", e);
            throw new AiProviderException("Gemini chat completion failed: " + e.getMessage());
        }
    }

    @Override
    public EmbeddingResponse embeddings(EmbeddingRequest request) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("Gemini API key not configured");
        }

        String model = request.model() != null ? request.model() : "text-embedding-004";

        Map<String, Object> body = Map.of(
            "model", "models/" + model,
            "content", Map.of("parts", request.input().stream().map(t -> Map.of("text", t)).toList())
        );

        try {
            Map<String, Object> response = webClient.post()
                    .uri(baseUrl + "/models/" + model + ":embedContent?key=" + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block(Duration.ofSeconds(30));

            return parseEmbeddingResponse(response);
        } catch (Exception e) {
            log.error("Gemini embeddings failed", e);
            throw new AiProviderException("Gemini embeddings failed: " + e.getMessage());
        }
    }

    private List<Map<String, Object>> convertMessages(List<ChatMessage> messages) {
        return messages.stream().map(msg -> {
            String role = "user".equals(msg.role()) ? "user" : "model";
            if ("system".equals(msg.role())) {
                // System messages go as user with special prefix
                role = "user";
            }
            
            if (msg.contentParts() != null && !msg.contentParts().isEmpty()) {
                List<Map<String, Object>> parts = new ArrayList<>();
                msg.contentParts().forEach(part -> {
                    Map<String, Object> convertedPart = new HashMap<>();
                    if ("text".equals(part.type())) {
                        convertedPart.put("text", part.text());
                    } else if ("image_url".equals(part.type())) {
                        String base64 = part.imageUrl().url().replace("data:image/jpeg;base64,", "")
                                .replace("data:image/png;base64,", "");
                        Map<String, Object> inlineData = new HashMap<>();
                        inlineData.put("mime_type", "image/jpeg");
                        inlineData.put("data", base64);
                        convertedPart.put("inline_data", inlineData);
                    }
                    parts.add(convertedPart);
                });
                Map<String, Object> convertedMessage = new HashMap<>();
                convertedMessage.put("role", role);
                convertedMessage.put("parts", parts);
                return convertedMessage;
            }
            Map<String, Object> convertedMessage = new HashMap<>();
            convertedMessage.put("role", role);
            convertedMessage.put("parts", List.of(Map.of("text", msg.content())));
            return convertedMessage;
        }).toList();
    }

    private List<Map<String, Object>> convertFunctions(List<FunctionDefinition> functions) {
        List<Map<String, Object>> declarations = new ArrayList<>();
        for (FunctionDefinition fn : functions) {
            Map<String, Object> declaration = new HashMap<>();
            declaration.put("name", fn.name());
            declaration.put("description", fn.description());
            declaration.put("parameters", fn.parameters());
            declarations.add(declaration);
        }
        Map<String, Object> tool = new HashMap<>();
        tool.put("function_declarations", declarations);
        return List.of(tool);
    }

    private ChatCompletionResponse parseChatResponse(Map<String, Object> response) {
        List<Map<String, Object>> candidates = (List<Map<String, Object>>) response.get("candidates");
        Map<String, Object> candidate = candidates.get(0);
        
        Map<String, Object> content = (Map<String, Object>) candidate.get("content");
        List<Map<String, Object>> parts = (List<Map<String, Object>>) content.get("parts");
        
        String textContent = parts.stream()
                .filter(p -> p.get("text") != null)
                .map(p -> (String) p.get("text"))
                .collect(Collectors.joining("\n"));

        List<FunctionCall> functionCalls = parts.stream()
                .filter(p -> p.get("functionCall") != null)
                .map(p -> {
                    Map<String, Object> fn = (Map<String, Object>) p.get("functionCall");
                    return new FunctionCall(
                        (String) fn.get("name"),
                        serializeJson(fn.get("args"))
                    );
                })
                .toList();

        ChatMessage message = new ChatMessage(
            "assistant",
            textContent,
            null,
            null,
            functionCalls.isEmpty() ? null : functionCalls
        );

        ChatChoice choice = new ChatChoice(0, message, (String) candidate.get("finishReason"));
        
        Map<String, Object> usage = (Map<String, Object>) response.get("usageMetadata");
        Usage parsedUsage = usage != null ? new Usage(
            (Integer) usage.get("promptTokenCount"),
            (Integer) usage.get("candidatesTokenCount"),
            (Integer) usage.get("totalTokenCount")
        ) : new Usage(0, 0, 0);

        return new ChatCompletionResponse(
            (String) response.get("name"),
            (String) response.get("modelVersion"),
            List.of(choice),
            parsedUsage,
            null
        );
    }

    private EmbeddingResponse parseEmbeddingResponse(Map<String, Object> response) {
        Map<String, Object> embedding = (Map<String, Object>) response.get("embedding");
        List<Float> values = (List<Float>) embedding.get("values");
        
        EmbeddingData data = new EmbeddingData(0, values);
        Usage usage = new Usage(0, 0, 0);
        
        return new EmbeddingResponse(List.of(data), usage);
    }

    private String serializeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            throw new IllegalArgumentException("Unable to serialize function arguments", e);
        }
    }
}
