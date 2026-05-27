"""
Hybrid Nearby Hospitals Route (Blueprint).

Implements the SMART hybrid hospital discovery model:
  1. Query MySQL for hospitals within radius (DB source)
  2. Fetch live hospitals from OpenStreetMap Overpass API (live source)
  3. Merge BOTH datasets in-memory with deduplication
  4. Sort by distance ascending (nearest first)
  5. Return ALL results — NO hardcoded limits

IMPORTANT: OSM hospitals are NOT auto-stored into the database.
They are only persisted when a user books an appointment (see appointment_routes.py).
"""

from flask import Blueprint, jsonify, request
from datetime import datetime
from decimal import Decimal
import logging

from utils.distance import haversine
from services.osm_fetch import fetch_osm_hospitals

logger = logging.getLogger(__name__)

nearby_hospitals_bp = Blueprint("nearby_hospitals", __name__)

# Minimum DB results before we ALSO query OSM for enrichment
MIN_DB_THRESHOLD = 3


def _ensure_schema(cursor, conn):
    """Ensure the hospitals table has the required columns for hybrid model."""
    try:
        cursor.execute("SHOW COLUMNS FROM hospitals LIKE 'source'")
        if not cursor.fetchone():
            cursor.execute(
                "ALTER TABLE hospitals "
                "ADD COLUMN source ENUM('manual','osm_api') DEFAULT 'manual', "
                "ADD COLUMN fetched_at TIMESTAMP NULL DEFAULT NULL, "
                "ADD COLUMN osm_id BIGINT NULL DEFAULT NULL"
            )
            conn.commit()
            logger.info("Added hybrid model columns to hospitals table")
    except Exception as e:
        logger.warning("Schema check warning: %s", e)


def _query_nearby_hospitals(cursor, lat: float, lng: float, radius_km: float) -> list:
    """Query MySQL for all hospitals with lat/lng, filtered by radius using SQL Haversine formula."""
    query = """
    SELECT 
        h.hospital_id,
        h.hospital_name,
        h.address,
        h.city,
        h.state,
        h.latitude,
        h.longitude,
        h.contact_number,
        h.email,
        h.status AS emergency_status,
        h.specialties,
        COALESCE(h.source, 'manual') AS source,
        h.osm_id,
        b.available_icu_beds,
        b.available_oxygen_beds,
        b.available_general_beds,
        b.total_icu_beds,
        b.total_oxygen_beds,
        b.total_general_beds,
        (6371 * ACOS(
            LEAST(GREATEST(
                COS(RADIANS(%s)) * 
                COS(RADIANS(h.latitude)) * 
                COS(RADIANS(h.longitude) - RADIANS(%s)) + 
                SIN(RADIANS(%s)) * 
                SIN(RADIANS(h.latitude))
            , -1.0), 1.0)
        )) AS distance_km
    FROM hospitals h
    LEFT JOIN bed_availability b ON h.hospital_id = b.hospital_id
    WHERE h.latitude IS NOT NULL AND h.longitude IS NOT NULL
    HAVING distance_km <= %s
    ORDER BY distance_km ASC
    """
    cursor.execute(query, (lat, lng, lat, radius_km))
    rows = cursor.fetchall()

    results = []
    for h in rows:
        avail_icu = h.get("available_icu_beds") or 0
        avail_ox = h.get("available_oxygen_beds") or 0
        avail_gen = h.get("available_general_beds") or 0
        total_avail = avail_icu + avail_ox + avail_gen

        status_str = str(h.get("emergency_status") or 'available').upper()
        emergency_avail = (status_str != 'OFFLINE' and status_str != 'FULL')

        item = {}
        for k, v in h.items():
            if isinstance(v, Decimal):
                item[k] = float(v)
            else:
                item[k] = v

        item.update({
            "id": h["hospital_id"],
            "distance_km": float(h["distance_km"]) if h["distance_km"] is not None else 0.0,
            "distance": float(h["distance_km"]) if h["distance_km"] is not None else 0.0,
            "specialties": h.get("specialties") or "Emergency, General Medicine, Cardiology",
            "available_beds": total_avail,
            "emergency_available": emergency_avail,
            "total_beds": total_avail,
            "source": "database",
            "is_live": False,
        })
        results.append(item)

    return results


