package com.tripsync.ai.provider;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Component
@RequiredArgsConstructor
@Slf4j
public class AiProviderFactory {

    private static final Logger log = LoggerFactory.getLogger(AiProviderFactory.class);

    private final List<AiProvider> providers;
    private final Map<String, AiProvider> providerMap = new ConcurrentHashMap<>();

    public AiProviderFactory(List<AiProvider> providers) {
        this.providers = providers;
    }

    public void registerProvider(AiProvider provider) {
        providerMap.put(provider.getName().toLowerCase(), provider);
        log.info("Registered AI provider: {}", provider.getName());
    }

    public AiProvider getProvider(String name) {
        AiProvider provider = providerMap.get(name.toLowerCase());
        if (provider == null) {
            throw new IllegalArgumentException("AI provider not found: " + name);
        }
        return provider;
    }

    public AiProvider getDefaultProvider() {
        // Priority order: OpenAI > Anthropic > Gemini
        for (String name : List.of("openai", "anthropic", "gemini")) {
            AiProvider provider = providerMap.get(name);
            if (provider != null) {
                return provider;
            }
        }
        if (!providerMap.isEmpty()) {
            return providerMap.values().iterator().next();
        }
        throw new IllegalStateException("No AI providers configured");
    }

    public List<String> getAvailableProviders() {
        return providerMap.keySet().stream().sorted().toList();
    }

    public Map<String, Boolean> getProviderCapabilities(String name) {
        AiProvider provider = getProvider(name);
        return Map.of(
            "functionCalling", provider.supportsFunctionCalling(),
            "vision", provider.supportsVision()
        );
    }

    public Map<String, Map<String, Boolean>> getAllCapabilities() {
        return providerMap.entrySet().stream()
                .collect(Collectors.toMap(
                        Map.Entry::getKey,
                        e -> Map.of(
                                "functionCalling", e.getValue().supportsFunctionCalling(),
                                "vision", e.getValue().supportsVision()
                        )
                ));
    }
}
