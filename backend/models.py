from __init__ import db
from datetime import datetime


class AmbulanceNumber(db.Model):
    __tablename__ = "ambulance_numbers"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String, index=True)
    label = db.Column(db.String(50))
    number = db.Column(db.String(20))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class HealthStat(db.Model):
    __tablename__ = "health_stats"
    id = db.Column(db.Integer, primary_key=True)
    bp = db.Column(db.String(20))
    hr = db.Column(db.String(20))
    sugar = db.Column(db.String(20))
    weight = db.Column(db.String(10))


class Hospital(db.Model):
    __tablename__ = "hospitals"
    id = db.Column(db.Integer, primary_key=True)  # from HospitalID
    name = db.Column(db.String(200), nullable=False)
    address_area = db.Column(db.String(255))      # "Address/Area (from screenshot)"
    city_state = db.Column(db.String(100))        # "City/State"
    type = db.Column(db.String(100))
    latitude = db.Column(db.Float, nullable=False)   # "LATITUDE"
    longitude = db.Column(db.Float, nullable=False)  # "LONGITUDE"
