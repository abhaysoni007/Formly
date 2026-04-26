-- NxtForm PostgreSQL Schema (Neon DB)
-- Run this in your Neon SQL editor or: psql $DATABASE_URL -f schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT        NOT NULL,
  email         TEXT        UNIQUE NOT NULL,
  password_hash TEXT        NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS forms (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT        NOT NULL,
  category    TEXT        NOT NULL DEFAULT 'Uncategorized',
  description TEXT        NOT NULL DEFAULT '',
  slug        TEXT        UNIQUE NOT NULL,
  prompt      TEXT        NOT NULL DEFAULT '',
  questions   JSONB       NOT NULL DEFAULT '[]',
  theme       TEXT        NOT NULL DEFAULT 'warm'
              CHECK (theme IN ('warm', 'espresso', 'cream', 'rose')),
  status      TEXT        NOT NULL DEFAULT 'draft'
              CHECK (status IN ('draft', 'published')),
  owner_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE forms
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Uncategorized';

CREATE TABLE IF NOT EXISTS responses (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id    UUID        NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  answers    JSONB       NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_forms_slug     ON forms(slug);
CREATE INDEX IF NOT EXISTS idx_forms_owner    ON forms(owner_id);
CREATE INDEX IF NOT EXISTS idx_responses_form ON responses(form_id);

-- Auto-update updated_at on forms
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS forms_updated_at ON forms;
CREATE TRIGGER forms_updated_at
  BEFORE UPDATE ON forms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
