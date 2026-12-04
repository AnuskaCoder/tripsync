package com.tripsync.ai.provider;

import java.util.List;

public record EmbeddingResponse(List<EmbeddingData> data, Usage usage) {}
