"""
Appointment management routes.

Endpoints:
  POST /api/book-appointment          — Patient books an appointment
  GET  /api/pending-appointments      — Staff fetches pending for their hospital
  POST /api/accept-appointment/<id>   — Staff accepts
  POST /api/reject-appointment/<id>   — Staff rejects
  GET  /api/my-appointments           — Patient fetches own appointments + history
"""

from flask import Blueprint, request, jsonify
from datetime import datetime
from utils.database import get_db_connection
from routes.notification_routes import create_notification

appointment_bp = Blueprint('appointment', __name__)


# ──────────────────────────────────────────────
# Helper: move appointment to history table
# ──────────────────────────────────────────────
def move_to_history(appointment_id, status):
    """Move a processed appointment into appointment_history and delete from active."""
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("SELECT * FROM appointments WHERE appointment_id = %s", (appointment_id,))
        appointment = cursor.fetchone()

        if not appointment:
            return False

        cursor.execute(
            """INSERT INTO appointment_history 
               (appointment_id, patient_id, hospital_id, patient_name, patient_email, 
                patient_phone, symptoms, appointment_date, appointment_time, 
                emergency_level, notes, status, processed_at, created_at)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW(), %s)""",
            (
                appointment['appointment_id'],
                appointment['patient_id'],
                appointment['hospital_id'],
                appointment.get('patient_name', ''),
                appointment.get('patient_email', ''),
                appointment.get('patient_phone', ''),
                appointment['symptoms'],
                appointment['appointment_date'],
                appointment['appointment_time'],
                appointment['emergency_level'],
                appointment['notes'],
                status,
                appointment['created_at'],
            )
        )
        cursor.execute("DELETE FROM appointments WHERE appointment_id = %s", (appointment_id,))
        conn.commit()

        # Get hospital name for notification
        cursor.execute("SELECT hospital_name FROM hospitals WHERE hospital_id = %s",
                       (appointment['hospital_id'],))
        hospital = cursor.fetchone()
        hospital_name = hospital['hospital_name'] if hospital else 'Hospital'

        # Create notification for the patient
        action = "accepted" if status == "Accepted" else "rejected"
        message = f"Your appointment at {hospital_name} on {appointment['appointment_date']} has been {action}."
        create_notification(appointment['patient_id'], message)

        return True
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        cursor.close()
        conn.close()


# ──────────────────────────────────────────────
# 1. POST /appointments/create
# ──────────────────────────────────────────────
@appointment_bp.route('/api/appointments/create', methods=['POST'])
@appointment_bp.route('/api/appointments', methods=['POST'])
def create_appointment():
    data = request.json
    if not data:
        return jsonify({"error": "No data provided"}), 400

    patient_id = data.get('patient_id')
    hospital_id = data.get('hospital_id')
    osm_data = data.get('osm_data')  # Present when booking a live-discovered hospital
    symptoms = data.get('symptoms') or data.get('reason') or 'Routine checkup'
    appointment_date = data.get('appointment_date') or data.get('date')
    appointment_time = data.get('appointment_time') or data.get('time')

    # ── Smart Storage: persist OSM hospital on first booking ──
    # If hospital_id is missing/null but osm_data is present, this is a
    # live-discovered hospital that the user chose to book with.
    # Persist it now so we have a valid FK for the appointments table.
    if (not hospital_id or str(hospital_id).startswith("osm_")) and osm_data:
        from routes.nearby_hospitals import persist_osm_hospital
        hospital_id = persist_osm_hospital(osm_data)
        if not hospital_id:
            return jsonify({"error": "Failed to register the selected hospital. Please try again."}), 500

    if not all([patient_id, hospital_id, symptoms, appointment_date, appointment_time]):
        return jsonify({"error": "Missing required fields"}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(
            """INSERT INTO appointments 
               (patient_id, hospital_id, patient_name, patient_email, patient_phone,
                symptoms, appointment_date, appointment_time, emergency_level, notes, status)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'pending')""",
            (
                patient_id,
                hospital_id,
                data.get('patient_name'),
                data.get('patient_email'),
                data.get('patient_phone') or 'N/A',
                symptoms,
                appointment_date,
                appointment_time,
                data.get('emergency_level') or 'Low',
                data.get('notes') or data.get('reason') or '',
            )
        )
        new_id = cursor.lastrowid
        conn.commit()
        return jsonify({"message": "Appointment created", "appointment_id": new_id, "hospital_id": hospital_id}), 201
    except Exception as e:
        import traceback
        print("Error saving appointment:", str(e))
        traceback.print_exc()
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

# ──────────────────────────────────────────────
# 2. GET /appointments/pending
# ──────────────────────────────────────────────
@appointment_bp.route('/api/appointments/pending', methods=['GET'])
def get_pending_appointments():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(
            """SELECT a.*, h.hospital_name 
               FROM appointments a
               JOIN hospitals h ON a.hospital_id = h.hospital_id
               WHERE a.status = 'pending'
               ORDER BY a.created_at ASC"""
        )
        results = cursor.fetchall()
        # Serialize dates for JSON
        for r in results:
            if r['appointment_date']: r['appointment_date'] = str(r['appointment_date'])
            if r['appointment_time']: r['appointment_time'] = str(r['appointment_time'])
            if r['created_at']: r['created_at'] = r['created_at'].isoformat()
        return jsonify(results)
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

# ──────────────────────────────────────────────
# 3. PUT /appointments/approve/<id>
# ──────────────────────────────────────────────
@appointment_bp.route('/api/appointments/approve/<int:id>', methods=['PUT'])
def approve_appointment(id):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("UPDATE appointments SET status = 'approved' WHERE appointment_id = %s", (id,))
        conn.commit()
        return jsonify({"message": "Appointment approved"}), 200
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

# ──────────────────────────────────────────────
# 4. PUT /appointments/reject/<id>
# ──────────────────────────────────────────────
@appointment_bp.route('/api/appointments/reject/<int:id>', methods=['PUT'])
def reject_appointment(id):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("UPDATE appointments SET status = 'rejected' WHERE appointment_id = %s", (id,))
        conn.commit()
        return jsonify({"message": "Appointment rejected"}), 200
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()


# ──────────────────────────────────────────────
# GET /api/my-appointments?patient_id=<id>
# ──────────────────────────────────────────────
@appointment_bp.route('/api/my-appointments', methods=['GET'])
def get_my_appointments():
    """Patient fetches their active + history appointments."""
    patient_id = request.args.get('patient_id')
    if not patient_id:
        return jsonify({"error": "patient_id required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        # Active appointments
        cursor.execute(
            """SELECT a.*, h.hospital_name FROM appointments a
               JOIN hospitals h ON a.hospital_id = h.hospital_id
               WHERE a.patient_id = %s ORDER BY a.created_at DESC""",
            (patient_id,)
        )
        active = cursor.fetchall()

        # History
        cursor.execute(
            """SELECT ah.*, h.hospital_name FROM appointment_history ah
               JOIN hospitals h ON ah.hospital_id = h.hospital_id
               WHERE ah.patient_id = %s ORDER BY ah.processed_at DESC LIMIT 20""",
            (patient_id,)
        )
        history = cursor.fetchall()

        # Serialize dates
        for lst in [active, history]:
            for apt in lst:
                for key in ['appointment_date', 'appointment_time', 'created_at', 'updated_at', 'processed_at']:
                    if apt.get(key) and hasattr(apt[key], 'isoformat'):
                        apt[key] = apt[key].isoformat()
                    elif apt.get(key):
                        apt[key] = str(apt[key])

        return jsonify({"active": active, "history": history})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()