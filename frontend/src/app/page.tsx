"use client";

import { useState, useEffect, useRef } from "react";

// Types
type Message = { role: "user" | "assistant"; content: string };
type AgentMode = "build" | "explore" | "learn" | "research";

export default function AidenPlatform() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [mode, setMode] = useState<AgentMode>("build");
  const [error, setError] = useState<string>("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Web Speech API
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Scroll to bottom when messages change
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = "en-US";

        recognitionRef.current.onresult = async (event: any) => {
          const transcript = event.results[0][0].transcript;
          handleSend(transcript);
        };

        recognitionRef.current.onerror = (event: any) => {
          console.error("Speech recognition error", event.error);
          setIsRecording(false);
          setError("Microphone error: " + event.error);
        };

        recognitionRef.current.onend = () => {
          setIsRecording(false);
        };
      } else {
        setError("Web Speech API is not supported in this browser.");
      }
    }
  }, []);

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    } else {
      setError("");
      recognitionRef.current?.start();
      setIsRecording(true);
    }
  };

  const handleSend = async (text: string) => {
    if (!text.trim()) return;
    
    // Add user message
    const newMessages = [...messages, { role: "user", content: text }];
    setMessages(newMessages as Message[]);
    
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
      const res = await fetch(`${apiUrl}/api/aiden/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, mode }),
      });
      
      if (!res.ok) throw new Error("API response was not ok");
      
      const data = await res.json();
      setMessages([...newMessages, { role: "assistant", content: data.reply || data.response || "No response received." }]);
      
      // Attempt to parse mode change if any
      if (data.mode) {
        setMode(data.mode as AgentMode);
      }
    } catch (err: any) {
      console.error(err);
      setMessages([...newMessages, { role: "assistant", content: `Error connecting to backend: ${err.message}` }]);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-sans flex flex-col items-center">
      {/* Header */}
      <header className="w-full max-w-4xl p-6 flex justify-between items-center border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-cyan-900 border border-cyan-500 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.5)]">
            <span className="text-cyan-400 font-bold text-xl">A</span>
          </div>
          <h1 className="text-2xl font-black tracking-widest bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-green-400">AIDEN</h1>
        </div>
        
        {/* Mode Badges */}
        <div className="flex gap-2 relative z-50">
          {(["build", "explore", "learn", "research"] as AgentMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase transition-all duration-300 ${
                mode === m
                  ? "bg-cyan-900 border border-cyan-400 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                  : "bg-gray-800 border border-gray-700 text-gray-400 hover:border-gray-500"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-4xl p-6 flex flex-col gap-6 relative">
        
        {/* System Card (Build Mode Only) */}
        {mode === "build" && (
          <div className="w-full bg-gray-900/80 border border-green-500/50 rounded-xl p-6 backdrop-blur-sm shadow-[0_0_20px_rgba(34,197,94,0.15)] mb-4">
            <h2 className="text-xl font-bold text-green-400 mb-4 flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.8)]"></span>
              Active IoT System Platform
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-800/80 rounded-lg p-4 border border-gray-700">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-2 border-b border-gray-700 pb-2">Sensors</h3>
                <ul className="space-y-3 mt-3">
                  <li className="flex justify-between items-center text-sm"><span>Temperature</span><span className="text-cyan-400 font-mono font-medium">24.5°C</span></li>
                  <li className="flex justify-between items-center text-sm"><span>Humidity</span><span className="text-cyan-400 font-mono font-medium">45%</span></li>
                  <li className="flex justify-between items-center text-sm"><span>Light</span><span className="text-cyan-400 font-mono font-medium">850 lux</span></li>
                </ul>
              </div>
              <div className="bg-gray-800/80 rounded-lg p-4 border border-gray-700">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-2 border-b border-gray-700 pb-2">Actuators</h3>
                <ul className="space-y-3 mt-3">
                  <li className="flex justify-between items-center text-sm"><span>Cooling Fan</span><span className="text-green-400 font-mono font-medium">ON (Level 2)</span></li>
                  <li className="flex justify-between items-center text-sm"><span>LED Array</span><span className="text-gray-500 font-mono font-medium">OFF</span></li>
                  <li className="flex justify-between items-center text-sm"><span>Pump System</span><span className="text-green-400 font-mono font-medium">READY</span></li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Chat Display Area */}
        <div className="flex-1 overflow-y-auto space-y-4 pb-40 no-scrollbar pr-2 relative z-0">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-500 opacity-50 space-y-4 pt-10">
              <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
              <p className="text-lg tracking-wider font-light">Awaiting Voice Input...</p>
            </div>
          ) : (
            messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] p-4 rounded-2xl ${
                  msg.role === "user" 
                    ? "bg-gray-800 text-white rounded-br-none border border-gray-700" 
                    : "bg-cyan-950/30 text-cyan-50 rounded-bl-none border border-cyan-800 shadow-[0_4px_15px_rgba(6,182,212,0.1)]"
                }`}>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

      </main>

      {/* Mic Button Area (Fixed at bottom) */}
      <div className="fixed bottom-0 left-0 w-full h-48 bg-gradient-to-t from-gray-950 via-gray-950/90 to-transparent flex flex-col items-center justify-end pb-12 pointer-events-none z-50">
        
        {error && <p className="text-red-400 text-sm mb-4 bg-red-950/80 px-4 py-2 rounded-full border border-red-900 pointer-events-auto shadow-lg backdrop-blur-sm">{error}</p>}
        {isRecording && <p className="text-cyan-400 text-sm mb-4 animate-pulse font-mono tracking-widest pointer-events-auto shadow-[0_0_10px_black] bg-black/80 px-4 py-2 rounded-full border border-cyan-900 backdrop-blur-sm">LISTENING...</p>}
        
        <button
          onClick={toggleRecording}
          className={`pointer-events-auto relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ease-out ${
            isRecording 
              ? "bg-red-500 scale-110 shadow-[0_0_40px_rgba(239,68,68,0.6)]" 
              : "bg-cyan-600 hover:bg-cyan-500 hover:scale-105 shadow-[0_0_30px_rgba(6,182,212,0.4)]"
          }`}
        >
          {/* Ripple effect for recording */}
          {isRecording && (
            <>
              <div className="absolute inset-0 rounded-full border-2 border-red-500 animate-ping opacity-75"></div>
              <div className="absolute inset-[-15px] rounded-full border border-red-500 opacity-30 animate-pulse duration-1000"></div>
            </>
          )}

          <svg className="w-8 h-8 text-white relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
          </svg>
        </button>
      </div>
      
    </div>
  );
}
