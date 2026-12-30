import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, ShieldAlert, Cpu, Database, Activity, Wifi, Lock, Zap, Server, Code, FileText, AlertTriangle } from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { useEnterpriseDefenseWebSocket } from '../../hooks/useWebSocket';

const EnterpriseDefenseDashboard = () => {
  const [activeTab, setActiveTab] = useState('supply-chain');
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    supplyChain: { scanned: 4521, vulnerable: 3, critical: 1, lastScan: '10m ago' },
    wiper: { activeNodes: 124, blockedWipers: 2, integrity: '100%' },
    zeroDay: { apiCalls: '2.4M', anomaliesDetected: 14, blockedExploits: 2 },
    aiDefense: { adversarialAttempts: 432, modelsDefended: 5, confidence: '99.9%' }
  });

  const [zeroDayEvents, setZeroDayEvents] = useState([
    { endpoint: 'POST /api/v1/auth/sso', attack: 'Unknown Structure (Zero-Day)', conf: '98.4%', action: 'TCP Drop & IP Ban' },
    { endpoint: 'GET /api/v2/benefits/sync', attack: 'BOLA / Broken Auth', conf: '94.1%', action: 'Rate Limited & Flagged' },
    { endpoint: 'POST /api/graphql', attack: 'Deep Nested Query (DoS)', conf: '99.9%', action: 'Query Rejected' }
  ]);

  useEnterpriseDefenseWebSocket((event) => {
    if (event.type === 'zero_day_blocked') {
      setMetrics(prev => ({
        ...prev,
        zeroDay: {
          ...prev.zeroDay,
          anomaliesDetected: prev.zeroDay.anomaliesDetected + 1,
          blockedExploits: prev.zeroDay.blockedExploits + 1,
        }
      }));
      setZeroDayEvents(prev => [
        { 
          endpoint: event.endpoint || 'Unknown', 
          attack: event.attack || 'Anomaly Detected', 
          conf: event.score ? `${(event.score * 100).toFixed(1)}%` : '99.0%', 
          action: 'TCP Drop & IP Ban' 
        },
        ...prev
      ].slice(0, 10)); // Keep last 10
    }
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  const TABS = [
    { id: 'supply-chain', label: 'Supply Chain & Third-Party', icon: Database },
    { id: 'wiper', label: 'Anti-Wiper Engine', icon: Server },
    { id: 'zero-day', label: 'Zero-Day & API Security', icon: Code },
    { id: 'ai-defense', label: 'Autonomous AI Defense', icon: Cpu }
  ];

  const renderSupplyChain = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Dependencies Scanned', val: metrics.supplyChain.scanned, color: 'text-emerald-500' },
          { label: 'Vulnerable Packages', val: metrics.supplyChain.vulnerable, color: 'text-amber-500' },
          { label: 'Critical Supply Chain Threats', val: metrics.supplyChain.critical, color: 'text-red-500' },
          { label: 'Last Scan Time', val: metrics.supplyChain.lastScan, color: 'text-blue-500' }
        ].map((s, i) => (
          <div key={i} className="p-4 bg-black border border-emerald-900/20 rounded-xl">
            <p className="text-[10px] text-zinc-500 font-bold uppercase mb-1">{s.label}</p>
            <p className={`text-2xl font-black ${s.color}`}>{s.val}</p>
          </div>
        ))}
      </div>
      <Card title="Live Third-Party Monitoring" subtitle="Detecting Typosquatting & Compromised Vendors">
        <div className="space-y-3 mt-4">
          {[
            { pkg: 'react-dom-core (Typosquat)', vendor: 'NPM Public', status: 'BLOCKED', risk: 'CRITICAL', time: '2m ago' },
            { pkg: 'aws-sdk-utils v2.1', vendor: 'Internal Proxy', status: 'QUARANTINED', risk: 'HIGH', time: '14m ago' },
            { pkg: 'vendor-cloud-storage-agent', vendor: 'Third-Party Vendor API', status: 'MONITORING', risk: 'LOW', time: '1h ago' }
          ].map((item, i) => (
            <div key={i} className="flex justify-between items-center p-3 bg-zinc-950/50 border border-emerald-900/10 rounded-lg">
              <div className="flex items-center gap-3">
                <ShieldAlert className={`w-5 h-5 ${item.status === 'BLOCKED' ? 'text-red-500' : 'text-amber-500'}`} />
                <div>
                  <p className="text-xs font-bold text-white uppercase">{item.pkg}</p>
                  <p className="text-[10px] text-zinc-500 uppercase">{item.vendor} • {item.time}</p>
                </div>
              </div>
              <Badge severity={item.risk} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );

  const renderWiperDefense = () => (
    <div className="space-y-6">
      <div className="flex gap-4 p-4 bg-red-950/10 border border-red-900/30 rounded-xl items-center">
        <AlertTriangle className="w-8 h-8 text-red-500" />
        <div>
          <h3 className="text-sm font-black text-red-500 uppercase">Wiper Protection Active</h3>
          <p className="text-xs text-red-400/80">Real-time system destruction prevention is engaged across 124 endpoints.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Volume Integrity Monitor" subtitle="Tracking unauthorized mass deletions">
          <div className="space-y-4 mt-4">
            <div className="flex justify-between text-xs font-bold text-zinc-400">
              <span>C:\Windows\System32</span>
              <span className="text-emerald-500">100% Intact</span>
            </div>
            <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: '100%' }} className="bg-emerald-500 h-full" />
            </div>
            <div className="flex justify-between text-xs font-bold text-zinc-400 mt-2">
              <span>/var/log & /etc</span>
              <span className="text-emerald-500">100% Intact</span>
            </div>
            <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: '100%' }} className="bg-emerald-500 h-full" />
            </div>
          </div>
        </Card>
        <Card title="Wiper Heuristics Engine" subtitle="Kernel-level API Call Monitoring">
          <div className="space-y-3 mt-4">
            <div className="p-3 bg-black border border-emerald-900/20 rounded-lg flex justify-between items-center">
              <span className="text-xs font-bold text-zinc-400 uppercase">Mass File Encryption/Deletion</span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded">BLOCKED</span>
            </div>
            <div className="p-3 bg-black border border-emerald-900/20 rounded-lg flex justify-between items-center">
              <span className="text-xs font-bold text-zinc-400 uppercase">Master Boot Record (MBR) Overwrite</span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded">BLOCKED</span>
            </div>
            <div className="p-3 bg-black border border-emerald-900/20 rounded-lg flex justify-between items-center">
              <span className="text-xs font-bold text-zinc-400 uppercase">Shadow Copy Deletion (vssadmin)</span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded">BLOCKED</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );

  const renderZeroDay = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="text-center p-6">
          <Code className="w-8 h-8 text-blue-500 mx-auto mb-2" />
          <p className="text-3xl font-black text-white">{metrics.zeroDay.apiCalls}</p>
          <p className="text-[10px] font-bold text-zinc-500 uppercase mt-1">API Calls Inspected (24h)</p>
        </Card>
        <Card className="text-center p-6 border-amber-500/30">
          <Activity className="w-8 h-8 text-amber-500 mx-auto mb-2" />
          <p className="text-3xl font-black text-white">{metrics.zeroDay.anomaliesDetected}</p>
          <p className="text-[10px] font-bold text-zinc-500 uppercase mt-1">Behavioral Anomalies</p>
        </Card>
        <Card className="text-center p-6 border-emerald-500/30">
          <Shield className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
          <p className="text-3xl font-black text-white">{metrics.zeroDay.blockedExploits}</p>
          <p className="text-[10px] font-bold text-zinc-500 uppercase mt-1">Zero-Days Blocked</p>
        </Card>
      </div>
      <Card title="Unsecured API & Zero-Day Mitigation" subtitle="ML-Powered Payload Inspection">
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-emerald-900/20 text-zinc-500 uppercase">
                <th className="py-2 px-3">Endpoint</th>
                <th className="py-2 px-3">Attack Type</th>
                <th className="py-2 px-3">ML Confidence</th>
                <th className="py-2 px-3">Action Taken</th>
              </tr>
            </thead>
            <tbody>
              {zeroDayEvents.map((row, i) => (
                <tr key={i} className="border-b border-emerald-900/10 hover:bg-emerald-950/10 transition-colors">
                  <td className="py-3 px-3 font-mono text-zinc-300">{row.endpoint}</td>
                  <td className="py-3 px-3 text-red-400">{row.attack}</td>
                  <td className="py-3 px-3 text-emerald-500 font-bold">{row.conf}</td>
                  <td className="py-3 px-3"><span className="text-[9px] bg-black border border-emerald-500/50 text-emerald-500 px-2 py-1 rounded">{row.action}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );

  const renderAIDefense = () => (
    <div className="space-y-6">
      <div className="flex items-center gap-4 p-6 bg-gradient-to-r from-emerald-950/40 to-blue-950/40 border border-emerald-500/20 rounded-xl">
        <div className="p-4 bg-black rounded-full border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
          <Cpu className="w-8 h-8 text-emerald-400" />
        </div>
        <div>
          <h2 className="text-lg font-black text-white uppercase tracking-wider">Autonomous AI-Driven Defense</h2>
          <p className="text-xs text-zinc-400 mt-1">Our defensive ML agents are actively countering offensive AI agents at machine speed.</p>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Adversarial ML Detection" subtitle="Defending against AI-driven probing">
          <div className="space-y-4 mt-4">
            <div className="flex justify-between items-center">
              <span className="text-xs text-zinc-400 uppercase font-bold">High-Speed API Probing (AI Agent)</span>
              <span className="text-xs text-red-500 font-black">INTERCEPTED</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-zinc-400 uppercase font-bold">Polymorphic Malware Generation</span>
              <span className="text-xs text-red-500 font-black">NEUTRALIZED</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-zinc-400 uppercase font-bold">LLM Prompt Injection (Data Theft)</span>
              <span className="text-xs text-red-500 font-black">BLOCKED</span>
            </div>
          </div>
        </Card>
        <Card title="Defense Agent Status" subtitle="Active models in deployment">
           <div className="space-y-4 mt-4">
              {[
                { name: 'Behavioral Anomaly Model (LGBM)', status: 'ACTIVE', version: 'v4.2.1' },
                { name: 'Adversarial Prompt Firewall (NLP)', status: 'ACTIVE', version: 'v1.9.0' },
                { name: 'Network Payload Classifier (CNN)', status: 'ACTIVE', version: 'v3.0.5' }
              ].map((model, i) => (
                <div key={i} className="flex justify-between items-center p-2 bg-black border border-emerald-900/20 rounded">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-[10px] font-bold text-white uppercase">{model.name}</span>
                  </div>
                  <span className="text-[9px] text-zinc-500">{model.version}</span>
                </div>
              ))}
           </div>
        </Card>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white uppercase tracking-tighter flex items-center gap-2">
            <Shield className="w-6 h-6 text-emerald-500" />
            Enterprise Defense Center
          </h1>
          <p className="text-xs text-zinc-400 uppercase tracking-widest mt-1">Next-Gen Protection Against Modern Threats</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto gap-2 border-b border-emerald-900/20 pb-px hide-scrollbar">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 text-[10px] font-black uppercase tracking-widest transition-all border-b-2 whitespace-nowrap
              ${activeTab === tab.id 
                ? 'border-emerald-500 text-emerald-400 bg-emerald-950/20' 
                : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-white/5'}`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="mt-6">
        {activeTab === 'supply-chain' && renderSupplyChain()}
        {activeTab === 'wiper' && renderWiperDefense()}
        {activeTab === 'zero-day' && renderZeroDay()}
        {activeTab === 'ai-defense' && renderAIDefense()}
      </div>
    </div>
  );
};

export default EnterpriseDefenseDashboard;
