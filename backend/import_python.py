import csv
from app import app
from __init__ import db
from models import Hospital

CSV_PATH = "hospitals.csv"

with app.app_context():
    db.create_all()
    with open(CSV_PATH, newline="", encoding="utf-8-sig", errors="replace") as f:
        reader = csv.DictReader(f)
        for row in reader:
            clean = {k.strip(): (v.strip() if isinstance(v, str) else v)
                     for k, v in row.items()}

            h = Hospital(
                id=int(clean["HospitalID"]),
                name=clean["Name"],
                address_area=clean["Address/Area (from screenshot)"],
                city_state=clean["City/State"],
                type=clean["Type"],
                latitude=float(clean["LATITUDE"]),
                longitude=float(clean["LONGITUDE"]),
            )
            db.session.merge(h)
        db.session.commit()
    print("Imported hospitals into DB")
