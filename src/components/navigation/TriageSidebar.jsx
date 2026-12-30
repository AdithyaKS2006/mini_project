import React, { useState } from 'react';
import { ChevronRight, Sparkles } from 'lucide-react';
import { useThreatWebSocket } from '../../hooks/useWebSocket';

const TriageSidebar = ({ isOpen, onClose, onOpen, navigate }) => {
  const [recommendations, setRecommendations] = useState([
    { id: 'r1', priority: 'P1', text: 'Investigate 185.220.101.45 — matches known Lazarus Group infrastructure', confidence: 94 },
    { id: 'r2', priority: 'P2', text: 'Validate c2-server.ru domain against passive DNS records', confidence: 87 },
    { id: 'r3', priority: 'P3', text: 'Correlate Emotet hash with INC-2024-001 evidence locker', confidence: 79 },
    { id: 'r4', priority: 'P4', text: 'Submit 3 unverified IPs to blockchain for consensus', confidence: 65 },
    { id: 'r5', priority: 'P5', text: 'Review low-severity IoCs older than 7 days for expiry', confidence: 51 },
  ]);

  useThreatWebSocket(
    (newThreat) => {
      const priority = newThreat.severity === 'CRITICAL' ? 'P1' : 
                       newThreat.severity === 'HIGH' ? 'P2' : 
                       newThreat.severity === 'MEDIUM' ? 'P3' : 'P4';
      
      const newRec = {
        id: `r_${Date.now()}`,
        priority: priority,
        text: `Investigate ${newThreat.indicator || newThreat.title || 'New Threat'} — ${newThreat.description || newThreat.type || 'Anomaly detected'}`,
        confidence: newThreat.confidence || Math.floor(Math.random() * 20) + 75
      };
      
      setRecommendations(prev => [newRec, ...prev].slice(0, 10));
    },
    null
  );

  const dismissRecommendation = (id) => {
    setRecommendations(prev => prev.filter(r => r.id !== id));
  };

  const priorities = {
    P1: 'bg-red-900/20 text-red-500 border-red-500/30',
    P2: 'bg-orange-900/20 text-orange-500 border-orange-500/30',
    P3: 'bg-yellow-900/20 text-yellow-500 border-yellow-500/30',
    P4: 'bg-blue-900/20 text-blue-500 border-blue-500/30',
    P5: 'bg-zinc-900/40 text-zinc-500 border-zinc-500/30',
  };

  if (!isOpen) return (
    <div className="w-12 flex flex-col items-center pt-4 bg-zinc-950 border-l border-emerald-900/20">
      <button onClick={onOpen} className="p-2 text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-all">
        <ChevronRight className="w-5 h-5 rotate-180" />
      </button>
      <div className="mt-8 [writing-mode:vertical-lr] text-[10px] font-black text-emerald-900 uppercase tracking-[0.4em]">Triage Assistant</div>
    </div>
  );

  return (
    <div className="w-72 flex-shrink-0 bg-zinc-950 border-l border-emerald-900/20 flex flex-col h-screen md:h-auto overflow-y-auto custom-scrollbar">
      <div className="p-4 border-b border-emerald-900/10 bg-black flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-500" />
          <h3 className="text-xs font-black text-emerald-500 uppercase tracking-widest">Triage Assistant</h3>
        </div>
        <button onClick={onClose} className="text-zinc-500 hover:text-white transition-all"><ChevronRight className="w-4 h-4" /></button>
      </div>
      
      <div className="p-4 space-y-4">
        <div className="space-y-3">
          {recommendations.map(r => (
            <div key={r.id} className="p-4 rounded-xl bg-black border border-emerald-900/10 space-y-3 group hover:border-emerald-500/30 transition-all">
              <div className="flex justify-between items-center">
                <span className={`px-1.5 py-0.5 rounded text-[8px] font-black border ${priorities[r.priority]}`}>{r.priority}</span>
                <span className="text-[8px] font-black text-emerald-900 uppercase">{r.confidence}% Confidence</span>
              </div>
              <p className="text-[10px] font-bold text-zinc-400 leading-relaxed uppercase tracking-tight">{r.text}</p>
              <div className="flex gap-2">
                <button 
                  onClick={() => navigate('threat-feed')} 
                  className="flex-1 py-1.5 rounded bg-emerald-600 text-black text-[8px] font-black uppercase hover:bg-emerald-500 transition-colors"
                >Investigate</button>
                <button 
                  onClick={() => dismissRecommendation(r.id)}
                  className="flex-1 py-1.5 rounded bg-zinc-900 text-zinc-500 text-[8px] font-black uppercase hover:text-white transition-colors"
                >Dismiss</button>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 rounded-xl bg-emerald-950/10 border border-emerald-900/20 space-y-2">
          <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Context Summary</p>
          <p className="text-[9px] font-bold text-zinc-500 leading-relaxed uppercase">
            Heuristic analysis indicates a 24% increase in C2 infrastructure mapping over the last 6 hours. High correlation with previous APT28 signatures.
          </p>
        </div>

        <div className="space-y-2 pt-4">
          <p className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em] mb-3">Quick Guru Queries</p>
          {['Explain Lazarus Group TTPs', 'CVE lookup for this hash', 'MITRE mapping for C2', 'Generate IOC report'].map(q => (
            <button key={q} onClick={() => navigate('guru')} className="w-full text-left p-2 rounded bg-zinc-900 border border-emerald-900/10 text-[8px] font-black text-zinc-500 hover:text-emerald-500 hover:border-emerald-500 transition-all uppercase tracking-tighter">
              {q}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TriageSidebar;
