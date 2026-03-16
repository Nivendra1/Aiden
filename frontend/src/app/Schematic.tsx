import React, { useState, useRef, useEffect } from 'react';

const SENSOR_CONFIGS: Record<string, any> = {
    'hc-sr04': {
        unit: '%', lowLabel: 'EMPTY', highLabel: 'FULL', triggerAbove: 80, safeBelow: 40, model: 'HC-SR04 Ultrasonic', icon: '🌊', zones: ['SAFE', 'WARNING', 'DANGER']
    },
    'dht22': {
        unit: '°C', lowLabel: 'COLD', highLabel: 'HOT', triggerAbove: 35, safeBelow: 25, model: 'DHT22 Temp/Humid', icon: '🌡️', zones: ['SAFE', 'WARNING', 'DANGER']
    },
    'mq-2': {
        unit: 'ppm', lowLabel: 'CLEAN', highLabel: 'DANGER', triggerAbove: 300, safeBelow: 100, model: 'MQ-2 Gas Sensor', icon: '⚠️', zones: ['SAFE', 'WARNING', 'DANGER']
    },
    'soil': {
        unit: '%', lowLabel: 'DRY', highLabel: 'WET', triggerBelow: 30, safeAbove: 50, model: 'Soil Moisture v1.2', icon: '💧', zones: ['DRY', 'OPTIMAL', 'WET']
    },
    'co': {
        unit: 'ppm', lowLabel: 'SAFE', highLabel: 'TOXIC', triggerAbove: 50, safeBelow: 20, model: 'CO Gas Sensor', icon: '💀', zones: ['SAFE', 'WARNING', 'DANGER']
    },
    'humid': {
        unit: '%', lowLabel: 'DRY', highLabel: 'HUMID', triggerAbove: 70, safeBelow: 45, model: 'Humidity Sensor', icon: '☁️', zones: ['SAFE', 'WARNING', 'DANGER']
    },
    'ldr': {
        unit: '%', lowLabel: 'DARK', highLabel: 'BRIGHT', triggerBelow: 20, safeAbove: 50, model: 'LDR Photoresistor', icon: '☀️', zones: ['DARK', 'DIM', 'BRIGHT']
    },
    'flame': {
        unit: '%', lowLabel: 'SAFE', highLabel: 'FLAME', triggerAbove: 20, safeBelow: 5, model: 'Flame Sensor IR', icon: '🔥', zones: ['SAFE', 'WARNING', 'DANGER']
    },
    'voltage': {
        unit: '%', lowLabel: 'LOW BATTERY', highLabel: 'CHARGED', triggerBelow: 20, safeAbove: 40, model: 'Voltage Sensor', icon: '🔋', zones: ['DANGER', 'WARNING', 'SAFE']
    },
    'default': {
        unit: '%', lowLabel: 'LOW', highLabel: 'HIGH', triggerAbove: 70, safeBelow: 30, model: 'Generic Sensor', icon: '📡', zones: ['SAFE', 'WARNING', 'DANGER']
    }
};

