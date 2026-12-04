package com.tripsync.ai.provider;

import java.util.Map;

public record FunctionDefinition(String name, String description, Map<String, Object> parameters) {}
