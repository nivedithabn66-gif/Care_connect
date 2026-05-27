-- Update schema for appointments and history
CREATE TABLE IF NOT EXISTS appointments (
    appointment_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    hospital_id INT NOT NULL,
    symptoms TEXT,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    emergency_level ENUM('Low', 'Medium', 'High') NOT NULL,
    notes TEXT,
    status ENUM('Pending', 'Accepted', 'Rejected') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS appointment_history (
    history_id INT AUTO_INCREMENT PRIMARY KEY,
    appointment_id INT NOT NULL,
    patient_id INT NOT NULL,
    hospital_id INT NOT NULL,
    symptoms TEXT,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    emergency_level ENUM('Low', 'Medium', 'High') NOT NULL,
    notes TEXT,
    status ENUM('Accepted', 'Rejected') NOT NULL,
    processed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    message TEXT NOT NULL,
    status ENUM('Unread', 'Read') DEFAULT 'Unread',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create chatbot history table
CREATE TABLE IF NOT EXISTS chatbot_history (
    history_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    role ENUM('Patient', 'Staff', 'Ambulance', 'Admin') NOT NULL,
    message TEXT NOT NULL,
    response TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create ambulance live location table
CREATE TABLE IF NOT EXISTS ambulance_live_location (
    location_id INT AUTO_INCREMENT PRIMARY KEY,
    ambulance_id INT NOT NULL,
    latitude DECIMAL(9,6) NOT NULL,
    longitude DECIMAL(9,6) NOT NULL,
    status ENUM('Idle', 'En Route', 'Busy') NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);