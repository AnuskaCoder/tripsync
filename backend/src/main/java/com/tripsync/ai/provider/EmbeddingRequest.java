package com.tripsync.ai.provider;

import java.util.List;

public record EmbeddingRequest(List<String> input, String model) {}