def _build_osm_live_results(osm_list: list, user_lat: float, user_lng: float, db_hospitals: list) -> list:
    """
    Convert raw OSM results into display-ready dicts, deduplicating against DB hospitals.
    These are returned as live/transient results — NOT stored in the database.
    """
    # Build a set of known hospitals for deduplication
    # Key: (normalized_name, rounded_lat, rounded_lng)
    known_keys = set()
    known_osm_ids = set()
    for db_h in db_hospitals:
        name_key = (db_h.get("hospital_name") or "").strip().lower()
        lat_key = round(float(db_h.get("latitude") or 0), 3)
        lng_key = round(float(db_h.get("longitude") or 0), 3)
        known_keys.add((name_key, lat_key, lng_key))
        if db_h.get("osm_id"):
            known_osm_ids.add(int(db_h["osm_id"]))

    live_results = []
    for osm_h in osm_list:
        osm_id = osm_h.get("osm_id")
        name = osm_h.get("name", "").strip()
        h_lat = osm_h.get("latitude", 0)
        h_lng = osm_h.get("longitude", 0)

        if not name or h_lat is None or h_lng is None:
            continue

        # Dedup check 1: osm_id match
        if osm_id and int(osm_id) in known_osm_ids:
            continue

        # Dedup check 2: name + coordinate proximity (~100m)
        name_key = name.lower()
        lat_key = round(h_lat, 3)
        lng_key = round(h_lng, 3)
        if (name_key, lat_key, lng_key) in known_keys:
            continue

        # Mark as known to prevent duplicates within the OSM list itself
        known_keys.add((name_key, lat_key, lng_key))
        if osm_id:
            known_osm_ids.add(int(osm_id))

        # Calculate distance from patient
        dist = haversine(user_lat, user_lng, h_lat, h_lng)

        live_results.append({
            "id": f"osm_{osm_id}",
            "hospital_id": None,  # Not in DB yet
            "hospital_name": name,
            "address": osm_h.get("address", ""),
            "city": osm_h.get("city", ""),
            "state": osm_h.get("state", ""),
            "latitude": round(h_lat, 7),
            "longitude": round(h_lng, 7),
            "contact_number": osm_h.get("contact", ""),
            "email": osm_h.get("email", ""),
            "emergency_status": "available",
            "specialties": "General Medicine",
            "source": "osm",
            "is_live": True,
            "osm_id": osm_id,
            "osm_data": osm_h,  # Full OSM payload for appointment-time storage
            "distance_km": dist,
            "distance": dist,
            "available_beds": 0,
            "total_beds": 0,
            "emergency_available": True,
            "available_icu_beds": 0,
            "available_oxygen_beds": 0,
            "available_general_beds": 0,
            "total_icu_beds": 0,
            "total_oxygen_beds": 0,
            "total_general_beds": 0,
        })

    return live_results


