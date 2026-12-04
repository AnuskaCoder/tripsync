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
