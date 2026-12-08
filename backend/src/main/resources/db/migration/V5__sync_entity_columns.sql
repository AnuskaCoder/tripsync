ALTER TABLE payments
    ADD COLUMN IF NOT EXISTS reference_id VARCHAR(255),
    ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(100),
    ADD COLUMN IF NOT EXISTS upi_transaction_id VARCHAR(255),
    ADD COLUMN IF NOT EXISTS upi_ref_id VARCHAR(255),
    ADD COLUMN IF NOT EXISTS failure_reason VARCHAR(255),
    ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_idempotency_key ON payments(idempotency_key);

ALTER TABLE settlement_audit_logs
    ADD COLUMN IF NOT EXISTS payment_id UUID REFERENCES payments(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS entity_type VARCHAR(20) NOT NULL DEFAULT 'SETTLEMENT',
    ADD COLUMN IF NOT EXISTS field_name VARCHAR(100) NOT NULL DEFAULT '',
    ALTER COLUMN settlement_id DROP NOT NULL,
    ALTER COLUMN action DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_settlement_audit_logs_payment_id ON settlement_audit_logs(payment_id);
CREATE INDEX IF NOT EXISTS idx_settlement_audit_logs_changed_at ON settlement_audit_logs(changed_at);

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS created_by UUID,
    ADD COLUMN IF NOT EXISTS updated_by UUID;

CREATE TABLE IF NOT EXISTS user_roles (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
