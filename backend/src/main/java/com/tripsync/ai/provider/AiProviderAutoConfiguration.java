package com.tripsync.ai.provider;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Configuration;
import java.util.List;

@Configuration
@RequiredArgsConstructor
public class AiProviderAutoConfiguration implements ApplicationRunner {

    private final AiProviderFactory providerFactory;
    private final List<AiProvider> providers;

    @Override
    public void run(ApplicationArguments args) {
        for (AiProvider provider : providers) {
            providerFactory.registerProvider(provider);
        }
    }
}