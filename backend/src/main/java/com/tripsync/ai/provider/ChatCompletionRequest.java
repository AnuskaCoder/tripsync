package com.tripsync.ai.provider;

import java.util.List;

public record ChatCompletionRequest(List<ChatMessage> messages, String model, Double temperature,
                                     Integer maxTokens, Double topP, List<FunctionDefinition> functions,
                                     String functionCall) {}
