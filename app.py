from flask import Flask, request, jsonify
from flask_cors import CORS
from utils.database import get_db_connection
from werkzeug.security import check_password_hash
import logging

app = Flask(__name__)
app.secret_key = 'medtrack-secret-key'
# Allow the frontend to send Authorization header and support credentials when needed.
# Restricting to /api/* resources but allowing all origins for local development.
CORS(app, supports_credentials=True, resources={r"/api/*": {"origins": "*"}}, allow_headers=["Content-Type", "Authorization"])

# Configure Logging
logging.basicConfig(level=logging.DEBUG)


# Log incoming requests' Authorization header for easier debugging of auth issues.
@app.before_request
def _log_auth_header():
    try:
        if request.path.startswith('/api'):
            auth = request.headers.get('Authorization')
            if auth:
                # Avoid logging full tokens in case they're sensitive; show prefix only.
                app.logger.debug(f"Incoming Authorization header present: {auth[:40]}...")
            else:
                app.logger.debug("No Authorization header present in incoming request")
    except Exception:
        # Do not interrupt request processing for logging failures
        app.logger.exception('Error while logging Authorization header')


def _get_user_from_token():
    """Simple helper to resolve our mock token to a user record.
    Expected mock token format: 'mock-jwt-token-<user_id>'.
    Returns the user dict from DB or None.
    """
    try:
        auth = request.headers.get('Authorization')
        if not auth:
            return None
        if auth.startswith('Bearer '):
            token = auth.split(' ', 1)[1]
        else:
            token = auth

        if not token.startswith('mock-jwt-token-'):
            return None

        try:
            uid = int(token.rsplit('-', 1)[-1])
        except Exception:
            return None

        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute("SELECT * FROM users WHERE user_id = %s", (uid,))
        user = cur.fetchone()
        cur.close()
        conn.close()
        return user
    except Exception:
        app.logger.exception("Error resolving user from token")
        return None

