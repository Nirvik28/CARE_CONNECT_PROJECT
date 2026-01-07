from flask import Blueprint, request, jsonify
import pandas as pd
import os
import speech_recognition as sr  # fixed import
from geopy.distance import geodesic
from datetime import datetime 
import dateparser  # Added for NLP date/time parsing


appointments_bp = Blueprint('appointments', __name__)

DATASET_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'instance', 'doctors_appointments.xlsx')

def load_dataset():
    return pd.read_excel(DATASET_PATH)

def save_dataset(df):
    df.to_excel(DATASET_PATH, index=False)

def find_nearest_doctor(user_location, date, time, df):
    available = df[(df['date'] == date) & (df['time'] == time) & (df['is_available'] == True)]
    if available.empty:
        return None

    available['distance'] = available.apply(
        lambda row: geodesic(user_location, (row['latitude'], row['longitude'])).km,
        axis=1,
    )
    nearest = available.sort_values('distance').iloc[0]
    return nearest

@appointments_bp.route("/", methods=["GET"])
def list_appointments():
    df = load_dataset()
    booked = df[df['is_available'] == False]
    results = booked[['doctor', 'date', 'time', 'location']].copy()
    results['time'] = results['time'].apply(lambda t: str(t))  # Convert time object to string for JSON
    results = results.to_dict(orient='records')
    return jsonify(results)

@appointments_bp.route("/", methods=["POST"])
def add_appointment():
    data = request.json
    df = load_dataset()

    idx = df[
        (df['doctor'] == data['doctor']) &
        (df['date'] == data['date']) &
        (df['time'] == data['time']) &
        (df['is_available'] == True)
    ].index

    if idx.empty:
        return jsonify({"error": "Appointment slot unavailable"}), 400

    df.loc[idx, 'is_available'] = False
    save_dataset(df)
    return jsonify({"message": "Appointment booked", "id": int(idx[0])})

def parse_date_time(voice_text):
    dt = dateparser.parse(voice_text)
    if dt is None:
        return None, None
    date_str = dt.date().isoformat()
    time_str = dt.strftime("%H:%M")
    return date_str, time_str

@appointments_bp.route("/voice-booking", methods=["POST"])
def voice_booking():
    if 'audio' not in request.files:
        return jsonify({"success": False, "error": "No audio uploaded"}), 400

    audio_file = request.files['audio']
    recognizer = sr.Recognizer()

    with sr.AudioFile(audio_file) as source:
        audio = recognizer.record(source)
    try:
        voice_text = recognizer.recognize_google(audio)
    except Exception as e:
        return jsonify({"success": False, "error": f"Speech recognition failed: {str(e)}"}), 400

    # Try to parse date and time from recognized text
    request_date, request_time = parse_date_time(voice_text)

    df = load_dataset()

    # If parsing failed, fallback to next available slot
    if request_date is None or request_time is None:
        # Fallback logic: find next available slot (as discussed earlier)
        available = df[df['is_available'] == True]
        if available.empty:
            return jsonify({"success": False, "error": "No available doctors found"}), 404

        next_slot = available.sort_values(['date', 'time']).iloc[0]
        df.loc[next_slot.name, 'is_available'] = False
        save_dataset(df)
        appointment = {
            "doctor": next_slot['doctor'],
            "date": str(next_slot['date']),
            "time": str(next_slot['time']),
            "location": next_slot['location'],
            "note": "Defaulted to next available slot",
        }
        return jsonify({"success": True, "appointment": appointment})

    # Normal booking path
    user_location = (40.7128, -74.0060)  # NYC

    doctor_row = find_nearest_doctor(user_location, request_date, request_time, df)
    if doctor_row is None:
        return jsonify({"success": False, "error": "No available doctors found"}), 404

    df.loc[doctor_row.name, 'is_available'] = False
    save_dataset(df)

    appointment = {
        "doctor": doctor_row['doctor'],
        "date": request_date,
        "time": request_time,
        "location": doctor_row['location'],
    }
    return jsonify({"success": True, "appointment": appointment})

