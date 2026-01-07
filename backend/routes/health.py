from flask import Blueprint, jsonify

health_bp = Blueprint('health', __name__)

@health_bp.route("/", methods=["GET"])
def get_stats():
    # Static demo stats; extend for DB fetch/user-specific
    stats = {
        "bloodPressure": "120/80 mmHg",
        "heartRate": "72 bpm",
        "bloodSugar": "95 mg/dL",
        "weight": "70 kg"
    }
    return jsonify(stats)
