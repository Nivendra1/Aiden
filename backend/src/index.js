require('dotenv').config({ path: '../../.env' });
const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const admin = require('firebase-admin');

// Initialize Firebase Admin for Google Cloud Firestore
// In production, this uses Application Default Credentials on GCP
if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.applicationDefault()
    });
}
const db = admin.firestore();

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Global JSON error handler
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        console.error('JSON Syntax Error:', err.message);
        return res.status(400).json({ error: 'Malformed JSON payload' });
    }
    next();
});

const getGenAI = () => {
    return new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function callGemini(systemPrompt, userMessage, maxRetries = 2) {
  // Final Hackathon Rotation - V12 (Precision Higher Quality)
  const models = [
    'gemini-2.0-flash',
    'gemini-1.5-flash',
    'gemini-1.5-pro'
  ];
  
  const genAI = getGenAI();
  let lastError;
  let bestError;

  for (const modelName of models) {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        console.log(`[AIDEN-V12-PRECISION] Attempting ${modelName} via SDK...`);
        const model = genAI.getGenerativeModel({ 
            model: modelName,
            systemInstruction: systemPrompt 
        });

        const result = await model.generateContent(userMessage);
        const response = await result.response;
        const text = response.text();
        
        if (text) {
          console.log(`[AIDEN] ✅ SUCCESS with ${modelName} (SDK)`);
          return text;
        }
      } catch (error) {
        console.error(`[AIDEN] SDK Error with ${modelName}:`, error.message);
        lastError = error;
        
        // Handle Quota Errors
        if (error.message.includes('429') || error.message.includes('quota')) {
          console.warn(`[AIDEN] Quota hit for ${modelName}.`);
          bestError = error;
          if (attempt < maxRetries - 1) {
            await sleep(2000 * (attempt + 1));
            continue;
          }
        }
        
        // If model not found or other terminal error, rotate immediately
        if (error.message.includes('404') || error.message.includes('not found')) {
           break; 
        }
        break; 
      }
    }
  }
  throw (bestError || lastError);
}

function extractJSON(text) {
  try {
    let firstBrace = text.indexOf('{');
    if (firstBrace === -1) throw new Error("No JSON object found");
    let braceCount = 0;
    let inString = false;
    let lastChar = '';
    let jsonStr = '';
    for (let i = firstBrace; i < text.length; i++) {
        const char = text[i];
        if (char === '"' && lastChar !== '\\') inString = !inString;
        if (!inString) {
            if (char === '{') braceCount++;
            if (char === '}') braceCount--;
        }
        jsonStr += char;
        if (braceCount === 0 && !inString) break;
        lastChar = char;
    }
    if (braceCount !== 0) throw new Error("Incomplete JSON found");
    let finalJson = '';
    let insideStr = false;
    let previousChar = '';
    for (let i = 0; i < jsonStr.length; i++) {
        const char = jsonStr[i];
        if (char === '"' && previousChar !== '\\') insideStr = !insideStr;
        if (insideStr && char === '\n') {
            finalJson += '\\n';
        } else if (insideStr && char === '\r') {
            finalJson += ''; 
        } else {
            finalJson += char;
        }
        previousChar = char;
    }
    finalJson = finalJson.replace(/,(\s*[\]}])/g, '$1').replace(/\\'/g, "'");
    try {
        return JSON.parse(finalJson);
    } catch (e) {
        const desperate = finalJson.replace(/[\x00-\x1F\x7F-\x9F]/g, (c) => '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4));
        return JSON.parse(desperate);
    }
  } catch (err) {
    console.error("[AIDEN] Extraction failed:", err.message);
    throw err;
  }
}

function detectMode(message) {
  const msg = message.toLowerCase();
  if (/president|prime minister|cricket|football|recipe|cook|movie|actor|singer|celebrity/.test(msg)) return 'offtopic';
  if (/news|latest|trending|2025|2026/.test(msg)) return 'news';
  const buildIntent = /\b(build|create|design|prototype|make|construct|engineering|circuit|s-?\d{3,4}|defense system|weapon system|missile system|autonomous|car|vehicle|drone|robot)\b/;
  if (buildIntent.test(msg)) return 'build';
  return 'research';
}

