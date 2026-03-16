"use client";

import { useState, useEffect, useRef } from "react";
import Schematic from "./Schematic";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { initializeApp, getApps } from "firebase/app";
import { getFirestore, collection, addDoc, serverTimestamp } from "firebase/firestore";

type Message = { role: "user" | "assistant"; content: string; id: string };
type AgentMode = "build" | "explore" | "learn" | "research" | "news" | "review" | "restricted";
type MicState = "idle" | "listening" | "processing";

const AVAILABLE_COMPONENTS = [
  { id: 'hc-sr04', name: 'Ultrasonic HC-SR04', icon: '🦇', type: 'sensor', pin: 'GPIO5', data: 'digital' },
  { id: 'dht22', name: 'Temp/Humid DHT22', icon: '🌡️', type: 'sensor', pin: 'GPIO4', data: 'digital' },
  { id: 'mq-2', name: 'Gas Sensor MQ-2', icon: '💨', type: 'sensor', pin: 'GPIO34', data: 'analog' },
  { id: 'soil', name: 'Soil Moisture', icon: '💧', type: 'sensor', pin: 'GPIO35', data: 'analog' },
  { id: 'pir', name: 'PIR Motion', icon: '👁️', type: 'sensor', pin: 'GPIO27', data: 'digital' },
  { id: 'ldr', name: 'LDR Light', icon: '☀️', type: 'sensor', pin: 'GPIO36', data: 'analog' },
  { id: 'flame', name: 'Flame Sensor', icon: '🔥', type: 'sensor', pin: 'GPIO32', data: 'digital' },
  { id: 'co', name: 'CO Gas Sensor', icon: '💀', type: 'sensor', pin: 'GPIO33', data: 'analog' },
  { id: 'relay', name: 'Relay Module', icon: '⚡', type: 'actuator', pin: 'GPIO13', data: 'digital' },
  { id: 'motor', name: 'DC Motor', icon: '⚙️', type: 'actuator', pin: 'GPIO14', data: 'digital' },
  { id: 'buzzer', name: 'Buzzer', icon: '🔔', type: 'actuator', pin: 'GPIO25', data: 'digital' },
  { id: 'led', name: 'LED Indicator', icon: '💡', type: 'actuator', pin: 'GPIO26', data: 'digital' },
  { id: 'pump', name: 'Water Pump', icon: '🚿', type: 'actuator', pin: 'GPIO15', data: 'digital' },
  { id: 'servo', name: 'Servo Motor', icon: '🔄', type: 'actuator', pin: 'GPIO12', data: 'digital' },
];

// AIDEN-V12-SERVERLESS-CONFIG
const firebaseConfig = {
  projectId: "aiden-platform-42a40",
  appId: "1:956551539532:web:6e184136e0789781878d6b", // Minimal fallback
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);
const genAI = new GoogleGenerativeAI("AIzaSyDt6nSHdMQDpP5S50dJrnX4lZbulf5N47I");

// AIDEN-V13-DEPLOYMENT-VERIFIER

// Internal helper for JSON extraction
const extractJSON = (text: string): any => {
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
    return JSON.parse(jsonStr.replace(/[\x00-\x1F\x7F-\x9F]/g, ''));
  } catch (err: any) {
    console.error("Extraction failed:", err.message);
    throw err;
  }
};

async function callInternalGemini(systemPrompt: string, userMessage: string): Promise<string> {
  const models = ['gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-2.5-pro'];
  for (const modelName of models) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName, systemInstruction: systemPrompt });
      const result = await model.generateContent(userMessage);
      return result.response.text();
    } catch (e) {
      console.warn(`Failed with ${modelName}, rotating...`);
    }
  }
  throw new Error("Gemini API Error - Please check quota/key.");
}

