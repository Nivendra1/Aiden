import sys
import re

path = 'c:/Users/NIVENDRA/.gemini/antigravity/scratch/aiden/frontend/src/app/page.tsx'
with open(path, 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Add import
if 'import Schematic' not in text:
    text = text.replace('"use client";\n\nimport { useState, useEffect, useRef } from "react";', '"use client";\n\nimport { useState, useEffect, useRef } from "react";\nimport Schematic from "./Schematic";')

# 2. Fix Voice Input Logic
voice_input_old = """  const startVoiceInput = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        await navigator.mediaDevices.getUserMedia({ audio: true });
      } else {
        throw new Error("getUserMedia not supported");
      }
    } catch (err) {
      setError("Please allow microphone access in your browser settings.");
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;"""

voice_input_new = """  const startVoiceInput = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        // Fix 3: Explicitly request permission before starting
        await navigator.mediaDevices.getUserMedia({ audio: true });
      } else {
        throw new Error("getUserMedia not supported");
      }
    } catch (err) {
      setError("Please allow microphone access in your browser settings.");
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;"""

text = text.replace(voice_input_old, voice_input_new)

# 3. Fix Mic GUI
gui_old_start = '              <div className="p-4 bg-[#0a0a0a] border-t border-gray-800">'
gui_old_end = '                       </form>\n                  </div>\n              </div>'
start_idx = text.find(gui_old_start)
end_idx = text.find(gui_old_end, start_idx) + len(gui_old_end)

if start_idx != -1 and end_idx >= start_idx:
    new_gui = """              <div className="p-4 bg-[#0a0a0a] border-t border-gray-800 flex flex-col gap-2 relative z-50">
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

                       <form onSubmit={handleTextSubmit} className="flex-1 relative">
                           <input title="chat input" placeholder="Ask AIDEN..." type="text" value={textInput} onChange={e=>setTextInput(e.target.value)} disabled={micState !== "idle"} className={"w-full bg-[#111] border border-gray-700 rounded-lg px-5 py-4 text-md text-white border-l-[#00d4ff] border-l-4 focus:outline-none focus:border-cyan-500 " + (micState !== "idle" ? "opacity-50" : "")} />
                           {micState === "listening" && <div className="text-cyan-400 text-sm font-bold absolute -bottom-6 left-2 tracking-wide uppercase">AIDEN IS LISTENING...</div>}
                       </form>
                  </div>
              </div>"""
    text = text[:start_idx] + new_gui + text[end_idx:]


# 4. Remove old Schematic rendering functions
start_marker = "  // --- SCHEMATIC RENDERING (IEEE STYLE) ---"
end_marker = "  const handleDrop = (e: React.DragEvent) => {"
s_idx = text.find(start_marker)
e_idx = text.find(end_marker)
if s_idx != -1 and e_idx != -1:
    text = text[:s_idx] + "\n" + text[e_idx:]

# 5. Fix Schematic GUI
svg_old_start = '<div className="w-full flex-1 relative bg-transparent overflow-auto custom-scrollbar">'
svg_old_end = '              </div>\n\n              {activeSpec && ('
svg_s_idx = text.find(svg_old_start)
svg_e_idx = text.find(svg_old_end, svg_s_idx)

if svg_s_idx != -1 and svg_e_idx != -1:
    new_svg_ui = """<div className="w-full flex-1 relative bg-[#1a1a2e] overflow-hidden">
                  <Schematic activeSpec={activeSpec} sensorStates={sensorStates} setSensorStates={setSensorStates} isSystemOn={isSystemOn} />
"""
    text = text[:svg_s_idx] + new_svg_ui + text[svg_e_idx:]

with open(path, 'w', encoding='utf-8') as f:
    f.write(text)

print("Modifications applied successfully!")
