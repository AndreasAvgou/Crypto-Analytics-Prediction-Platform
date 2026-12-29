package com.crypto.predictor.service;

import lombok.extern.slf4j.Slf4j;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

// Μόνο στη μνήμη. Αν η πηγή δεν απαντήσει, δίνει το προηγούμενο αποτέλεσμα και την αφήνει ήσυχη για λίγο.
@Slf4j
public class TimedCache<T> {
    private static final Duration PAUSE = Duration.ofMinutes(1);

    private record Entry<T>(T value, Instant loaded) {
    }

    private final Map<String, Entry<T>> entries = new ConcurrentHashMap<>();
    private final Duration lifetime;
    private volatile Instant pausedUntil = Instant.MIN;

    public TimedCache(Duration lifetime) {
        this.lifetime = lifetime;
    }

    public T get(String key, Supplier<T> loader) {
        return entries.compute(key, (k, known) -> {
            Instant now = Instant.now();
            if (known != null && now.isBefore(known.loaded().plus(lifetime))) return known;
            if (now.isBefore(pausedUntil)) {
                if (known != null) return known;
                throw new IllegalStateException("The source did not answer a moment ago");
            }
            try {
                return new Entry<>(loader.get(), now);
            } catch (RuntimeException e) {
                pausedUntil = Instant.now().plus(PAUSE);
                log.warn("Loading {} failed: {}", k, e.getMessage());
                if (known != null) return known;
                throw e;
            }
        }).value();
    }
}
