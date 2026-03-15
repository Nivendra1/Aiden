const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const express = require('express');
const cors = require('cors');
const { GoogleGenAI } = require('@google/genai');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

console.log('API KEY loaded:', process.env.GEMINI_API_KEY ? 'YES' : 'NO');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

function detectMode(message) {
  const msg = message.toLowerCase();
  if (/saw|read|heard|news|they built|how does|what technology|wonder|china|india|nasa|discovered|invented|autonomous|developed|announced/.test(msg)) return 'explore';
  if (/teach|explain|what is|how do i learn|student|understand|beginner|help me learn|tutorial|i am new/.test(msg)) return 'learn';
  if (/analyse|analyze|research|professional|technical specs|architecture|defense|military|industrial|enterprise/.test(msg)) return 'research';
  return 'build';
}

async function callGemini(systemPrompt, userMessage) {
  const response = await ai.models.generateContent({
    model: 'gemini-1.5-flash',
    contents: userMessage,
    config: { systemInstruction: systemPrompt }
  });
  return response.text;
}

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'AIDEN is online' });
});

app.post('/api/aiden/chat', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Message required' });
    const mode = detectMode(message);
    let response, spec = null;
    if (mode === 'build') {
      const sp = `You are AIDEN, an expert IoT engineering AI. Generate a complete IoT system as JSON only. No markdown. Just valid JSON: {"title":"","description":"","platform":"ESP32","sensors":[{"id":"s1","name":"","model":"","pin":"GPIO4","unit":"","min":0,"max":100,"dangerThreshold":80,"safeThreshold":60,"icon":"📡","color":"#00d4ff"}],"actuators":[{"id":"a1","name":"","model":"","pin":"GPIO5","icon":"💡","activeWhen":""}],"logic":"","thresholds":{"primarySensorId":"s1","triggerAbove":75,"triggerBelow":25}}`;
      const raw = await callGemini(sp, message);
      const clean = raw.replace(/```json|```/g, '').trim();
      spec = JSON.parse(clean);
      response = `Building your ${spec.title} now. I selected ${spec.sensors.length} sensor(s) and ${spec.actuators.length} actuator(s). ${spec.description}`;
    } else if (mode === 'explore') {
      const sp = `You are AIDEN, a brilliant technology researcher. The user saw something interesting. Explain the IoT and sensor technology involved enthusiastically. End by asking if they want a simplified simulation.`;
      response = await callGemini(sp, message);
    } else if (mode === 'learn') {
      const sp = `You are AIDEN, a patient teacher. Explain concepts clearly for beginners using simple analogies. Suggest a hands-on project to build.`;
      response = await callGemini(sp, message);
    } else {
      const sp = `You are AIDEN, a senior systems architect. Provide deep technical analysis covering architecture, protocols, power, and deployment challenges.`;
      response = await callGemini(sp, message);
    }
    res.json({ mode, response, spec });
  } catch (error) {
    console.error('AIDEN error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`AIDEN backend running on port ${PORT}`);
});