-- =============================================
-- Migration: Feature Update — Appointments, Notifications, Chatbot, Ambulance Live Location
-- Run this against the hospital_tracker database
-- =============================================

USE hospital_tracker;

-- Extend users table to support patient and ambulance roles
ALTER TABLE users
  MODIFY COLUMN role ENUM('ADMIN','STAFF','PATIENT','AMBULANCE') DEFAULT 'STAFF';

-- Add email, phone columns to users if not present
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS email VARCHAR(100) DEFAULT NULL AFTER username,
  ADD COLUMN IF NOT EXISTS phone VARCHAR(20) DEFAULT NULL AFTER email;

-- =============================================
-- 1. Appointments Table
-- =============================================
CREATE TABLE IF NOT EXISTS appointments (
    appointment_id INT PRIMARY KEY AUTO_INCREMENT,
    patient_id INT NOT NULL,
    hospital_id INT NOT NULL,
    patient_name VARCHAR(100),
    patient_email VARCHAR(100),
    patient_phone VARCHAR(20),
    symptoms TEXT,
    appointment_date DATE,
    appointment_time TIME,
    emergency_level ENUM('Low','Medium','High','Critical') DEFAULT 'Low',
    notes TEXT,
    status ENUM('pending','approved','rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (hospital_id) REFERENCES hospitals(hospital_id) ON DELETE CASCADE
);

-- =============================================
-- 2. Appointment History Table
-- =============================================
CREATE TABLE IF NOT EXISTS appointment_history (
    history_id INT PRIMARY KEY AUTO_INCREMENT,
    appointment_id INT NOT NULL,
    patient_id INT NOT NULL,
    hospital_id INT NOT NULL,
    patient_name VARCHAR(100),
    patient_email VARCHAR(100),
    patient_phone VARCHAR(20),
    symptoms TEXT,
    appointment_date DATE,
    appointment_time TIME,
    emergency_level ENUM('Low','Medium','High','Critical') DEFAULT 'Low',
    notes TEXT,
    status ENUM('Accepted','Rejected') NOT NULL,
    processed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NULL
);

-- =============================================
-- 3. Notifications Table
-- =============================================
CREATE TABLE IF NOT EXISTS notifications (
    notification_id INT PRIMARY KEY AUTO_INCREMENT,
    patient_id INT NOT NULL,
    message TEXT NOT NULL,
    status ENUM('Unread','Read') DEFAULT 'Unread',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- 4. Chatbot History Table
-- =============================================
CREATE TABLE IF NOT EXISTS chatbot_history (
    chat_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    role VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    response TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- 5. Ambulance Live Location Table
-- =============================================
CREATE TABLE IF NOT EXISTS ambulance_live_location (
    ambulance_id INT PRIMARY KEY,
    latitude DECIMAL(10,7) NOT NULL,
    longitude DECIMAL(10,7) NOT NULL,
    status ENUM('enroute','pickup','dropoff','idle') DEFAULT 'idle',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (ambulance_id) REFERENCES ambulances(ambulance_id) ON DELETE CASCADE
);

-- =============================================
-- 6. Index for performance
-- =============================================
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_appointments_hospital ON appointments(hospital_id);
CREATE INDEX idx_notifications_patient ON notifications(patient_id);
-- =============================================
-- 7. Emergency & Dispatch Tables
-- =============================================
CREATE TABLE IF NOT EXISTS emergency_requests (
    request_id INT PRIMARY KEY AUTO_INCREMENT,
    patient_id INT,
    patient_name VARCHAR(100),
    contact_number VARCHAR(20),
    pickup_address TEXT,
    emergency_level ENUM('Normal','Critical') DEFAULT 'Normal',
    status ENUM('pending','accepted','en-route','completed','cancelled') DEFAULT 'pending',
    ambulance_id INT,
    assigned_hospital_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dispatch_history (
    history_id INT PRIMARY KEY AUTO_INCREMENT,
    request_id INT,
    ambulance_id INT,
    patient_name VARCHAR(100),
    pickup_address TEXT,
    hospital_name VARCHAR(100),
    duration_minutes INT,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_chatbot_user ON chatbot_history(user_id);
