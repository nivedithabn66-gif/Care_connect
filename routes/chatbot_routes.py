"""
Rule-based Chatbot routes.

Endpoint:
  POST /api/chatbot  — Send a message, receive intelligent response

Supports role-aware responses for Patient, Staff, Ambulance, Admin.
"""

from flask import Blueprint, request, jsonify
from utils.database import get_db_connection
import re

chatbot_bp = Blueprint('chatbot', __name__)

# ──────────────────────────────────────────────
# Rule-based response engine
# ──────────────────────────────────────────────

PATIENT_RULES = [
    (r'\b(hospital|nearby|near me|find hospital|suggest)\b',
     "🏥 You can find nearby hospitals right on your dashboard! We auto-detect your location and show hospitals sorted by distance with real-time bed availability."),
    (r'\b(appointment|book|schedule|booking)\b',
     "📅 To book an appointment:\n1. Browse nearby hospitals on your dashboard\n2. Click 'Book Appointment' on any hospital card\n3. Fill in your symptoms, preferred date & time\n4. Submit and wait for staff confirmation!\n\nYou'll get a notification when it's accepted or rejected."),
    (r'\b(bed|beds|icu|oxygen|available|availability)\b',
     "🛏️ Each hospital card shows real-time bed availability including:\n• General beds\n• ICU beds\n• Oxygen beds\n\nLook for hospitals with green indicators for best availability."),
    (r'\b(emergency|sos|urgent|critical)\b',
     "🚨 For emergencies:\n• Use the SOS button (red button on your dashboard)\n• Call 108 (national ambulance)\n• Set emergency level to 'Critical' when booking\n\nCritical appointments are prioritized by hospital staff."),
    (r'\b(ambulance|transport)\b',
     "🚑 You can request an ambulance from your dashboard. Go to 'Request Ambulance' in the menu. Provide your location and we'll dispatch the nearest available unit."),
    (r'\b(notification|status|update)\b',
     "🔔 Check the bell icon (top-right) for notifications. You'll receive updates when:\n• Appointments are accepted/rejected\n• Ambulance is assigned\n• Hospital assignments change"),
    (r'\b(cancel|reschedule)\b',
     "To modify an appointment, please contact the hospital directly using the phone number on their card, or book a new appointment with the updated details."),
    (r'\b(hi|hello|hey|good morning|good evening)\b',
     "👋 Hello! I'm your MedTrack assistant. I can help you with:\n• Finding nearby hospitals\n• Booking appointments\n• Checking bed availability\n• Emergency assistance\n\nWhat would you like to do?"),
    (r'\b(thank|thanks)\b',
     "You're welcome! 😊 Stay healthy. Let me know if you need anything else."),
]

STAFF_RULES = [
    (r'\b(appointment|pending|request|approve|accept|reject)\b',
     "📋 Appointment Management:\n• View all pending requests on your dashboard\n• Click 'Accept' to confirm — patient gets notified automatically\n• Click 'Reject' to decline — patient gets notified with reason\n• Appointments are sorted by emergency level (Critical first)"),
    (r'\b(bed|beds|update|manage)\b',
     "🛏️ To update bed availability:\n• Go to Bed Management in the sidebar\n• Select your hospital\n• Update ICU, General, and Oxygen bed counts\n• Changes reflect immediately for patients"),
    (r'\b(patient|lookup|search|find)\b',
     "🔍 You can look up patient info from appointment requests. Each card shows:\n• Patient name & contact\n• Symptoms description\n• Emergency level\n• Preferred date/time"),
    (r'\b(emergency|critical|priority)\b',
     "🚨 Critical appointments appear at the top of your queue. Please prioritize:\n1. Critical → Immediate attention\n2. High → Within 1 hour\n3. Medium → Standard scheduling\n4. Low → Regular queue"),
    (r'\b(hi|hello|hey)\b',
     "👋 Hello! I'm your MedTrack staff assistant. I can help with:\n• Managing appointments\n• Bed updates\n• Patient lookup\n• Emergency protocols\n\nHow can I help?"),
]

