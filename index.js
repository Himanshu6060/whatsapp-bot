// ========== 1. LIBRARY LOAD KARO ==========
console.log("Bot Start Ho Raha Hai...");
require('dotenv').config();
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// ========== 2. GEMINI SETUP ==========
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

// ✅ NAYA - TUMHARA WHATSAPP NUMBER - Render me Env me daalna hai
// Jaise: 919876543210 - 91 + 10 digit, bina + aur bina space ke
const PHONE_NUMBER = process.env.PHONE_NUMBER || ""; 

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

// ========== 4. QR + PAIRING CODE ==========
let lastQR = null;
let pairingCode = null;
let botStatus = "Bot Start Ho Raha Hai...";

client.on('qr', async (qr) => {
  console.log('QR Code Aa Gaya!');
  qrcode.generate(qr, { small: true });
  lastQR = qr;

  // ✅ NAYA - Agar Number diya hai to Pairing Code banao
  if (PHONE_NUMBER) {
    try {
      // Thoda wait karke code mango
      setTimeout(async () => {
        try {
          const code = await client.requestPairingCode(PHONE_NUMBER);
          pairingCode = code;
          botStatus = "Pairing Code Aa Gaya Hai - /pair kholo";
          console.log('✅ PAIRING CODE:', code);
        } catch (e) {
          console.log('Pairing Code Error:', e.message);
        }
      }, 2000);
    } catch (e) {
      console.log(e.message);
    }
  } else {
    botStatus = "QR Aa Gaya Hai - Scan Karo";
  }
});

client.on('loading_screen', (percent, message) => {
  console.log('Loading:', percent, message);
  botStatus = `Loading: ${percent}% - ${message}`;
});

client.on('authenticated', () => {
  console.log('✅ Login Ho Gaya!');
  lastQR = null;
  pairingCode = null;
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
  pairingCode = null;
});

client.on('ready', () => {
  console.log('✅ Bot Ready Hai! Ab Message Ka Wait Kar Raha Hu...');
  botStatus = "Bot Ready Hai ✅ - Message Ka Wait Kar Raha Hu";
  lastQR = null;
  pairingCode = null;
});

// ========== 5. MESSAGE ==========
client.on('message', async (msg) => {
  try {
    if (msg.fromMe) return;
    if (msg.from.includes('@g.us')) return;
    if (!msg.body || msg.body.trim() === "") return;
    if (msg.hasMedia) return;

    const text = msg.body.toLowerCase().trim();
    console.log(`📩 Dost: ${msg.body}`);

    if (text === '1' || text.includes('price') || text.includes('rate') || text.includes('kitne ka') || text.includes('cost')) {
      return msg.reply(`💰 Price Details:\n\nBlog Website - ₹999/-\nPortfolio Website - ₹1499/-\nFull Business Website - ₹2999/-\n\nOrder karne ke liye "3" likho.`);
    }
    if (text === '2' || text.includes('blog') || text.includes('post') || text.includes('article')) {
      return msg.reply(`📝 Latest Blogs:\n\n1. MERN Kya Hai? - https://tumhariwebsite.com/blog/mern-kya-hai\n2. GenAI Kya Hai? - https://tumhariwebsite.com/blog/genai-kya-hai\n\nAur padhna hai to seedha puch lo.`);
    }
    if (text === '3' || text.includes('baat') || text.includes('call') || text.includes('human')) {
      return msg.reply(`Okay maine Himanshu ko bata diya hai. Wo thodi der me tumhe khud reply karega. 🙏\n\nTab tak tum mujhse kuch bhi puch sakte ho.`);
    }
    if (['hi', 'hello', 'hey', 'hii', 'hlo', 'namaste', 'hola', 'yo', 'good morning', 'good evening'].includes(text) || text.startsWith('hi ') || text.startsWith('hello ')) {
      return msg.reply(`Hello 👋 Main Himanshu ka Auto-Reply Bot hu.\n\nKya help chaye?\n1️⃣ - koi important message hai\n2️⃣ - ya kuch or baat hai\n3️⃣ - Himanshu se Baat Karni Hai \n\nBas 1, 2 ya 3 likh ke bhejo, ya apna sawal seedha likh do. 😎`);
    }

    console.log('🤖 AI se jawab le raha hu...');
    const prompt = `Tum Himanshu ke Personal WhatsApp ke Assistant ho. User ne pucha: "${msg.body}". Chhota, friendly, Hindi-English mix me jawab do, 2-3 line me. Agar price pucha to bolo "Price ke liye 1 likho". Agar blog pucha to bolo "Blog ke liye 2 likho". Agar baat karne ko bola to bolo "Baat ke liye 3 likho".`;
    const result = await model.generateContent(prompt);
    return msg.reply(result.response.text());
  } catch (err) {
    console.log("Error:", err.message);
    msg.reply("Sorry, abhi thoda busy hu. Thodi der me reply karta hu. 🙏");
  }
});

client.initialize();

// ========== 6. SERVER + PAIRING CODE PAGE ==========
const http = require('http');
const PORT = process.env.PORT || 10000;
http.createServer((req, res) => {
  // ✅ NAYA - /pair kholne pe 8 digit Code dikhega
  if (req.url === '/pair' || req.url === '/qr') {
    if (!pairingCode && !lastQR) {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      return res.end(`<h2>Code Ban Raha Hai...</h2><p><b>Status:</b> ${botStatus}</p><p>Page khud 10 sec me Refresh hoga...</p><script>setTimeout(()=>location.reload(), 10000)</script>`);
    }
    if (pairingCode) {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      return res.end(`<h1 style="font-size:50px;letter-spacing:10px;">${pairingCode}</h1><p><b>Number:</b> ${PHONE_NUMBER}</p><p>Ye Code WhatsApp me dalo. Page 10 sec me Refresh hoga.</p><script>setTimeout(()=>location.reload(), 15000)</script>`);
    }
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(lastQR)}`;
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(`<h2>WhatsApp QR Scan Karo</h2><img src="${qrUrl}" style="width:300px;height:300px;" /><script>setTimeout(()=>location.reload(), 10000)</script>`);
  }
  if (req.url === '/status') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(`<h2>Bot Status: ${botStatus}</h2><p>Pairing Code: ${pairingCode || 'Nahi Aaya'}</p>`);
  }
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Bot Chal Raha Hai! ✅');
}).listen(PORT, () => {
  console.log(`Server Port ${PORT} pe chal raha hai`);
});