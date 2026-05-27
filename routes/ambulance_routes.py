from flask import Blueprint, request, jsonify
from utils.database import get_db_connection
from decimal import Decimal
import traceback

ambulance_bp = Blueprint('ambulance', __name__)

# Helper to serialize decimals and datetimes
def serialize_row(row):
    if not row: return None
    res = {}
    for k, v in row.items():
        if isinstance(v, Decimal): res[k] = float(v)
        elif hasattr(v, 'isoformat'): res[k] = v.isoformat()
        else: res[k] = v
    return res

# 1. GET /api/ambulances
@ambulance_bp.route('/api/ambulances', methods=['GET'])
def list_ambulances():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("SELECT * FROM ambulances")
        rows = cursor.fetchall()
        return jsonify([serialize_row(r) for r in rows])
    except Exception as e:
        print(traceback.format_exc())
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

# 2. GET /api/ambulance/status
@ambulance_bp.route('/api/ambulance/status', methods=['GET'])
def get_ambulance_status():
    ambulance_id = request.args.get('ambulance_id')
    if not ambulance_id: return jsonify({"error": "ambulance_id required"}), 400
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("SELECT * FROM ambulances WHERE ambulance_id = %s OR operator_id = %s", (ambulance_id, ambulance_id))
        row = cursor.fetchone()
        if not row: return jsonify({"error": "Not found"}), 404
        return jsonify(serialize_row(row))
    except Exception as e:
        print(traceback.format_exc())
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

# 3. POST /api/ambulance/request
@ambulance_bp.route('/api/ambulance/request', methods=['POST'])
def request_ambulance():
    data = request.json
    if not data: return jsonify({"error": "No data"}), 400
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        # Sanitize inputs
        pid = data.get('patient_id') or None
        if pid == "" or pid == 0: pid = None
        hid = data.get('assigned_hospital_id') or None
        if hid == "": hid = None

        p_level = data.get('emergency_level', 'Low')
        e_level = 'Critical' if p_level == 'Critical' else 'Normal'

        cursor.execute(
            """INSERT INTO emergency_requests 
               (patient_id, patient_name, contact_number, pickup_address, assigned_hospital_id, emergency_level, priority_level, status)
               VALUES (%s, %s, %s, %s, %s, %s, %s, 'pending')""",
            (pid, data.get('patient_name', 'Unknown'), data.get('contact_number', '000'), 
             data.get('pickup_address', 'No address'), hid, e_level, p_level)
        )
        conn.commit()
        return jsonify({"message": "Request sent", "id": cursor.lastrowid}), 201
    except Exception as e:
        print(traceback.format_exc())
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

# 4. PUT /api/ambulance/update-location
@ambulance_bp.route('/api/ambulance/update-location', methods=['PUT'])
def update_location():
    data = request.json
    aid = data.get('ambulance_id')
    lat = data.get('current_latitude')
    lng = data.get('current_longitude')
    if not all([aid, lat, lng]): return jsonify({"error": "Missing fields"}), 400
    
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "UPDATE ambulances SET current_latitude = %s, current_longitude = %s WHERE ambulance_id = %s",
            (lat, lng, aid)
        )
        conn.commit()
        return jsonify({"message": "Location updated"})
    except Exception as e:
        print(traceback.format_exc())
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

# 5. PUT /api/ambulance/update-status
@ambulance_bp.route('/api/ambulance/update-status', methods=['PUT'])
def update_status():
    data = request.json
    aid = data.get('ambulance_id')
    status = data.get('availability_status')
    if not all([aid, status]): return jsonify({"error": "Missing fields"}), 400
    
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "UPDATE ambulances SET availability_status = %s WHERE ambulance_id = %s",
            (status, aid)
        )
        conn.commit()
        return jsonify({"message": "Status updated"})
    except Exception as e:
        print(traceback.format_exc())
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

# --- Legacy/Extra compatibility routes ---

