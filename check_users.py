import mysql.connector
from werkzeug.security import check_password_hash

try:
    conn = mysql.connector.connect(
        host="localhost",
        user="root",
        password="nivenisu@2026",
        database="hospital_tracker"
    )
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT user_id, username, full_name, role, password_hash FROM users")
    users = cursor.fetchall()
    
    print("Database Users Found:")
    for u in users:
        # Check if 'admin' password matches 'admin' hash
        is_admin_pass = check_password_hash(u['password_hash'], 'admin') if u['username'] == 'admin' else 'N/A'
        print(f"ID: {u['user_id']} | User: {u['username']} | Role: {u['role']} | Pass 'admin' Match: {is_admin_pass}")
    
    conn.close()
except Exception as e:
    print(f"Error: {e}")
