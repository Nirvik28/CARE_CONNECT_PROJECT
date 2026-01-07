from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
import os

db = SQLAlchemy()

def create_app():
    app = Flask(__name__, instance_relative_config=True)

    basedir = os.path.abspath(os.path.dirname(__file__))
    # Use SQLite DB file for SQLAlchemy - NOT Excel file
    db_path = os.path.join(basedir, 'instance', 'nirvik.db')
    app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{db_path}'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    CORS(app)  # Enable CORS, adjust origins as needed

    db.init_app(app)

    with app.app_context():
        # Register appointments blueprint (handles Excel file internally)
        from routes.appointments import appointments_bp
        app.register_blueprint(appointments_bp, url_prefix='/api/appointments')

        # Register emergency blueprint (uses SQLAlchemy with nirvik.db)
        from routes.emergency import emergency_bp
        app.register_blueprint(emergency_bp, url_prefix='/api/emergency')

        # Ensure instance folder exists
        instance_path = os.path.join(basedir, 'instance')
        if not os.path.exists(instance_path):
            os.makedirs(instance_path)

        # Create tables for SQLite DB (emergency related only)
        db.create_all()

    return app




