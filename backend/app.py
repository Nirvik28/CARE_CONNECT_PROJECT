from __init__ import create_app, db

app = create_app()


@app.route("/")
def home():
    return "Care-Connect Flask Backend is running!"


if __name__ == "__main__":
    with app.app_context():
        db.create_all()
    app.run(debug=True)
