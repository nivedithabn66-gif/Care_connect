"""
OpenStreetMap Overpass API & Nominatim service.
Fetches hospitals near given coordinates using public OSM APIs.
"""

import requests
import logging
import math

logger = logging.getLogger(__name__)

OVERPASS_URL = "https://lz4.overpass-api.de/api/interpreter"
NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"


def get_bounding_box(lat: float, lon: float, radius_km: float):
    lat_delta = radius_km / 111.32
    lon_delta = radius_km / (111.32 * math.cos(math.radians(lat)))
    return (
        lon - lon_delta,  # min_lon
        lat + lat_delta,  # max_lat
        lon + lon_delta,  # max_lon
        lat - lat_delta   # min_lat
    )


def fetch_nominatim_hospitals(lat: float, lng: float, radius_meters: int = 5000) -> list:
    """Fallback fetch using Nominatim which is often more reliable but returns fewer results."""
    logger.info("Falling back to Nominatim API for hospitals...")
    radius_km = radius_meters / 1000.0
    min_lon, max_lat, max_lon, min_lat = get_bounding_box(lat, lng, radius_km)
    
    viewbox = f"{min_lon},{max_lat},{max_lon},{min_lat}"
    
    params = {
        'amenity': 'hospital',
        'format': 'json',
        'limit': 50,
        'viewbox': viewbox,
        'bounded': 1,
        'addressdetails': 1
    }
    
    try:
        response = requests.get(
            NOMINATIM_URL, 
            params=params, 
            timeout=10, 
            headers={"User-Agent": "MedTrack-HospitalTracker/1.0"}
        )
        response.raise_for_status()
        data = response.json()
    except Exception as e:
        logger.error("Nominatim API request failed: %s", e)
        return []

    hospitals = []
    seen_ids = set()

    for element in data:
        osm_id = element.get("osm_id")
        if not osm_id or osm_id in seen_ids:
            continue
            
        name = element.get("name", "").strip()
        if not name:
            continue

        try:
            h_lat = float(element.get("lat"))
            h_lng = float(element.get("lon"))
        except (ValueError, TypeError):
            continue

        seen_ids.add(osm_id)
        
        address_dict = element.get("address", {})
        city = address_dict.get("city", address_dict.get("town", address_dict.get("county", "")))
        state = address_dict.get("state", "")
        pincode = address_dict.get("postcode", "")
        
        # Build a rough address string
        addr_parts = []
        if address_dict.get("road"): addr_parts.append(address_dict["road"])
        if address_dict.get("suburb"): addr_parts.append(address_dict["suburb"])
        address = ", ".join(addr_parts)

        hospitals.append({
            "osm_id": osm_id,
            "name": name,
            "latitude": round(h_lat, 7),
            "longitude": round(h_lng, 7),
            "address": address,
            "city": city,
            "state": state,
            "pincode": pincode,
            "contact": "",
            "email": "",
        })

    logger.info(
        "Fetched %d hospitals from Nominatim near (%s, %s) within %d m",
        len(hospitals), lat, lng, radius_meters,
    )
    return hospitals


def fetch_osm_hospitals(lat: float, lng: float, radius_meters: int = 5000) -> list:
    """
    Query Nominatim API directly to find hospitals near the given coordinates.
    Overpass is bypassed as it is currently timing out and causing frontend failures.
    """
    logger.info("Using Nominatim API as primary live data source.")
    return fetch_nominatim_hospitals(lat, lng, radius_meters)