export default function Schematic({ activeSpec, sensorStates, setSensorStates, isSystemOn, logEvent }: any) {
    const [viewState, setViewState] = useState({ scale: 1, panX: 0, panY: 0 });
    const isDragging = useRef(false);
    const lastPan = useRef({ x: 0, y: 0 });
    const prevTriggerStates = useRef<Record<string, boolean>>({});

    useEffect(() => {
        if (!activeSpec || !isSystemOn) return;
        
        activeSpec.sensors?.forEach((s: any) => {
            const val = sensorStates[s.id] || 0;
            const config = SENSOR_CONFIGS[s.name.toLowerCase().split(' ')[0]] || SENSOR_CONFIGS[s.id.split('_')[0]] || SENSOR_CONFIGS['default'];
            
            let isTriggered = false;
            if (config.triggerAbove !== undefined) isTriggered = val > config.triggerAbove;
            if (config.triggerBelow !== undefined) isTriggered = val < config.triggerBelow;

            if (isTriggered && !prevTriggerStates.current[s.id]) {
                const actuatorName = activeSpec.actuators?.[0]?.name ? activeSpec.actuators[0].name.toUpperCase() : "ACTUATORS";
                logEvent(s.name, `${val}${config.unit}`, `THRESHOLD EXCEEDED - ${actuatorName} ACTIVATED`, 'danger');
                prevTriggerStates.current[s.id] = true;
            } else if (!isTriggered && prevTriggerStates.current[s.id]) {
                logEvent(s.name, `${val}${config.unit}`, `SYSTEM NOMINAL`, 'normal');
                prevTriggerStates.current[s.id] = false;
            }
        });
    }, [sensorStates, isSystemOn, activeSpec, logEvent]);

    if (!activeSpec) {
        return (
            <svg viewBox="0 0 1200 800" className="w-full h-full min-w-[1200px] min-h-[800px] bg-[#1a1a2e]">
                <text x="600" y="400" fill="#fff" fontSize="20" fontFamily="sans-serif" textAnchor="middle" dominantBaseline="middle">Drag components here to build a schematic.</text>
            </svg>
        );
    }

    const { scale, panX, panY } = viewState;

    const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        setViewState(prev => ({ ...prev, scale: Math.max(0.2, Math.min(5, prev.scale * delta)) }));
    };

    const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
        isDragging.current = true;
        lastPan.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
        if (!isDragging.current) return;
        const dx = (e.clientX - lastPan.current.x) / scale;
        const dy = (e.clientY - lastPan.current.y) / scale;
        lastPan.current = { x: e.clientX, y: e.clientY };
        setViewState(prev => ({ ...prev, panX: prev.panX + dx, panY: prev.panY + dy }));
    };

    const handleMouseUp = () => {
        isDragging.current = false;
    };

    const drawLine = (x1: number, y1: number, x2: number, y2: number, color: string, signal: string, isActive: boolean, id: string) => {
        const midX = (x1 + x2) / 2;
        const pathD = `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`;
        return (
            <g key={id}>
                <path d={pathD} fill="none" stroke="#666" strokeWidth="1" strokeDasharray="4 4"/>
                <path d={pathD} fill="none" stroke={isActive ? "#00d4ff" : color} strokeWidth={isActive ? "3" : "2"} className={isActive ? "animate-pulse" : ""} />
                {isActive && (
                    <circle r="4" fill="#00d4ff">
                        <animateMotion dur="0.8s" repeatCount="indefinite" path={pathD} />
                    </circle>
                )}
                {signal && (
                    <g transform={`translate(${midX}, ${(y1+y2)/2})`}>
                        <rect x="-35" y="-10" width="70" height="20" rx="4" fill="#1a1a2e" stroke="#222" />
                        <text x="0" y="4" fill={isActive ? "#00d4ff" : "#ffffff"} fontSize="10" fontFamily="monospace" textAnchor="middle" fontWeight="bold">{signal}</text>
                    </g>
                )}
            </g>
        );
    };

    const drawVccGnd = (x: number, y: number, dir: 'up'|'down', isActive: boolean, id: string) => {
        if (dir === 'up') {
            return drawLine(x, y, x, 50, "#ff4444", "VCC", isActive, id+'_vcc');
        } else {
            return drawLine(x, y, x, 750, "#666666", "GND", isActive, id+'_gnd');
        }
    };

    const getSensorConfig = (s: any) => {
        const name = s.name.toLowerCase();
        if (name.includes('hc-sr04')) return SENSOR_CONFIGS['hc-sr04'];
        if (name.includes('dht')) return SENSOR_CONFIGS['dht22'];
        if (name.includes('mq')) return SENSOR_CONFIGS['mq-2'];
        if (name.includes('soil')) return SENSOR_CONFIGS['soil'];
        if (name.includes('co')) return SENSOR_CONFIGS['co'];
        if (name.includes('humid')) return SENSOR_CONFIGS['humid'];
        if (name.includes('ldr')) return SENSOR_CONFIGS['ldr'];
        if (name.includes('flame')) return SENSOR_CONFIGS['flame'];
        if (name.includes('voltage')) return SENSOR_CONFIGS['voltage'];
        return SENSOR_CONFIGS['default'];
    };

    const renderSensor = (s: any, idx: number) => {
        const sX = 180;
        const sY = 200 + (idx * 180);
        const val = sensorStates[s.id] || 0;
        const config = getSensorConfig(s);
        const isOn = isSystemOn;
        
        let isDanger = false;
        let isWarning = false;
        if (config.triggerAbove !== undefined) {
             isDanger = val >= config.triggerAbove;
             isWarning = val >= config.safeBelow && val < config.triggerAbove;
        } else if (config.triggerBelow !== undefined) {
             isDanger = val <= config.triggerBelow;
             isWarning = val <= config.safeAbove && val > config.triggerBelow;
        }

        const levelColor = isDanger ? '#ff4444' : isWarning ? '#ffdd00' : '#44ff44';
        
        let activeZoneLabel = config.zones[2];
        if (config.triggerAbove !== undefined) {
            activeZoneLabel = isDanger ? config.zones[2] : isWarning ? config.zones[1] : config.zones[0];
        } else {
            activeZoneLabel = isDanger ? config.zones[0] : isWarning ? config.zones[1] : config.zones[2];
        }

        let pins: {label: string, y: number, signalOut?: boolean}[] = [];
        if (config.model.includes('HC-SR04')) {
            pins = [{ label: 'VCC', y: -20 }, { label: 'TRIG', y: -5, signalOut: true }, { label: 'ECHO', y: 10, signalOut: true }, { label: 'GND', y: 25 }];
        } else if (config.model.includes('DHT')) {
            pins = [{ label: 'VCC', y: -15 }, { label: 'DATA', y: 0, signalOut: true }, { label: 'GND', y: 15 }];
        } else {
            pins = [{ label: 'VCC', y: -15 }, { label: 'OUT', y: 0, signalOut: true }, { label: 'GND', y: 15 }];
        }

        const espY = 400 - 150 + (idx * 60);

        return (
            <g key={`sensor_${s.id}`}>
                <g transform={`translate(${sX}, ${sY})`}>
                    <rect x="-70" y="-85" width="140" height="170" fill="#0c0c14" stroke={isDanger && config.model.includes('Flame') ? "#ff0000" : "#1e1e2e"} className={isDanger && config.model.includes('Flame') ? "animate-pulse" : ""} strokeWidth="2" rx="8" />
                    <text x="0" y="-68" fill="#aaa" fontSize="10" fontFamily="sans-serif" textAnchor="middle" fontWeight="bold">{config.model}</text>
                    <text x="0" y="-55" fill="#fff" fontSize="12" fontFamily="sans-serif" textAnchor="middle" fontWeight="black">{s.name}</text>
                    
                    <foreignObject x="-65" y="-45" width="130" height="90">
                        <div className="flex flex-col items-center w-full text-white font-mono p-1">
                            <div className="flex justify-between w-full items-center mb-[2px]">
                                <div className="flex items-center gap-1">
                                    {isDanger && config.icon === '⚠️' && <span className="text-[10px]">⚠️</span>}
                                    {isDanger && config.icon === '💀' && <span className="text-[10px]">💀</span>}
                                    {config.icon === '🌡️' && <span className="text-[10px]">🌡️</span>}
                                    <span className="text-[14px] font-bold" style={{color: levelColor}}>{val}{config.unit}</span>
                                </div>
                                <div className="flex items-center gap-1.5 bg-gray-900/50 px-1.5 py-0.5 rounded border border-gray-700">
                                    <span className="text-[8px] font-bold tracking-wider" style={{color: levelColor}}>{activeZoneLabel}</span>
                                    <div className={`w-2 h-2 rounded-full ${isDanger ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : isWarning ? 'bg-yellow-400 shadow-[0_0_8px_#facc15]' : 'bg-green-500 shadow-[0_0_8px_#22c55e]'}`}></div>
                                </div>
                            </div>
                            
                            <div className="relative w-full h-10 flex flex-col justify-center">
                                <div className="absolute w-full top-0 h-full pointer-events-none mt-[8px]">
                                    {config.triggerAbove !== undefined ? (
                                        <>
                                            <div className="absolute top-[8px] w-0.5 h-3 bg-yellow-400 z-10" style={{left: `${config.safeBelow}%`}}></div>
                                            <div className="absolute top-[8px] w-0.5 h-3 bg-red-500 z-10" style={{left: `${config.triggerAbove}%`}}></div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="absolute top-[8px] w-0.5 h-3 bg-red-500 z-10" style={{left: `${config.triggerBelow}%`}}></div>
                                            <div className="absolute top-[8px] w-0.5 h-3 bg-yellow-400 z-10" style={{left: `${config.safeAbove}%`}}></div>
                                        </>
                                    )}
                                </div>
                                <input 
                                     title={`${s.name} value slider`}
                                     aria-label={`${s.name} value slider`}
                                     type="range" min="0" max={config.unit === 'ppm' ? 500 : 100} value={val} 
                                     onChange={(e)=>setSensorStates((prev:any)=>({...prev, [s.id]: parseInt(e.target.value)}))}
                                     className="w-full appearance-none h-1.5 rounded-lg cursor-pointer z-20 relative outline-none custom-slider block mt-2"
                                     style={{
                                         background: config.triggerAbove !== undefined ? 
                                             `linear-gradient(to right, #22c55e 0%, #22c55e ${config.unit === 'ppm' ? (config.safeBelow/5) : config.safeBelow}%, #facc15 ${config.unit === 'ppm' ? (config.safeBelow/5) : config.safeBelow}%, #facc15 ${config.unit === 'ppm' ? (config.triggerAbove/5) : config.triggerAbove}%, #ef4444 ${config.unit === 'ppm' ? (config.triggerAbove/5) : config.triggerAbove}%, #ef4444 100%)` : 
                                             `linear-gradient(to right, #ef4444 0%, #ef4444 ${config.triggerBelow}%, #facc15 ${config.triggerBelow}%, #facc15 ${config.safeAbove}%, #22c55e ${config.safeAbove}%, #22c55e 100%)`
                                     }}
                                     disabled={!isSystemOn}
                                />
                                <div className="absolute top-[28px] w-full flex text-[6px] font-bold text-gray-400 pointer-events-none uppercase">
                                    {config.triggerAbove !== undefined ? (
                                        <>
                                            <span className="absolute text-green-500" style={{left: `${config.unit === 'ppm' ? (config.safeBelow/10) : config.safeBelow / 2}%`, transform: 'translateX(-50%)'}}>{config.zones[0]}</span>
                                            <span className="absolute text-yellow-500" style={{left: `${config.unit === 'ppm' ? (config.safeBelow+config.triggerAbove)/10 : (config.safeBelow + config.triggerAbove) / 2}%`, transform: 'translateX(-50%)'}}>{config.zones[1]}</span>
                                            <span className="absolute text-red-500" style={{left: `${config.unit === 'ppm' ? (config.triggerAbove+500)/10 : (config.triggerAbove + 100) / 2}%`, transform: 'translateX(-50%)'}}>{config.zones[2]}</span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="absolute text-red-500" style={{left: `${config.triggerBelow / 2}%`, transform: 'translateX(-50%)'}}>{config.zones[0]}</span>
                                            <span className="absolute text-yellow-500" style={{left: `${(config.triggerBelow + config.safeAbove) / 2}%`, transform: 'translateX(-50%)'}}>{config.zones[1]}</span>
                                            <span className="absolute text-green-500" style={{left: `${(config.safeAbove + 100) / 2}%`, transform: 'translateX(-50%)'}}>{config.zones[2]}</span>
                                        </>
                                    )}
                                </div>
                            </div>
                            <div className="flex justify-between w-full text-[8px] font-bold tracking-tighter mt-1 text-gray-500 uppercase">
                                <span>{config.lowLabel}</span>
                                <span>{config.highLabel}</span>
                            </div>
                        </div>
                    </foreignObject>

                    {pins.map((p, i) => (
                        <g key={i}>
                            <line x1="70" y1={p.y} x2="85" y2={p.y} stroke="#00d4ff" strokeWidth="2" />
                            <text x="65" y={p.y + 4} fill="#fff" fontSize="9" fontFamily="monospace" textAnchor="end">{p.label}</text>
                        </g>
                    ))}
                </g>

                {drawVccGnd(sX + 85, sY + pins.find(p => p.label === 'VCC')!.y, 'up', isSystemOn, s.id)}
                {drawVccGnd(sX + 85, sY + pins.find(p => p.label === 'GND')!.y, 'down', isSystemOn, s.id)}
                
                {(() => {
                    const dataPin = pins.find(p => p.signalOut);
                    if (!dataPin) return null;
                    const wColor = s.data === 'analog' ? '#ff8800' : s.data === 'i2c' ? '#4444ff' : '#ffdd00';
                    const wLabel = s.data === 'analog' ? 'ANALOG' : s.data === 'i2c' ? 'I2C_SDA' : 'DATA';
                    return drawLine(sX + 85, sY + dataPin.y, 600 - 60, espY, wColor, wLabel, isOn && isDanger, `${s.id}_data`);
                })()}

                <line x1={600 - 80} y1={espY} x2={600 - 60} y2={espY} stroke="#00d4ff" strokeWidth="2" />
                <text x={600 - 85} y={espY + 4} fill="#fff" fontSize="10" fontFamily="monospace" textAnchor="end">{s.pin}</text>
            </g>
        );
    };

    const isTriggered = (s: any) => {
        const val = sensorStates[s.id] || 0;
        const config = getSensorConfig(s);
        if (config.triggerAbove !== undefined) return val > config.triggerAbove;
        if (config.triggerBelow !== undefined) return val < config.triggerBelow;
        return false;
    };

    const isSystemTriggered = activeSpec.sensors?.some((s: any) => isTriggered(s));
    
    const renderActuator = (a: any, idx: number) => {
        const aX = 1000;
        const aY = 200 + (idx * 160);
        const isActive = isSystemOn && isSystemTriggered;
        const name = a.name.toLowerCase();
        
        let pins: {label: string, y: number, signalIn?: boolean}[] = [];
        let symbolContent: React.JSX.Element;

        const actFill = isActive ? "#00d4ff" : "none";
        const strokeColor = "#00d4ff";

        if (name.includes('relay')) {
            pins = [{label: 'IN', y: 0, signalIn: true}, {label: 'VCC', y: -20}, {label: 'GND', y: 20}];
            symbolContent = (
                <g>
                    <rect x="-30" y="-30" width="60" height="60" fill="none" stroke={strokeColor} strokeWidth="2" />
                    <rect x="-20" y="-15" width="15" height="30" fill={actFill} stroke={strokeColor} strokeWidth="2" />
                    <path d="M -20 -10 L -5 -5 M -20 0 L -5 5 M -20 10 L -5 15" stroke={isActive ? "#1a1a2e" : strokeColor} strokeWidth="1" />
                    <line x1="10" y1="-10" x2="25" y2="-10" stroke={strokeColor} strokeWidth="2" />
                    <line x1="10" y1="-10" x2={isActive ? "25" : "5"} y2={isActive ? "-10" : "10"} stroke={strokeColor} strokeWidth="2" />
                    <line x1="5" y1="10" x2="25" y2="10" stroke={strokeColor} strokeWidth="2" />
                </g>
            );
        } else if (name.includes('led')) {
            pins = [{label: 'A', y: 0, signalIn: true}, {label: 'K', y: 20}];
            symbolContent = (
                <g>
                    <polygon points="-10,-15 -10,15 10,0" fill={actFill} stroke={strokeColor} strokeWidth="2" />
                    <line x1="10" y1="-15" x2="10" y2="15" stroke={strokeColor} strokeWidth="2" />
                </g>
            );
        } else if (name.includes('buzzer')) {
            pins = [{label: 'IN', y: 0, signalIn: true}, {label: 'GND', y: 20}];
            symbolContent = (
                <g>
                     <rect x="-15" y="-10" width="30" height="20" fill={actFill} stroke={strokeColor} strokeWidth="2" />
                     <path d="M -15 -10 L -25 -20 L 25 -20 L 15 -10 Z" fill={actFill} stroke={strokeColor} strokeWidth="2" />
                </g>
            );
        } else if (name.includes('motor') || name.includes('pump')) {
            pins = [{label: 'IN+', y: -10, signalIn: true}, {label: 'IN-', y: 10}];
            symbolContent = (
                <g>
                     <circle cx="0" cy="0" r="20" fill={actFill} stroke={strokeColor} strokeWidth="2" />
                     <text x="0" y="5" fill={isActive ? "#1a1a2e" : strokeColor} fontSize="14" fontFamily="monospace" textAnchor="middle" fontWeight="bold">M</text>
                </g>
            );
        } else {
            pins = [{label: 'IN', y: 0, signalIn: true}, {label: 'VCC', y: -20}, {label: 'GND', y: 20}];
            symbolContent = (
                <g>
                    <rect x="-35" y="-30" width="70" height="60" fill={actFill} stroke={strokeColor} strokeWidth="2" />
                    <text x="0" y="-10" fill={isActive ? "#1a1a2e" : strokeColor} fontSize="11" fontFamily="monospace" textAnchor="middle">{a.name.split(' ')[0]}</text>
                </g>
            );
        }

        const espY = 400 - 150 + (idx * 60);

        return (
            <g key={`actuator_${a.id}`}>
                <g transform={`translate(${aX}, ${aY})`}>
                    <rect x="-60" y="-60" width="120" height="120" fill="#0c0c14" stroke={isActive ? "#00d4ff" : "#1e1e2e"} className={isActive ? "animate-pulse" : ""} strokeWidth="1" rx="8" />
                    <text x="0" y="-45" fill="#fff" fontSize="10" fontFamily="sans-serif" textAnchor="middle" fontWeight="black">{a.name}</text>
                    {symbolContent}
                    {isActive && name.includes('pump') && <text x="25" y="-15" fill="#00d4ff" fontSize="16" className="animate-bounce">💧</text>}
                    {isActive && name.includes('water') && !name.includes('pump') && <rect x="-10" y="0" width="20" height="15" fill="#00d4ff" opacity="0.5" ><animate attributeName="height" values="0;15;0" dur="2s" repeatCount="indefinite" /></rect>}
                    <text x="0" y="45" fill={isActive ? "#22c55e" : "#444"} fontSize="10" fontFamily="monospace" textAnchor="middle" fontWeight="bold">{isActive ? 'ACTIVE' : 'INACTIVE'}</text>
                    
                    {pins.map((p, i) => (
                        <g key={i}>
                            <line x1="-70" y1={p.y} x2="-60" y2={p.y} stroke="#00d4ff" strokeWidth="2" />
                            <text x="-75" y={p.y + 4} fill="#fff" fontSize="9" fontFamily="monospace" textAnchor="end">{p.label}</text>
                        </g>
                    ))}
                </g>
                
                {(() => {
                   const inPin = pins.find(p => p.signalIn);
                   if (!inPin) return null;
                   const wColor = a.data === 'i2c' ? '#4444ff' : '#ffdd00';
                   const wLabel = a.data === 'i2c' ? 'I2C_SCL' : 'PWM/DO';
                   return drawLine(600 + 60, espY, aX - 70, aY + inPin.y, wColor, wLabel, isActive, `${a.id}_in`);
                })()}
                
                {pins.find(p=>p.label === 'VCC') && drawVccGnd(aX - 70, aY + pins.find(p=>p.label==='VCC')!.y, 'up', isSystemOn, a.id)}
                {pins.find(p=>p.label.includes('GND') || p.label === 'K' || p.label === 'IN-') && drawVccGnd(aX - 70, aY + pins.find(p=>p.label.includes('GND')||p.label==='K'||p.label==='IN-')!.y, 'down', isSystemOn, a.id)}

                <line x1={600 + 60} y1={espY} x2={600 + 80} y2={espY} stroke="#00d4ff" strokeWidth="2" />
                <text x={600 + 85} y={espY + 4} fill="#fff" fontSize="10" fontFamily="monospace" textAnchor="start">{a.pin}</text>
            </g>
        );
    };

    return (
        <svg 
            viewBox="0 0 1200 800"
            className="w-full h-full bg-[#1a1a2e] cursor-grab active:cursor-grabbing"
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
        >
            <style>
                {`
                .custom-slider::-webkit-slider-thumb {
                    appearance: none;
                    width: 12px;
                    height: 12px;
                    background: #ffffff;
                    border: 2px solid #333;
                    border-radius: 50%;
                    cursor: pointer;
                    box-shadow: 0 0 4px rgba(0,0,0,0.5);
                }
                .custom-slider::-moz-range-thumb {
                    width: 12px;
                    height: 12px;
                    background: #ffffff;
                    border: 2px solid #333;
                    border-radius: 50%;
                    cursor: pointer;
                    box-shadow: 0 0 4px rgba(0,0,0,0.5);
                }
                `}
            </style>
            <g transform={`translate(${panX}, ${panY}) scale(${scale})`}>
                <line x1="50" y1="50" x2="1150" y2="50" stroke="#ff4444" strokeWidth="4" />
                <text x="50" y="40" fill="#fff" fontSize="11" fontFamily="monospace" fontWeight="bold">VCC 5V</text>

                <line x1="50" y1="750" x2="1150" y2="750" stroke="#666666" strokeWidth="4" />
                <text x="50" y="740" fill="#fff" fontSize="11" fontFamily="monospace" fontWeight="bold">GND</text>

                <g transform="translate(600, 400)">
                    <rect x="-60" y="-200" width="120" height="400" fill="#111" stroke="#00d4ff" strokeWidth="3" />
                    <rect x="-30" y="-195" width="60" height="50" fill="#444" stroke="#888" strokeWidth="1" />
                    <text x="0" y="-120" fill="#fff" fontSize="24" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">ESP32</text>
                </g>

                {activeSpec.sensors?.map((s:any, i:number) => renderSensor(s, i))}
                {activeSpec.actuators?.map((a:any, i:number) => renderActuator(a, i))}
            </g>
        </svg>
    );    
}
