import { useState, useEffect } from "react";
import "./App.css";

function App() {
  const [chatId, setChatId] = useState(""); // otomatis dari token
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [messages, setMessages] = useState([]);

  // Ambil token dari URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("token");

    if (token) {
      fetch(`http://localhost:3000/resolve/${token}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            setChatId(data.chatId);
          } else {
            setStatus("⚠ Token tidak valid");
          }
        })
        .catch((err) => setStatus("⚠ Error: " + err.message));
    }
  }, []);

  // Ambil riwayat chat
  const fetchHistory = async () => {
    if (!chatId) return;
    try {
      const res = await fetch(`http://localhost:3000/history/${chatId}`);
      const data = await res.json();
      setMessages(data);
    } catch (err) {
      console.error("Error ambil history:", err);
    }
  };

  // Polling tiap 2 detik untuk update chat
  useEffect(() => {
    const interval = setInterval(fetchHistory, 2000);
    return () => clearInterval(interval);
  }, [chatId]);

  // Kirim pesan
  const handleSend = async () => {
    if (!message.trim() || !chatId) {
      setStatus("⚠ Isi pesan dulu!");
      return;
    }

    try {
      const res = await fetch("http://localhost:3000/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, chatId }),
      });

      const data = await res.json();
      if (data.success) {
        setMessage("");
        setStatus("✅ Terkirim!");
        fetchHistory();
      } else {
        setStatus("⚠ " + data.error);
      }
    } catch (err) {
      setStatus("⚠ Error: " + err.message);
    }
  };

  return (
    <div className="container">
      <div className="chat-card">
        <h2>💬 Anonim Chat</h2>

        {/* Jika chatId sudah otomatis dari token, input chatId bisa dihapus */}
        {false && (
          <input
            type="text"
            placeholder="Masukkan chatId kamu"
            value={chatId}
            onChange={(e) => setChatId(e.target.value)}
            className="chatid-input"
          />
        )}

        <div className="chat-box">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`bubble ${msg.from === "me" ? "me" : "partner"}`}
            >
              {msg.text}
            </div>
          ))}
        </div>

        <div className="input-row">
          <textarea
            rows="2"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tulis pesan..."
          />
          <button onClick={handleSend}>🚀</button>
        </div>

        {status && <p className="status">{status}</p>}
      </div>
    </div>
  );
}

export default App;
