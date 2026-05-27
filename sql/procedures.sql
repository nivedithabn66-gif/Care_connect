USE hospital_tracker;

DELIMITER $$

CREATE PROCEDURE allocate_icu_bed(IN hosp_id INT)

BEGIN

    UPDATE bed_availability

    SET available_icu_beds = available_icu_beds - 1

    WHERE hospital_id = hosp_id
    AND available_icu_beds > 0;

END$$

DELIMITER ;