def ensure_tables_exist():
    try:
        db_conn = get_db_connection()
        db_cursor = db_conn.cursor()
        # 1. Hospitals
        db_cursor.execute("SHOW TABLES LIKE 'hospitals'")
        if not db_cursor.fetchone():
            db_cursor.execute("""
                CREATE TABLE hospitals (
                    hospital_id INT PRIMARY KEY AUTO_INCREMENT,
                    hospital_name VARCHAR(100) NOT NULL,
                    address TEXT NULL,
                    city VARCHAR(50),
                    state VARCHAR(100) NULL,
                    pincode VARCHAR(10) NULL,
                    latitude DECIMAL(10, 7) NULL,
                    longitude DECIMAL(10, 7) NULL,
                    contact_number VARCHAR(20),
                    email VARCHAR(100) NULL,
                    status VARCHAR(50) DEFAULT 'available',
                    source VARCHAR(50) DEFAULT 'manual',
                    fetched_at TIMESTAMP NULL DEFAULT NULL,
                    osm_id BIGINT NULL DEFAULT NULL,
                    ambulances_total INT DEFAULT 10,
                    ambulances_available INT DEFAULT 5,
                    specialties VARCHAR(255) DEFAULT 'Emergency, General Medicine, Cardiology'
                )
            """)
        else:
            db_cursor.execute("SHOW COLUMNS FROM hospitals")
            existing_h_cols = [c[0] for c in db_cursor.fetchall()]
            h_cols_to_add = {
                'address': "TEXT NULL",
                'state': "VARCHAR(100) NULL",
                'pincode': "VARCHAR(10) NULL",
                'latitude': "DECIMAL(10, 7) NULL",
                'longitude': "DECIMAL(10, 7) NULL",
                'email': "VARCHAR(100) NULL",
                'status': "VARCHAR(50) DEFAULT 'available'",
                'source': "VARCHAR(50) DEFAULT 'manual'",
                'fetched_at': "TIMESTAMP NULL DEFAULT NULL",
                'osm_id': "BIGINT NULL DEFAULT NULL",
                'ambulances_total': "INT DEFAULT 10",
                'ambulances_available': "INT DEFAULT 5",
                'specialties': "VARCHAR(255) DEFAULT 'Emergency, General Medicine, Cardiology'"
            }
            for col, spec in h_cols_to_add.items():
                if col not in existing_h_cols:
                    print(f"Auto-repair: Adding missing column '{col}' to hospitals table...")
                    try:
                        db_cursor.execute(f"ALTER TABLE hospitals ADD COLUMN {col} {spec}")
                    except Exception as e:
                        print(f"Warning: Could not add column {col} to hospitals: {e}")
            
            # Ensure status column accepts lowercase values like 'available', 'limited', 'critical'
            try:
                db_cursor.execute("ALTER TABLE hospitals MODIFY COLUMN status VARCHAR(50) DEFAULT 'available'")
            except Exception as e:
                print(f"Warning: Could not modify status column in hospitals: {e}")
        
        # 1.1 Bed Availability
        db_cursor.execute("SHOW TABLES LIKE 'bed_availability'")
        if not db_cursor.fetchone():
            print("Auto-repair: Creating bed_availability table...")
            db_cursor.execute("""
                CREATE TABLE bed_availability (
                    availability_id INT PRIMARY KEY AUTO_INCREMENT,
                    hospital_id INT NOT NULL,
                    total_icu_beds INT DEFAULT 10,
                    available_icu_beds INT DEFAULT 5,
                    total_oxygen_beds INT DEFAULT 20,
                    available_oxygen_beds INT DEFAULT 10,
                    total_general_beds INT DEFAULT 50,
                    available_general_beds INT DEFAULT 25,
                    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (hospital_id) REFERENCES hospitals(hospital_id) ON DELETE CASCADE
                )
            """)

        
        # 2. Users
        db_cursor.execute("SHOW TABLES LIKE 'users'")
        if not db_cursor.fetchone():
            db_cursor.execute("""
                CREATE TABLE users (
                    user_id INT PRIMARY KEY AUTO_INCREMENT,
                    username VARCHAR(50) UNIQUE NOT NULL,
                    email VARCHAR(100),
                    password_hash VARCHAR(255) NOT NULL,
                    role ENUM('ADMIN', 'STAFF', 'PATIENT', 'OPERATOR') DEFAULT 'PATIENT',
                    full_name VARCHAR(100),
                    hospital_id INT
                )
            """)
        else:
            db_cursor.execute("SHOW COLUMNS FROM users LIKE 'email'")
            if not db_cursor.fetchone():
                db_cursor.execute("ALTER TABLE users ADD COLUMN email VARCHAR(100)")

        # 3. Emergency Requests
        db_cursor.execute("SHOW TABLES LIKE 'emergency_requests'")
        if not db_cursor.fetchone():
            db_cursor.execute("""
                CREATE TABLE emergency_requests (
                    request_id INT PRIMARY KEY AUTO_INCREMENT,
                    patient_id INT,
                    patient_name VARCHAR(100),
                    contact_number VARCHAR(20),
                    pickup_address TEXT,
                    assigned_hospital_id INT,
                    emergency_level ENUM('Normal','Critical') DEFAULT 'Normal',
                    status ENUM('pending','accepted','en-route','completed','cancelled') DEFAULT 'pending',
                    ambulance_id INT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            """)
        
        db_cursor.execute("SHOW COLUMNS FROM emergency_requests LIKE 'completed_at'")
        if not db_cursor.fetchone():
            db_cursor.execute("ALTER TABLE emergency_requests ADD COLUMN completed_at TIMESTAMP NULL AFTER created_at")

        db_cursor.execute("SHOW COLUMNS FROM emergency_requests LIKE 'assigned_hospital_id'")
        if not db_cursor.fetchone():
            db_cursor.execute("ALTER TABLE emergency_requests ADD COLUMN assigned_hospital_id INT AFTER pickup_address")

        # 4. Notifications
        db_cursor.execute("SHOW TABLES LIKE 'notifications'")
        if not db_cursor.fetchone():
            db_cursor.execute("""
                CREATE TABLE notifications (
                    notification_id INT PRIMARY KEY AUTO_INCREMENT,
                    patient_id INT NOT NULL,
                    message TEXT NOT NULL,
                    status ENUM('Unread', 'Read') DEFAULT 'Unread',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)

        # 4.1 Appointments
        db_cursor.execute("SHOW TABLES LIKE 'appointments'")
        if not db_cursor.fetchone():
            print("Auto-repair: Creating appointments table...")
            db_cursor.execute("""
                CREATE TABLE appointments (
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
                )
            """)

        # 4.2 Appointment History
        db_cursor.execute("SHOW TABLES LIKE 'appointment_history'")
        if not db_cursor.fetchone():
            print("Auto-repair: Creating appointment_history table...")
            db_cursor.execute("""
                CREATE TABLE appointment_history (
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
                )
            """)

        # 5. Ambulances Master Table
        db_cursor.execute("SHOW TABLES LIKE 'ambulances'")
        if not db_cursor.fetchone():
            print("Auto-repair: Creating ambulances table...")
            db_cursor.execute("""
                CREATE TABLE ambulances (
                    ambulance_id INT PRIMARY KEY AUTO_INCREMENT,
                    operator_id INT DEFAULT NULL,
                    driver_name VARCHAR(100),
                    vehicle_number VARCHAR(20) UNIQUE NOT NULL,
                    current_latitude DECIMAL(10, 8) DEFAULT 13.0827,
                    current_longitude DECIMAL(11, 8) DEFAULT 80.2707,
                    availability_status ENUM('available', 'busy', 'offline') DEFAULT 'available',
                    assigned_patient INT DEFAULT NULL,
                    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            """)
        else:
            # Aggressive repair for ambulances table
            cols_to_add = {
                'operator_id': "INT AFTER ambulance_id",
                'current_latitude': "DECIMAL(10, 8) DEFAULT 13.0827",
                'current_longitude': "DECIMAL(11, 8) DEFAULT 80.2707",
                'availability_status': "ENUM('available', 'busy', 'offline') DEFAULT 'available'",
                'vehicle_number': "VARCHAR(20) UNIQUE NOT NULL",
                'driver_name': "VARCHAR(100)",
                'assigned_patient': "INT DEFAULT NULL"
            }
            db_cursor.execute("SHOW COLUMNS FROM ambulances")
            existing_cols = [c[0] for c in db_cursor.fetchall()]
            
            for col, spec in cols_to_add.items():
                if col not in existing_cols:
                    print(f"Auto-repair: Adding missing column '{col}' to ambulances table...")
                    try:
                        db_cursor.execute(f"ALTER TABLE ambulances ADD COLUMN {col} {spec}")
                    except Exception as e:
                        print(f"Warning: Could not add column {col}: {e}")
            
            # Handle rename if old column exists
            if 'status' in existing_cols and 'availability_status' not in existing_cols:
                db_cursor.execute("ALTER TABLE ambulances CHANGE status availability_status ENUM('available', 'busy', 'offline') DEFAULT 'available'")
            if 'ambulance_number' in existing_cols and 'vehicle_number' not in existing_cols:
                db_cursor.execute("ALTER TABLE ambulances CHANGE ambulance_number vehicle_number VARCHAR(20) UNIQUE NOT NULL")
            if 'latitude' in existing_cols and 'current_latitude' not in existing_cols:
                db_cursor.execute("ALTER TABLE ambulances CHANGE latitude current_latitude DECIMAL(10, 8)")
            if 'longitude' in existing_cols and 'current_longitude' not in existing_cols:
                db_cursor.execute("ALTER TABLE ambulances CHANGE longitude current_longitude DECIMAL(11, 8)")
            
            # CRITICAL: Make hospital_id nullable to allow seeding without it
            if 'hospital_id' in existing_cols:
                db_cursor.execute("ALTER TABLE ambulances MODIFY COLUMN hospital_id INT NULL")
            if 'ambulance_number' in existing_cols:
                db_cursor.execute("ALTER TABLE ambulances MODIFY COLUMN ambulance_number VARCHAR(20) NULL")


        db_conn.commit()

    except Exception as e:

        print(f"Startup Migration Error: {e}")
    finally:
        if 'db_cursor' in locals() and db_cursor:
            try:
                db_cursor.close()
            except:
                pass
        if 'db_conn' in locals() and db_conn:
            try:
                db_conn.close()
            except:
                pass

# Run repairs on startup, but don't abort server start if DB is unavailable.
try:
    ensure_tables_exist()
except Exception as e:
    app.logger.warning(f"Database unavailable at startup, continuing without DB: {e}")

# --- Health Check ---
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "ok", "message": "MedTrack OPS Backend is live"})


@app.route('/api/db-health', methods=['GET'])
def db_health_check():
    """Simple endpoint to verify database connectivity and basic query execution.
    Returns 200 when DB is reachable, 500 with error message otherwise.
    """
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("SELECT 1")
        cur.fetchone()
        return jsonify({"db": "ok", "message": "Database connection successful"}), 200
    except Exception as e:
        app.logger.error(f"DB health check failed: {e}")
        return jsonify({"db": "error", "message": str(e)}), 500
    finally:
        try:
            if 'cur' in locals() and cur:
                cur.close()
        except:
            pass
        try:
            if 'conn' in locals() and conn:
                conn.close()
        except:
            pass

# --- Authentication Routes ---

@app.route('/api/auth/login', methods=['POST'])
def unified_login():
    return _handle_login(request.json)

@app.route('/api/login/patient', methods=['POST'])
def patient_login():
    return _handle_login(request.json, required_role='PATIENT')

@app.route('/api/login/staff', methods=['POST'])
def staff_login():
    return _handle_login(request.json, required_role='STAFF')

@app.route('/api/login/admin', methods=['POST'])
def admin_login():
    return _handle_login(request.json, required_role='ADMIN')

@app.route('/api/login/ambulance', methods=['POST'])
def ambulance_login():
    return _handle_login(request.json, required_role='OPERATOR')

def _handle_login(data, required_role=None):
    try:
        if not data: return jsonify({"success": False, "message": "No credentials provided"}), 400
        identifier = data.get('email') or data.get('username')
        password = data.get('password')
        role = data.get('role') or required_role
        
        if not all([identifier, password]):
            return jsonify({"success": False, "message": "Email/Username and Password are required"}), 400

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            # Flexible lookup by email OR username
            cursor.execute("SELECT * FROM users WHERE (email = %s OR username = %s)", (identifier, identifier))
            user = cursor.fetchone()

            # Defensive checks: ensure user and password_hash exist
            if not user:
                return jsonify({"success": False, "message": "Invalid email/username or password"}), 401

            pw_hash = user.get('password_hash')
            if not pw_hash:
                app.logger.warning(f"User {identifier} has no password_hash set; rejecting login")
                return jsonify({"success": False, "message": "Invalid email/username or password"}), 401

            try:
                if check_password_hash(pw_hash, password):
                    # Role validation
                    if role and user['role'].upper() != role.upper():
                        return jsonify({"success": False, "message": f"Unauthorized. User is not {role}"}), 401

                    # Success
                    return jsonify({
                        "success": True,
                        "token": f"mock-jwt-token-{user['user_id']}",
                        "user": {
                            "user_id": user['user_id'],
                            "username": user['username'],
                            "full_name": user['full_name'],
                            "email": user['email'],
                            "role": user['role'],
                            "hospital_id": user.get('hospital_id')
                        },
                        "role": user['role']
                    })
                else:
                    return jsonify({"success": False, "message": "Invalid email/username or password"}), 401
            except Exception as e:
                app.logger.error(f"Error verifying password for user {identifier}: {e}")
                return jsonify({"success": False, "message": "Authentication error"}), 500
        finally:
            cursor.close()
            conn.close()
    except Exception as e:
        import traceback
        print(traceback.format_exc())
        return jsonify({"success": False, "message": str(e)}), 500

@app.route('/api/hospitals', methods=['GET'])
def get_hospitals():
    db_conn = get_db_connection()
    db_cursor = db_conn.cursor(dictionary=True)
    try:
        db_cursor.execute("""
            SELECT 
                h.*,
                b.total_icu_beds AS icu_beds,
                b.available_icu_beds,
                b.total_general_beds AS general_beds,
                b.available_general_beds
            FROM hospitals h
            LEFT JOIN bed_availability b ON h.hospital_id = b.hospital_id
        """)
        rows = db_cursor.fetchall()
        from decimal import Decimal
        for r in rows:
            for k, v in r.items():
                if isinstance(v, Decimal):
                    r[k] = float(v)
            r['ambulancesTotal'] = r.get('ambulances_total', 10)
            r['ambulancesAvailable'] = r.get('ambulances_available', 5)
        return jsonify(rows)
    finally:
        db_cursor.close()
        db_conn.close()

@app.route('/api/hospitals', methods=['POST'])
def create_hospital():
    data = request.json
    if not data:
        return jsonify({"success": False, "message": "No data provided"}), 400
        
    name = data.get('name')
    address = data.get('address')
    city = data.get('city')
    phone = data.get('phone')
    lat = data.get('lat', 20.0)
    lng = data.get('lng', 78.0)
    
    icu_total = data.get('icuTotal', 50)
    icu_avail = data.get('icuAvailable', 10)
    gen_total = data.get('generalTotal', 200)
    gen_avail = data.get('generalAvailable', 50)
    
    # ambulances counts
    amb_total = data.get('ambulancesTotal', 10)
    amb_avail = data.get('ambulancesAvailable', 5)
    
    # status calculation
    total = icu_total + gen_total
    avail = icu_avail + gen_avail
    if total > 0:
        ratio = avail / total
        status = 'available' if ratio > 0.25 else 'limited' if ratio > 0.1 else 'critical'
    else:
        status = 'available'
        
    db_conn = get_db_connection()
    db_cursor = db_conn.cursor()
    try:
        db_cursor.execute("""
            INSERT INTO hospitals (hospital_name, address, city, contact_number, latitude, longitude, status, source, ambulances_total, ambulances_available)
            VALUES (%s, %s, %s, %s, %s, %s, %s, 'manual', %s, %s)
        """, (name, address, city, phone, lat, lng, status, amb_total, amb_avail))
        hospital_id = db_cursor.lastrowid
        
        db_cursor.execute("""
            INSERT INTO bed_availability (hospital_id, total_icu_beds, available_icu_beds, total_general_beds, available_general_beds)
            VALUES (%s, %s, %s, %s, %s)
        """, (hospital_id, icu_total, icu_avail, gen_total, gen_avail))
        
        db_conn.commit()
        return jsonify({"success": True, "hospital_id": hospital_id, "message": "Hospital created successfully"}), 201
    except Exception as e:
        db_conn.rollback()
        import traceback
        app.logger.error(f"Error in create_hospital: {e}")
        app.logger.error(traceback.format_exc())
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        db_cursor.close()
        db_conn.close()

@app.route('/api/hospitals/<int:hospital_id>', methods=['PUT'])
def update_hospital(hospital_id):
    data = request.json
    app.logger.debug(f"update_hospital called hospital_id={hospital_id} payload={data}")
    if not data:
        return jsonify({"success": False, "message": "No data provided"}), 400

    # Authz: only ADMIN or STAFF allowed (demo: staff can update any hospital)
    user = _get_user_from_token()
    if not user:
        app.logger.debug("update_hospital: unauthenticated request")
        return jsonify({"success": False, "message": "Authentication required"}), 401
    role = user.get('role', '').upper()
    app.logger.debug(f"update_hospital: resolved user user_id={user.get('user_id')} role={role} hospital_id={user.get('hospital_id')} target_hospital={hospital_id}")
    if role not in ('ADMIN', 'STAFF'):
        app.logger.debug(f"update_hospital: user {user.get('user_id')} role={role} not authorized for hospital {hospital_id}")
        return jsonify({"success": False, "message": "Not authorized to update this hospital"}), 403
        
    name = data.get('name')
    address = data.get('address')
    city = data.get('city')
    phone = data.get('phone')
    lat = data.get('lat', 20.0)
    lng = data.get('lng', 78.0)
    
    icu_total = data.get('icuTotal', 50)
    icu_avail = data.get('icuAvailable', 10)
    gen_total = data.get('generalTotal', 200)
    gen_avail = data.get('generalAvailable', 50)
    
    # ambulances counts
    amb_total = data.get('ambulancesTotal', 10)
    amb_avail = data.get('ambulancesAvailable', 5)
    
    # status calculation
    total = icu_total + gen_total
    avail = icu_avail + gen_avail
    if total > 0:
        ratio = avail / total
        status = 'available' if ratio > 0.25 else 'limited' if ratio > 0.1 else 'critical'
    else:
        status = 'available'
        
    db_conn = get_db_connection()
    db_cursor = db_conn.cursor()
    try:
        db_cursor.execute("""
            UPDATE hospitals 
            SET hospital_name = %s, address = %s, city = %s, contact_number = %s, latitude = %s, longitude = %s, status = %s, ambulances_total = %s, ambulances_available = %s
            WHERE hospital_id = %s
        """, (name, address, city, phone, lat, lng, status, amb_total, amb_avail, hospital_id))

        db_cursor.execute("SELECT hospital_id FROM bed_availability WHERE hospital_id = %s", (hospital_id,))
        exists = db_cursor.fetchone()

        if exists:
            db_cursor.execute("""
                UPDATE bed_availability 
                SET total_icu_beds = %s, available_icu_beds = %s, total_general_beds = %s, available_general_beds = %s
                WHERE hospital_id = %s
            """, (icu_total, icu_avail, gen_total, gen_avail, hospital_id))
        else:
            db_cursor.execute("""
                INSERT INTO bed_availability (hospital_id, total_icu_beds, available_icu_beds, total_general_beds, available_general_beds)
                VALUES (%s, %s, %s, %s, %s)
            """, (hospital_id, icu_total, icu_avail, gen_total, gen_avail))

        db_conn.commit()
        # Return refreshed hospital record and bed_availability for UI
        db_cursor.execute("SELECT h.*, b.total_icu_beds, b.available_icu_beds, b.total_general_beds, b.available_general_beds FROM hospitals h LEFT JOIN bed_availability b ON h.hospital_id = b.hospital_id WHERE h.hospital_id = %s", (hospital_id,))
        refreshed = db_cursor.fetchone()
        app.logger.debug(f"update_hospital: commit success, refreshed={refreshed}")
        return jsonify({"success": True, "message": "Hospital updated successfully", "hospital": refreshed}), 200
    except Exception as e:
        db_conn.rollback()
        import traceback
        app.logger.error(f"Error in update_hospital: {e}")
        app.logger.error(traceback.format_exc())
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        db_cursor.close()
        db_conn.close()

@app.route('/api/hospitals/<int:hospital_id>', methods=['DELETE'])
def delete_hospital(hospital_id):
    db_conn = get_db_connection()
    db_cursor = db_conn.cursor()
    try:
        db_cursor.execute("DELETE FROM bed_availability WHERE hospital_id = %s", (hospital_id,))
        db_cursor.execute("DELETE FROM hospitals WHERE hospital_id = %s", (hospital_id,))
        db_conn.commit()
        return jsonify({"success": True, "message": "Hospital deleted successfully"}), 200
    except Exception as e:
        db_conn.rollback()
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        db_cursor.close()
        db_conn.close()

@app.route('/api/beds/<int:hospital_id>', methods=['PUT'])
def update_beds(hospital_id):
    data = request.json
    app.logger.debug(f"update_beds called for hospital_id={hospital_id} payload={data}")
    if not data:
        return jsonify({"success": False, "message": "No data provided"}), 400
    # Resolve user from token and allow ADMIN or STAFF (demo: staff allowed to update any hospital)
    user = _get_user_from_token()
    if not user:
        app.logger.debug("update_beds: unauthenticated request")
        return jsonify({"success": False, "message": "Authentication required"}), 401
    role = user.get('role', '').upper()
    app.logger.debug(f"update_beds: resolved user user_id={user.get('user_id')} role={role} hospital_id={user.get('hospital_id')} target_hospital={hospital_id}")
    if role not in ('ADMIN', 'STAFF'):
        app.logger.debug(f"update_beds: user {user.get('user_id')} role={role} not authorized for hospital {hospital_id}")
        return jsonify({"success": False, "message": "Not authorized to update beds for this hospital"}), 403
        
    available_icu_beds = data.get('available_icu_beds')
    available_general_beds = data.get('available_general_beds')
    available_oxygen_beds = data.get('available_oxygen_beds', 0)
    
    db_conn = get_db_connection()
    db_cursor = db_conn.cursor()
    try:
        db_cursor.execute("SELECT hospital_id FROM bed_availability WHERE hospital_id = %s", (hospital_id,))
        exists = db_cursor.fetchone()

        if exists:
            db_cursor.execute("""
                UPDATE bed_availability 
                SET available_icu_beds = %s, available_general_beds = %s, available_oxygen_beds = %s
                WHERE hospital_id = %s
            """, (available_icu_beds, available_general_beds, available_oxygen_beds, hospital_id))
            app.logger.debug(f"update_beds: executed UPDATE bed_availability for hospital_id={hospital_id}")
        else:
            db_cursor.execute("""
                INSERT INTO bed_availability (hospital_id, available_icu_beds, available_general_beds, available_oxygen_beds)
                VALUES (%s, %s, %s, %s)
            """, (hospital_id, available_icu_beds, available_general_beds, available_oxygen_beds))
            app.logger.debug(f"update_beds: executed INSERT into bed_availability for hospital_id={hospital_id}")

        # Get total beds to calculate new status
        db_cursor.execute("SELECT total_icu_beds, total_general_beds FROM bed_availability WHERE hospital_id = %s", (hospital_id,))
        bed_totals = db_cursor.fetchone()
        if bed_totals:
            total_icu = bed_totals[0] if bed_totals[0] is not None else 50
            total_general = bed_totals[1] if bed_totals[1] is not None else 200

            avail_icu = available_icu_beds if available_icu_beds is not None else 0
            avail_general = available_general_beds if available_general_beds is not None else 0

            total = total_icu + total_general
            avail = avail_icu + avail_general

            if total > 0:
                ratio = avail / total
                if ratio > 0.25:
                    new_status = 'available'
                elif ratio > 0.1:
                    new_status = 'limited'
                else:
                    new_status = 'critical'

                db_cursor.execute("UPDATE hospitals SET status = %s WHERE hospital_id = %s", (new_status, hospital_id))

        db_conn.commit()
        # Return the updated row for immediate UI update
        db_cursor.execute("SELECT * FROM bed_availability WHERE hospital_id = %s", (hospital_id,))
        updated = db_cursor.fetchone()
        app.logger.debug(f"update_beds: commit success, updated={updated}")
        return jsonify({"success": True, "message": "Bed availability updated successfully", "updated": updated}), 200
    except Exception as e:
        db_conn.rollback()
        app.logger.error(f"update_beds error: {e}")
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        db_cursor.close()
        db_conn.close()

@app.route('/api/analytics', methods=['GET'])
def get_analytics():
    db_conn = get_db_connection()
    db_cursor = db_conn.cursor(dictionary=True)
    try:
        db_cursor.execute("SELECT COUNT(*) as count FROM hospitals")
        h_count = db_cursor.fetchone()['count']
        db_cursor.execute("SELECT COUNT(*) as count FROM emergency_requests WHERE status='pending'")
        e_count = db_cursor.fetchone()['count']
        db_cursor.execute("SELECT COUNT(*) as count FROM emergency_requests WHERE status IN ('accepted', 'en-route')")
        dispatch_count = db_cursor.fetchone()['count']
        db_cursor.execute("SELECT COUNT(*) as count FROM emergency_requests WHERE status='completed'")
        completed_count = db_cursor.fetchone()['count']
        return jsonify({
            "total_hospitals": h_count, 
            "pending_emergencies": e_count,
            "dispatched_ambulances": dispatch_count,
            "completed_missions": completed_count
        })
    finally:
        db_cursor.close()
        db_conn.close()

@app.route('/api/health')
def health(): return jsonify({"status": "ok"})

# --- Register Blueprints ---
from routes.nearby_hospitals import nearby_hospitals_bp
from routes.appointment_routes import appointment_bp
from routes.notification_routes import notification_bp
from routes.chatbot_routes import chatbot_bp
from routes.ambulance_routes import ambulance_bp

app.register_blueprint(nearby_hospitals_bp)
app.register_blueprint(appointment_bp)
app.register_blueprint(notification_bp)
app.register_blueprint(chatbot_bp)
app.register_blueprint(ambulance_bp)

if __name__ == '__main__':
    # Disable debug=True to avoid 'Fatal Python error' on some Windows setups
    app.run(debug=False, host='0.0.0.0', port=5000, threaded=True)

