const fs = require('fs');

const path = 'c:/Users/NIVENDRA/.gemini/antigravity/scratch/aiden/frontend/src/app/page.tsx';
let lines = fs.readFileSync(path, 'utf8').split('\n');

// 1. Add import
lines.splice(3, 0, 'import Schematic from "./Schematic";');

// 2. Remove old schematic rendering logic (lines 258 to 502)
// Since we shifted by 1 line, we look for "// --- SCHEMATIC RENDERING (IEEE STYLE) ---"
let startIdx = lines.findIndex(l => l.includes('// --- SCHEMATIC RENDERING (IEEE STYLE) ---'));
let endIdx = lines.findIndex((l, i) => i > startIdx && l.includes('  const handleDrop'));

if(startIdx !== -1 && endIdx !== -1) {
    // leave 'const handleDrop' alone, so remove up to endIdx
    lines.splice(startIdx, endIdx - startIdx);
}

// 3. Update the Mic UI
let inputStart = lines.findIndex(l => l.includes('<div className="p-4 bg-[#0a0a0a] border-t border-gray-800">'));
let inputEnd = lines.findIndex((l, i) => i > inputStart && l.includes('</div> // End mic block')); // wait it doesn't have comment
// The end is before `<div className="flex-1 flex flex-col bg-[#1a1a2e] relative h-full overflow-hidden"`
let rightAfterInput = lines.findIndex((l, i) => i > inputStart && l.includes('flex-1 flex flex-col bg-[#1a1a2e] relative'));

if (inputStart !== -1 && rightAfterInput !== -1) {
   const newMicBlock = \`              <div className="p-4 bg-[#0a0a0a] border-t border-gray-800 flex flex-col gap-2 relative z-50">
                  {error && <div className="text-red-500 text-xs font-bold text-center">{error}</div>}
                  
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
                           <input title="chat input" placeholder="Ask AIDEN..." type="text" value={textInput} onChange={e=>setTextInput(e.target.value)} disabled={micState !== "idle"} className="w-full bg-[#111] border border-gray-700 rounded-lg px-5 py-4 text-md text-white border-l-[#00d4ff] border-l-4 focus:outline-none focus:border-cyan-500 disabled:opacity-50" />
                           {micState === "listening" && <div className="text-cyan-400 text-sm font-bold absolute -bottom-6 left-2 tracking-wide uppercase">AIDEN IS LISTENING...</div>}
                       </form>
                  </div>
              </div>
          </div>\`; // closing the sidebar outer div

   // The original block to remove was from inputStart to rightAfterInput - 1
   lines.splice(inputStart, rightAfterInput - inputStart - 1, newMicBlock);
}

// 4. Update the schematic rendering component
let svgStart = lines.findIndex(l => l.includes('<div className="w-full flex-1 relative bg-transparent overflow-auto custom-scrollbar">'));
let svgEnd = lines.findIndex((l, i) => i > svgStart && l.includes('{activeSpec && ('));

if (svgStart !== -1 && svgEnd !== -1) {
   const newSvgBlock = \`              <div className="w-full flex-1 relative bg-transparent overflow-hidden">
                  <Schematic activeSpec={activeSpec} sensorStates={sensorStates} setSensorStates={setSensorStates} isSystemOn={isSystemOn} />
              </div>
\`;
   lines.splice(svgStart, svgEnd - svgStart, newSvgBlock);
}

fs.writeFileSync(path, lines.join('\\n'));
