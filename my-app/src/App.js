// App.js (single file with all components)
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import React, { useState, useEffect, useRef } from "react";
import { Routes, Route, useNavigate } from "react-router-dom";
import "./App.css";
import "./COMPONENTS/Header.css";
import "./COMPONENTS/Footer.css";
import "./COMPONENTS/EmergencyPage.css";

/* ---------- HEADER COMPONENT ---------- */
const Header = ({ brand, links }) => {
  return (
    <nav className="navbar navbar-expand-lg custom-navbar">
      <div className="container-fluid">
        <a className="navbar-brand d-flex align-items-center" href="/">
          {brand}
        </a>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarSupportedContent"
          aria-controls="navbarSupportedContent"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarSupportedContent">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            {links.map((link, index) => (
              <li className="nav-item" key={index}>
                <a className="nav-link" href={link.href}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <form className="d-flex search-form" role="search">
            <input
              className="form-control me-2"
              type="search"
              placeholder="Search"
              aria-label="Search"
            />
            <button className="btn btn-outline-success" type="submit">
              Search
            </button>
          </form>
        </div>
      </div>
    </nav>
  );
};

/* ---------- FOOTER COMPONENT ---------- */
const Footer = () => {
  return (
    <footer className="footer">
      <p className="footer-text">
        &copy; {new Date().getFullYear()} MyTodosList.com. All rights reserved.
      </p>
    </footer>
  );
};

/* ---------- APPOINTMENT LIST COMPONENT ---------- */
const AppointmentList = ({ appointments }) => {
  if (!appointments || appointments.length === 0) {
    return <p>No appointments yet.</p>;
  }

  return (
    <div className="appointment-list">
      <h2 className="section-title">Booked Appointments</h2>
      <ul>
        {appointments.map((appt, index) => (
          <li key={index} className="appointment-item">
            <strong>{appt.doctor_name || "Doctor"}</strong>{" "}
            {appt.date || "Date not set"} at {appt.time || "Time not set"}
          </li>
        ))}
      </ul>
    </div>
  );
};

/* ---------- APPOINTMENTS PAGE COMPONENT ---------- */
const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);

  const recorder = useRef(null);
  const audioContext = useRef(null);

  useEffect(() => {
    fetch("http://127.0.0.1:5000/api/appointments/")
      .then((res) => res.json())
      .then(setAppointments)
      .catch(console.error);
  }, []);

  const startRecording = async () => {
    setIsRecording(true);
    if (!audioContext.current) {
      audioContext.current =
        new (window.AudioContext || window.webkitAudioContext)();
    }

    if (!recorder.current) {
      const Recorder = (await import("recorder-js")).default;
      recorder.current = new Recorder(audioContext.current);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recorder.current.init(stream);
      recorder.current.start();
    } catch (error) {
      console.error("Error starting recording:", error);
      setIsRecording(false);
    }
  };

  const stopRecording = async () => {
    setIsRecording(false);
    setVoiceLoading(true);

    try {
      const { blob } = await recorder.current.stop();
      sendAudio(blob);
    } catch (error) {
      console.error("Error stopping recording:", error);
      setVoiceLoading(false);
    }
  };

  const sendAudio = (audioBlob) => {
    const formData = new FormData();
    formData.append("audio", audioBlob, "voice.wav");

    fetch("http://127.0.0.1:5000/api/appointments/voice-booking", {
      method: "POST",
      body: formData,
    })
      .then((res) => res.json())
      .then((data) => {
        setVoiceLoading(false);
        if (data.success) {
          setAppointments((prev) => [...prev, data.appointment]);
          alert("Booked: " + JSON.stringify(data.appointment));
        } else {
          alert("Voice booking failed: " + data.error);
        }
      })
      .catch(() => {
        setVoiceLoading(false);
        alert("Error processing voice booking");
      });
  };

  return (
    <div className="appointment-wrapper">
      <h1 className="main-title">Appointment Management</h1>
      <div className="appointment-boxes">
        <div className="voice-booking mb-4">
          <button
            onClick={isRecording ? stopRecording : startRecording}
            className="voice-btn"
          >
            {isRecording ? "Stop Recording" : "Book by Voice"}
          </button>
          {voiceLoading && <p>Processing voice booking...</p>}
        </div>

        <AppointmentList appointments={appointments} />
      </div>
    </div>
  );
};

