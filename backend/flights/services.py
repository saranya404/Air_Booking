import requests
from django.conf import settings
from django.core.cache import cache

AIRLABS_URL = "https://airlabs.co/api/v9/flight"
CACHE_SECONDS = 60


def get_live_status(flight_number):
    if not settings.AIRLABS_API_KEY:
        return {"available": False, "message": "Live tracking is not configured."}

    flight_iata = flight_number.strip().upper()
    cache_key = f"airlabs:{flight_iata}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    try:
        response = requests.get(
            AIRLABS_URL,
            params={"flight_iata": flight_iata, "api_key": settings.AIRLABS_API_KEY},
            timeout=5,
        )
        response.raise_for_status()
        payload = response.json()
    except (requests.RequestException, ValueError):
        return {"available": False, "message": "Live data is temporarily unavailable."}

    if payload.get("error"):
        return {"available": False, "message": "Live data is temporarily unavailable."}

    data = payload.get("response")
    if isinstance(data, dict) and data:
        result = {
            "available": True,
            "source": "AirLabs",
            "status": data.get("status"),
            "departure_airport": data.get("dep_iata"),
            "arrival_airport": data.get("arr_iata"),
            "latitude": data.get("lat"),
            "longitude": data.get("lng"),
            "estimated_departure_utc": data.get("dep_estimated_utc"),
            "estimated_arrival_utc": data.get("arr_estimated_utc"),
        }
    else:
        result = {"available": False, "message": "No live data for this flight right now."}

    cache.set(cache_key, result, CACHE_SECONDS)
    return result