package com.tripsync.ai.provider;

import java.util.List;

public record EmbeddingData(Integer index, List<Float> embedding) {}
