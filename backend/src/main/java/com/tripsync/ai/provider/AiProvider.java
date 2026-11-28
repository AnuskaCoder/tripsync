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

record ChatCompletionRequest(
    List<ChatMessage> messages,
    String model,
    Double temperature,
    Integer maxTokens,
    Double topP,
    List<FunctionDefinition> functions,
    String functionCall
) {}

record ChatMessage(
    String role,
    String content,
    String name,
    List<ContentPart> contentParts,
    List<FunctionCall> functionCalls
) {}

record ContentPart(
    String type,
    String text,
    ImageUrl imageUrl
) {}

record ImageUrl(String url, String detail) {}

record FunctionCall(String name, String arguments) {}

record FunctionDefinition(
    String name,
    String description,
    Map<String, Object> parameters
) {}

record ChatCompletionResponse(
    String id,
    String model,
    List<ChatChoice> choices,
    Usage usage,
    String created
) {}

record ChatChoice(
    Integer index,
    ChatMessage message,
    String finishReason
) {}

record Usage(
    Integer promptTokens,
    Integer completionTokens,
    Integer totalTokens
) {}

record EmbeddingRequest(
    List<String> input,
    String model
) {}

record EmbeddingResponse(
    List<EmbeddingData> data,
    Usage usage
) {}

record EmbeddingData(
    Integer index,
    List<Float> embedding
) {}