"""
Patient Notification routes.

Endpoints:
  GET  /api/patient-notifications?patient_id=<id>   — Fetch notifications
  POST /api/mark-notification-read/<id>              — Mark single as read
  POST /api/mark-all-read?patient_id=<id>            — Mark all as read
"""

from flask import Blueprint, jsonify, request, current_app
from utils.database import get_db_connection

notification_bp = Blueprint('notification', __name__)


# ──────────────────────────────────────────────
# Helper: create a notification (called from other modules)
# ──────────────────────────────────────────────
def create_notification(patient_id, message):
    """Insert a new unread notification for a patient."""
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO notifications (patient_id, message, status) VALUES (%s, %s, 'Unread')",
            (patient_id, message)
        )
        conn.commit()
    except Exception as e:
        conn.rollback()
        print(f"Failed to create notification: {e}")
    finally:
        cursor.close()
        conn.close()


# ──────────────────────────────────────────────
# GET /api/patient-notifications
# ──────────────────────────────────────────────
@notification_bp.route('/api/patient-notifications', methods=['GET'])
def get_notifications():
    """Fetch all notifications for a patient, newest first."""
    patient_id = request.args.get('patient_id')
    if not patient_id:
        return jsonify({"error": "patient_id required"}), 400
    # Ensure patient_id is integer
    try:
        pid = int(patient_id)
    except Exception:
        return jsonify({"error": "patient_id must be an integer"}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """SELECT notification_id, message, status, created_at 
               FROM notifications 
               WHERE patient_id = %s 
               ORDER BY created_at DESC 
               LIMIT 50""",
            (pid,)
        )
        notifications = cursor.fetchall()

        # Serialize datetime
        for n in notifications:
            if n.get('created_at') and hasattr(n['created_at'], 'isoformat'):
                n['created_at'] = n['created_at'].isoformat()

        return jsonify(notifications)
    except Exception as e:
        current_app.logger.exception(f"Error fetching notifications for patient_id={patient_id}")
        return jsonify({"error": "Failed to fetch notifications"}), 500
    finally:
        try:
            if cursor:
                cursor.close()
        except:
            pass
        try:
            if conn:
                conn.close()
        except:
            pass


# ──────────────────────────────────────────────
# POST /api/mark-notification-read/<id>
# ──────────────────────────────────────────────
@notification_bp.route('/api/mark-notification-read/<int:notification_id>', methods=['POST'])
def mark_read(notification_id):
    """Mark a single notification as read."""
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "UPDATE notifications SET status = 'Read' WHERE notification_id = %s",
            (notification_id,)
        )
        conn.commit()
        return jsonify({"message": "Marked as read."})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()


# ──────────────────────────────────────────────
# POST /api/mark-all-read?patient_id=<id>
# ──────────────────────────────────────────────
@notification_bp.route('/api/mark-all-read', methods=['POST'])
def mark_all_read():
    """Mark all notifications for a patient as read."""
    patient_id = request.args.get('patient_id') or (request.json or {}).get('patient_id')
    if not patient_id:
        return jsonify({"error": "patient_id required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "UPDATE notifications SET status = 'Read' WHERE patient_id = %s AND status = 'Unread'",
            (patient_id,)
        )
        conn.commit()
        return jsonify({"message": "All marked as read."})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()