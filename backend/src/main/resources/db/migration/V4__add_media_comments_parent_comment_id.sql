ALTER TABLE media_comments
    ADD COLUMN IF NOT EXISTS parent_comment_id UUID;

CREATE INDEX IF NOT EXISTS idx_media_comments_parent_id ON media_comments(parent_comment_id);
