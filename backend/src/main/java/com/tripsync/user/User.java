package com.tripsync.user;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.tripsync.auth.UserRole;
import jakarta.persistence.*;
import org.hibernate.annotations.ColumnTransformer;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import org.springframework.data.annotation.CreatedBy;
import org.springframework.data.annotation.LastModifiedBy;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "users", indexes = {
        @Index(name = "idx_users_email", columnList = "email"),
        @Index(name = "idx_users_is_active", columnList = "is_active")
})
@EntityListeners(AuditingEntityListener.class)
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @JsonIgnore
    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(name = "full_name", nullable = false, length = 255)
    private String fullName;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    @Column(length = 30)
    private String phone;

    @Column(name = "upi_id", length = 100)
    private String upiId;

    @Column(length = 10)
    private String locale = "en";

    @Column(length = 50)
    private String timezone = "UTC";

    @Column(name = "is_active", nullable = false)
    private boolean isActive = true;

    @Column(name = "email_verified", nullable = false)
    private boolean emailVerified = false;

    @Column(name = "last_login_at")
    private OffsetDateTime lastLoginAt;

    @Column(name = "preferences_json", nullable = false, columnDefinition = "jsonb")
    @ColumnTransformer(write = "?::jsonb")
    private String preferencesJson = "{}";

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "user_roles", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "role")
    @Enumerated(EnumType.STRING)
    private Set<UserRole> roles = new HashSet<>();

    @CreatedBy
    @Column(name = "created_by", updatable = false)
    private UUID createdBy;

    @LastModifiedBy
    @Column(name = "updated_by")
    private UUID updatedBy;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public User() { }

    public User(UUID id, String email, String passwordHash, String fullName, String avatarUrl,
                String phone, String upiId, String locale, String timezone, boolean isActive,
                boolean emailVerified, OffsetDateTime lastLoginAt, Set<UserRole> roles,
                UUID createdBy, UUID updatedBy, OffsetDateTime createdAt, OffsetDateTime updatedAt) {
        this.id = id;
        this.email = email;
        this.passwordHash = passwordHash;
        this.fullName = fullName;
        this.avatarUrl = avatarUrl;
        this.phone = phone;
        this.upiId = upiId;
        this.locale = locale;
        this.timezone = timezone;
        this.isActive = isActive;
        this.emailVerified = emailVerified;
        this.lastLoginAt = lastLoginAt;
        this.roles = roles;
        this.createdBy = createdBy;
        this.updatedBy = updatedBy;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public static UserBuilder builder() { return new UserBuilder(); }

    public static final class UserBuilder {
        private UUID id; private String email; private String passwordHash; private String fullName;
        private String avatarUrl; private String phone; private String upiId; private String locale = "en";
        private String timezone = "UTC"; private boolean isActive = true; private boolean emailVerified;
        private OffsetDateTime lastLoginAt; private Set<UserRole> roles = new HashSet<>();
        private UUID createdBy; private UUID updatedBy; private OffsetDateTime createdAt; private OffsetDateTime updatedAt;
        public UserBuilder id(UUID value) { id = value; return this; }
        public UserBuilder email(String value) { email = value; return this; }
        public UserBuilder passwordHash(String value) { passwordHash = value; return this; }
        public UserBuilder fullName(String value) { fullName = value; return this; }
        public UserBuilder avatarUrl(String value) { avatarUrl = value; return this; }
        public UserBuilder phone(String value) { phone = value; return this; }
        public UserBuilder upiId(String value) { upiId = value; return this; }
        public UserBuilder locale(String value) { locale = value; return this; }
        public UserBuilder timezone(String value) { timezone = value; return this; }
        public UserBuilder isActive(boolean value) { isActive = value; return this; }
        public UserBuilder emailVerified(boolean value) { emailVerified = value; return this; }
        public UserBuilder lastLoginAt(OffsetDateTime value) { lastLoginAt = value; return this; }
        public UserBuilder roles(Set<UserRole> value) { roles = value; return this; }
        public UserBuilder createdBy(UUID value) { createdBy = value; return this; }
        public UserBuilder updatedBy(UUID value) { updatedBy = value; return this; }
        public UserBuilder createdAt(OffsetDateTime value) { createdAt = value; return this; }
        public UserBuilder updatedAt(OffsetDateTime value) { updatedAt = value; return this; }
        public User build() { return new User(id, email, passwordHash, fullName, avatarUrl, phone, upiId, locale, timezone, isActive, emailVerified, lastLoginAt, roles, createdBy, updatedBy, createdAt, updatedAt); }
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getUpiId() { return upiId; }
    public void setUpiId(String upiId) { this.upiId = upiId; }
    public String getLocale() { return locale; }
    public void setLocale(String locale) { this.locale = locale; }
    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }
    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }
    public boolean isEmailVerified() { return emailVerified; }
    public void setEmailVerified(boolean emailVerified) { this.emailVerified = emailVerified; }
    public OffsetDateTime getLastLoginAt() { return lastLoginAt; }
    public void setLastLoginAt(OffsetDateTime lastLoginAt) { this.lastLoginAt = lastLoginAt; }
    public String getPreferencesJson() { return preferencesJson; }
    public void setPreferencesJson(String preferencesJson) { this.preferencesJson = preferencesJson; }
    public Set<UserRole> getRoles() { return roles; }
    public void setRoles(Set<UserRole> roles) { this.roles = roles; }
    public UUID getCreatedBy() { return createdBy; }
    public void setCreatedBy(UUID createdBy) { this.createdBy = createdBy; }
    public UUID getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(UUID updatedBy) { this.updatedBy = updatedBy; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }

    public void addRole(UserRole role) {
        this.roles.add(role);
    }

    public void removeRole(UserRole role) {
        this.roles.remove(role);
    }
}
