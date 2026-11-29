package com.tripsync.auth;

import lombok.Builder;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Getter
@Builder
public class UserPrincipal implements UserDetails {
    private final UUID userId;
    private final String email;
    private final String password;
    private final List<String> roles;
    private final boolean enabled;

    public UUID getUserId() {
        return userId;
    }

    public String getEmail() { return email; }
    public String getPassword() { return password; }
    public List<String> getRoles() { return roles; }

    public static UserPrincipalBuilder builder() { return new UserPrincipalBuilder(); }
    public static final class UserPrincipalBuilder {
        private UUID userId; private String email; private String password; private List<String> roles; private boolean enabled;
        public UserPrincipalBuilder userId(UUID value) { userId = value; return this; }
        public UserPrincipalBuilder email(String value) { email = value; return this; }
        public UserPrincipalBuilder password(String value) { password = value; return this; }
        public UserPrincipalBuilder roles(List<String> value) { roles = value; return this; }
        public UserPrincipalBuilder enabled(boolean value) { enabled = value; return this; }
        public UserPrincipal build() { return new UserPrincipal(userId, email, password, roles, enabled); }
    }

    private UserPrincipal(UUID userId, String email, String password, List<String> roles, boolean enabled) {
        this.userId = userId; this.email = email; this.password = password; this.roles = roles; this.enabled = enabled;
    }

    public static UserPrincipal create(com.tripsync.user.User user) {
        List<String> roles = user.getRoles().stream()
                .map(role -> "ROLE_" + role.name())
                .collect(Collectors.toList());
        
        return UserPrincipal.builder()
                .userId(user.getId())
                .email(user.getEmail())
                .password(user.getPasswordHash())
                .roles(roles)
                .enabled(user.isActive())
                .build();
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return roles.stream()
                .map(SimpleGrantedAuthority::new)
                .collect(Collectors.toList());
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return enabled;
    }
}
