package com.tripsync.ai;

import com.tripsync.trip.Trip;
import com.tripsync.user.User;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "ai_conversations", indexes = {
        @Index(name = "idx_ai_conversations_trip_id", columnList = "trip_id"),
        @Index(name = "idx_ai_conversations_user_id", columnList = "user_id"),
        @Index(name = "idx_ai_conversations_updated_at", columnList = "updated_at")
})
public class AiConversation {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "messages_json", columnDefinition = "JSONB")
    private String messagesJson;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public AiConversation() {}

    public AiConversation(UUID id, Trip trip, User user, String messagesJson,
                          OffsetDateTime createdAt, OffsetDateTime updatedAt) {
        this.id = id;
        this.trip = trip;
        this.user = user;
        this.messagesJson = messagesJson;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public UUID getId() { return id; }
    public Trip getTrip() { return trip; }
    public User getUser() { return user; }
    public String getMessagesJson() { return messagesJson; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setMessagesJson(String messagesJson) { this.messagesJson = messagesJson; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private UUID id;
        private Trip trip;
        private User user;
        private String messagesJson;
        private OffsetDateTime createdAt;
        private OffsetDateTime updatedAt;

        public Builder id(UUID id) { this.id = id; return this; }
        public Builder trip(Trip trip) { this.trip = trip; return this; }
        public Builder user(User user) { this.user = user; return this; }
        public Builder messagesJson(String messagesJson) { this.messagesJson = messagesJson; return this; }
        public Builder createdAt(OffsetDateTime createdAt) { this.createdAt = createdAt; return this; }
        public Builder updatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; return this; }
        public AiConversation build() {
            return new AiConversation(id, trip, user, messagesJson, createdAt, updatedAt);
        }
    }
}
