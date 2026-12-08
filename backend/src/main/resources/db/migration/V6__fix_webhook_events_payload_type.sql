ALTER TABLE webhook_events
    ALTER COLUMN payload TYPE TEXT USING payload::text;
