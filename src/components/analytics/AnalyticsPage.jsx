import React from 'react';
import { motion } from 'framer-motion';
import { 
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area, LineChart, Line, ReferenceLine
} from 'recharts';
import { Shield, Activity, Users, Radio, Target, Zap, Server } from 'lucide-react';
import Card from '../ui/Card';
import toast from 'react-hot-toast';

const AnalyticsPage = () => {
  // Widget 1: Attack Vector Distribution
  const attackVectorData = [
    { name: 'Phishing', value: 34, fill: '#10b981' },
    { name: 'Exploit', value: 28, fill: '#059669' },
    { name: 'Brute Force', value: 22, fill: '#047857' },
    { name: 'Supply Chain', value: 16, fill: '#065f46' }
  ];

  // Widget 2: Analyst Performance
  const analystData = [
    { analyst: 'J. Smith', submitted: 142, validated: 138 },
    { analyst: 'A. Patel', submitted: 127, validated: 119 },
    { analyst: 'M. Chen', submitted: 98, validated: 94 },
    { analyst: 'R. Khan', submitted: 87, validated: 79 },
    { analyst: 'S. Lee', submitted: 73, validated: 71 }
  ];

  // Widget 3: Threat Velocity (7 days, threats/hr mock)
  const velocityData = [
    { hour: 'Mon', count: 120 },
    { hour: 'Tue', count: 210 },
    { hour: 'Wed', count: 180 },
    { hour: 'Thu', count: 290 },
    { hour: 'Fri', count: 340 },
    { hour: 'Sat', count: 230 },
    { hour: 'Sun', count: 410 }
  ];

  // Widget 4: False Positive Rate (30 days mock, 2-8%)
  const fpRateData = Array.from({ length: 30 }, (_, i) => ({
    day: i + 1,
    rate: Number((Math.random() * 6 + 2).toFixed(1))
  }));

  // Widget 5: MITRE ATT&CK HEATMAP
  const tactics = [
    { name: 'Initial Access', counts: [0, 4, 12, 22, 38], id: 'ta-ia' },
    { name: 'Execution', counts: [2, 1, 8, 17, 45], id: 'ta-ex' },
    { name: 'Persistence', counts: [0, 3, 14, 28, 9], id: 'ta-pe' },
    { name: 'Privilege Escalation', counts: [5, 2, 7, 12, 18], id: 'ta-pv' },
    { name: 'Defense Evasion', counts: [1, 5, 11, 26, 32], id: 'ta-de' },
    { name: 'Credential Access', counts: [0, 2, 9, 19, 41], id: 'ta-ca' },
    { name: 'Discovery', counts: [3, 4, 13, 15, 6], id: 'ta-di' },
    { name: 'Lateral Movement', counts: [0, 1, 6, 24, 19], id: 'ta-lm' },
    { name: 'Collection', counts: [12, 3, 5, 8, 2], id: 'ta-co' },
    { name: 'C2', counts: [0, 2, 15, 29, 52], id: 'ta-c2' },
    { name: 'Exfiltration', counts: [1, 4, 10, 18, 30], id: 'ta-ef' }
  ];

  const frequencyBuckets = [
    { label: '0', range: '0' },
    { label: '1-5', range: '1-5' },
    { label: '6-15', range: '6-15' },
    { label: '16-30', range: '16-30' },
    { label: '30+', range: '30+' }
  ];

  const getHeatmapColorClass = (val) => {
    if (val === 0) return 'bg-zinc-900 border-zinc-950 text-zinc-700';
    if (val <= 5) return 'bg-emerald-950/40 border-emerald-950 text-emerald-800';
    if (val <= 15) return 'bg-emerald-900/60 border-emerald-900/50 text-emerald-600';
    if (val <= 30) return 'bg-emerald-700/80 border-emerald-700/60 text-emerald-200 shadow-[inset_0_0_8px_rgba(16,185,129,0.15)]';
    return 'bg-emerald-500 text-black border-emerald-400 font-black shadow-[0_0_12px_rgba(16,185,129,0.3)]';
  };

  const handleHeatmapCellClick = (tactic, count) => {
    toast.success(`${count} techniques in ${tactic} — Active detections ongoing.`);
  };

  // Widget 6: Top Targeted Ports
  const topPortsData = [
    { port: '443 (HTTPS)', count: 2847 },
    { port: '80 (HTTP)', count: 1923 },
    { port: '22 (SSH)', count: 1456 },
    { port: '3389 (RDP)', count: 987 },
    { port: '445 (SMB)', count: 743 },
    { port: '21 (FTP)', count: 521 },
    { port: '3306 (MySQL)', count: 398 },
    { port: '6379 (Redis)', count: 287 },
    { port: '27017 (MongoDB)', count: 234 },
    { port: '8080 (HTTP-Alt)', count: 198 }
  ];

  // Widget 7: IoC Type Breakdown
  const iocTypeData = [
    { type: 'IP Address', count: 12847, fill: '#10b981' },
    { type: 'Domain', count: 8923, fill: '#059669' },
    { type: 'File Hash', count: 6234, fill: '#047857' },
    { type: 'URL', count: 4521, fill: '#065f46' }
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-white uppercase tracking-tighter">Security Analytics</h1>
        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Advanced telemetry & threat intelligence reporting</p>
      </div>

      {/* Grid of 7 Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        
        {/* WIDGET 1: Attack Vector Distribution */}
        <Card title="Attack Vector Distribution" subtitle="Normalized relative threat profile" className="flex flex-col h-96">
          <div className="flex-1 min-h-[180px] relative mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={attackVectorData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {attackVectorData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #064e3b', borderRadius: '4px', fontSize: '9px' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xs font-bold text-zinc-500 uppercase">Total Vectors</span>
              <span className="text-xl font-black text-white">100%</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4 px-2 font-mono text-[9px]">
            {attackVectorData.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.fill }} />
                <span className="text-zinc-400 uppercase tracking-tight truncate">{item.name}</span>
                <span className="text-emerald-500 font-bold ml-auto">{item.value}%</span>
              </div>
            ))}
          </div>
        </Card>

        {/* WIDGET 2: Analyst Performance */}
        <Card title="Analyst Performance" subtitle="Submissions vs Validated Records" className="h-96">
          <div className="h-full min-h-[260px] mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analystData} margin={{ bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#064e3b" opacity={0.1} vertical={false} />
                <XAxis dataKey="analyst" stroke="#064e3b" fontSize={9} tick={{ fill: '#71717a' }} />
                <YAxis stroke="#064e3b" fontSize={9} tick={{ fill: '#71717a' }} />
                <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #064e3b', borderRadius: '4px', fontSize: '9px' }} />
                <Bar dataKey="submitted" fill="#10b981" radius={[2, 2, 0, 0]} />
                <Bar dataKey="validated" fill="#6ee7b7" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* WIDGET 3: Threat Velocity */}
        <Card title="Threat Velocity" subtitle="Daily ingress incident timeline" className="h-96">
          <div className="h-full min-h-[260px] mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={velocityData} margin={{ bottom: 20 }}>
                <defs>
                  <linearGradient id="areaColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#064e3b" opacity={0.1} vertical={false} />
                <XAxis dataKey="hour" stroke="#064e3b" fontSize={9} tick={{ fill: '#71717a' }} />
                <YAxis stroke="#064e3b" fontSize={9} tick={{ fill: '#71717a' }} />
                <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #064e3b', borderRadius: '4px', fontSize: '9px' }} />
                <Area type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#areaColor)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* WIDGET 4: False Positive Rate */}
        <Card title="False Positive Rate" subtitle="Telemetry verification threshold" className="h-96">
          <div className="h-full min-h-[260px] mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={fpRateData} margin={{ bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#064e3b" opacity={0.1} vertical={false} />
                <XAxis dataKey="day" stroke="#064e3b" fontSize={8} tick={{ fill: '#71717a' }} />
                <YAxis stroke="#064e3b" fontSize={9} tick={{ fill: '#71717a' }} unit="%" domain={[0, 10]} />
                <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #064e3b', borderRadius: '4px', fontSize: '9px' }} />
                <ReferenceLine y={5} stroke="#ef4444" strokeWidth={1} strokeDasharray="3 3" label={{ value: 'Target Max (5%)', fill: '#ef4444', fontSize: 8, position: 'top' }} />
                <Line type="monotone" dataKey="rate" stroke="#10b981" strokeWidth={1.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* WIDGET 5: MITRE ATT&CK HEATMAP */}
        <Card title="MITRE ATT&CK Heatmap" subtitle="Active tactics detection frequency" className="h-96 overflow-hidden flex flex-col">
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 mt-2">
            <div className="space-y-2">
              <div className="grid grid-cols-6 gap-1 border-b border-emerald-900/10 pb-1 font-mono text-[8px] text-zinc-500 uppercase">
                <span className="col-span-2">Tactic</span>
                {frequencyBuckets.map((bucket, bIdx) => (
                  <span key={bIdx} className="text-center">{bucket.label}</span>
                ))}
              </div>
              
              <div className="space-y-1.5 font-mono">
                {tactics.map((tactic) => (
                  <div key={tactic.id} className="grid grid-cols-6 gap-1 items-center">
                    <span className="col-span-2 text-[9px] text-zinc-400 truncate uppercase leading-none" title={tactic.name}>{tactic.name}</span>
                    {tactic.counts.map((val, cIdx) => (
                      <button
                        key={cIdx}
                        onClick={() => handleHeatmapCellClick(tactic.name, val)}
                        className={`py-2 text-[8px] rounded border transition-all hover:scale-105 active:scale-95 text-center ${getHeatmapColorClass(val)}`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          <div className="flex justify-between items-center border-t border-emerald-900/10 pt-3 mt-3 px-1 text-[8px] font-mono text-zinc-500 uppercase">
            <span>Detections</span>
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-sm bg-zinc-900 border border-zinc-950" />
                <span>0</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-sm bg-emerald-950/40 border border-emerald-950" />
                <span>1-5</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-sm bg-emerald-900/60 border border-emerald-900/50" />
                <span>6-15</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-sm bg-emerald-700/80 border border-emerald-700/60" />
                <span>16-30</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-sm bg-emerald-500" />
                <span>30+</span>
              </div>
            </div>
          </div>
        </Card>

        {/* WIDGET 6: Top Targeted Ports */}
        <Card title="Top Targeted Ports" subtitle="Connection attempts per ingress interface" className="h-96">
          <div className="h-full min-h-[260px] mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topPortsData} layout="vertical" margin={{ left: -10, right: 10, top: 0, bottom: 20 }}>
                <XAxis type="number" stroke="#064e3b" fontSize={8} tick={{ fill: '#71717a' }} />
                <YAxis type="category" dataKey="port" stroke="#064e3b" fontSize={9} tick={{ fill: '#71717a' }} width={80} />
                <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #064e3b', borderRadius: '4px', fontSize: '9px' }} />
                <Bar dataKey="count" fill="#10b981" radius={[0, 2, 2, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* WIDGET 7: IoC Type Breakdown */}
        <Card title="IoC Type Breakdown" subtitle="Distribution of threat indicators" className="h-96">
          <div className="h-full min-h-[260px] mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={iocTypeData} margin={{ bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#064e3b" opacity={0.1} vertical={false} />
                <XAxis dataKey="type" stroke="#064e3b" fontSize={9} tick={{ fill: '#71717a' }} />
                <YAxis stroke="#064e3b" fontSize={9} tick={{ fill: '#71717a' }} />
                <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #064e3b', borderRadius: '4px', fontSize: '9px' }} />
                <Bar dataKey="count" fill="#10b981" radius={[2, 2, 0, 0]}>
                  {iocTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

      </div>
    </div>
  );
};

export default AnalyticsPage;
