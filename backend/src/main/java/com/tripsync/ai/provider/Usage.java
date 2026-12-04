package com.tripsync.ai.provider;

public record Usage(Integer promptTokens, Integer completionTokens, Integer totalTokens) {}
