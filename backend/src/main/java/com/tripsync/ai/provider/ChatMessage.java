package com.tripsync.ai.provider;

import java.util.List;

public record ChatMessage(String role, String content, String name, List<ContentPart> contentParts,
                          List<FunctionCall> functionCalls) {}