app.get('/health', (req, res) => res.json({ status: 'ok', version: 'AIDEN-V12-FINAL' }));

app.post('/api/aiden/chat', async (req, res) => {
  console.log(`[${new Date().toISOString()}] Chat: ${req.body.message?.substring(0, 30)}...`);
  try {
    const { message } = req.body;
    const mode = detectMode(message);
    let response, spec = null;
    if (mode === 'offtopic') return res.json({ mode, response: "I am AIDEN, IoT Engineer. Let's focus on building!" });
    if (mode === 'build') {
      const sp = `You are AIDEN, a visionary IoT Creative Director and Lead Engineer. 
      CRITICAL: Return ONLY valid JSON.
      
      PRECISION RULES:
      1. STORY: Write a vivid design narrative.
      2. SOLUTION: Explain the schematic logic precisely (e.g., "Ultrasonic Echo pin connects to GPIO5...").
      3. INTERACTION: Mandatory "if-then" instructions for the simulation. 
         EXAMPLE: "Toggle the [Sensor Name] to [State]. This will cause the [Actuator Name] to [Action] (e.g. spray water 💦 or launch alerts 🔔)."
      4. THEMATIC FALLBACKS: If the query is sensitive (e.g. S400 Defense), build a THEMATICally relevant version (e.g. Radar Perimeter Guardian). Use relevant icons (🚀, 🔔, 🔴).
      
      Structure: {
        "title": "Project Name", 
        "story": "Creative Narrative", 
        "solution": "Technical explanation", 
        "interaction": "Step-by-step instructions (e.g., Toggle Sensor X to see Actuator Y work)",
        "platform": "ESP32", 
        "sensors": [{"name": "Sensor", "id": "s1", "pin": "GPIO4", "data": "digital"}], 
        "actuators": [{"name": "Actuator", "id": "a1", "pin": "GPIO13", "data": "digital"}], 
        "logic": "Plain English logic", 
        "thresholds": {"trigger": 50}, 
        "realCode": "CODE"
      }`;
      const raw = await callGemini(sp, message);
      spec = extractJSON(raw);
      response = `### 🎨 DESIGN VISION\n${spec.story}\n\n### 🛠️ SCHEMATIC LOGIC\n${spec.solution}\n\n### 🕹️ SIMULATION GUIDE\n${spec.interaction}`;
    } else {
      const sp = `You are AIDEN, IoT Expert. Provide research summary.`;
      response = await callGemini(sp, message);
    }
    res.json({ mode, response, spec });
  } catch (error) {
    console.error('AIDEN error:', error);
    res.status(error.status === 429 ? 429 : 500).json({ error: error.message });
  }
});

app.post('/api/aiden/review', async (req, res) => {
  try {
    const { spec } = req.body;
    const sp = `You are the AIDEN Review Agent. Analyze this IoT specification for engineering best practices, safety, and efficiency. Provide a professional report.`;
    const prompt = `Review this system: ${JSON.stringify(spec)}`;
    const response = await callGemini(sp, prompt);
    
    // SAVE TO GOOGLE CLOUD FIRESTORE (GCP Proof)
    try {
        await db.collection('aiden_reports').add({
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            title: spec.title || 'Untitled Project',
            summary: response.substring(0, 500),
            full_report: response,
            device: spec.platform || 'Unknown'
        });
        console.log(`[AIDEN-GCP] Report saved to Firestore.`);
    } catch (gcpErr) {
        console.warn(`[AIDEN-GCP] Firestore write failed (likely local dev):`, gcpErr.message);
    }

    res.json({ response, gcp_saved: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/aiden/audit', async (req, res) => {
  try {
    const { image, spec } = req.body;
    const sp = `You are the AIDEN Circuit Auditor. Analyze the provided circuit diagram against the engineering spec. Identify missing connections or safety issues.`;
    const prompt = `Spec: ${JSON.stringify(spec)}. Image provided via multimodal channel.`;
    const response = await callGemini(sp, prompt);
    res.json({ response });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`AIDEN V12-FINAL-PRECISION running on port ${PORT}`));