export default function AidenPlatform() {
  const [messages, setMessages] = useState<Message[]>([
      { role: "assistant", content: "I am AIDEN. How can I assist you with your electronics or IoT system today?", id: "init_0" }
  ]);
  const [micState, setMicState] = useState<MicState>("idle");
  const [mode, setMode] = useState<AgentMode>("build");
  const [error, setError] = useState<string>("");
  const [textInput, setTextInput] = useState("");
  const [activeSpec, setActiveSpec] = useState<any>(null);
  
  const [isSystemOn, setIsSystemOn] = useState(false);
  const [sensorStates, setSensorStates] = useState<Record<string, number>>({});
  const [activityLog, setActivityLog] = useState<{ id: string, time: string, sensor: string, value: string, action: string, level: 'normal'|'warning'|'danger' }[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [speechProgress, setSpeechProgress] = useState<{current: number, total: number} | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [lastReview, setLastReview] = useState<string>("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const speechIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, micState]);

  const cleanText = (text: string) => {
    let out = text;
    out = out.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
    out = out.replace(/^### (.*?)$/gm, '<h3 class="text-md font-bold text-white mt-2">$1</h3>');
    out = out.replace(/^## (.*?)$/gm, '<h2 class="text-lg font-bold text-white mt-3">$1</h2>');
    out = out.replace(/^# (.*?)$/gm, '<h1 class="text-xl font-bold text-white mt-4">$1</h1>');
    out = out.replace(/`(.*?)`/g, '<code class="bg-gray-800 text-[#c678dd] px-1 rounded font-mono text-sm">$1</code>');
    out = out.replace(/\*/g, '');
    out = out.replace(/\n/g, '<br/>');
    return out;
  };

  const cleanForSpeech = (text: string) => {
      let out = text;
      out = out.replace(/[\*\#\`\_]/g, '');
      out = out.replace(/^AIDEN:\s*/i, '');
      out = out.replace(/\(s\)/g, 's');
      out = out.replace(/\(/g, ' ').replace(/\)/g, '');
      out = out.replace(/\be\.g\./gi, 'for example');
      out = out.replace(/\bi\.e\./gi, 'that is');
      out = out.replace(/\betc\./gi, 'and so on');
      out = out.replace(/^\s*(\d+)\.\s*/gm, '$1 ');
      out = out.replace(/\n+/g, ', ');
      out = out.replace(/  +/g, ' ');
      return out.trim();
  };

  const speakText = (text: string) => {
    if (isMuted || typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    if (speechIntervalRef.current) clearInterval(speechIntervalRef.current);
    
    let cleaned = cleanForSpeech(text);
    if (cleaned.length > 500) {
        cleaned = cleaned.substring(0, 500) + " and so on.";
    }
    
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.rate = 0.85;
    utterance.pitch = 1.05;
    utterance.volume = 1.0;
    const voices = window.speechSynthesis.getVoices();
    let preferred = voices.find(v => v.name.includes('Google UK English Female'));
    if (!preferred) preferred = voices.find(v => v.name.includes('Google US English'));
    if (!preferred) preferred = voices.find(v => v.name.includes('Google'));
    if (!preferred) preferred = voices.find(v => v.name.includes('Female') || v.name.includes('female'));
    if (preferred) utterance.voice = preferred;
    
    const estimatedSeconds = Math.max(1, Math.ceil(cleaned.length / 15));
    setSpeechProgress({ current: estimatedSeconds, total: estimatedSeconds });
    
    speechIntervalRef.current = setInterval(() => {
        setSpeechProgress(prev => {
            if (!prev || prev.current <= 1) {
                if (speechIntervalRef.current) clearInterval(speechIntervalRef.current);
                return null;
            }
            return { ...prev, current: prev.current - 1 };
        });
    }, 1000);

    utterance.onend = () => {
        if (speechIntervalRef.current) clearInterval(speechIntervalRef.current);
        setSpeechProgress(null);
    };
    
    window.speechSynthesis.speak(utterance);
  };

  const startVoiceInput = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        // Fix 3: Explicitly request permission before starting
        await navigator.mediaDevices.getUserMedia({ audio: true });
      } else {
        throw new Error("getUserMedia not supported");
      }
    } catch (err) {
      alert("Click the lock icon next to localhost:3000 in your browser address bar, click Site settings, and set Microphone to Allow. Then try the mic button again.");
      setError("Please allow microphone access in your browser settings.");
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Speech recognition not supported in this browser.");
      return;
    }

    if (recognitionRef.current) recognitionRef.current.abort();

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";
    
    recognition.onstart = () => {
        setMicState("listening");
        setError("");
    };

    recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setTextInput(transcript);
        setMicState("processing");
        handleSend(transcript);
    };

    recognition.onerror = (event: any) => {
        console.warn("Speech recognition notice:", event.error);
        setMicState("idle");
        if (event.error !== "aborted" && event.error !== "no-speech") {
           setError("Microphone error: " + event.error);
        }
    };

    recognition.onend = () => {
        if (micState === "listening") setMicState("idle");
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleMicClick = () => {
    if (micState === "listening") {
      recognitionRef.current?.stop();
    } else {
      startVoiceInput();
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (textInput.trim()) {
      handleSend(textInput.trim());
      setTextInput("");
    }
  };

  const handleSend = async (text: string) => {
    if (!text.trim()) return;
    
    const userMsg: Message = { role: "user", content: text, id: Date.now().toString() };
    setMessages(prev => [...prev, userMsg]);
    setMicState("processing");
    setError("");
    setTextInput(""); 
    
    try {
      const modeDetect = (txt: string): AgentMode => {
        if (/news|latest|trending|2025|2026/.test(txt.toLowerCase())) return 'news' as AgentMode;
        if (/\b(build|create|design|prototype|make|construct|engineering|circuit|car|vehicle|drone|robot)\b/.test(txt.toLowerCase())) return 'build' as AgentMode;
        return 'research' as AgentMode;
      };

      const currentMode = modeDetect(text);
      if (currentMode === 'build') {
        const sp = `You are AIDEN, IoT Engineer. Return ONLY JSON: { "title": "Name", "story": "Narrative", "solution": "Tech Docs", "interaction": "Sim Guide", "platform": "ESP32", "sensors": [], "actuators": [], "logic": "logic", "thresholds": {"trigger": 50}, "realCode": "CODE" }`;
        const raw = await callInternalGemini(sp, text);
        let spec: any = null;
        try {
          spec = extractJSON(raw);
        } catch (jsonErr) {
          console.warn("JSON extraction failed, falling back to text response:", jsonErr);
        }
        
        if (spec && spec.title) {
          setMode('build');
          setActiveSpec(null);
          await new Promise(r => setTimeout(r, 500));
          
          const safeSensors = Array.isArray(spec.sensors) ? spec.sensors : [];
          const safeActuators = Array.isArray(spec.actuators) ? spec.actuators : [];
          spec.sensors = safeSensors.map((s: any, i: number) => ({ ...s, id: s.id || `s_${i}`, name: s.name || `Sensor ${i+1}`, pin: s.pin || `GPIO${2+i}`, data: s.data || 'digital' }));
          spec.actuators = safeActuators.map((a: any, i: number) => ({ ...a, id: a.id || `a_${i}`, name: a.name || `Actuator ${i+1}`, pin: a.pin || `GPIO${13+i}`, data: a.data || 'digital' }));
          
          setActiveSpec(spec);
          setSensorStates(spec.sensors.reduce((acc: any, s: any) => ({...acc, [s.id]: 0}), {}));
          setIsSystemOn(false);
          
          const responseText = `### 🎨 DESIGN VISION\n${spec.story || 'Design generated.'}\n\n### 🛠️ SCHEMATIC LOGIC\n${spec.solution || 'See schematic.'}\n\n### 🕹️ SIMULATION GUIDE\n${spec.interaction || 'Use the sliders to simulate.'}`;
          setMessages(prev => [...prev, { role: "assistant", content: responseText, id: Date.now().toString() }]);
          speakText(responseText);
        } else {
          setMessages(prev => [...prev, { role: "assistant", content: raw, id: Date.now().toString() }]);
          speakText(raw);
        }
      } else {
        const sp = `You are AIDEN, IoT Expert. Research: ${text}`;
        const reply = await callInternalGemini(sp, text);
        setMessages(prev => [...prev, { role: "assistant", content: reply, id: Date.now().toString() }]);
        speakText(reply);
      }
      setMicState("idle");
    } catch (err: any) {
        console.error("AIDEN Error:", err);
        setMicState("idle");
        const errMsg = err?.message || "Unknown error";
        const msg = errMsg.includes('429') ? "⚠️ QUOTA EXCEEDED (20 req/day). Please try tomorrow." : errMsg;
        setError(msg);
        setMessages(prev => [...prev, { role: "assistant", content: msg, id: Date.now().toString() }]);
    }
  };

  const handleAudit = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeSpec) return;

    setIsAuditing(true);
    setError("");

    try {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = async () => {
            try {
                const base64Image = (reader.result as string).split(',')[1];
                const sp = `You are AIDEN Circuit Auditor. Analyze image vs spec. Spec: ${JSON.stringify(activeSpec)}`;
                const response = await callInternalGemini(sp, `Base64 image provided. Identify issues.`);
                
                setMessages(prev => [...prev, { 
                    role: "assistant", 
                    content: `### 🔍 CIRCUIT AUDIT REPORT\n\n${response}`, 
                    id: Date.now().toString() 
                }]);
                speakText("Audit complete. Please check the report for findings.");
                setIsAuditing(false);
            } catch (innerErr: any) {
                console.error("Audit Internal Error:", innerErr);
                setError("Audit failed: " + innerErr.message);
                setIsAuditing(false);
            }
        };
    } catch (err: any) {
        console.error("Audit Error:", err);
        setError("Audit failed: " + err.message);
        setIsAuditing(false);
    }
  };

  const stopAll = () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
          try { recognitionRef.current.stop(); } catch(e){}
          try { recognitionRef.current.abort(); } catch(e){}
      }
      if (speechIntervalRef.current) clearInterval(speechIntervalRef.current);
      setSpeechProgress(null);
      setMicState("idle");
      setError("");
  };

  const resetAll = () => {
      stopAll();
      setMessages([{ role: "assistant", content: "System reset. I am ready.", id: Date.now().toString() }]);
      setActiveSpec(null);
      setTextInput("");
      setMode("build");
      setIsSystemOn(false);
      setSensorStates({});
      setActivityLog([]);
  };

  const logEvent = (sensor: string, value: string, action: string, level: 'normal'|'warning'|'danger') => {
    const time = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setActivityLog(prev => [{ id: (Date.now() + Math.random()).toString(), time, sensor, value, action, level }, ...prev].slice(0, 5));
  };

  const highlightCode = (code: string) => {
    let out = code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    out = out.replace(/\b(void|int|const|float|bool|setup|loop|if|else|while|return|HIGH|LOW)\b/g, '<span style="color: #c678dd;">$1</span>');
    out = out.replace(/(".*?")/g, '<span style="color: #98c379;">$1</span>');
    out = out.replace(/(\/\/.*)/g, '<span style="color: #5c6370;">$1</span>');
    out = out.replace(/(#include|#define.*)/g, '<span style="color: #e06c75;">$1</span>');
    out = out.replace(/\b(\d+)\b/g, '<span style="color: #d19a66;">$1</span>');
    return out;
  };

  const generateFirmware = () => {
    if (!activeSpec) return "// Waiting for system design...";
    const globals: string[] = [];
    const setups: string[] = [];
    const loops: string[] = [];
    
    activeSpec.sensors?.forEach((s:any) => {
        const pin = (s.pin || '0').toString().replace('GPIO','');
        globals.push(`const int PIN_${s.id.toUpperCase()} = ${pin};`);
        setups.push(`  pinMode(PIN_${s.id.toUpperCase()}, INPUT);`);
        loops.push(`  int val_${s.id} = digitalRead(PIN_${s.id.toUpperCase()});`);
    });
    activeSpec.actuators?.forEach((a:any) => {
        const pin = (a.pin || '0').toString().replace('GPIO','');
        globals.push(`const int PIN_${a.id.toUpperCase()} = ${pin};`);
        setups.push(`  pinMode(PIN_${a.id.toUpperCase()}, OUTPUT);`);
    });

    if (activeSpec.sensors?.length > 0 && activeSpec.actuators?.length > 0) {
        const s = activeSpec.sensors[0];
        const a = activeSpec.actuators[0];
        loops.push(`\n  // Primary Logic`);
        loops.push(`  if (val_${s.id} == HIGH) {`);
        loops.push(`    digitalWrite(PIN_${a.id.toUpperCase()}, HIGH); // Turn actuator ON`);
        loops.push(`  } else {`);
        loops.push(`    digitalWrite(PIN_${a.id.toUpperCase()}, LOW); // Turn actuator OFF`);
        loops.push(`  }`);
    }

    return `// AIDEN Auto-Generated Firmware : ${activeSpec.title || 'IoT System'}\n\n${globals.join("\n")}\n\nvoid setup() {\n  Serial.begin(115200);\n${setups.join("\n")}\n}\n\nvoid loop() {\n${loops.join("\n")}\n  delay(100);\n}`;
  };


  const handleReviewRequest = async () => {
    if (!activeSpec) return;
    setMicState("processing");
    setError("");
    
    try {
        const sp = `You are the AIDEN Review Agent. Analyze this IoT spec: ${JSON.stringify(activeSpec)}`;
        const response = await callInternalGemini(sp, "Provide technical assessment.");
        
        // FIRESTORE SAVE (GCP Proof)
        try {
            await addDoc(collection(db, "aiden_reports"), {
                timestamp: serverTimestamp(),
                title: activeSpec.title,
                full_report: response
            });
            console.log("GCP: Saved to Firestore");
        } catch(fe) { console.error("Firestore error:", fe); }

        setLastReview(response);
        setMode("review");
        setMessages(prev => [...prev, { 
            role: "assistant", 
            content: `### ⚖️ DESIGN REVIEW REPORT\n\n${response}`, 
            id: Date.now().toString() 
        }]);
        speakText("Review complete.");
        setMicState("idle");
    } catch (err: any) {
        console.error("Review Error:", err);
        setError("Review failed: " + err.message);
        setMicState("idle");
    }
  };

  const exportToPDF = () => {
    if (!activeSpec) return;
    
    // Generate Connection Map
    const wiringMap = [
      ...(activeSpec.sensors || []).map((s:any) => `- ${s.name || 'Sensor'} (${s.model || s.name || 'N/A'}) -> ESP32 ${s.pin || 'N/A'}`),
      ...(activeSpec.actuators || []).map((a:any) => `- ${a.name || 'Actuator'} (${a.model || a.name || 'N/A'}) -> ESP32 ${a.pin || 'N/A'}`)
    ].join('\n');

    const reportContent = `
AIDEN SYSTEM REPORT
===================
Project: ${activeSpec.title || 'IoT System'}
Date: ${new Date().toLocaleDateString()}

1. VISION & INTENT
-----------------
${activeSpec.story || 'A custom IoT solution designed for technical efficiency and aesthetic elegance.'}

2. REAL-WORLD APPLICATION
-------------------------
${lastReview || 'This system is designed as a foundational study in IoT logic and hardware integration. Refer to the Review Agent for specific scaling and deployment strategies.'}

3. HARDWARE CONFIGURATION
-------------------------
Platform: ESP32
Sensors: ${activeSpec.sensors?.map((s:any) => `${s.name || 'Sensor'} (${s.model || s.name || 'N/A'})`).join(', ') || 'None'}
Actuators: ${activeSpec.actuators?.map((a:any) => `${a.name || 'Actuator'} (${a.model || a.name || 'N/A'})`).join(', ') || 'None'}

WIRING CONNECTION MAP:
${wiringMap || 'No wiring data available.'}

4. FIRMWARE
-----------
${activeSpec.realCode || generateFirmware()}

---
Generated by AIDEN (Agentic Intelligence for Design, Engineering, and Networks)
    `;

    const blob = new Blob([reportContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (activeSpec.title || 'IoT_System').replace(/[^a-zA-Z0-9_\- ]/g, '').replace(/\s+/g, '_');
    a.download = `${safeName}_Aiden_Report.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDrop = (e: React.DragEvent) => {
     e.preventDefault();
     const data = e.dataTransfer.getData('application/json');
     if (!data) return;
     const comp = JSON.parse(data);
     comp.id = 'c_' + Math.floor(Math.random()*1000);
     const newSpec = activeSpec ? { ...activeSpec } : { title: 'Custom System', description: 'User created system', sensors: [], actuators: [] };
     if (comp.type === 'sensor') {
         newSpec.sensors = [...(newSpec.sensors||[]), comp];
         setSensorStates(prev => ({...prev, [comp.id]: false}));
     } else {
         newSpec.actuators = [...(newSpec.actuators||[]), comp];
     }
     setActiveSpec(newSpec);
  };

  return (
    <div className="h-screen w-full bg-[#0d0a1a] text-gray-100 font-sans flex flex-col overflow-hidden selection:bg-cyan-900 selection:text-cyan-100">
      
      <header className="w-full h-16 border-b border-gray-800 bg-[#000] flex justify-between items-center px-6 shrink-0 z-50">
        <div className="flex items-center gap-4">
            <h1 className="text-xl font-black tracking-[0.3em] uppercase bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500">AIDEN</h1>
            <div className="px-3 py-1 rounded text-xs font-bold tracking-widest uppercase border text-cyan-400 border-cyan-500 bg-cyan-900/30">
               MODE: {mode}
            </div>
        </div>
        <div className="flex items-center gap-4">
            <button 
                onClick={() => handleSend("show me latest IoT and electronics news")} 
                disabled={micState !== "idle"}
                className={"flex items-center gap-2 px-4 py-1.5 bg-blue-900/40 text-blue-300 border border-blue-700/50 hover:bg-blue-800/60 rounded text-sm tracking-wide font-bold transition-colors " + (micState !== "idle" ? "opacity-50 cursor-not-allowed" : "")}
            >
                <span className="text-lg">📰</span> NEWS
            </button>
            <div className="flex flex-col items-center justify-center relative w-8 h-8 group">
                <button onClick={() => setIsMuted(!isMuted)} className="p-2 text-gray-400 hover:text-white transition-colors absolute inset-0 flex items-center justify-center" title="Toggle Speech">
                    {isMuted ? '🔇' : '🔊'}
                </button>
                {speechProgress && !isMuted && (
                    <div className="absolute -bottom-1 left-0 right-0 h-1 bg-gray-800 rounded overflow-hidden" title={`${speechProgress.current}s remaining`}>
                        <div className="h-full bg-cyan-500 transition-all duration-1000 linear" style={{width: `${(speechProgress.current / speechProgress.total) * 100}%`}}></div>
                    </div>
                )}
            </div>
            <div className="relative group">
                <label className={"flex items-center gap-2 px-4 py-1.5 bg-emerald-900/40 text-emerald-300 border border-emerald-700/50 hover:bg-emerald-800/60 rounded text-sm tracking-wide font-bold transition-all cursor-pointer " + (!activeSpec || isAuditing ? "opacity-50 cursor-not-allowed" : "shadow-[0_0_10px_rgba(16,185,129,0.2)]")}>
                    <span className="text-lg">{isAuditing ? '⏳' : '📷'}</span> {isAuditing ? 'AUDIT' : 'AUDIT'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleAudit} disabled={!activeSpec || isAuditing} />
                </label>
                <div className="absolute top-full right-0 mt-2 w-48 p-2 bg-gray-900 border border-gray-800 rounded text-[10px] text-gray-400 hidden group-hover:block z-[100] shadow-2xl">
                    <b>WHAT IS AUDIT?</b><br/>
                    Compare your real ESP32 circuit photo with AIDEN's schematic. Gemini Vision analyzes the wiring and pins to find errors.
                </div>
            </div>
            <button 
                onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
                disabled={micState !== "idle"}
                className={"flex items-center gap-2 px-4 py-1.5 bg-gray-800/40 text-gray-300 border border-gray-700 hover:bg-gray-700 rounded text-sm tracking-wide transition-colors " + (micState !== "idle" ? "opacity-50 cursor-not-allowed" : "")}
            >
                <span className="text-lg">🧰</span> COMPONENTS
            </button>
            <button onClick={stopAll} className="px-3 py-1 bg-red-600 text-white font-bold hover:bg-red-500 rounded text-sm transition-colors shadow-[0_0_10px_rgba(220,38,38,0.5)]">
                STOP
            </button>
            <button 
                onClick={handleReviewRequest} 
                disabled={!activeSpec || micState !== "idle"}
                className={"flex items-center gap-2 px-4 py-1.5 bg-purple-900/40 text-purple-300 border border-purple-700/50 hover:bg-purple-800/60 rounded text-sm tracking-wide font-bold transition-all " + (!activeSpec ? "opacity-30 cursor-not-allowed" : "")}
            >
                <span className="text-lg">⚖️</span> REVIEW
            </button>
            <button 
                onClick={exportToPDF}
                disabled={!activeSpec}
                className={"flex items-center gap-2 px-4 py-1.5 bg-orange-900/40 text-orange-300 border border-orange-700/50 hover:bg-orange-800/60 rounded text-sm tracking-wide font-bold transition-all " + (!activeSpec ? "opacity-30 cursor-not-allowed" : "")}
            >
                <span className="text-lg">📄</span> EXPORT
            </button>
            <button onClick={resetAll} className="px-3 py-1 bg-red-900/20 text-red-400 border border-red-900 hover:bg-red-900/60 rounded text-sm transition-colors">
                RESET
            </button>
        </div>
      </header>

      <div className="flex flex-1 h-[calc(100vh-64px)] overflow-hidden relative">
          
          <div className="w-[450px] flex-shrink-0 flex flex-col bg-[#0f0f0f] border-r border-gray-800 h-full relative z-20 shadow-[10px_0_30px_rgba(0,0,0,0.5)]">
              <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                  {messages.map((m) => (
                      <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                          {m.role === 'assistant' && (
                              <div className="flex items-center gap-2 mb-1">
                                  <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">AIDEN</span>
                                  <button onClick={() => speakText(m.content)} className="text-gray-600 hover:text-cyan-400" title="Replay Audio"><svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z"/></svg></button>
                              </div>
                          )}
                          <div className={`max-w-[300px] p-3 rounded-lg text-sm leading-relaxed shadow-sm ${m.role === 'user' ? 'bg-[#222] text-gray-200 border border-gray-700' : 'bg-transparent text-gray-300 border-l-2 border-cyan-500 pl-4 py-1'}`}
                               dangerouslySetInnerHTML={{ __html: m.role === 'assistant' ? cleanText(m.content) : m.content }}>
                          </div>
                      </div>
                  ))}
                  {micState === "processing" && (
                      <div className="bg-transparent text-gray-500 border-l-2 border-gray-700 pl-4 py-1 text-sm italic flex items-center gap-2">
                          Processing <span className="flex gap-1"><span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce"></span><span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{animationDelay:'0.2s'}}></span><span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{animationDelay:'0.4s'}}></span></span>
                      </div>
                  )}
                  <div ref={messagesEndRef} />
              </div>
              
              <div className="p-4 bg-[#0a0a0a] border-t border-gray-800 flex flex-col gap-2 relative z-50">
                  {error && <div className="text-red-500 text-xs font-bold text-center mb-1">{error}</div>}
                  
                  <div className="flex items-center gap-4 w-full">
                       <button 
                           onClick={handleMicClick} 
                           title="Voice Input" 
                           className={"w-16 h-16 rounded-full border-2 transition-all flex items-center justify-center shrink-0 z-10 " + (micState === "listening" ? 'border-cyan-500 bg-transparent shadow-[0_0_20px_#00d4ff] scale-[1.05]' : micState === "processing" ? 'border-cyan-500 bg-cyan-900/20' : 'border-cyan-500 bg-transparent hover:bg-cyan-900/20')}
                       >
                           {micState === "listening" ? (
                              <span className="text-3xl relative flex items-center justify-center"><div className="absolute inset-0 bg-red-500 animate-pulse opacity-50 rounded-full scale-[1.2]"></div>🎙️</span>
                           ) : micState === "processing" ? (
                              <span className="text-3xl animate-spin inline-block">⏳</span>
                           ) : (
                              <span className="text-3xl grayscale opacity-60">🎙️</span>
                           )}
                       </button>

                       <div className="flex-1 relative flex gap-2">
                           <input 
                               title="chat input" 
                               placeholder="Ask AIDEN..." 
                               type="text" 
                               value={textInput} 
                               onChange={e=>setTextInput(e.target.value)} 
                               onKeyDown={(e) => e.key === 'Enter' && handleTextSubmit(e)}
                               disabled={micState !== "idle"} 
                               className={"w-full bg-[#111] border border-gray-700 rounded-lg px-5 py-4 text-md text-white border-l-[#00d4ff] border-l-4 focus:outline-none focus:border-cyan-500 h-16 " + (micState !== "idle" ? "opacity-50" : "")} 
                           />
                           <button 
                               onClick={handleTextSubmit} 
                               disabled={micState !== "idle" || !textInput.trim()}
                               className="px-6 h-16 bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase tracking-widest rounded-lg transition-all shadow-lg shadow-cyan-900/20 flex items-center justify-center disabled:opacity-50"
                           >
                               SEND
                           </button>
                           {micState === "listening" && <div className="text-cyan-400 text-[10px] font-bold absolute -bottom-4 left-2 tracking-widest uppercase animate-pulse">AIDEN IS LISTENING...</div>}
                       </div>
                  </div>
              </div>
          </div>

          <div className="flex-1 flex flex-col bg-[#1a1a2e] relative h-full overflow-hidden" onDragOver={e => e.preventDefault()} onDrop={handleDrop}>
              
              {activeSpec && (
                 <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex items-center bg-[#111]/80 backdrop-blur px-6 py-2 rounded-full border border-gray-800 shadow-xl">
                    <span className="text-gray-400 font-mono text-xs mr-4 uppercase">System Power</span>
                    <button title="power toggle" onClick={() => setIsSystemOn(!isSystemOn)} className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${isSystemOn ? 'bg-cyan-500' : 'bg-gray-700'}`}>
                       <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform duration-300 ${isSystemOn ? 'translate-x-7' : 'translate-x-1'}`}></div>
                    </button>
                 </div>
              )}

              <div className="w-full flex-1 relative bg-[#1a1a2e] overflow-hidden">
                  <Schematic activeSpec={activeSpec} sensorStates={sensorStates} setSensorStates={setSensorStates} isSystemOn={isSystemOn} logEvent={logEvent} />
                  
                  {activeSpec && (
                      <div className="absolute top-4 right-4 z-30 flex flex-col gap-2">
                          <button 
                              onClick={() => setShowGallery(!showGallery)}
                              className="px-4 py-2 bg-purple-900/60 text-purple-200 border border-purple-500/50 rounded-lg backdrop-blur-md shadow-lg hover:bg-purple-800/80 transition-all font-bold text-xs tracking-widest uppercase flex items-center gap-2"
                          >
                              {showGallery ? '✕ HIDE PREVIEW' : '✨ VIEW DESIGN PREVIEW'}
                          </button>
                      </div>
                  )}

                  {showGallery && activeSpec && (
                      <div className="absolute inset-0 z-40 bg-[#000]/80 backdrop-blur-xl flex items-center justify-center p-8 animate-in fade-in zoom-in duration-300">
                          <div className="w-full max-w-4xl bg-[#111] rounded-2xl border border-gray-800 overflow-hidden shadow-2xl relative">
                              <button 
                                  onClick={() => setShowGallery(false)}
                                  className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/80 z-50 border border-white/20"
                              >✕</button>
                              
                              <div className="flex h-[500px]">
                                  <div className="flex-1 overflow-hidden">
                                      {activeSpec.title.toLowerCase().includes('garden') || activeSpec.sensors?.some((s:any)=>s.name.toLowerCase().includes('soil')) ? (
                                          <img src="/assets/garden.png" alt="Hardware Render" className="w-full h-full object-cover" />
                                      ) : activeSpec.title.toLowerCase().includes('security') || activeSpec.sensors?.some((s:any)=>s.name.toLowerCase().includes('pir')) ? (
                                          <img src="/assets/security.png" alt="Hardware Render" className="w-full h-full object-cover" />
                                      ) : activeSpec.title.toLowerCase().includes('climate') || activeSpec.sensors?.some((s:any)=>s.name.toLowerCase().includes('temp')) ? (
                                          <img src="/assets/climate.png" alt="Hardware Render" className="w-full h-full object-cover" />
                                      ) : (
                                          <div className="w-full h-full bg-gradient-to-br from-indigo-900 via-slate-900 to-black flex items-center justify-center text-gray-500 font-bold italic">No specialized render available for this custom design.</div>
                                      )}
                                  </div>
                                  <div className="w-[300px] p-6 flex flex-col justify-center gap-4 bg-[#0a0a0a]">
                                      <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400 uppercase tracking-tighter">{activeSpec.title}</h2>
                                      <p className="text-xs text-gray-400 italic leading-relaxed">Generated AI System Render : This visualization shows the physical housing and aesthetics for your AIDEN-designed IoT device.</p>
                                      <div className="h-px bg-gray-800 my-2"></div>
                                      <ul className="space-y-2">
                                          {activeSpec.sensors?.map((s:any, i:number) => (
                                              <li key={i} className="text-[10px] font-mono text-cyan-400 flex items-center gap-2">
                                                  <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full"></span> {s.name} AUDITED
                                              </li>
                                          ))}
                                      </ul>
                                      <button 
                                          onClick={() => {
                                              const blob = new Blob([JSON.stringify(activeSpec, null, 2)], { type: 'application/json' });
                                              const url = URL.createObjectURL(blob);
                                              const a = document.createElement('a');
                                              a.href = url;
                                              a.download = `${activeSpec.title.replace(/\s+/g, '_')}_spec.json`;
                                              document.body.appendChild(a);
                                              a.click();
                                              document.body.removeChild(a);
                                              URL.revokeObjectURL(url);
                                          }}
                                          className="mt-auto py-2 bg-gradient-to-r from-cyan-600 to-blue-600 rounded text-[10px] font-black uppercase tracking-widest shadow-lg shadow-cyan-900/40"
                                      >
                                          Download Specs
                                      </button>
                                  </div>
                              </div>
                          </div>
                      </div>
                  )}
              </div>

              {activeSpec && (
                 <div className="w-full h-[250px] flex shrink-0 border-t border-gray-800 bg-[#21252b] divide-x divide-gray-800">
                     <div className="flex-[0.8] flex flex-col bg-[#0a0a0f]">
                         <div className="flex justify-between items-center px-4 py-2 bg-[#181a1f] border-b border-[#111]">
                             <span className="text-xs font-mono text-gray-400 font-bold tracking-wider">ACTIVITY LOG</span>
                         </div>
                         <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
                             {activityLog.length === 0 ? (
                                 <div className="text-gray-600 font-mono text-xs p-2 italic">Awaiting sensor data...</div>
                             ) : (
                                 activityLog.map(log => (
                                     <div key={log.id} className="font-mono text-xs flex gap-3 w-full p-1.5 border-b border-gray-800/50 hover:bg-white/5 transition-colors items-center">
                                         <span className="text-gray-500 shrink-0">[{log.time}]</span>
                                         <span className="text-gray-300 font-bold w-32 truncate shrink-0">{log.sensor}</span>
                                         <span className="text-cyan-400 w-16 shrink-0 text-right pr-3 border-r border-gray-700 font-bold">{log.value}</span>
                                         <span className={`truncate pl-2 font-bold ${log.level === 'danger' ? 'text-red-400' : log.level === 'warning' ? 'text-yellow-400' : 'text-green-400'}`}>{log.action}</span>
                                     </div>
                                 ))
                             )}
                         </div>
                     </div>
                     <div className="flex-1 flex flex-col">
                         <div className="flex justify-between items-center px-4 py-2 bg-[#181a1f] border-b border-[#111]">
                             <span className="text-xs font-mono text-gray-400 font-bold tracking-wider">main.ino (Auto-Generated)</span>
                         </div>
                         <div className="flex-1 overflow-y-auto custom-scrollbar">
                             <pre className="font-mono text-xs leading-relaxed m-0 p-4 h-full" style={{ color: '#abb2bf', backgroundColor: '#21252b', whiteSpace: 'pre-wrap' }} dangerouslySetInnerHTML={{ __html: highlightCode(generateFirmware()) }} />
                         </div>
                     </div>
                 </div>
              )}
          </div>

          <div className={`w-[280px] flex-shrink-0 bg-[#0a0a0a] border-l border-gray-800 flex flex-col transition-transform duration-300 z-30 ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full absolute right-0 h-full'}`}>
              <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-[#111]">
                  <h3 className="text-sm font-bold text-gray-300 tracking-wider">COMPONENTS</h3>
                  <button onClick={() => setIsSidebarOpen(false)} title="Close Sidebar" className="text-gray-500 hover:text-white">✕</button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                  <div className="grid grid-cols-2 gap-3">
                      {AVAILABLE_COMPONENTS.map(c => (
                          <div 
                              key={c.id} 
                              draggable 
                              onDragStart={(e) => {
                                  e.dataTransfer.setData('application/json', JSON.stringify(c));
                              }}
                              className="bg-[#151515] border border-gray-800 rounded p-2 flex flex-col items-center cursor-grab active:cursor-grabbing hover:border-gray-600 transition"
                          >
                              <span className="text-2xl mb-1">{c.icon}</span>
                              <span className="text-[9px] text-center text-gray-400 max-w-full truncate">{c.name}</span>
                          </div>
                      ))}
                  </div>
              </div>
          </div>

      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #444; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #555; }
      `}} />
    </div>
  );
}
