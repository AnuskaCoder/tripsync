package com.tripsync.ai.provider;

import java.util.List;

public record ChatCompletionResponse(String id, String model, List<ChatChoice> choices, Usage usage, String created) {}
