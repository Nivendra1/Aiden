"use client";

import { useState, useEffect, useRef } from "react";

// Types
type Message = { role: "user" | "assistant"; content: string };
type AgentMode = "build" | "explore" | "learn" | "research";

export default function AidenPlatform() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [mode, setMode] = useState<AgentMode>("build");
  const [error, setError] = useState<string>("");
  const [status, setStatus] = useState<string>("AIDEN is ready");
  const [textInput, setTextInput] = useState("");
  const [currentResponse, setCurrentResponse] = useState("");
  const [activeSpec, setActiveSpec] = useState<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, currentResponse]);

  // Web Speech API
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = "en-US";

        recognitionRef.current.onstart = () => {
          setStatus("AIDEN is listening...");
        };

        recognitionRef.current.onresult = async (event: any) => {
          const transcript = event.results[0][0].transcript;
          handleSend(transcript);
        };

        recognitionRef.current.onerror = (event: any) => {
          console.error("Speech recognition error", event.error);
          setIsRecording(false);
          setStatus("Microphone error. Try again.");
        };

        recognitionRef.current.onend = () => {
          setIsRecording(false);
          if (status === "AIDEN is listening...") {
            setStatus("Thinking...");
          }
        };
      } else {
        setError("Web Speech API is not supported in this browser.");
      }
    }
  }, [status]);

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
    } else {
      setError("");
      recognitionRef.current?.start();
      setIsRecording(true);
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (textInput.trim()) {
      handleSend(textInput.trim());
      setTextInput("");
    }
  };

  const simulateTyping = async (text: string) => {
    setCurrentResponse("");
    const words = text.split(" ");
    
    for (let i = 0; i < words.length; i++) {
      await new Promise(r => setTimeout(r, 50)); // typing speed
      setCurrentResponse(prev => prev + (prev ? " " : "") + words[i]);
    }
    
    setMessages(prev => [...prev, { role: "assistant", content: text }]);
    setCurrentResponse("");
  };

  const handleSend = async (text: string) => {
    if (!text.trim()) return;
    
    setMessages(prev => [...prev, { role: "user", content: text }]);
    setIsThinking(true);
    setStatus("AIDEN is thinking...");
    setActiveSpec(null); // Clear previous spec
    
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
      const res = await fetch(`${apiUrl}/api/aiden/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, mode }),
      });
      
      const data = await res.json().catch(() => ({}));
      
      if (!res.ok) throw new Error(data.error || "API response was not ok");
      
      if (data.mode) setMode(data.mode as AgentMode);
      
      setIsThinking(false);
      
      if (data.spec) {
        setStatus("AIDEN is building your system...");
        setActiveSpec(data.spec); // Trigger rendering on the right
      } else {
        setStatus("AIDEN is responding...");
      }

      const responseText = data.reply || data.response || "Task completed.";
      await simulateTyping(responseText);
      setStatus("AIDEN is ready");
      
    } catch (err: any) {
      console.error(err);
      setIsThinking(false);
      setStatus("Connection error");
      setMessages(prev => [...prev, { role: "assistant", content: `System error: ${err.message}` }]);
    }
  };

  const getModeColorStr = (m: AgentMode) => {
    switch(m) {
      case "build": return "cyan";
      case "explore": return "purple";
      case "learn": return "green";
      case "research": return "orange";
      default: return "cyan";
    }
  };

  const getModeColorClasses = (m: AgentMode) => {
    switch(m) {
      case "build": return "bg-cyan-900/50 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.5)]";
      case "explore": return "bg-purple-900/50 border-purple-400 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.5)]";
      case "learn": return "bg-green-900/50 border-green-400 text-green-300 shadow-[0_0_15px_rgba(34,197,94,0.5)]";
      case "research": return "bg-orange-900/50 border-orange-400 text-orange-300 shadow-[0_0_15px_rgba(249,115,22,0.5)]";
      default: return "bg-gray-800 text-gray-400 border-gray-700";
    }
  };

  const getAvatarGradient = () => {
    switch(mode) {
      case "build": return "from-cyan-600 to-blue-600";
      case "explore": return "from-purple-600 to-fuchsia-600";
      case "learn": return "from-green-600 to-emerald-600";
      case "research": return "from-orange-600 to-amber-600";
    }
  };

  return (
    <div className="min-h-screen bg-black text-gray-100 font-sans flex flex-col relative overflow-hidden selection:bg-cyan-900 selection:text-cyan-100">
      
      {/* Dynamic Background Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_40%,#000_70%,transparent_100%)] pointer-events-none"></div>

      {/* Header */}
      <header className="w-full p-6 flex justify-between items-center relative z-20">
        <h1 className="text-xl font-black tracking-[0.3em] uppercase bg-clip-text text-transparent bg-gradient-to-r from-gray-200 to-gray-500">AIDEN</h1>
        
        {/* Active Mode Badge */}
        <div className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase border backdrop-blur-md transition-all duration-500 ${getModeColorClasses(mode)}`}>
          SYS_MODE: {mode}
        </div>
      </header>

      {/* Main Agent Interface */}
      <main className="flex-1 flex flex-col lg:flex-row relative z-10 w-full max-w-7xl mx-auto items-center justify-center p-4">
        
        {/* Left/Center: Avatar & Interaction */}
        <div className={`flex flex-col items-center justify-center w-full transition-all duration-700 ${activeSpec && mode === "build" ? "lg:w-1/2" : "max-w-3xl"}`}>
          
          {/* Main Avatar Area */}
          <div className="relative flex justify-center items-center w-64 h-64 mb-8">
            
            {/* Listening Waveform Animation */}
            {isRecording && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className={`absolute w-full h-full rounded-full border border-${getModeColorStr(mode)}-400/30 animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite]`}></div>
                <div className={`absolute w-4/5 h-4/5 rounded-full border border-${getModeColorStr(mode)}-400/50 animate-[ping_1.5s_cubic-bezier(0,0,0.2,1)_infinite_0.5s]`}></div>
              </div>
            )}

            {/* Thinking Particles / Rings Animation */}
            {isThinking && (
              <div className="absolute inset-0 flex items-center justify-center animate-spin-slow">
                <svg className="w-full h-full" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="45" fill="none" stroke={`var(--color-${getModeColorStr(mode)}-500, #06b6d4)`} strokeWidth="2" strokeDasharray="60 40 20 40" className="opacity-70 animate-[spin_3s_linear_infinite_reverse]" />
                  <circle cx="50" cy="50" r="38" fill="none" stroke={`var(--color-${getModeColorStr(mode)}-400, #22d3ee)`} strokeWidth="1" strokeDasharray="30 20" className="opacity-50 animate-[spin_2s_linear_infinite]" />
                </svg>
              </div>
            )}

            {/* Core Avatar */}
            <div className={`relative z-10 flex items-center justify-center w-32 h-32 rounded-full bg-gradient-to-br ${getAvatarGradient()} shadow-[0_0_50px_rgba(0,0,0,0.5)] transition-all duration-500 ${isRecording ? "scale-110 shadow-[0_0_80px_currentColor]" : ""} ${isThinking ? "opacity-80 scale-95" : ""}`} style={{ color: `var(--color-${getModeColorStr(mode)}-400)`}}>
              <div className="absolute inset-2 rounded-full bg-gray-950 flex items-center justify-center overflow-hidden">
                {/* Inner glowing core */}
                <div className={`w-16 h-16 rounded-full bg-${getModeColorStr(mode)}-500 blur-2xl opacity-40 mix-blend-screen transition-all ${isRecording || isThinking ? "animate-pulse opacity-80" : ""}`}></div>
                <span className="relative text-4xl font-black text-white/90 tracking-tighter">A</span>
              </div>
            </div>
            
          </div>

          {/* Status Line */}
          <div className={`text-sm font-mono tracking-widest uppercase mb-12 h-6 transition-colors duration-300 ${
            isRecording ? "text-red-400" : isThinking ? `text-${getModeColorStr(mode)}-400` : "text-gray-500"
          }`}>
            {status}
            {(isRecording || isThinking) && <span className="animate-pulse">_</span>}
          </div>

          {/* Agent Response Area */}
          <div className="w-full min-h-[120px] mb-12 text-center px-4">
             {currentResponse ? (
               <p className={`text-2xl md:text-3xl font-light leading-relaxed text-${getModeColorStr(mode)}-50 drop-shadow-md`}>
                 {currentResponse}<span className={`inline-block w-2 h-6 ml-1 bg-${getModeColorStr(mode)}-400 animate-pulse`}></span>
               </p>
             ) : messages.length > 0 && messages[messages.length - 1].role === "assistant" ? (
               <p className="text-2xl font-light leading-relaxed text-gray-200">
                 {messages[messages.length - 1].content}
               </p>
             ) : (
               <p className="text-xl font-light text-gray-600 italic">"How can I assist you today?"</p>
             )}
          </div>

          {/* Input Area */}
          <div className="w-full max-w-xl flex flex-col gap-4 relative z-50">
            {error && <p className="text-red-400 text-xs text-center bg-red-950/50 py-2 rounded border border-red-900/50 backdrop-blur">{error}</p>}
            
            <div className="flex items-center justify-center gap-4">
              <form onSubmit={handleTextSubmit} className="flex-1 relative group">
                <input 
                  type="text" 
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Type a command or ask a question..." 
                  className="w-full bg-gray-900/50 border border-gray-800 rounded-full px-6 py-4 text-gray-200 focus:outline-none focus:border-gray-600 focus:ring-1 focus:ring-gray-600 transition-all font-light placeholder:text-gray-600 backdrop-blur-sm shadow-inner"
                  disabled={isRecording || isThinking}
                />
                <button type="submit" disabled={!textInput.trim() || isRecording || isThinking} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
                </button>
              </form>

              <button
                onClick={toggleRecording}
                disabled={isThinking}
                className={`w-14 h-14 shrink-0 rounded-full flex items-center justify-center transition-all duration-300 ease-out backdrop-blur-md ${
                  isRecording 
                    ? "bg-red-500/20 border-2 border-red-500 text-red-400 shadow-[0_0_20px_rgba(239,68,68,0.3)] animate-pulse" 
                    : isThinking
                    ? "bg-gray-900/50 border border-gray-800 text-gray-600 cursor-not-allowed"
                    : `bg-${getModeColorStr(mode)}-900/30 border border-${getModeColorStr(mode)}-700/50 text-${getModeColorStr(mode)}-400 hover:bg-${getModeColorStr(mode)}-800/50 hover:border-${getModeColorStr(mode)}-500 hover:shadow-[0_0_15px_rgba(var(--color-${getModeColorStr(mode)}-500),0.2)]`
                }`}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {isRecording ? (
                    <rect x="6" y="6" width="12" height="12" rx="2" strokeWidth="2" fill="currentColor" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
                  )}
                </svg>
              </button>
            </div>
            <div ref={messagesEndRef} className="h-4" /> {/* Spacer for scroll */}
          </div>

        </div>

        {/* Right Side: IoT System Visualizer (Only visible in Build Mode with a Spec) */}
        {activeSpec && mode === "build" && (
          <div className="w-full lg:w-1/2 h-full min-h-[500px] flex flex-col pt-8 lg:pt-0 pl-0 lg:pl-12 border-t lg:border-t-0 lg:border-l border-gray-800/50 animate-[fadeIn_0.5s_ease-out]">
            
            <div className="flex items-center gap-3 mb-8">
              <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_10px_#22d3ee]"></div>
              <h2 className="text-sm font-mono tracking-widest text-cyan-400 uppercase">System Assembled</h2>
            </div>
            
            <div className="bg-gradient-to-br from-cyan-950/20 to-blue-950/20 border border-cyan-900/30 rounded-2xl p-6 backdrop-blur-xl shadow-2xl relative overflow-hidden flex-1">
              {/* Subtle tech background lines */}
              <div className="absolute inset-0 opacity-10 bg-[linear-gradient(0deg,transparent_24%,#22d3ee_25%,#22d3ee_26%,transparent_27%,transparent_74%,#22d3ee_75%,#22d3ee_76%,transparent_77%,transparent),linear-gradient(90deg,transparent_24%,#22d3ee_25%,#22d3ee_26%,transparent_27%,transparent_74%,#22d3ee_75%,#22d3ee_76%,transparent_77%,transparent)] bg-[size:50px_50px]"></div>

              <div className="relative z-10">
                <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">{activeSpec.title || "Custom IoT Pipeline"}</h3>
                <p className="text-cyan-200/60 text-sm mb-6 max-w-md leading-relaxed">{activeSpec.description}</p>
                
                <div className="inline-flex items-center px-3 py-1 bg-gray-900/80 border border-gray-700 rounded text-xs font-mono text-gray-400 mb-8">
                  PLATFORM: {activeSpec.platform || "Generic IoT"}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Sensors Array */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black text-cyan-500 uppercase tracking-widest mb-4 border-b border-cyan-900/50 pb-2">Sensor Array</h4>
                    {activeSpec.sensors?.map((s: any, idx: number) => (
                      <div key={idx} className="bg-gray-950/60 border border-gray-800 rounded-xl p-4 flex items-center gap-4 hover:border-cyan-700/50 transition-colors animate-[slideInRight_0.5s_ease-out_forwards]" style={{ animationDelay: `${idx * 0.1}s` }}>
                        <div className="text-2xl" style={{ textShadow: `0 0 10px ${s.color || '#22d3ee'}` }}>{s.icon || "📡"}</div>
                        <div className="flex-1">
                          <div className="text-sm font-bold text-gray-200">{s.name}</div>
                          <div className="text-xs text-gray-500 font-mono mt-1">PIN: {s.pin} | {s.model}</div>
                        </div>
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color || '#22d3ee', boxShadow: `0 0 8px ${s.color || '#22d3ee'}` }}></div>
                      </div>
                    ))}
                  </div>

                  {/* Actuators Array */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black text-blue-500 uppercase tracking-widest mb-4 border-b border-blue-900/50 pb-2">Actuator Network</h4>
                    {activeSpec.actuators?.map((a: any, idx: number) => (
                      <div key={idx} className="bg-gray-950/60 border border-gray-800 rounded-xl p-4 flex items-center gap-4 hover:border-blue-700/50 transition-colors animate-[slideInRight_0.5s_ease-out_forwards]" style={{ animationDelay: `${(activeSpec.sensors?.length || 0) * 0.1 + idx * 0.1}s` }}>
                        <div className="text-2xl opacity-80">{a.icon || "⚙️"}</div>
                        <div className="flex-1">
                          <div className="text-sm font-bold text-gray-200">{a.name}</div>
                          <div className="text-xs text-gray-500 font-mono mt-1">PIN: {a.pin}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Global CSS injected for specific animations not in Tailwind base */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-spin-slow {
          animation: spin 8s linear infinite;
        }
      `}} />
    </div>
  );
}
