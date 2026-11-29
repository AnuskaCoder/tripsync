package com.tripsync.ai.provider;

import java.util.List;
import java.util.Map;

public interface AiProvider {
    String getName();
    
    ChatCompletionResponse chatCompletion(ChatCompletionRequest request);
    
    EmbeddingResponse embeddings(EmbeddingRequest request);
    
    default boolean supportsFunctionCalling() {
        return false;
    }
    
    default boolean supportsVision() {
        return false;
    }
}

public record ChatCompletionRequest(
    List<ChatMessage> messages,
    String model,
    Double temperature,
    Integer maxTokens,
    Double topP,
    List<FunctionDefinition> functions,
    String functionCall
) {}

public record ChatMessage(
    String role,
    String content,
    String name,
    List<ContentPart> contentParts,
    List<FunctionCall> functionCalls
) {}

public record ContentPart(
    String type,
    String text,
    ImageUrl imageUrl
) {}

public record ImageUrl(String url, String detail) {}

public record FunctionCall(String name, String arguments) {}

public record FunctionDefinition(
    String name,
    String description,
    Map<String, Object> parameters
) {}

public record ChatCompletionResponse(
    String id,
    String model,
    List<ChatChoice> choices,
    Usage usage,
    String created
) {}

public record ChatChoice(
    Integer index,
    ChatMessage message,
    String finishReason
) {}

public record Usage(
    Integer promptTokens,
    Integer completionTokens,
    Integer totalTokens
) {}

public record EmbeddingRequest(
    List<String> input,
    String model
) {}

public record EmbeddingResponse(
    List<EmbeddingData> data,
    Usage usage
) {}

public record EmbeddingData(
    Integer index,
    List<Float> embedding
) {}