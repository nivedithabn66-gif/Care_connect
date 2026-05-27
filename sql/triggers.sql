USE hospital_tracker;

DELIMITER $$

CREATE TRIGGER update_hospital_status_after_bed_update

AFTER UPDATE ON bed_availability

FOR EACH ROW

BEGIN

    IF NEW.available_icu_beds = 0
       AND NEW.available_oxygen_beds = 0
       AND NEW.available_general_beds = 0
    THEN

        UPDATE hospitals
        SET status = 'FULL'
        WHERE hospital_id = NEW.hospital_id;

    ELSE

        UPDATE hospitals
        SET status = 'AVAILABLE'
        WHERE hospital_id = NEW.hospital_id;

    END IF;

END$$

DELIMITER ;