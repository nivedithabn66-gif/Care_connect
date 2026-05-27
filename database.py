import mysql.connector

conn = mysql.connector.connect(
    host="localhost",
    user="root",
    password="nivenisu@2026",
    database="hospital_tracker"
)

cursor = conn.cursor(dictionary=True)

print("Database connected successfully")