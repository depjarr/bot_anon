const express = require("express");
const bodyParser = require("body-parser");
const TelegramBot = require("node-telegram-bot-api");
require("dotenv").config();

const app = express();
app.use(bodyParser.json());

const token = process.env.BOT_TOKEN;
const bot = new TelegramBot(token, { polling: true });

// Antrian user yang nunggu pasangan
let waitingQueue = [];
// Mapping pasangan { userId: partnerId }
let pairs = {};
// Simpan riwayat chat { userId: [ {from, text, time} ] }
let chatHistory = {};

// Cari pasangan baru
function findPartner(chatId) {
  if (waitingQueue.length > 0) {
    const partnerId = waitingQueue.shift();
    if (partnerId !== chatId) {
      pairs[chatId] = partnerId;
      pairs[partnerId] = chatId;

      bot.sendMessage(chatId, "✅ Kamu terhubung dengan lawan bicara baru! Mulai chat 👤");
      bot.sendMessage(partnerId, "✅ Kamu terhubung dengan lawan bicara baru! Mulai chat 👤");

      // Inisialisasi history
      chatHistory[chatId] = [];
      chatHistory[partnerId] = [];
      return true;
    }
  }
  return false;
}

// Command /start
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;

  // Cek apakah sudah punya pasangan
  if (!findPartner(chatId)) {
    waitingQueue.push(chatId);
    bot.sendMessage(chatId, "⌛ Menunggu lawan bicara...");
  }

  // Hapus bagian kirim link web
  // sebelumnya ada: bot.sendMessage(chatId, `✅ Kamu bisa chat lewat web: ...`);
});

// Command /next (ganti pasangan)
bot.onText(/\/next|\/reset/, (msg) => {
  const chatId = msg.chat.id;

  if (pairs[chatId]) {
    const partnerId = pairs[chatId];
    delete pairs[chatId];
    delete pairs[partnerId];

    bot.sendMessage(partnerId, "⚠️ Lawan bicaramu keluar. Kamu akan dicariin partner baru...");
    if (!findPartner(partnerId)) {
      waitingQueue.push(partnerId);
    }
  }

  if (!findPartner(chatId)) {
    waitingQueue.push(chatId);
    bot.sendMessage(chatId, "🔄 Sedang mencari lawan bicara baru...");
  }
});

// Forward pesan antar pasangan
bot.on("message", (msg) => {
  const chatId = msg.chat.id;

  // Abaikan command
  if (!msg.text || msg.text.startsWith("/")) return;

  if (pairs[chatId]) {
    const partnerId = pairs[chatId];
    const text = msg.text;

    // Simpan history
    chatHistory[chatId].push({ from: "me", text, time: Date.now() });
    chatHistory[partnerId].push({ from: "partner", text, time: Date.now() });

    bot.sendMessage(partnerId, `👤 Anonim: ${text}`);
  }
});

// Endpoint kirim pesan dari web
app.post("/send", (req, res) => {
  const { message, chatId } = req.body;

  if (pairs[chatId]) {
    const partnerId = pairs[chatId];

    chatHistory[chatId].push({ from: "me", text: message, time: Date.now() });
    chatHistory[partnerId].push({ from: "partner", text: message, time: Date.now() });

    bot.sendMessage(partnerId, `📩 Pesan dari Web:\n${message}`);
    res.json({ success: true });
  } else {
    res.json({ success: false, error: "User belum punya pasangan aktif." });
  }
});

// Endpoint ambil riwayat chat
app.get("/history/:chatId", (req, res) => {
  const { chatId } = req.params;
  res.json(chatHistory[chatId] || []);
});

// Jalankan server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server jalan di port ${PORT}`));