AMBULANCE_RULES = [
    (r'\b(route|direction|navigate|hospital|nearest)\b',
     "🗺️ Your tracking dashboard shows:\n• Your live location on the map\n• Nearest hospitals with real-time availability\n• Click 'Navigate' for turn-by-turn directions to any hospital\n• Routes update automatically every 5 seconds"),
    (r'\b(status|update|pickup|drop)\b',
     "📍 Update your status:\n• En Route → Heading to pickup\n• At Pickup → Arrived at patient location\n• At Dropoff → Arrived at hospital\n• Idle → Available for dispatch\n\nYour location is tracked automatically."),
    (r'\b(emergency|sos|critical)\b',
     "🚨 For critical patients:\n1. Navigate to the nearest hospital with ICU availability\n2. Update status to reflect urgency\n3. The hospital will be notified in advance"),
    (r'\b(hi|hello|hey)\b',
     "👋 Hello, driver! I'm your MedTrack navigation assistant. I can help with:\n• Route suggestions\n• Hospital recommendations\n• Status updates\n\nWhat do you need?"),
]

ADMIN_RULES = [
    (r'\b(analytics|stats|report|insight|data)\b',
     "📊 System Analytics:\n• Total hospitals, beds, and ambulances tracked\n• Real-time occupancy rates across the network\n• Emergency request volumes and response times\n• Check the Analytics page for detailed dashboards"),
    (r'\b(hospital|manage|add|remove)\b',
     "🏥 Hospital Management:\n• Add new hospitals via the Hospitals page\n• Update bed counts and status\n• Monitor real-time availability\n• Manage staff assignments"),
    (r'\b(user|staff|role|access)\b',
     "👤 User Management:\n• Staff accounts can be created via signup\n• Roles: Admin, Staff, Patient, Ambulance\n• Each role has specific dashboard access"),
    (r'\b(hi|hello|hey)\b',
     "👋 Hello, Admin! I'm your MedTrack system assistant. I can help with:\n• System insights & analytics\n• Hospital management\n• User administration\n\nWhat would you like to know?"),
]

FALLBACK = "I'm not sure I understand. Try asking about:\n• Hospitals & bed availability\n• Appointments\n• Emergencies & ambulances\n• Notifications\n\nOr just say 'hello' to see what I can help with! 😊"


def get_response(role, message):
    """Match message against role-specific rules and return response."""
    msg_lower = message.lower().strip()

    rules = {
        'Patient': PATIENT_RULES,
        'patient': PATIENT_RULES,
        'Staff': STAFF_RULES,
        'staff': STAFF_RULES,
        'Ambulance': AMBULANCE_RULES,
        'ambulance': AMBULANCE_RULES,
        'operator': AMBULANCE_RULES,
        'Admin': ADMIN_RULES,
        'admin': ADMIN_RULES,
    }.get(role, PATIENT_RULES)

    for pattern, response in rules:
        if re.search(pattern, msg_lower, re.IGNORECASE):
            return response

    return FALLBACK


# ──────────────────────────────────────────────
# POST /api/chatbot
# ──────────────────────────────────────────────
@chatbot_bp.route('/api/chatbot', methods=['POST'])
def chatbot():
    """Process a chatbot message and return rule-based response."""
    data = request.json
    if not data:
        return jsonify({"error": "Request body required"}), 400

    user_id = data.get('user_id', 0)
    role = data.get('role', 'Patient')
    message = data.get('message', '')

    if not message.strip():
        return jsonify({"response": "Please type a message to get started!"})

    response = get_response(role, message)

    # Save to chatbot history
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO chatbot_history (user_id, role, message, response) VALUES (%s, %s, %s, %s)",
            (user_id, role, message, response)
        )
        conn.commit()
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Chatbot history save failed: {e}")

    return jsonify({"response": response})