-- Migration: add_session_pricing_unique_constraint
-- Created at: 1760771046

ALTER TABLE session_pricing ADD CONSTRAINT session_pricing_session_type_unique UNIQUE (session_type);;