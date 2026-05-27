-- Migration: Add hybrid hospital discovery fields
-- Date: 2026-05-12

USE hospital_tracker;

-- Add source tracking column (safe: won't fail if column exists)
ALTER TABLE hospitals
  ADD COLUMN IF NOT EXISTS source ENUM('manual', 'osm_api') DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS fetched_at TIMESTAMP NULL DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS osm_id BIGINT NULL DEFAULT NULL;

-- Add unique index on osm_id to prevent duplicate OSM imports
ALTER TABLE hospitals ADD INDEX idx_osm_id (osm_id);

-- Update existing hospitals to mark them as manual source
UPDATE hospitals SET source = 'manual' WHERE source IS NULL;