/* ---------- APPOINTMENT BUTTON COMPONENT ---------- */
const AppointmentButton = () => {
  const navigate = useNavigate();

  return (
    <button
      className="appointment-btn"
      onClick={() => navigate("/appointments")}
    >
      Go to Appointment Management
    </button>
  );
};

/* ---------- EMERGENCY BUTTON COMPONENT ---------- */
const EmergencyButton = () => {
  const navigate = useNavigate();

  return (
    <div className="flex justify-center mt-10">
      <button onClick={() => navigate("/emergency")} className="emergency-btn">
        🚨 Emergency
      </button>
    </div>
  );
};

/* ---------- MAP COMPONENT WITH LEAFLET ---------- */
const Map = ({ center, showRoute, hospital }) => {
  if (!center) return <p>Location unavailable</p>;

  const userPos = [center.lat, center.lng];
  const hospitalPos =
    showRoute && hospital ? [hospital.latitude, hospital.longitude] : null;
  const line = hospitalPos ? [userPos, hospitalPos] : null;

  return (
    <div className="leaflet-wrapper">
      <MapContainer center={userPos} zoom={14} style={{ height: "300px", width: "100%" }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />
        <Marker position={userPos}>
          <Popup>You are here</Popup>
        </Marker>
        {hospitalPos && (
          <>
            <Marker position={hospitalPos}>
              <Popup>{hospital.name}</Popup>
            </Marker>
            <Polyline positions={line} color="red" />
          </>
        )}
      </MapContainer>
    </div>
  );
};

/* ---------- EMERGENCY PAGE COMPONENT ---------- */
const EmergencyPage = () => {
  const [contacts, setContacts] = useState([]);
  const [ambulanceNumbers, setAmbulanceNumbers] = useState([]);
  const ambulanceNumbersRef = useRef([]);
  const [location, setLocation] = useState(null);
  const [nearestHospital, setNearestHospital] = useState(null);
  const [nearestDistance, setNearestDistance] = useState(null);
  const [showRoute, setShowRoute] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [newAmbulanceNumber, setNewAmbulanceNumber] = useState("");
  const [ambulanceCalled, setAmbulanceCalled] = useState(false);
  const [showHospitalDialog, setShowHospitalDialog] = useState(false);
  const recogRef = useRef(null);

  useEffect(() => {
    ambulanceNumbersRef.current = ambulanceNumbers;
  }, [ambulanceNumbers]);

  useEffect(() => {
    fetchAmbulanceNumbers();
    initSpeechRecognition();
    fetchSpeedDialContacts();
    startLocationTracking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // whenever location changes, recompute nearest hospital
  useEffect(() => {
    if (location) {
      fetchNearestHospital();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  const fetchSpeedDialContacts = async () => {
    // hook to backend/localStorage later
  };

  const saveSpeedDialContacts = async (newContacts) => {
    // hook to backend/localStorage later
  };

  const importFromPhoneContacts = async () => {
    if ("contacts" in navigator && "ContactsManager" in window) {
      try {
        const props = ["name", "tel"];
        const opts = { multiple: true };
        const phoneContacts = await navigator.contacts.select(props, opts);
        if (phoneContacts.length > 0) {
          const newContacts = phoneContacts.map((c) => ({
            name: Array.isArray(c.name) ? c.name[0] : c.name || "Unknown",
            tel: Array.isArray(c.tel) ? c.tel : [c.tel],
          }));
          const existingPhones = new Set(contacts.map((c) => c.tel[0]));
          const merged = [
            ...contacts,
            ...newContacts.filter((c) => !existingPhones.has(c.tel[0])),
          ];
          setContacts(merged);
          await saveSpeedDialContacts(merged);
        }
      } catch (err) {
        console.error("Contacts picker error or permission denied", err);
      }
    } else {
      alert("Contacts picker not supported on this device/browser");
    }
  };

  const fetchAmbulanceNumbers = async () => {
    try {
      const res = await fetch(
        "http://127.0.0.1:5000/api/emergency/ambulance-numbers"
      );
      const json = await res.json();
      setAmbulanceNumbers(json.numbers || []);
    } catch (err) {
      console.error("Error fetching ambulance numbers", err);
    }
  };

  const saveAmbulanceNumbers = async (numbers) => {
    try {
      await fetch("http://127.0.0.1:5000/api/emergency/ambulance-numbers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ numbers }),
      });
      await fetchAmbulanceNumbers();
    } catch (err) {
      console.error("Error saving ambulance numbers", err);
    }
  };

  const updateAmbulanceNumber = async (index, number) => {
    const updated = ambulanceNumbers.map((a, i) =>
      i === index ? { label: `Ambulance ${i + 1}`, number: number.trim() } : a
    );
    setAmbulanceNumbers(updated);
    await saveAmbulanceNumbers(updated);
  };

  const addAmbulance = async () => {
    if (!newAmbulanceNumber.trim()) return;
    const updated = [
      ...ambulanceNumbers,
      {
        label: `Ambulance ${ambulanceNumbers.length + 1}`,
        number: newAmbulanceNumber.trim(),
      },
    ];
    setAmbulanceNumbers(updated);
    setNewAmbulanceNumber("");
    await saveAmbulanceNumbers(updated);
  };

  const bookAmbulance = (number) => {
    if (!number) {
      alert("Ambulance number not set");
      return;
    }
    window.location.href = `tel:${number}`;
  };

  const startLocationTracking = () => {
    if (!("geolocation" in navigator)) {
      console.error("Geolocation not supported");
      return;
    }
    navigator.geolocation.watchPosition(
      async (pos) => {
        const entry = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          speed: pos.coords.speed || null,
          timestamp: new Date().toISOString(),
        };
        console.log("New position:", entry.lat, entry.lng);
        setLocation({ lat: entry.lat, lng: entry.lng });

        if (navigator.onLine) {
          try {
            await fetch("http://127.0.0.1:5000/api/emergency/share-location", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...entry }),
            });
          } catch (err) {
            console.error("Failed to send location data", err);
          }
        }
      },
      (error) => {
        console.error("Error getting location", error);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,      // force fresh reading
        timeout: 20000,
      }
    );
  };

  const initSpeechRecognition = () => {
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) return;
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    recogRef.current = new SpeechRecognition();
    recogRef.current.continuous = false;
    recogRef.current.lang = "en-US";

    recogRef.current.onresult = (event) => {
      const text = event.results[0][0].transcript.toLowerCase();
      handleVoiceCommand(text);
    };

    recogRef.current.onerror = () => {};
  };

  const fetchNearestHospital = async () => {
    if (!location) return;
    try {
      const res = await fetch(
        "http://127.0.0.1:5000/api/emergency/nearest-hospital",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lat: location.lat, lng: location.lng }),
        }
      );
      const data = await res.json();
      if (data.hospital) {
        setNearestHospital(data.hospital);
        setNearestDistance(data.distance);
        setShowRoute(true);
        setShowHospitalDialog(true);
      } else {
        setShowRoute(false);
      }
    } catch (err) {
      console.error("Error fetching nearest hospital", err);
    }
  };

  const handleVoiceCommand = async (text) => {
    const ambMatch = text.match(/(?:book|call)\s+ambulance\s*(\d+)/i);
    const numbers = ambulanceNumbersRef.current;
    if (ambMatch) {
      const idx = parseInt(ambMatch[1], 10) - 1;
      if (idx >= 0 && idx < numbers.length && numbers[idx].number) {
        bookAmbulance(numbers[idx].number);
        setAmbulanceCalled(true);
        await fetchNearestHospital();
        return;
      }
      alert(`Ambulance ${ambMatch[1]} not found`);
    }
  };

  const startVoiceRecognition = () => {
    if (recogRef.current) recogRef.current.start();
    else alert("Speech recognition not supported");
  };

  return (
    <div className="emergency-page p-6 max-w-4xl mx-auto">
      <h1 className="text-3xl mb-6 font-bold text-red-700">Emergency Page</h1>

      <section className="emergency-section">
        <h2 className="section-title">Speed Dial Contacts</h2>
        <button className="voice-btn" onClick={startVoiceRecognition}>
          Call by Voice
        </button>
        <button className="import-btn" onClick={importFromPhoneContacts}>
          Import from Phone Contacts
        </button>
        {contacts.length === 0 ? (
          <p>No contacts available.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {contacts.map((c, idx) => (
              <button
                key={idx}
                onClick={() => (window.location.href = `tel:${c.tel[0]}`)}
                className="contact-btn"
              >
                {c.name} - {c.tel[0]}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="ambulance-card emergency-section">
        <h2 className="ambulance-title">🚑 Ambulance Booking</h2>
        <button className="voice-btn" onClick={startVoiceRecognition}>
          Call by Voice
        </button>
        {ambulanceNumbers.map((amb, idx) => (
          <div key={idx} className="ambulance-row">
            <span>{amb.label}:</span>
            {editingIndex === idx ? (
              <>
                <input
                  type="text"
                  value={amb.number}
                  onChange={(e) => updateAmbulanceNumber(idx, e.target.value)}
                  className="ambulance-input-edit"
                />
                <button
                  onClick={() => setEditingIndex(null)}
                  className="save-btn"
                >
                  Save
                </button>
              </>
            ) : (
              <>
                <span className="ambulance-number">{amb.number}</span>
                <button
                  onClick={() => setEditingIndex(idx)}
                  className="edit-btn"
                >
                  ✏️ Edit
                </button>
              </>
            )}
          </div>
        ))}
        {editingIndex === null && (
          <div className="ambulance-add-row">
            <input
              type="text"
              placeholder={`Add Ambulance ${
                ambulanceNumbers.length + 1
              } Number`}
              value={newAmbulanceNumber}
              onChange={(e) => setNewAmbulanceNumber(e.target.value)}
              className="ambulance-input-edit"
            />
            <button
              onClick={addAmbulance}
              className="add-btn"
              disabled={!newAmbulanceNumber.trim()}
            >
              + Add Ambulance
            </button>
          </div>
        )}

        <button className="show-map-btn" onClick={fetchNearestHospital}>
          Find Nearest Hospital
        </button>

        {ambulanceCalled && nearestHospital && (
          <button
            className="show-map-btn"
            onClick={() => setShowRoute(!showRoute)}
          >
            {showRoute
              ? "Hide Path to Nearest Hospital"
              : "Path to Nearest Hospital"}
          </button>
        )}
      </section>

      <section className="emergency-section">
        <h2 className="section-title">Live Location Sharing</h2>
        <p>
          Current Location:{" "}
          {location
            ? `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`
            : "Unavailable"}
        </p>
        <Map center={location} showRoute={showRoute} hospital={nearestHospital} />
      </section>

      {showHospitalDialog && nearestHospital && (
        <div className="dialog-backdrop">
          <div className="dialog-box">
            <h3>Nearest Hospital</h3>
            <p>
              <strong>Name:</strong> {nearestHospital.name}
            </p>
            <p>
              <strong>Address:</strong> {nearestHospital.address_area}
            </p>
            <p>
              <strong>City:</strong> {nearestHospital.city_state}
            </p>
            <p>
              <strong>Type:</strong> {nearestHospital.type}
            </p>
            {nearestDistance && (
              <p>
                <strong>Approx. distance:</strong>{" "}
                {(nearestDistance / 1000).toFixed(2)} km
              </p>
            )}
            <div className="dialog-actions">
              <button onClick={() => setShowHospitalDialog(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------- HEALTH STATS COMPONENT ---------- */
const HealthStats = () => {
  const stats = {
    bloodPressure: "120/80 mmHg",
    heartRate: "72 bpm",
    bloodSugar: "95 mg/dL",
    weight: "70 kg",
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-4">Health Stats</h2>
      <ul className="grid grid-cols-2 gap-4 text-gray-700">
        <li className="p-3 border rounded-md bg-gray-50">
          <strong>BP:</strong> {stats.bloodPressure}
        </li>
        <li className="p-3 border rounded-md bg-gray-50">
          <strong>HR:</strong> {stats.heartRate}
        </li>
        <li className="p-3 border rounded-md bg-gray-50">
          <strong>Sugar:</strong> {stats.bloodSugar}
        </li>
        <li className="p-3 border rounded-md bg-gray-50">
          <strong>Weight:</strong> {stats.weight}
        </li>
      </ul>
    </div>
  );
};

/* ---------- DASHBOARD COMPONENT ---------- */
const Dashboard = () => {
  const cards = [
    {
      title: "Emergency",
      content: <EmergencyButton />,
      gradient: "gradient-red",
    },
    {
      title: "Appointment",
      content: <AppointmentButton />,
      gradient: "gradient-purple",
    },
    {
      title: "Health Stats",
      content: <HealthStats />,
      gradient: "gradient-green",
    },
  ];

  return (
    <div className="content-container">
      <h1 className="app-title fade-in">WELCOME TO CARE-CONNECT</h1>
      {cards.map((card, index) => (
        <div key={index} className={`card ${card.gradient} fade-in`}>
          <h2 className="card-title">{card.title}</h2>
          <div className="card-body">{card.content}</div>
        </div>
      ))}
    </div>
  );
};

/* ---------- MAIN APP COMPONENT ---------- */
function App() {
  const navLinks = [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  return (
    <>
      <Header brand="Care-Connect" links={navLinks} />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/emergency" element={<EmergencyPage />} />
        <Route path="/appointments" element={<Appointments />} />
      </Routes>
      <Footer />
    </>
  );
}

export default App;

/*import React from "react";
import { Routes, Route } from "react-router-dom";
import Header from "./COMPONENTS/Header";
import Footer from "./COMPONENTS/Footer";
import Appointments from "./COMPONENTS/Appointments";
import AppointmentButton from "./COMPONENTS/AppointmentButton";
import EmergencyButton from "./COMPONENTS/EmergencyButton";
import HealthStats from "./COMPONENTS/HealthStats";
import EmergencyPage from "./COMPONENTS/EmergencyPage";
import "./App.css";

function Dashboard() {
  // Cards without ProtectedRoute wrapper
  const cards = [
    {
      title: "Emergency",
      content: <EmergencyButton />,
      gradient: "gradient-red",
    },
    {
      title: "Appointment",
      content: <AppointmentButton />,
      gradient: "gradient-purple",
    },
    {
      title: "Health Stats",
      content: <HealthStats />,
      gradient: "gradient-green",
    },
  ];

  return (
    <div className="content-container">
      <h1 className="app-title fade-in">WELCOME TO CARE-CONNECT</h1>
      {cards.map((card, index) => (
        <div key={index} className={`card ${card.gradient} fade-in`}>
          <h2 className="card-title">{card.title}</h2>
          <div className="card-body">{card.content}</div>
        </div>
      ))}
    </div>
  );
}

function App() {
  const navLinks = [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

return (
    <>
    <Header links={navLinks} />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/emergency" element={<EmergencyPage />} />
        <Route path="/appointments" element={<Appointments />} />
      </Routes>
      <Footer />
    </>
  );
}

export default App; */
