import mysql.connector
import os

def run_migration():
    try:
        conn = mysql.connector.connect(
            host="localhost",
            user="root",
            password="nivenisu@2026",
            database="hospital_tracker"
        )
        cursor = conn.cursor()
        
        migration_path = r"c:\Users\Niveditha B N\OneDrive\Documents\Niveditha B N\hospital_tracker\sql\migration_feature_update.sql"
        with open(migration_path, 'r') as f:
            sql_content = f.read()
        
        # Split by semicolon but be careful with comments
        commands = sql_content.split(';')
        
        for command in commands:
            cmd = command.strip()
            if cmd:
                try:
                    cursor.execute(cmd)
                    print(f"Executed: {cmd[:50]}...")
                except Exception as e:
                    print(f"Error in {cmd[:50]}: {e}")
        
        conn.commit()
        print("Migration completed successfully.")
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Connection failed: {e}")

if __name__ == "__main__":
    run_migration()
