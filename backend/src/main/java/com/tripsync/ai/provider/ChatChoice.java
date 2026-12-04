package com.tripsync.ai.provider;

public record ChatChoice(Integer index, ChatMessage message, String finishReason) {}
