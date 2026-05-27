CREATE DATABASE IF NOT EXISTS hospital_tracker;

USE hospital_tracker;

CREATE TABLE hospitals (

    hospital_id INT PRIMARY KEY AUTO_INCREMENT,

    hospital_name VARCHAR(150) NOT NULL,

    address TEXT NOT NULL,

    city VARCHAR(100),

    state VARCHAR(100),

    pincode VARCHAR(10),

    latitude DECIMAL(10,7),

    longitude DECIMAL(10,7),

    contact_number VARCHAR(15),

    email VARCHAR(100),

    status ENUM(
        'AVAILABLE',
        'FULL',
        'OFFLINE'
    ) DEFAULT 'AVAILABLE',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (

    user_id INT PRIMARY KEY AUTO_INCREMENT,

    full_name VARCHAR(100) NOT NULL,

    username VARCHAR(50) UNIQUE NOT NULL,

    password_hash VARCHAR(255) NOT NULL,

    role ENUM(
        'ADMIN',
        'STAFF'
    ) DEFAULT 'STAFF',

    hospital_id INT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (hospital_id)
    REFERENCES hospitals(hospital_id)
    ON DELETE SET NULL
);

CREATE TABLE bed_availability (

    bed_id INT PRIMARY KEY AUTO_INCREMENT,

    hospital_id INT NOT NULL,

    total_icu_beds INT DEFAULT 0,

    available_icu_beds INT DEFAULT 0,

    total_oxygen_beds INT DEFAULT 0,

    available_oxygen_beds INT DEFAULT 0,

    total_general_beds INT DEFAULT 0,

    available_general_beds INT DEFAULT 0,

    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (hospital_id)
    REFERENCES hospitals(hospital_id)
    ON DELETE CASCADE
);

CREATE TABLE ambulances (

    ambulance_id INT PRIMARY KEY AUTO_INCREMENT,

    hospital_id INT NOT NULL,

    ambulance_number VARCHAR(50) UNIQUE NOT NULL,

    driver_name VARCHAR(100),

    driver_contact VARCHAR(15),

    status ENUM(
        'AVAILABLE',
        'BUSY',
        'OFFLINE'
    ) DEFAULT 'AVAILABLE',

    latitude DECIMAL(10,7),

    longitude DECIMAL(10,7),

    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (hospital_id)
    REFERENCES hospitals(hospital_id)
    ON DELETE CASCADE
);

CREATE TABLE patients (

    patient_id INT PRIMARY KEY AUTO_INCREMENT,

    patient_name VARCHAR(100) NOT NULL,

    age INT,

    gender ENUM(
        'MALE',
        'FEMALE',
        'OTHER'
    ),

    contact_number VARCHAR(15),

    emergency_level ENUM(
        'CRITICAL',
        'MODERATE',
        'NORMAL'
    ) DEFAULT 'NORMAL',

    required_bed_type ENUM(
        'ICU',
        'OXYGEN',
        'GENERAL'
    ),

    latitude DECIMAL(10,7),

    longitude DECIMAL(10,7),

    address TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE emergency_requests (

    request_id INT PRIMARY KEY AUTO_INCREMENT,

    patient_id INT NOT NULL,

    hospital_id INT,

    ambulance_id INT,

    request_status ENUM(
        'PENDING',
        'ACCEPTED',
        'AMBULANCE_ASSIGNED',
        'COMPLETED',
        'REJECTED'
    ) DEFAULT 'PENDING',

    request_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (patient_id)
    REFERENCES patients(patient_id)
    ON DELETE CASCADE,

    FOREIGN KEY (hospital_id)
    REFERENCES hospitals(hospital_id)
    ON DELETE SET NULL,

    FOREIGN KEY (ambulance_id)
    REFERENCES ambulances(ambulance_id)
    ON DELETE SET NULL
);

CREATE TABLE emergency_logs (

    log_id INT PRIMARY KEY AUTO_INCREMENT,

    request_id INT,

    action_performed VARCHAR(255),

    action_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (request_id)
    REFERENCES emergency_requests(request_id)
    ON DELETE CASCADE
);

CREATE TABLE hospital_ratings (

    rating_id INT PRIMARY KEY AUTO_INCREMENT,

    hospital_id INT NOT NULL,

    patient_name VARCHAR(100),

    rating INT CHECK (rating BETWEEN 1 AND 5),

    feedback TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (hospital_id)
    REFERENCES hospitals(hospital_id)
    ON DELETE CASCADE
);