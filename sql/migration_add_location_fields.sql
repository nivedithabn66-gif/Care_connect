-- Migration: Add location tracking fields for hospital map features
-- Date: 2026-05-12

USE hospital_tracker;

-- Ensure hospitals table has all necessary fields for location-based features
-- Note: latitude and longitude should already exist, but ensuring they're properly indexed

-- Add emergency_status field if it doesn't exist (it may already be named 'status')
-- The hospitals table already has 'status' field, so we'll use that

-- Add helpful indexes for location-based queries
ALTER TABLE hospitals ADD INDEX idx_latitude_longitude (latitude, longitude);

-- Ensure bed_availability table is properly set up for real-time tracking
ALTER TABLE bed_availability ADD INDEX idx_hospital_id (hospital_id);
ALTER TABLE bed_availability ADD INDEX idx_last_updated (last_updated);

-- Add a view for easy nearby hospital queries combining hospitals and beds
CREATE OR REPLACE VIEW hospital_details AS
SELECT 
    h.hospital_id,
    h.hospital_name,
    h.address,
    h.city,
    h.state,
    h.pincode,
    h.latitude,
    h.longitude,
    h.contact_number,
    h.email,
    h.status AS emergency_status,
    h.created_at,
    b.total_icu_beds,
    b.available_icu_beds,
    b.total_oxygen_beds,
    b.available_oxygen_beds,
    b.total_general_beds,
    b.available_general_beds,
    b.last_updated AS beds_last_updated
FROM hospitals h
LEFT JOIN bed_availability b ON h.hospital_id = b.hospital_id
WHERE h.latitude IS NOT NULL 
  AND h.longitude IS NOT NULL;

-- Sample data update: Ensure some hospitals have realistic coordinates
-- These are sample coordinates for demonstration
UPDATE hospitals SET latitude = 12.9716, longitude = 77.5946 WHERE hospital_id = 1 AND latitude IS NULL;
UPDATE hospitals SET latitude = 12.9761, longitude = 77.6412 WHERE hospital_id = 2 AND latitude IS NULL;
UPDATE hospitals SET latitude = 13.0827, longitude = 77.6054 WHERE hospital_id = 3 AND latitude IS NULL;

-- Verify schema
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'hospitals' AND TABLE_SCHEMA = 'hospital_tracker'
ORDER BY ORDINAL_POSITION;