@ambulance_bp.route('/api/ambulance/requests/pending', methods=['GET'])
def get_pending_requests():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT r.*, h.hospital_name
            FROM emergency_requests r
            LEFT JOIN hospitals h ON r.assigned_hospital_id = h.hospital_id
            WHERE r.status = 'pending'
            ORDER BY 
                FIELD(IFNULL(r.priority_level, r.emergency_level), 'Critical', 'High', 'Medium', 'Low', 'Normal') ASC,
                r.created_at ASC
        """)
        rows = cursor.fetchall()
        return jsonify([serialize_row(r) for r in rows])
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

@ambulance_bp.route('/api/ambulance/requests/<int:request_id>/accept', methods=['PUT'])
def accept_request(request_id):
    data = request.json
    op_id = data.get('ambulance_id') # Frontend sends user_id as ambulance_id
    if not op_id: return jsonify({"error": "operator_id required"}), 400
    
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        # Find the ambulance assigned to this operator
        cursor.execute("SELECT ambulance_id FROM ambulances WHERE operator_id = %s", (op_id,))
        amb = cursor.fetchone()
        
        # Fallback: if no specific mapping, just use the first available one for demo
        if not amb:
            cursor.execute("SELECT ambulance_id FROM ambulances LIMIT 1")
            amb = cursor.fetchone()
            
        if not amb: return jsonify({"error": "No ambulance available in system"}), 404
        
        aid = amb['ambulance_id']
        cursor.execute("UPDATE emergency_requests SET status = 'accepted', ambulance_id = %s WHERE request_id = %s", (aid, request_id))
        cursor.execute("UPDATE ambulances SET availability_status = 'busy', assigned_patient = %s WHERE ambulance_id = %s", (request_id, aid))
        conn.commit()
        return jsonify({"message": "Request accepted", "ambulance_id": aid})
    except Exception as e:
        print(traceback.format_exc())
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

# --- User Requested Dispatch Aliases ---

@ambulance_bp.route('/api/dispatch/active', methods=['GET'])
def get_active_dispatches():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT r.*, h.hospital_name, a.vehicle_number, a.driver_name
            FROM emergency_requests r
            LEFT JOIN hospitals h ON r.assigned_hospital_id = h.hospital_id
            LEFT JOIN ambulances a ON r.ambulance_id = a.ambulance_id
            WHERE r.status IN ('accepted', 'en-route')
        """)
        rows = cursor.fetchall()
        return jsonify([serialize_row(r) for r in rows])
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

@ambulance_bp.route('/api/dispatch/complete/<int:dispatch_id>', methods=['PUT'])
def complete_dispatch_alias(dispatch_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        # Debug log
        import logging
        logging.getLogger('app').debug(f"complete_dispatch called for dispatch_id={dispatch_id}")

        # Ensure the request exists
        cursor.execute("SELECT request_id, status, ambulance_id FROM emergency_requests WHERE request_id = %s", (dispatch_id,))
        req = cursor.fetchone()
        if not req:
            return jsonify({"error": "Dispatch not found"}), 404

        # Only allow completion if current status is accepted or en-route
        if req.get('status') not in ('accepted', 'en-route'):
            return jsonify({"error": f"Cannot complete dispatch in status {req.get('status')}."}), 400

        # Mark request as completed
        cursor.execute("UPDATE emergency_requests SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE request_id = %s", (dispatch_id,))

        # Free up ambulance(s) whose assigned_patient equals this request id
        cursor.execute("UPDATE ambulances SET availability_status = 'available', assigned_patient = NULL WHERE assigned_patient = %s", (dispatch_id,))

        conn.commit()

        # Return the updated request and any affected ambulances for UI refresh
        cursor.execute("SELECT request_id, status, completed_at, ambulance_id FROM emergency_requests WHERE request_id = %s", (dispatch_id,))
        updated_req = cursor.fetchone()
        cursor.execute("SELECT ambulance_id, availability_status, assigned_patient FROM ambulances WHERE assigned_patient IS NULL OR ambulance_id = %s", (req.get('ambulance_id'),))
        ambulances = cursor.fetchall()

        return jsonify({"message": "Dispatch completed", "request": updated_req, "ambulances": ambulances}), 200
    except Exception as e:
        import traceback, logging
        logging.getLogger('app').exception(f"Error completing dispatch {dispatch_id}: {e}")
        return jsonify({"error": "Failed to complete dispatch"}), 500
    finally:
        try:
            cursor.close()
        except:
            pass
        try:
            conn.close()
        except:
            pass

@ambulance_bp.route('/api/dispatch/history', methods=['GET'])
def get_dispatch_history_alias():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT r.*, h.hospital_name, a.vehicle_number, a.driver_name
            FROM emergency_requests r
            LEFT JOIN hospitals h ON r.assigned_hospital_id = h.hospital_id
            LEFT JOIN ambulances a ON r.ambulance_id = a.ambulance_id
            WHERE r.status = 'completed'
            ORDER BY r.completed_at DESC
        """)
        rows = cursor.fetchall()
        return jsonify([serialize_row(r) for r in rows])
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

@ambulance_bp.route('/api/emergency-requests', methods=['GET'])
def get_emergency_requests():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        # Sort logic: Critical > High > Medium > Low
        cursor.execute("""
            SELECT r.*, h.hospital_name
            FROM emergency_requests r
            LEFT JOIN hospitals h ON r.assigned_hospital_id = h.hospital_id
            WHERE r.status != 'completed' AND r.status != 'cancelled'
            ORDER BY 
                FIELD(IFNULL(r.priority_level, r.emergency_level), 'Critical', 'High', 'Medium', 'Low', 'Normal') ASC,
                r.created_at ASC
        """)
        rows = cursor.fetchall()
        return jsonify([serialize_row(r) for r in rows])
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()