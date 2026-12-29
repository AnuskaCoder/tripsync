-- TripSync feature-completion schema additions (V7)

-- Trip sharing
ALTER TABLE trips
    ADD COLUMN IF NOT EXISTS share_enabled BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS share_token VARCHAR(255);

CREATE UNIQUE INDEX IF NOT EXISTS idx_trips_share_token
    ON trips(share_token) WHERE share_token IS NOT NULL;

-- Trip announcements
CREATE TABLE IF NOT EXISTS trip_announcements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trip_announcements_trip_id ON trip_announcements(trip_id);
CREATE INDEX IF NOT EXISTS idx_trip_announcements_created_at ON trip_announcements(created_at);

-- Per-member expense weight (different family members can carry different shares)
ALTER TABLE family_members
    ADD COLUMN IF NOT EXISTS expense_weight DECIMAL(10,4) NOT NULL DEFAULT 1;

-- User preferences (notification prefs, locale, theme, etc.)
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS preferences_json JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Media albums
CREATE TABLE IF NOT EXISTS media_albums (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_albums_trip_id ON media_albums(trip_id);

ALTER TABLE media
    ADD COLUMN IF NOT EXISTS album_id UUID REFERENCES media_albums(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS activity_id UUID REFERENCES itinerary_activities(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_media_album_id ON media(album_id);
CREATE INDEX IF NOT EXISTS idx_media_activity_id ON media(activity_id);

-- Media emoji reactions
CREATE TABLE IF NOT EXISTS media_reactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    media_id UUID NOT NULL REFERENCES media(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    emoji VARCHAR(16) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uk_media_user_reaction UNIQUE (media_id, user_id, emoji)
);

CREATE INDEX IF NOT EXISTS idx_media_reactions_media_id ON media_reactions(media_id);
CREATE INDEX IF NOT EXISTS idx_media_reactions_user_id ON media_reactions(user_id);

-- Password reset tokens (hashed at rest)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires_at ON password_reset_tokens(expires_at);
