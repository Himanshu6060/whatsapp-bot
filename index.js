// ========== 1. LIBRARY LOAD KARO ==========
console.log("Bot Start Ho Raha Hai...");
require('dotenv').config();
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// ========== 2. GEMINI SETUP ==========
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

// ========== 3. WHATSAPP CLIENT SETUP ==========
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--disable-gpu'
    ],
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome-stable',
  }
});

// ========== 4. QR CODE + STATUS ==========
let lastQR = null;
let botStatus = "Bot Start Ho Raha Hai..."; // ✅ NAYA - Status batayega kaha atka hai

client.on('qr', (qr) => {
  console.log('QR Code Aa Gaya, Scan Karo!');
  qrcode.generate(qr, { small: true });
  lastQR = qr;
  botStatus = "QR Aa Gaya Hai - Scan Karo";
});

client.on('loading_screen', (percent, message) => {
  console.log('Loading:', percent, message);
  botStatus = `Loading: ${percent}% - ${message}`;
});

client.on('authenticated', () => {
  console.log('✅ Login Ho Gaya!');
  lastQR = null;
  botStatus = "Login Ho Gaya Hai ✅";
});

client.on('auth_failure', (msg) => {
  console.log('❌ Login Fail:', msg);
  botStatus = "Login Fail: " + msg;
});

client.on('disconnected', (reason) => {
  console.log('❌ Disconnected:', reason);
  botStatus = "Disconnected: " + reason;
  lastQR = null;
});

// ========== 5. BOT READY ==========
client.on('ready', () => {
  console.log('✅ Bot Ready Hai! Ab Message Ka Wait Kar Raha Hu...');
  botStatus = "Bot Ready Hai ✅ - Message Ka Wait Kar Raha Hu";
  lastQR = null;
});

// ========== 6. MESSAGE AANE PE KYA KARNA HAI ==========
client.on('message', async (msg) => {
  try {
    if (msg.fromMe) return;
    if (msg.from.includes('@g.us')) return;
    if (!msg.body || msg.body.trim() === "") return;
    if (msg.hasMedia) return;

    const text = msg.body.toLowerCase().trim();
    const senderName = "Dost";
    console.log(`📩 ${senderName}: ${msg.body}`);

    if (text === '1' || text === '1️⃣' || text.includes('price') || text.includes('rate') || text.includes('kitne ka') || text.includes('cost')) {
      return msg.reply(
        `💰 Price Details:\n\n` +
        `Blog Website - ₹999/-\n` +
        `Portfolio Website - ₹1499/-\n` +
        `Full Business Website - ₹2999/-\n\n` +
        `Order karne ke liye "3" likho.`
      );
    }

    if (text === '2' || text === '2️⃣' || text.includes('blog') || text.includes('post') || text.includes('article')) {
      return msg.reply(
        `📝 Latest Blogs:\n\n` +
        `1. MERN Kya Hai? - https://tumhariwebsite.com/blog/mern-kya-hai\n` +
        `2. GenAI Kya Hai? - https://tumhariwebsite.com/blog/genai-kya-hai\n\n` +
        `Aur padhna hai to seedha puch lo, jaise "MERN kya hai?"`
      );
    }

    if (text === '3' || text === '3️⃣' || text.includes('baat') || text.includes('call') || text.includes('bhaiya se') || text.includes('human')) {
      return msg.reply(
        `Okay  maine Himanshu ko bata diya hai. Wo thodi der me tumhe khud reply karega. 🙏\n\n` +
        `Tab tak tum mujhse kuch bhi puch sakte ho.`
      );
    }

    if (['hi', 'hello', 'hey', 'hii', 'hlo', 'namaste', 'hola', 'yo', 'good morning', 'good evening'].includes(text) || text.startsWith('hi ') || text.startsWith('hello ')) {
      return msg.reply(
        `Hello 👋 Main Himanshu ka Auto-Reply Bot hu.\n\n` +
        `Kya help chaye?\n` +
        `1️⃣ - koi important message hai\n` +
        `2️⃣ - ya kuch or baat hai\n` +
        `3️⃣ - Himanshu se Baat Karni Hai \n\n` +
        `Bas 1, 2 ya 3 likh ke bhejo, ya apna sawal seedha likh do, main jawab de dunga. Tention mat lo, main Himanshu hi hu. 😎`
      );
    }

    console.log('🤖 AI se jawab le raha hu...');
    const prompt = `Tum Himanshu ke Personal WhatsApp ke Assistant ho.
    User ka naam ${senderName} hai.
    User ne pucha: "${msg.body}"
    Rules:
        - Chhota, friendly, Hindi-English mix me jawab do, 2-3 line me.
        - Agar user ne price pucha to price mat batao, bolo "Price ke liye 1 likho".
        - Agar user ne blog pucha to bolo "Blog ke liye 2 likho".
        - Agar user ne baat karne ko bola to bolo "Baat ke liye 3 likho".
        - Baaki har sawal ka jawab khud se do.`;
    const result = await model.generateContent(prompt);
    const aiReply = result.response.text();
    console.log(`🤖 AI Reply: ${aiReply}`);
    return msg.reply(aiReply);

  } catch (err) {
    console.log("Error:", err.message);
    msg.reply("Sorry, abhi thoda busy hu. Thodi der me reply karta hu. 🙏");
  }
});

// ========== 7. BOT CHALAO ==========
client.initialize();

// ========== 8. AUTO QR SERVER - ISKO MAT HATANA ==========
const http = require('http');
const PORT = process.env.PORT || 10000;
http.createServer((req, res) => {
  // ✅ AUTO QR - 10 Sec me khud Refresh hoga
  if (req.url === '/qr') {
    if (!lastQR) {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      return res.end(`
        <h2>QR Ban Raha Hai...</h2>
        <p><b>Status:</b> ${botStatus}</p>
        <p>Page khud 10 sec me Refresh hoga, Refresh mat dabao...</p>
        <script>setTimeout(()=>location.reload(), 10000)</script>
      `);
    }
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(lastQR)}`;
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(`
      <h2>WhatsApp QR Scan Karo</h2>
      <img src="${qrUrl}" style="width:300px;height:300px;" />
      <p><b>Status:</b> ${botStatus}</p>
      <p>QR har 10 sec me Auto-Refresh hoga</p>
      <script>setTimeout(()=>location.reload(), 10000)</script>
    `);
  }

  // ✅ NAYA - /status khol ke dekho Bot kaha atka hai
  if (req.url === '/status') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(`<h2>Bot Status: ${botStatus}</h2><p>QR Hai? ${lastQR ? 'HAAN ✅' : 'NAHI ❌'}</p>`);
  }

  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Bot Chal Raha Hai! ✅');
}).listen(PORT, () => {
  console.log(`Server Port ${PORT} pe chal raha hai`);
});