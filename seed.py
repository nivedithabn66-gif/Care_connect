import mysql.connector

# MySQL Connection
conn = mysql.connector.connect(
    host="localhost",
    user="root",
    password="nivenisu@2026",
    database="hospital_tracker"
)
cursor = conn.cursor()

def seed_data():
    print("Seeding MySQL database with real mock data...")
    
    # 1. Clear existing data
    cursor.execute("SET FOREIGN_KEY_CHECKS = 0")
    cursor.execute("TRUNCATE TABLE hospital_ratings")
    cursor.execute("TRUNCATE TABLE emergency_logs")
    cursor.execute("TRUNCATE TABLE emergency_requests")
    cursor.execute("TRUNCATE TABLE patients")
    cursor.execute("TRUNCATE TABLE ambulances")
    cursor.execute("TRUNCATE TABLE bed_availability")
    cursor.execute("TRUNCATE TABLE users")
    cursor.execute("TRUNCATE TABLE hospitals")
    cursor.execute("SET FOREIGN_KEY_CHECKS = 1")

    # 2. Seed Hospitals
    hospitals = [
        ("Apollo Central Hospital", "21 Greams Road", "Chennai", "Tamil Nadu", "600006", 13.0610, 80.2540, "+91-4428293333", "info@apollo.com"),
        ("Fortis Memorial Research Inst.", "Sector 44", "Gurugram", "Haryana", "122002", 28.4416, 77.0731, "+91-1244962200", "contact@fortis.com"),
        ("AIIMS New Delhi", "Sri Aurobindo Marg", "New Delhi", "Delhi", "110029", 28.5672, 77.2100, "+91-1126588500", "admin@aiims.edu"),
        ("Manipal Hospital", "98 HAL Old Airport Rd", "Bengaluru", "Karnataka", "560017", 12.9582, 77.6486, "+91-8025024444", "care@manipal.com"),
        ("Kokilaben Dhirubhai Ambani", "Rao Saheb Achutrao Patwardhan Marg", "Mumbai", "Maharashtra", "400053", 19.1330, 72.8260, "+91-2242696969", "reachus@kokilaben.com"),
        ("Tata Medical Center", "14 MAR (E-W)", "Kolkata", "West Bengal", "700160", 22.5640, 88.4310, "+91-3366057000", "info@tmckolkata.com")
    ]
    
    hospital_ids = []
    for h in hospitals:
        cursor.execute("INSERT INTO hospitals (hospital_name, address, city, state, pincode, latitude, longitude, contact_number, email) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)", h)
        hospital_ids.append(cursor.lastrowid)
    
    # 3. Seed Bed Availability
    beds = [
        (hospital_ids[0], 60, 8, 0, 0, 240, 42),
        (hospital_ids[1], 80, 22, 0, 0, 320, 110),
        (hospital_ids[2], 120, 3, 0, 0, 800, 24),
        (hospital_ids[3], 50, 14, 0, 0, 200, 75),
        (hospital_ids[4], 70, 6, 0, 0, 280, 38),
        (hospital_ids[5], 40, 12, 0, 0, 160, 60)
    ]
    for b in beds:
        cursor.execute("INSERT INTO bed_availability (hospital_id, total_icu_beds, available_icu_beds, total_oxygen_beds, available_oxygen_beds, total_general_beds, available_general_beds) VALUES (%s, %s, %s, %s, %s, %s, %s)", b)

    # 4. Seed Ambulances
    ambulances = [
        (4, "R. Kumar", "AMB-1042", 13.055, 80.249, "available"),
        (None, "S. Singh", "AMB-1108", 28.443, 77.075, "available"),
        (None, "A. Verma", "AMB-2201", 28.572, 77.215, "available"),
        (None, "M. Reddy", "AMB-3010", 12.961, 77.652, "available"),
        (None, "P. Joshi", "AMB-4501", 19.130, 72.828, "available")
    ]
    for a in ambulances:
        cursor.execute("INSERT INTO ambulances (operator_id, driver_name, vehicle_number, current_latitude, current_longitude, availability_status) VALUES (%s, %s, %s, %s, %s, %s)", a)



    # 5. Seed Users
    print("Seeding Users...")
    from werkzeug.security import generate_password_hash
    users = [
        ("System Administrator", "admin", generate_password_hash("admin"), "ADMIN", None),
        ("Hospital Staff 1", "staff1", generate_password_hash("password"), "STAFF", hospital_ids[0]),
        ("Patient User", "patient", generate_password_hash("patient"), "PATIENT", None),
        ("Ambulance Operator", "operator", generate_password_hash("operator"), "OPERATOR", None)
    ]
    # Adjust schema roles if PATIENT/OPERATOR are not in the ENUM.
    cursor.execute("ALTER TABLE users MODIFY COLUMN role ENUM('ADMIN', 'STAFF', 'PATIENT', 'OPERATOR') DEFAULT 'STAFF'")
    for u in users:
        cursor.execute("INSERT INTO users (full_name, username, password_hash, role, hospital_id) VALUES (%s, %s, %s, %s, %s)", u)


    conn.commit()
    print("Database seeded successfully!")

if __name__ == "__main__":
    seed_data()
    cursor.close()
    conn.close()
