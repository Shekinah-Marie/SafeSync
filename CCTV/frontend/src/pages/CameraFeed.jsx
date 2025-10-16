import React, { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";

const CameraFeed = () => {
  const { id } = useParams();
  const [device, setDevice] = useState(null);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState([]);
  const [serverError, setServerError] = useState(null);
  const videoRef = useRef(null);

  // ✅ Corrected URLs
  const API_URL = "http://localhost:5000/devices";
  const LOGS_URL = "http://localhost/cctv_system/backend/get_face_logs.php";
  const CAPTURE_URL = "http://localhost/cctv_system/backend/save_capture.php";

  // Helper: retry fetch with exponential backoff
  const fetchWithRetry = async (url, retries = 3, delay = 1500) => {
    for (let i = 0; i < retries; i++) {
      try {
        const res = await fetch(url, { credentials: "include" });
        if (!res.ok) throw new Error("Bad response");
        return await res.json();
      } catch (err) {
        if (i === retries - 1) throw err;
        await new Promise((r) => setTimeout(r, delay * (i + 1)));
      }
    }
  };

  // Fetch device info from Flask
  useEffect(() => {
    const fetchDevice = async () => {
      try {
        const devices = await fetchWithRetry(API_URL, 5);
        const found = devices.find((d) => d.id === parseInt(id));
        if (!found) throw new Error("Device not found");
        setDevice(found);
        setServerError(null);
      } catch (err) {
        console.error("❌ Failed to fetch device:", err);
        setServerError("Flask server is offline or unreachable.");
      } finally {
        setLoading(false);
      }
    };
    fetchDevice();
  }, [id]);

  // Fetch face logs periodically from PHP
  useEffect(() => {
    const fetchLogs = async () => {
      if (!device) return;
      try {
        const data = await fetchWithRetry(`${LOGS_URL}?limit=10`, 3);
        setLogs(data);
        setServerError(null);
      } catch (err) {
        console.error("❌ Failed to fetch logs:", err);
        setServerError("PHP server may be offline or blocked by CORS.");
      }
    };

    fetchLogs();
    const interval = setInterval(fetchLogs, 4000);
    return () => clearInterval(interval);
  }, [device]);

  if (loading)
    return <div style={{ padding: "40px", textAlign: "center" }}>Loading...</div>;

  if (!device)
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <h3>Device not found.</h3>
        <Link
          to="/home"
          style={{
            color: "#5c7c47",
            textDecoration: "none",
            fontWeight: "500",
          }}
        >
          ← Back to Home
        </Link>
      </div>
    );

  const cameraFeedUrl = `http://localhost:5000/video_feed/${device.id}`;

  // === Camera Controls ===
  const handleStart = () => setIsCameraOn(true);
  const handleStop = () => setIsCameraOn(false);

  // ✅ Fixed Capture path
  const handleCapture = async () => {
    try {
      const img = videoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const dataUrl = canvas.toDataURL("image/jpeg");

      await fetch(`${CAPTURE_URL}?device_id=${device.id}`, {
        method: "POST",
        body: JSON.stringify({ image: dataUrl }),
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });

      alert("📸 Snapshot saved on server!");
    } catch (err) {
      console.error("Capture failed:", err);
      alert("❌ Failed to capture snapshot");
    }
  };

  const handleRestart = () => alert("🔄 Camera restarting...");
  const handleMove = (direction) => console.log(`Camera moved ${direction}`);

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif", color: "#2f2f2f" }}>
      {/* Header */}
      <header
        style={{
          background: "linear-gradient(to bottom, #e8eae5, #f5f5f5)",
          padding: "30px 5vw 20px 5vw",
          borderBottom: "2px solid #ddd",
        }}
      >
        <h1
          style={{
            fontSize: "2rem",
            fontWeight: "700",
            color: "#2c2c2c",
            marginBottom: "6px",
          }}
        >
          🎥 {device.name}
        </h1>
        <p style={{ fontSize: "1rem", color: "#555", marginBottom: "15px" }}>
          Location: {device.location} — Real-time face detection and recognition feed.
        </p>
        <Link
          to="/home"
          style={{
            backgroundColor: "#5c7c47",
            color: "#fff",
            padding: "8px 14px",
            borderRadius: "6px",
            textDecoration: "none",
            fontWeight: "500",
            display: "inline-block",
          }}
          onMouseOver={(e) => (e.target.style.backgroundColor = "#4f6c3d")}
          onMouseOut={(e) => (e.target.style.backgroundColor = "#5c7c47")}
        >
          ← Back to Dashboard
        </Link>
      </header>

      {/* Main */}
      <main style={{ padding: "25px 5vw" }}>
        <section
          style={{
            backgroundColor: "#f5f6f5",
            borderRadius: "16px",
            boxShadow: "0 4px 10px rgba(0,0,0,0.05)",
            padding: "25px",
            textAlign: "center",
          }}
        >
          {/* Camera Stream */}
          <div
            style={{
              backgroundColor: "#eaeaea",
              borderRadius: "12px",
              padding: "15px",
              boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
              textAlign: "center",
              margin: "0 auto 20px auto",
            }}
          >
            {isCameraOn ? (
              <img
                ref={videoRef}
                src={cameraFeedUrl}
                alt="Camera Stream"
                style={{
                  width: "100%",
                  maxWidth: "500px",
                  borderRadius: "12px",
                  border: "3px solid #5c7c47",
                }}
                onError={(e) => {
                  e.target.src = "";
                  e.target.alt = "Unable to load camera feed.";
                }}
              />
            ) : (
              <div
                style={{
                  width: "100%",
                  maxWidth: "500px",
                  height: "300px",
                  borderRadius: "12px",
                  border: "3px solid #5c7c47",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "#efefef",
                  color: "#555",
                  fontSize: "18px",
                  fontWeight: "500",
                  margin: "0 auto",
                }}
              >
                🚫 Camera is turned off
              </div>
            )}
          </div>

          {/* Connection Status */}
          {serverError && (
            <div
              style={{
                background: "#ffeded",
                color: "#b00000",
                borderRadius: "8px",
                padding: "10px",
                marginBottom: "15px",
                fontWeight: "500",
              }}
            >
              ⚠️ {serverError}
            </div>
          )}

          {/* PTZ Controller */}
          <div
            style={{
              marginTop: "20px",
              display: "flex",
              justifyContent: "center",
              gap: "15px",
              flexWrap: "wrap",
            }}
          >
            <button onClick={() => handleMove("up")} style={controlButtonStyle("#777")}>⬆ Up</button>
            <button onClick={() => handleMove("down")} style={controlButtonStyle("#777")}>⬇ Down</button>
            <button onClick={() => handleMove("left")} style={controlButtonStyle("#777")}>⬅ Left</button>
            <button onClick={() => handleMove("right")} style={controlButtonStyle("#777")}>➡ Right</button>
          </div>

          {/* Control Buttons */}
          <div
            style={{
              marginTop: "25px",
              display: "flex",
              justifyContent: "center",
              flexWrap: "wrap",
              gap: "15px",
            }}
          >
            <button style={controlButtonStyle("#4CAF50")} onClick={handleStart}>▶ Start</button>
            <button style={controlButtonStyle("#f44336")} onClick={handleStop}>⏹ Stop</button>
            <button style={controlButtonStyle("#2196F3")} onClick={handleCapture}>📸 Capture</button>
            <button style={controlButtonStyle("#ff9800")} onClick={handleRestart}>🔄 Restart</button>
          </div>

          {/* Face Logs */}
          <div
            style={{
              marginTop: "30px",
              textAlign: "left",
              maxWidth: "500px",
              margin: "30px auto 0 auto",
            }}
          >
            <h4>📝 Recent Face Logs</h4>
            {logs.length === 0 ? (
              <p>No recent logs.</p>
            ) : (
              <ul>
                {logs.map((log, i) => (
                  <li key={i}>
                    <strong>{log.name}</strong> — {log.confidence}% at {log.time}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

const controlButtonStyle = (color) => ({
  backgroundColor: color,
  color: "#fff",
  border: "none",
  padding: "10px 18px",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "500",
  fontSize: "0.95rem",
  transition: "background 0.3s",
});

export default CameraFeed;
