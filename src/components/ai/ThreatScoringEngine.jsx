import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip 
} from 'recharts';
import { 
  ShieldAlert, Cpu, ArrowUp, ArrowDown, Save, Loader2, Sparkles, Sliders, Globe, ShieldQuestion 
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

const ThreatScoringEngine = () => {
  const [industry, setIndustry] = useState('Financial Services');
  const [weights, setWeights] = useState({ network: 70, endpoint: 60, cloud: 45, ot: 20 });
  const [sensitivity, setSensitivity] = useState('Balanced');
  const [saving, setSaving] = useState(false);
  
  // High fidelity default preview dataset
  const [previewData, setPreviewData] = useState({
    critical: 12,
    high: 28,
    medium: 35,
    low: 25
  });

  const INDUSTRIES = [
    'Financial Services', 'Healthcare', 'Government', 'Energy/Utilities', 'Retail', 
    'Manufacturing', 'Technology', 'Education', 'Legal', 'Telecommunications', 
    'Defense', 'Critical Infrastructure'
  ];

  const SENSITIVITY_OPTIONS = ['Aggressive', 'Balanced', 'Conservative'];

  // Base dataset representing original scores
  const [iocList, setIocList] = useState([
    { ioc: '185.220.101.45', type: 'IP', orig: 88 },
    { ioc: 'a3f8c21d.onion', type: 'Domain', orig: 76 },
    { ioc: 'npmregistr.io', type: 'Domain', orig: 58 },
    { ioc: '10.0.0.123', type: 'IP', orig: 64 },
    { ioc: 'c2-beacon.ru', type: 'Domain', orig: 92 },
    { ioc: 'e3b0c442...a2f8', type: 'Hash', orig: 81 },
    { ioc: '192.168.1.205', type: 'IP', orig: 52 },
    { ioc: 'bad-gateway.net', type: 'Domain', orig: 70 },
    { ioc: '0b4f8c21...84bf', type: 'Hash', orig: 94 },
    { ioc: '172.16.42.8', type: 'IP', orig: 62 },
    { ioc: 'powershell-bypass.ps1', type: 'File', orig: 85 },
    { ioc: '185.220.101.99', type: 'IP', orig: 73 },
    { ioc: 'malicious-registry.cn', type: 'Domain', orig: 79 },
    { ioc: 'system32-injector.dll', type: 'File', orig: 90 },
    { ioc: '10.0.0.42', type: 'IP', orig: 55 },
    { ioc: 'd3b073a5...76cd', type: 'Hash', orig: 67 },
    { ioc: 'exfil-bucket.s3.aws', type: 'Domain', orig: 83 },
    { ioc: '192.168.4.15', type: 'IP', orig: 50 },
    { ioc: 'shadow-agent.exe', type: 'File', orig: 87 },
    { ioc: 'update-service.lnk', type: 'File', orig: 69 },
  ]);

  // Adjust scores dynamically based on weight parameters
  const getScoredIocs = () => {
    return iocList.map((item, idx) => {
      // Deterministic shift dependent on weights
      let multiplier = 1;
      if (item.type === 'IP' || item.type === 'Domain') {
        multiplier = (weights.network + weights.cloud) / 115; // default is 1.0
      } else if (item.type === 'File' || item.type === 'Hash') {
        multiplier = (weights.endpoint + weights.ot) / 80;
      }
      
      // Sensitivity offset
      let sensOffset = 0;
      if (sensitivity === 'Aggressive') sensOffset = 6;
      if (sensitivity === 'Conservative') sensOffset = -5;

      const delta = Math.round((multiplier - 1) * 15 + sensOffset + Math.sin(idx) * 3);
      // Clamp delta between -15 and 20
      const clampedDelta = Math.max(-15, Math.min(20, delta));
      const nextScore = Math.max(1, Math.min(100, item.orig + clampedDelta));
      
      const getSeverity = (score) => {
        if (score >= 85) return 'Critical';
        if (score >= 70) return 'High';
        if (score >= 50) return 'Medium';
        return 'Low';
      };

      const origSev = getSeverity(item.orig);
      const nextSev = getSeverity(nextScore);

      return {
        ...item,
        nextScore,
        delta: clampedDelta,
        origSev,
        nextSev,
        changed: origSev !== nextSev
      };
    });
  };

  const scoredIocsList = getScoredIocs();

  // Dynamic distribution counts computed from scored indicators
  const computedAfter = () => {
    let crit = 0, hi = 0, med = 0, lo = 0;
    scoredIocsList.forEach(item => {
      if (item.nextScore >= 85) crit++;
      else if (item.nextScore >= 70) hi++;
      else if (item.nextScore >= 50) med++;
      else lo++;
    });
    const total = scoredIocsList.length;
    return [
      { name: 'Critical', value: Math.round((crit / total) * 100), color: '#ef4444' },
      { name: 'High', value: Math.round((hi / total) * 100), color: '#f97316' },
      { name: 'Medium', value: Math.round((med / total) * 100), color: '#eab308' },
      { name: 'Low', value: Math.round((lo / total) * 100), color: '#3b82f6' }
    ];
  };

  const beforeDonut = [
    { name: 'Critical', value: 12, color: '#ef4444' },
    { name: 'High', value: 28, color: '#f97316' },
    { name: 'Medium', value: 35, color: '#eab308' },
    { name: 'Low', value: 25, color: '#3b82f6' }
  ];

  const afterDonut = computedAfter();
  const critDiff = afterDonut[0].value - beforeDonut[0].value;

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast.success("Configuration saved. Re-scoring 847K IoCs in background...");
      setPreviewData({
        critical: afterDonut[0].value,
        high: afterDonut[1].value,
        medium: afterDonut[2].value,
        low: afterDonut[3].value
      });
    }, 2000);
  };

  const getSeverityStyle = (sev) => {
    switch (sev) {
      case 'Critical': return 'text-red-500 font-black';
      case 'High': return 'text-orange-500 font-bold';
      case 'Medium': return 'text-amber-500 font-bold';
      default: return 'text-blue-500';
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-white uppercase tracking-tighter">Threat Scoring Engine</h1>
        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Autonomous threat severity weighting controls</p>
      </div>

      {/* Row 1: Configurations & Pie Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        
        {/* Scoring Configuration Left Column */}
        <Card title="Scoring Configuration" subtitle="Fine-tune network priorities and detection bounds">
          <div className="space-y-6 mt-4 font-mono text-xs uppercase">
            
            {/* 1. Industry Dropdown */}
            <div className="space-y-2">
              <label className="text-[8px] font-bold text-zinc-500 block">Industry Vertical</label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 outline-none focus:border-emerald-500 font-bold"
              >
                {INDUSTRIES.map(ind => (
                  <option key={ind} value={ind}>{ind}</option>
                ))}
              </select>
            </div>

            {/* 2. Asset priority weight sliders */}
            <div className="space-y-4">
              <span className="text-[8px] font-bold text-zinc-500 block border-b border-emerald-900/10 pb-1.5">Asset Priority Weights</span>
              
              <div className="space-y-3">
                {/* Slider 1 */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[9px] font-bold text-zinc-400">
                    <span className="flex items-center gap-1">🌐 Network Infrastructure</span>
                    <span className="text-emerald-400">{weights.network}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={weights.network}
                    onChange={(e) => setWeights({ ...weights, network: Number(e.target.value) })}
                    className="w-full accent-emerald-500 bg-zinc-900 h-1.5 rounded-lg outline-none cursor-pointer"
                  />
                </div>

                {/* Slider 2 */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[9px] font-bold text-zinc-400">
                    <span className="flex items-center gap-1">💻 Endpoint Devices</span>
                    <span className="text-emerald-400">{weights.endpoint}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={weights.endpoint}
                    onChange={(e) => setWeights({ ...weights, endpoint: Number(e.target.value) })}
                    className="w-full accent-emerald-500 bg-zinc-900 h-1.5 rounded-lg outline-none cursor-pointer"
                  />
                </div>

                {/* Slider 3 */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[9px] font-bold text-zinc-400">
                    <span className="flex items-center gap-1">☁️ Cloud Workloads</span>
                    <span className="text-emerald-400">{weights.cloud}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={weights.cloud}
                    onChange={(e) => setWeights({ ...weights, cloud: Number(e.target.value) })}
                    className="w-full accent-emerald-500 bg-zinc-900 h-1.5 rounded-lg outline-none cursor-pointer"
                  />
                </div>

                {/* Slider 4 */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[9px] font-bold text-zinc-400">
                    <span className="flex items-center gap-1">⚙️ OT/ICS Systems</span>
                    <span className="text-emerald-400">{weights.ot}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={weights.ot}
                    onChange={(e) => setWeights({ ...weights, ot: Number(e.target.value) })}
                    className="w-full accent-emerald-500 bg-zinc-900 h-1.5 rounded-lg outline-none cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* 3. Detection Sensitivity */}
            <div className="space-y-2">
              <label className="text-[8px] font-bold text-zinc-500 block">Detection Sensitivity</label>
              <div className="grid grid-cols-3 gap-2">
                {SENSITIVITY_OPTIONS.map(opt => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSensitivity(opt)}
                    className={`p-3 border rounded-xl font-black uppercase text-[9px] tracking-tight transition-all
                      ${sensitivity === opt ? 'bg-emerald-600 border-emerald-500 text-black shadow' : 'bg-black border-zinc-900 text-zinc-500 hover:text-emerald-500'}`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Save button */}
            <Button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-4 mt-6 flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>SYNCHRONIZING MODEL PRIORS...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>SAVE THREAT PRIORS CONFIG</span>
                </>
              )}
            </Button>

          </div>
        </Card>

        {/* Score Preview Chart Right Column */}
        <Card title="Score Distribution Preview" subtitle="Threat metrics adjustment forecast analysis">
          <div className="flex flex-col h-full justify-between mt-4 font-mono uppercase text-xs">
            
            {/* Pie Charts Grid */}
            <div className="grid grid-cols-2 gap-4 flex-1 items-center justify-items-center">
              
              {/* Before Donut */}
              <div className="flex flex-col items-center">
                <span className="text-[8px] font-black text-zinc-500 uppercase tracking-wider mb-2">Original Profile</span>
                <div className="w-[150px] h-[150px] relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={beforeDonut}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={60}
                        dataKey="value"
                      >
                        {beforeDonut.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center Text */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center font-black leading-none text-white">
                    <span className="text-xl">100%</span>
                    <span className="text-[6px] text-zinc-500 mt-1 uppercase">Profile</span>
                  </div>
                </div>
              </div>

              {/* After Donut */}
              <div className="flex flex-col items-center">
                <span className="text-[8px] font-black text-emerald-400 uppercase tracking-wider mb-2">Simulated Profile</span>
                <div className="w-[150px] h-[150px] relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={afterDonut}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={60}
                        dataKey="value"
                      >
                        {afterDonut.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center Text */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center font-black leading-none text-emerald-400">
                    <span className="text-xl">MOD</span>
                    <span className="text-[6px] text-emerald-500 mt-1 uppercase">Forecast</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Bottom delta display */}
            <div className="p-4 bg-zinc-950/60 border border-emerald-900/10 rounded-2xl flex items-center gap-3 text-[10px] font-black uppercase text-zinc-400 leading-normal mt-4">
              <Sparkles className="w-5 h-5 text-emerald-400 flex-shrink-0 animate-bounce" />
              <div>
                <span>Predicted Profile Delta Change</span>
                <p className="text-white mt-0.5">
                  {critDiff >= 0 ? `+${critDiff}%` : `${critDiff}%`} Critical severity indicators surfaced relative to the active deployment config model.
                </p>
              </div>
            </div>

          </div>
        </Card>

      </div>

      {/* Row 2: Impact Table */}
      <Card title="Re-Ranked IoC Preview" subtitle="Top 20 indicators re-scored with new weighted parameters">
        <div className="overflow-x-auto w-full mt-4 custom-scrollbar">
          <table className="w-full border-collapse text-left font-mono">
            <thead>
              <tr className="border-b border-emerald-900/10 text-[9px] font-black text-zinc-500 uppercase">
                <th className="pb-3 pl-2">Indicator Identifier</th>
                <th className="pb-3">Type</th>
                <th className="pb-3 text-center">Original Score</th>
                <th className="pb-3 text-center">New Score</th>
                <th className="pb-3 text-center">Delta</th>
                <th className="pb-3 text-right pr-2">Severity Transition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/5 text-xs">
              {scoredIocsList.map((item, idx) => (
                <tr key={idx} className="hover:bg-zinc-950/20 transition-all font-mono">
                  <td className="py-3 pl-2 text-white font-bold">{item.ioc}</td>
                  <td className="py-3">
                    <span className="text-[8px] bg-zinc-900 border border-emerald-950 text-emerald-500 px-1.5 py-0.5 rounded font-black uppercase">
                      {item.type}
                    </span>
                  </td>
                  <td className="py-3 text-center text-zinc-500 font-bold">{item.orig}</td>
                  <td className="py-3 text-center text-white font-black">{item.nextScore}</td>
                  <td className="py-3 text-center">
                    <div className="flex justify-center items-center gap-1">
                      {item.delta > 0 ? (
                        <>
                          <ArrowUp className="w-3 h-3 text-emerald-500" />
                          <span className="text-emerald-500 font-bold">+{item.delta}</span>
                        </>
                      ) : item.delta < 0 ? (
                        <>
                          <ArrowDown className="w-3 h-3 text-red-500" />
                          <span className="text-red-500 font-bold">{item.delta}</span>
                        </>
                      ) : (
                        <span className="text-zinc-600 font-bold">-</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 text-right pr-2">
                    {item.changed ? (
                      <span className="text-[10px] font-black bg-orange-950/20 border border-orange-500/20 px-2 py-0.5 rounded uppercase text-orange-400">
                        {item.origSev} → {item.nextSev}
                      </span>
                    ) : (
                      <span className="text-[9px] text-zinc-600 uppercase font-bold">No Change</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default ThreatScoringEngine;
