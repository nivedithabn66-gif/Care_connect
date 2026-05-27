USE hospital_tracker;

INSERT INTO hospitals (

    hospital_name,
    address,
    city,
    state,
    pincode,
    latitude,
    longitude,
    contact_number,
    email

)

VALUES

(
    'City Care Hospital',
    'MG Road',
    'Bangalore',
    'Karnataka',
    '560001',
    12.9716,
    77.5946,
    '9876543210',
    'citycare@gmail.com'
),

(
    'Apollo Emergency Center',
    'Indiranagar',
    'Bangalore',
    'Karnataka',
    '560038',
    12.9784,
    77.6408,
    '9876501234',
    'apollo@gmail.com'
);

INSERT INTO bed_availability (

    hospital_id,
    total_icu_beds,
    available_icu_beds,
    total_oxygen_beds,
    available_oxygen_beds,
    total_general_beds,
    available_general_beds

)

VALUES

(1, 20, 5, 40, 10, 100, 30),
(2, 15, 2, 30, 5, 80, 20);

INSERT INTO ambulances (

    hospital_id,
    ambulance_number,
    driver_name,
    driver_contact,
    status,
    latitude,
    longitude

)

VALUES

(
    1,
    'KA01AB1234',
    'Ramesh',
    '9999999999',
    'AVAILABLE',
    12.9716,
    77.5946
),

(
    2,
    'KA02XY5678',
    'Suresh',
    '8888888888',
    'AVAILABLE',
    12.9784,
    77.6408
);