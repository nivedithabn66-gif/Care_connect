import mysql.connector
try:
    conn = mysql.connector.connect(
        host="localhost",
        user="root",
        password="nivenisu@2026",
        database="hospital_tracker"
    )
    cursor = conn.cursor()
    cursor.execute("SHOW TABLES")
    tables = [row[0] for row in cursor.fetchall()]
    for t in tables:
        print(f"\nTable: {t}")
        cursor.execute(f"DESCRIBE {t}")
        for col in cursor.fetchall():
            print(f"  {col[0]}: {col[1]} (Null: {col[2]}, Key: {col[3]})")
    conn.close()
except Exception as e:
    print(f"Error: {e}")
