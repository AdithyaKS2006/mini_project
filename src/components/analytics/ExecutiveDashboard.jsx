import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Cell } from 'recharts';
import { Shield, TrendingUp, TrendingDown, RefreshCw, FileDown, Globe, Award } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

const ExecutiveDashboard = () => {
  const [refreshCountdown, setRefreshCountdown] = useState(30);

  useEffect(() => {
    const t = setInterval(() => {
      setRefreshCountdown(c => (c > 0 ? c - 1 : 30));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const handleExportPDF = () => {
    toast.success("Preparing executive report PDF...");
  };

  // MoM Trends Mock Data
  const threatsData = [
    { name: 'Jan', value: 1240 },
    { name: 'Feb', value: 1580 },
    { name: 'Mar', value: 1320 },
    { name: 'Apr', value: 1890 },
    { name: 'May', value: 2100 },
    { name: 'Jun', value: 1847 }
  ];

  const mttdData = [
    { name: 'Jan', value: 47 },
    { name: 'Feb', value: 38 },
    { name: 'Mar', value: 42 },
    { name: 'Apr', value: 31 },
    { name: 'May', value: 28 },
    { name: 'Jun', value: 24 }
  ];

  const mttrData = [
    { name: 'Jan', value: 8.2 },
    { name: 'Feb', value: 6.5 },
    { name: 'Mar', value: 7.1 },
    { name: 'Apr', value: 5.8 },
    { name: 'May', value: 4.9 },
    { name: 'Jun', value: 4.2 }
  ];

  // Top 5 Threat Actors
  const threatActors = [
    { rank: 1, name: 'Lazarus Group', flag: '🇰🇵', country: 'DPRK', iocs: 47, confidence: 94 },
    { rank: 2, name: 'APT29 (Cozy Bear)', flag: '🇷🇺', country: 'Russia', iocs: 38, confidence: 87 },
    { rank: 3, name: 'Volt Typhoon', flag: '🇨🇳', country: 'China', iocs: 29, confidence: 82 },
    { rank: 4, name: 'Sandworm', flag: '🇷🇺', country: 'Russia', iocs: 21, confidence: 79 },
    { rank: 5, name: 'Scattered Spider', flag: '🇺🇸', country: 'USA', iocs: 14, confidence: 71 }
  ];

  // Regional Threat Breakdown
  const regionalData = [
    { region: 'East Asia', threats: 847 },
    { region: 'Eastern Europe', threats: 623 },
    { region: 'Middle East', threats: 384 },
    { region: 'Americas', threats: 291 },
    { region: 'Western Europe', threats: 198 },
    { region: 'Africa', threats: 87 }
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-white uppercase tracking-tighter">Executive Overview</h1>
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Strategic Threat Intelligence & Risk Posture</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-950/60 border border-emerald-900/10 text-[10px] font-mono text-zinc-400">
            <RefreshCw className="w-3.5 h-3.5 text-emerald-500 animate-spin" style={{ animationDuration: '4s' }} />
            <span>REFRESH IN <span className="text-emerald-500 font-bold">{refreshCountdown}S</span></span>
          </div>
          <Button onClick={handleExportPDF} size="sm" className="flex items-center gap-2">
            <FileDown className="w-4 h-4" />
            <span>EXPORT PDF</span>
          </Button>
        </div>
      </div>

      {/* Row 1: Business Risk Score (Full Width) */}
      <Card className="flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-zinc-950 to-zinc-900/40 border border-red-500/10 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-red-600/30" />
        <p className="text-[11px] font-black text-zinc-500 uppercase tracking-[0.2em] mb-4">Enterprise Business Risk Score</p>
        <div className="relative w-48 h-48">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 200 200">
            {/* Background Arc */}
            <circle
              cx="100"
              cy="100"
              r="80"
              fill="none"
              stroke="#18181b"
              strokeWidth="16"
            />
            {/* Value Arc (73%) */}
            <motion.circle
              cx="100"
              cy="100"
              r="80"
              fill="none"
              stroke="#dc2626"
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray="502"
              initial={{ strokeDashoffset: 502 }}
              animate={{ strokeDashoffset: 135.5 }}
              transition={{ duration: 1.5, ease: "easeOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-5xl font-black text-white leading-none">73<span className="text-lg text-zinc-500 font-normal">/100</span></span>
            <span className="text-[10px] font-black text-red-500 uppercase tracking-widest mt-2 px-2 py-0.5 rounded bg-red-950/30 border border-red-500/20">HIGH RISK</span>
          </div>
        </div>
        <p className="text-xs text-zinc-400 max-w-md mt-6 uppercase leading-relaxed font-mono">
          AGGREGATED SECURITY POSTURE INDEX DERIVED FROM CONTRACT FRAUD VECTORS, HOST TELEMETRY DETONATIONS, AND IOC VELOCITY DEVIATIONS.
        </p>
      </Card>

      {/* Row 2: MoM Trends (Grid of 3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Threats Detected */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-[10px] font-black text-zinc-500 uppercase tracking-wider">Threats Detected (MoM)</span>
              <div className="flex items-center gap-1 text-emerald-500 bg-emerald-950/20 border border-emerald-950 px-1.5 py-0.5 rounded text-[10px] font-bold">
                <TrendingUp className="w-3 h-3" />
                <span>+14.8%</span>
              </div>
            </div>
            <p className="text-2xl font-black text-white tracking-tighter">1,847</p>
          </div>
          <div className="h-28 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={threatsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#064e3b" opacity={0.2} vertical={false} />
                <XAxis dataKey="name" stroke="#064e3b" fontSize={9} tick={{ fill: '#52525b' }} />
                <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #064e3b', borderRadius: '4px', fontSize: '9px' }} />
                <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* MTTD */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-[10px] font-black text-zinc-500 uppercase tracking-wider">Mean Time to Detect (MTTD)</span>
              <div className="flex items-center gap-1 text-emerald-500 bg-emerald-950/20 border border-emerald-955 px-1.5 py-0.5 rounded text-[10px] font-bold">
                <TrendingDown className="w-3 h-3" />
                <span>-24%</span>
              </div>
            </div>
            <p className="text-2xl font-black text-white tracking-tighter">24m</p>
          </div>
          <div className="h-28 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mttdData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#064e3b" opacity={0.2} vertical={false} />
                <XAxis dataKey="name" stroke="#064e3b" fontSize={9} tick={{ fill: '#52525b' }} />
                <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #064e3b', borderRadius: '4px', fontSize: '9px' }} />
                <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* MTTR */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-[10px] font-black text-zinc-500 uppercase tracking-wider">Mean Time to Respond (MTTR)</span>
              <div className="flex items-center gap-1 text-emerald-500 bg-emerald-950/20 border border-emerald-955 px-1.5 py-0.5 rounded text-[10px] font-bold">
                <TrendingDown className="w-3 h-3" />
                <span>-18%</span>
              </div>
            </div>
            <p className="text-2xl font-black text-white tracking-tighter">4.2h</p>
          </div>
          <div className="h-28 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mttrData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#064e3b" opacity={0.2} vertical={false} />
                <XAxis dataKey="name" stroke="#064e3b" fontSize={9} tick={{ fill: '#52525b' }} />
                <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #064e3b', borderRadius: '4px', fontSize: '9px' }} />
                <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Row 3: Actors & ROI/Region grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Top 5 Threat Actors */}
        <div className="lg:col-span-2 space-y-6">
          <Card title="Top Targeted Threat Actors" subtitle="Identified active campaign attributions" className="h-full">
            <div className="space-y-3 mt-4">
              {threatActors.map((actor) => (
                <div key={actor.rank} className="p-4 rounded-xl bg-zinc-950/50 border border-emerald-900/10 flex items-center justify-between hover:border-emerald-500/20 transition-all font-mono">
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-black text-emerald-500">#{actor.rank}</span>
                    <div>
                      <h4 className="text-xs font-black text-white uppercase">{actor.name}</h4>
                      <p className="text-[9px] font-bold text-zinc-500 uppercase mt-0.5">
                        {actor.flag} {actor.country}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6 text-right">
                    <div>
                      <p className="text-[8px] font-bold text-zinc-500 uppercase mb-0.5">IOCS</p>
                      <span className="text-xs font-black text-emerald-500 px-2 py-0.5 rounded bg-emerald-950/30 border border-emerald-500/20">{actor.iocs}</span>
                    </div>
                    <div>
                      <p className="text-[8px] font-bold text-zinc-500 uppercase mb-0.5">Confidence</p>
                      <span className="text-xs font-black text-white">{actor.confidence}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right: ROI & Regional */}
        <div className="space-y-6 flex flex-col justify-between">
          {/* ROI Card */}
          <Card className="bg-gradient-to-br from-emerald-950/30 to-black border border-emerald-500/10 relative overflow-hidden p-6 flex flex-col justify-between h-48">
            <div className="absolute top-0 right-0 p-3 text-emerald-500/20"><Award className="w-12 h-12" /></div>
            <div>
              <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-1">Defense ROI Assessment</p>
              <h3 className="text-4xl font-black text-emerald-500 tracking-tighter">$4.2M</h3>
              <p className="text-xs font-bold text-white uppercase mt-2">BREACH COSTS AVOIDED THIS MONTH</p>
            </div>
            <div className="border-t border-emerald-900/10 pt-3">
              <p className="text-[8px] font-bold text-zinc-500 uppercase leading-normal">
                BASED ON 847K IOCS VERIFIED × $4.45M IBM AVG. BREACH COST × 0.1% PREVENTION RATE
              </p>
              <div className="flex items-center gap-1 text-emerald-500 font-bold text-[9px] uppercase mt-1">
                <TrendingUp className="w-3 h-3" />
                <span>+12% vs last month</span>
              </div>
            </div>
          </Card>

          {/* Regional Threat Breakdown */}
          <Card title="Regional Ingress Vectors" subtitle="Telemetry origin mapping" className="flex-1 min-h-[220px]">
            <div className="h-full min-h-[160px] mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={regionalData} layout="vertical" margin={{ left: -10, right: 10, top: 0, bottom: 0 }}>
                  <XAxis type="number" stroke="#064e3b" fontSize={8} tick={{ fill: '#52525b' }} hide />
                  <YAxis type="category" dataKey="region" stroke="#064e3b" fontSize={9} tick={{ fill: '#71717a' }} width={80} />
                  <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #064e3b', borderRadius: '4px', fontSize: '9px' }} />
                  <Bar dataKey="threats" fill="#10b981" radius={[0, 4, 4, 0]}>
                    {regionalData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#047857'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ExecutiveDashboard;
