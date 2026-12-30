import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Shield, Globe, MapPin, Eye, Compass, Zap } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';

const ThreatMap = () => {
  const [layers, setLayers] = useState({ origins: true, targets: false, arcs: true });
  const [timeDay, setTimeDay] = useState(45);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1); // 1x, 5x, 10x
  
  const timerRef = useRef(null);

  // Auto playback management
  useEffect(() => {
    if (playing) {
      const intervalMs = speed === 1 ? 500 : speed === 5 ? 100 : 50;
      timerRef.current = setInterval(() => {
        setTimeDay(prev => (prev < 90 ? prev + 1 : 0));
      }, intervalMs);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [playing, speed]);

  const toggleLayer = (layer) => {
    setLayers(prev => ({ ...prev, [layer]: !prev[layer] }));
  };

  // Top 10 Countries Data
  const topCountries = [
    { rank: 1, name: 'China', flag: '🇨🇳', count: 12482, percent: 92 },
    { rank: 2, name: 'Russia', flag: '🇷🇺', count: 9841, percent: 78 },
    { rank: 3, name: 'DPRK', flag: '🇰🇵', count: 8740, percent: 69 },
    { rank: 4, name: 'Iran', flag: '🇮🇷', count: 5410, percent: 48 },
    { rank: 5, name: 'Ukraine', flag: '🇺🇦', count: 4820, percent: 42 },
    { rank: 6, name: 'USA', flag: '🇺🇸', count: 3910, percent: 35 },
    { rank: 7, name: 'Brazil', flag: '🇧🇷', count: 2840, percent: 26 },
    { rank: 8, name: 'Netherlands', flag: '🇳🇱', count: 2190, percent: 20 },
    { rank: 9, name: 'India', flag: '🇮🇳', count: 1840, percent: 17 },
    { rank: 10, name: 'Germany', flag: '🇩🇪', count: 1450, percent: 13 }
  ];

  // Threat Origin Points (20 points: x, y, size, name)
  const origins = [
    { x: 720, y: 140, r: 8, name: 'Russia - Moscow Node', severity: 'critical' },
    { x: 780, y: 180, r: 12, name: 'China - Beijing Node', severity: 'critical' },
    { x: 650, y: 150, r: 6, name: 'Ukraine - Kyiv Relay', severity: 'high' },
    { x: 680, y: 200, r: 5, name: 'Iran - Tehran C2', severity: 'high' },
    { x: 810, y: 160, r: 7, name: 'North Korea - Pyongyang GW', severity: 'critical' },
    
    { x: 740, y: 110, r: 4, name: 'Siberia - Botnet Relay', severity: 'medium' },
    { x: 790, y: 240, r: 5, name: 'Vietnam - Hanoi Ingress', severity: 'medium' },
    { x: 695, y: 175, r: 6, name: 'Turkey - Ankara proxy', severity: 'high' },
    { x: 580, y: 120, r: 4, name: 'Sweden - Stockholm VPN', severity: 'medium' },
    { x: 500, y: 170, r: 3, name: 'Morocco - Rabat IP', severity: 'low' },
    
    { x: 535, y: 235, r: 4, name: 'Nigeria - Lagos phishing host', severity: 'medium' },
    { x: 565, y: 295, r: 3, name: 'South Africa - Pretoria Node', severity: 'low' },
    { x: 300, y: 320, r: 5, name: 'Brazil - Sao Paulo Scanner', severity: 'medium' },
    { x: 230, y: 290, r: 4, name: 'Colombia - Bogota Host', severity: 'low' },
    { x: 190, y: 160, r: 5, name: 'USA - Chicago VPS', severity: 'medium' },
    
    { x: 120, y: 145, r: 6, name: 'USA - Seattle C2', severity: 'high' },
    { x: 580, y: 160, r: 4, name: 'Romania - Bucharest relay', severity: 'medium' },
    { x: 620, y: 215, r: 3, name: 'Saudi Arabia - Riyadh Host', severity: 'low' },
    { x: 750, y: 390, r: 4, name: 'Australia - Sydney Scanner', severity: 'low' },
    { x: 775, y: 210, r: 3, name: 'Hong Kong - HK Node', severity: 'medium' }
  ];

  // Target Points (5 coordinates)
  const targets = [
    { x: 180, y: 180, name: 'USA Target - Washington DC', r: 5 },
    { x: 540, y: 140, name: 'UK Target - London', r: 5 },
    { x: 590, y: 145, name: 'Germany Target - Frankfurt', r: 5 },
    { x: 565, y: 155, name: 'France Target - Paris', r: 5 },
    { x: 820, y: 175, name: 'Japan Target - Tokyo', r: 5 }
  ];

  // Arc paths based on origin indices and target indices
  const attackArcs = [
    { from: origins[0], to: targets[0], id: 'arc-1' }, // Russia -> USA
    { from: origins[1], to: targets[0], id: 'arc-2' }, // China -> USA
    { from: origins[4], to: targets[4], id: 'arc-3' }, // NK -> Japan
    { from: origins[3], to: targets[2], id: 'arc-4' }, // Iran -> Germany
    { from: origins[2], to: targets[1], id: 'arc-5' }, // Ukraine -> UK
    { from: origins[12], to: targets[0], id: 'arc-6' } // Brazil -> USA
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-white uppercase tracking-tighter">Global Threat Map</h1>
        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Live cyber attack ingress telemetry</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Panel: Top Countries */}
        <div className="w-full lg:w-72 flex-shrink-0">
          <Card title="Ingress Heat Indicator" subtitle="Threat index by origin country" className="h-full">
            <div className="space-y-3 mt-4 overflow-y-auto max-h-[460px] pr-2 custom-scrollbar">
              {topCountries.map((c) => (
                <div key={c.rank} className="space-y-1 font-mono">
                  <div className="flex justify-between items-center text-[10px] font-bold text-zinc-400">
                    <div className="flex items-center gap-1.5">
                      <span className="text-emerald-500">#{c.rank}</span>
                      <span>{c.flag}</span>
                      <span className="uppercase text-white">{c.name}</span>
                    </div>
                    <span>{c.count.toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-zinc-950 border border-emerald-950/20 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full shadow-[0_0_6px_#10b981]" style={{ width: `${c.percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Center/Right Panel: Map and Scrubber */}
        <div className="flex-1 flex flex-col gap-4">
          {/* Map Container */}
          <div className="relative bg-[#080d14] border border-emerald-950/30 rounded-2xl overflow-hidden shadow-2xl min-h-[420px] flex flex-col justify-between">
            
            {/* Header controls inside Map */}
            <div className="p-4 z-10 flex justify-between items-start pointer-events-none">
              <div className="bg-black/80 backdrop-blur-md border border-emerald-900/20 p-3 rounded-xl flex items-center gap-3">
                <Compass className="w-5 h-5 text-emerald-500 animate-pulse" />
                <div>
                  <p className="text-[9px] font-black text-zinc-500 uppercase">Operational Zone</p>
                  <p className="text-xs font-black text-white uppercase tracking-wider">CYBERSPACE CORE SYSTEM</p>
                </div>
              </div>

              {/* Toggle Controls (Pills) */}
              <div className="flex gap-2 pointer-events-auto bg-black/80 backdrop-blur-md border border-emerald-900/20 p-1.5 rounded-xl">
                {[
                  { key: 'origins', label: 'Origins', color: 'text-red-500 border-red-500/20 bg-red-950/10' },
                  { key: 'targets', label: 'Targets', color: 'text-blue-400 border-blue-500/20 bg-blue-950/10' },
                  { key: 'arcs', label: 'Attack Arcs', color: 'text-emerald-400 border-emerald-500/20 bg-emerald-950/10' }
                ].map(ctrl => (
                  <button
                    key={ctrl.key}
                    onClick={() => toggleLayer(ctrl.key)}
                    className={`px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5
                      ${layers[ctrl.key] ? `${ctrl.color} border-current opacity-100 shadow-[0_0_8px_currentColor]` : 'text-zinc-600 border-zinc-900 bg-transparent opacity-50 hover:opacity-80'}`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{ctrl.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Pure SVG Map */}
            <div className="w-full flex-1 flex items-center justify-center p-4">
              <svg className="w-full h-auto max-h-[380px]" viewBox="0 0 900 500">
                {/* Background Rect */}
                <rect width="900" height="500" fill="#060b11" />
                <path d="M0,0 H900 V500 H0 Z" fill="none" stroke="#10b98108" strokeWidth="2" strokeDasharray="10 10" />

                {/* Continental outlines (Rough stylized polygons for that retro cyber terminal look) */}
                <g fill="#111c2a" stroke="#10b98115" strokeWidth="1">
                  {/* North America */}
                  <polygon points="100,80 340,80 380,180 260,180 200,240 180,240 100,160 80,140" />
                  {/* South America */}
                  <polygon points="200,245 280,245 290,290 270,360 210,460 170,410 160,320" />
                  {/* Europe */}
                  <polygon points="440,90 590,90 610,180 500,200 450,160" />
                  {/* Africa */}
                  <polygon points="460,210 590,210 630,300 580,440 500,440 450,300" />
                  {/* Asia */}
                  <polygon points="595,80 840,80 860,260 760,320 680,310 615,185" />
                  {/* Australia */}
                  <polygon points="760,350 850,350 830,440 750,440" />
                </g>

                {/* Attack Arcs */}
                {layers.arcs && (
                  <g>
                    {attackArcs.map((arc) => {
                      const dx = arc.to.x - arc.from.x;
                      const dy = arc.to.y - arc.from.y;
                      const dr = Math.sqrt(dx * dx + dy * dy);
                      return (
                        <g key={arc.id}>
                          <path
                            d={`M${arc.from.x},${arc.from.y} A${dr},${dr * 1.2} 0 0,1 ${arc.to.x},${arc.to.y}`}
                            fill="none"
                            stroke="#ef4444"
                            strokeWidth="1.5"
                            strokeDasharray="6,4"
                            className="animated-arc-line"
                            opacity="0.6"
                          />
                        </g>
                      );
                    })}
                  </g>
                )}

                {/* Target Dots (Blue) */}
                {layers.targets && (
                  <g>
                    {targets.map((t, idx) => (
                      <g key={idx} className="target-dot-group">
                        <circle cx={t.x} cy={t.y} r={t.r * 2} fill="#3b82f6" opacity="0.15" className="animate-ping" style={{ transformOrigin: `${t.x}px ${t.y}px` }} />
                        <circle cx={t.x} cy={t.y} r={t.r} fill="#3b82f6" stroke="#60a5fa" strokeWidth="1.5" />
                        <circle cx={t.x} cy={t.y} r={1.5} fill="#ffffff" />
                      </g>
                    ))}
                  </g>
                )}

                {/* Threat Origin Dots (Red) */}
                {layers.origins && (
                  <g>
                    {origins.map((o, idx) => (
                      <g key={idx} className="origin-dot-group">
                        <circle cx={o.x} cy={o.y} r={o.r * 1.5} fill="#ef4444" opacity="0.1" className="animate-pulse" style={{ transformOrigin: `${o.x}px ${o.y}px` }} />
                        <circle cx={o.x} cy={o.y} r={o.r * 0.8} fill="#ef4444" stroke="#fca5a5" strokeWidth="1" />
                      </g>
                    ))}
                  </g>
                )}
              </svg>
            </div>

            {/* Footer metadata inside Map */}
            <div className="p-4 border-t border-emerald-950/20 bg-black/40 flex justify-between items-center text-[8px] font-mono text-zinc-500 uppercase tracking-widest">
              <div className="flex gap-4">
                <span>Ingress nodes: {origins.length}</span>
                <span>Active Targets: {targets.length}</span>
              </div>
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>SYNC STATE: DECENTRALIZED COMPLIANT</span>
              </span>
            </div>
          </div>

          {/* Time Scrubber Controls */}
          <div className="p-5 rounded-2xl bg-zinc-950/50 border border-emerald-900/10 flex flex-col md:flex-row items-center gap-4 justify-between font-mono">
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => setPlaying(!playing)}
                className="w-10 h-10 rounded-full flex items-center justify-center bg-emerald-500 text-black border border-emerald-400 hover:shadow-[0_0_12px_#10b981] transition-all"
              >
                {playing ? <Pause className="w-4 h-4 fill-black" /> : <Play className="w-4 h-4 fill-black ml-0.5" />}
              </button>
              <div>
                <span className="text-[9px] font-black text-zinc-500 uppercase">TIMELINE BUFFER</span>
                <p className="text-xs font-black text-emerald-500 uppercase">DAY {timeDay} OF 90</p>
              </div>
            </div>

            {/* Progress Range slider */}
            <div className="flex-1 w-full max-w-md flex items-center gap-3">
              <span className="text-[10px] text-zinc-600">D00</span>
              <input
                type="range"
                min="0"
                max="90"
                value={timeDay}
                onChange={(e) => setTimeDay(Number(e.target.value))}
                className="w-full accent-emerald-500 bg-zinc-900 rounded-lg h-1.5 outline-none cursor-pointer"
              />
              <span className="text-[10px] text-emerald-500 font-bold">D90</span>
            </div>

            {/* Speed Selector */}
            <div className="flex items-center gap-2 bg-black border border-emerald-900/20 p-1 rounded-xl">
              {[1, 5, 10].map(s => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all
                    ${speed === s ? 'bg-emerald-600 text-black shadow' : 'text-zinc-500 hover:text-emerald-500'}`}
                >
                  {s}X
                </button>
              ))}
            </div>

          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .animated-arc-line {
          stroke-dasharray: 8, 6;
          animation: march 20s linear infinite;
        }
        @keyframes march {
          from {
            stroke-dashoffset: 200;
          }
          to {
            stroke-dashoffset: 0;
          }
        }
      `}} />
    </div>
  );
};

export default ThreatMap;
