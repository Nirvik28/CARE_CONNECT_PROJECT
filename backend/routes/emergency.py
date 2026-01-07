from flask import Blueprint, request, jsonify
from datetime import datetime
from math import radians, sin, cos, sqrt, atan2
from __init__ import db
from models import Hospital

emergency_bp = Blueprint("emergency", __name__)


class SpeedDialContact(db.Model):
    __tablename__ = "speed_dial_contacts"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100))
    phone = db.Column(db.String(20))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class AmbulanceNumber(db.Model):
    __tablename__ = "ambulance_numbers_global"
    id = db.Column(db.Integer, primary_key=True)
    label = db.Column(db.String(50))
    number = db.Column(db.String(20))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class LocationHistory(db.Model):
    __tablename__ = "location_history"
    id = db.Column(db.Integer, primary_key=True)
    lat = db.Column(db.Float)
    lng = db.Column(db.Float)
    speed = db.Column(db.Float, nullable=True)
    timestamp = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


@emergency_bp.route("/ambulance-numbers", methods=["GET"])
def get_ambulance_numbers():
    numbers = AmbulanceNumber.query.all()
    return jsonify({"numbers": [{"label": n.label, "number": n.number} for n in numbers]})


@emergency_bp.route("/ambulance-numbers", methods=["POST"])
def save_ambulance_numbers():
    data = request.json
    numbers = data.get("numbers", [])

    db.session.query(AmbulanceNumber).delete()
    for n in numbers:
        db.session.add(AmbulanceNumber(label=n.get("label"), number=n.get("number")))
    db.session.commit()
    return jsonify({"status": "success"})


@emergency_bp.route("/share-location", methods=["POST"])
def share_location():
    data = request.json
    lat = data.get("lat")
    lng = data.get("lng")
    speed = data.get("speed")
    timestamp_str = data.get("timestamp")

    if lat is None or lng is None or not timestamp_str:
        return jsonify({"error": "Missing parameters"}), 400

    try:
        timestamp = datetime.fromisoformat(timestamp_str)
    except Exception:
        return jsonify({"error": "Invalid timestamp"}), 400

    loc = LocationHistory(lat=float(lat), lng=float(lng), speed=speed, timestamp=timestamp)
    db.session.add(loc)
    db.session.commit()
    return jsonify({"status": "location saved"})


def haversine(lat1, lon1, lat2, lon2):
    R = 6371000  # meters
    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))
    return R * c


@emergency_bp.route("/nearest-hospital", methods=["POST"])
def nearest_hospital():
    data = request.json
    lat = data.get("lat")
    lng = data.get("lng")
    if lat is None or lng is None:
        return jsonify({"error": "Invalid parameters"}), 400

    lat = float(lat)
    lng = float(lng)

    hospitals = Hospital.query.all()
    if not hospitals:
        return jsonify({"error": "No hospitals in database"}), 500

    best = None
    for h in hospitals:
        dist = haversine(lat, lng, h.latitude, h.longitude)
        if best is None or dist < best["distance"]:
            best = {
                "hospital": {
                    "id": h.id,
                    "name": h.name,
                    "address_area": h.address_area,
                    "city_state": h.city_state,
                    "type": h.type,
                    "latitude": h.latitude,
                    "longitude": h.longitude,
                },
                "distance": dist,
            }

    return jsonify(best), 200
