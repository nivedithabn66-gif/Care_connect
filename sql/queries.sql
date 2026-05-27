USE hospital_tracker;

SELECT * FROM hospitals;

SELECT * FROM bed_availability;

SELECT * FROM ambulances;

CALL allocate_icu_bed(1);

UPDATE bed_availability

SET
available_icu_beds = 0,
available_oxygen_beds = 0,
available_general_beds = 0

WHERE hospital_id = 1;

SELECT hospital_name, status
FROM hospitals;