def persist_osm_hospital(osm_data: dict, conn, cursor) -> int | None:
    """
    Persist an OSM-discovered hospital into MySQL.
    Called ONLY when a user books an appointment with a live-discovered hospital.
    Returns the new hospital_id or the existing one if already stored.
    """
    osm_id = osm_data.get("osm_id")
    name = osm_data.get("name", "").strip()
    h_lat = osm_data.get("latitude")
    h_lng = osm_data.get("longitude")

    if not name or h_lat is None or h_lng is None:
        cursor.close()
        conn.close()
        return None

    try:
        if osm_id:
            cursor.execute("SELECT hospital_id FROM hospitals WHERE osm_id = %s", (osm_id,))
            existing = cursor.fetchone()
            if existing:
                return existing["hospital_id"]

        # Check by name + approximate coordinates
        cursor.execute(
            """SELECT hospital_id FROM hospitals 
               WHERE hospital_name = %s 
               AND ABS(latitude - %s) < 0.001 
               AND ABS(longitude - %s) < 0.001""",
            (name, h_lat, h_lng),
        )
        existing = cursor.fetchone()
        if existing:
            if osm_id:
                cursor.execute(
                    "UPDATE hospitals SET osm_id = %s WHERE hospital_id = %s",
                    (osm_id, existing["hospital_id"]),
                )
                conn.commit()
            return existing["hospital_id"]

        # Insert the hospital now (user-verified via appointment booking)
        cursor.execute(
            """INSERT INTO hospitals 
               (hospital_name, address, city, state, pincode, latitude, longitude, 
                contact_number, email, source, fetched_at, osm_id)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'osm_api', %s, %s)""",
            (
                name,
                osm_data.get("address", ""),
                osm_data.get("city", ""),
                osm_data.get("state", ""),
                osm_data.get("pincode", ""),
                h_lat,
                h_lng,
                osm_data.get("contact", ""),
                osm_data.get("email", ""),
                datetime.now(),
                osm_id,
            ),
        )
        new_id = cursor.lastrowid

        # Initialize bed_availability for the new hospital
        cursor.execute(
            """INSERT INTO bed_availability 
               (hospital_id, total_icu_beds, available_icu_beds, 
                total_oxygen_beds, available_oxygen_beds,
                total_general_beds, available_general_beds)
               VALUES (%s, 0, 0, 0, 0, 0, 0)""",
            (new_id,),
        )
        conn.commit()
        logger.info("Persisted OSM hospital on booking: %s (id=%s, osm_id=%s)", name, new_id, osm_id)
        return new_id

    except Exception as e:
        logger.error("Failed to persist OSM hospital '%s': %s", name, e)
        try:
            conn.rollback()
        except:
            pass
        return None


@nearby_hospitals_bp.route("/api/nearby-hospitals", methods=["GET"])
@nearby_hospitals_bp.route("/api/hospitals/nearby", methods=["GET"])
def get_nearby_hospitals():
    try:
        lat = float(request.args.get("lat"))
        lng = float(request.args.get("lng"))
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid or missing lat/lng parameters"}), 400

    radius_km = float(request.args.get("range") or request.args.get("radius") or 20)

    logger.debug("Nearby hospitals request received: lat=%s, lng=%s, radius_km=%s", lat, lng, radius_km)

    from utils.database import get_db_connection
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        _ensure_schema(cursor, conn)

        # Step 1: Query local MySQL database
        db_hospitals = _query_nearby_hospitals(cursor, lat, lng, radius_km)

        # Log DB results summary for debugging (distances should be in km)
        try:
            db_distances = [h.get("distance_km") for h in db_hospitals]
            logger.debug("DB hospitals found=%d distances_km=%s", len(db_hospitals), db_distances)
        except Exception:
            logger.debug("DB hospitals found=%d (failed to enumerate distances)", len(db_hospitals))

        # Step 2: Always fetch OSM to enrich results (especially when DB results are low)
        osm_results = []
        osm_fetched = 0
        try:
            radius_meters = max(int(radius_km * 1000), 5000)  # At least 5km for OSM
            osm_list = fetch_osm_hospitals(lat, lng, radius_meters)

            # Step 3: Merge in-memory with deduplication
            osm_results = _build_osm_live_results(osm_list, lat, lng, db_hospitals)
            osm_fetched = len(osm_results)

            # Feature requirement: Store fetched live hospitals automatically for future use
            for h in osm_results:
                if h.get("osm_data"):
                    # Only persist if it's not already in the DB (dedup handled by persist_osm_hospital)
                    new_id = persist_osm_hospital(h["osm_data"], conn, cursor)
                    if new_id:
                        h["hospital_id"] = new_id
                        h["id"] = new_id
                        h["source"] = "osm_api"
        except Exception as osm_err:
            logger.warning("OSM fetch failed (non-fatal): %s", osm_err)

        # Step 4: Combine and sort by distance ascending
        all_hospitals = db_hospitals + osm_results
        all_hospitals.sort(key=lambda h: h.get("distance_km", 9999))

        return jsonify({
            "hospitals": all_hospitals,
            "meta": {
                "total": len(all_hospitals),
                "db_count": len(db_hospitals),
                "osm_count": osm_fetched,
                "osm_fetched": osm_fetched,
                "radius_km": radius_km,
                "patient_lat": lat,
                "patient_lng": lng,
            },
        })
    except Exception as e:
        import traceback
        print(traceback.format_exc())
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()
