import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Server, Wifi, WifiOff, Plus, Copy, CheckCheck,
  Activity, Shield, AlertTriangle, Clock, RefreshCw,
  Terminal, Globe, Loader2, X, ChevronDown, ChevronUp
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import apiClient from '../../utils/apiClient';

// ─── Register Agent Modal ─────────────────────────────────────────────────────

const RegisterModal = ({ assets, onClose, onRegistered }) => {
  const [name, setName] = useState('');
  const [osType, setOsType] = useState('linux');
  const [assetId, setAssetId] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setLoading(true);
    try {
      const res = await apiClient('/api/v1/agents/', {
        method: 'POST',
        body: JSON.stringify({ name, os_type: osType, asset_id: assetId || undefined }),
      });
      if (res.ok) {
        const data = await res.json();
        setResult(data);
        onRegistered?.();
      }
    } catch {}
    setLoading(false);
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-zinc-950 border border-emerald-900/30 rounded-2xl w-full max-w-lg"
      >
        <div className="p-4 border-b border-emerald-900/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <Plus className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-xs font-black text-white uppercase tracking-wider">Register New Agent</p>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {!result ? (
          <div className="p-4 space-y-4">
            <div>
              <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Server Name</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Payment Gateway Server"
                className="w-full bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-mono rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500/50"
              />
            </div>
            <div>
              <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Operating System</label>
              <select
                value={osType}
                onChange={e => setOsType(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500/50"
              >
                <option value="linux">Linux</option>
                <option value="windows">Windows</option>
                <option value="macos">macOS</option>
              </select>
            </div>
            <div>
              <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Link to Asset (Optional)</label>
              <select
                value={assetId}
                onChange={e => setAssetId(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500/50"
              >
                <option value="">— No asset —</option>
                {assets.map(a => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <button
              onClick={handleSubmit}
              disabled={loading || !name.trim()}
              className="w-full py-3 rounded-xl bg-emerald-500 text-black text-xs font-black uppercase tracking-wider hover:bg-emerald-400 transition-all disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Register Agent & Get API Key'}
            </button>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/20">
              <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest mb-1">✅ Agent Registered!</p>
              <p className="text-xs text-zinc-400">Save this API key — it is shown only once.</p>
            </div>
            <div>
              <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Your API Key</label>
              <div className="flex gap-2">
                <code className="flex-1 bg-black border border-zinc-800 text-emerald-400 text-[10px] font-mono rounded-xl px-3 py-2 break-all">
                  {result.api_key}
                </code>
                <button
                  onClick={() => handleCopy(result.api_key)}
                  className="p-2 text-zinc-500 hover:text-emerald-400 transition-colors border border-zinc-800 rounded-xl"
                >
                  {copied ? <CheckCheck className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Install Command (run on your server)</label>
              <div className="bg-black border border-zinc-800 rounded-xl p-3 flex items-start gap-2">
                <Terminal className="w-3 h-3 text-emerald-500 flex-shrink-0 mt-0.5" />
                <code className="text-[10px] font-mono text-zinc-300 break-all flex-1">
                  python3 cybersandbox_agent.py --key {result.api_key} --server http://localhost:8000 --id {result.agent_id}
                </code>
                <button
                  onClick={() => handleCopy(`python3 cybersandbox_agent.py --key ${result.api_key} --server http://localhost:8000 --id ${result.agent_id}`)}
                  className="text-zinc-500 hover:text-emerald-400"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>
            </div>
            <button onClick={onClose} className="w-full py-2 text-xs font-black uppercase text-zinc-500 hover:text-white transition-colors">
              Done
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

// ─── Agent Card ───────────────────────────────────────────────────────────────

const AgentCard = ({ agent, index }) => {
  const [expanded, setExpanded] = useState(false);

  const statusConfig = {
    online:  { color: 'text-emerald-400', dot: 'bg-emerald-500', border: 'border-emerald-500/30', bg: 'bg-emerald-950/10' },
    offline: { color: 'text-red-400',     dot: 'bg-red-500',     border: 'border-red-500/20',     bg: 'bg-red-950/5' },
    warning: { color: 'text-amber-400',   dot: 'bg-amber-500',   border: 'border-amber-500/20',   bg: 'bg-amber-950/5' },
    unknown: { color: 'text-zinc-500',    dot: 'bg-zinc-600',    border: 'border-zinc-700/30',    bg: 'bg-zinc-900/20' },
  };

  const cfg = statusConfig[agent.status] || statusConfig.unknown;

  const formatTime = (ts) => {
    if (!ts) return 'Never';
    const d = new Date(ts);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return `${Math.floor(diff)}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className={`rounded-2xl border ${cfg.border} ${cfg.bg} overflow-hidden`}
    >
      <div className="p-4 flex items-center gap-4">
        {/* Status indicator */}
        <div className="flex-shrink-0 flex flex-col items-center gap-1">
          <div className={`w-3 h-3 rounded-full ${cfg.dot} ${agent.is_online ? 'animate-pulse' : ''}`} />
          <Server className={`w-5 h-5 ${cfg.color}`} />
        </div>

        {/* Agent info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-xs font-black text-white uppercase">{agent.name}</p>
            <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border ${cfg.border} ${cfg.color}`}>
              {agent.status}
            </span>
            <span className="text-[8px] font-bold text-zinc-600 uppercase">{agent.os_type}</span>
          </div>
          <p className="text-[10px] font-mono text-zinc-500 mt-0.5">
            {agent.hostname || 'hostname unknown'} {agent.ip_address ? `• ${agent.ip_address}` : ''}
          </p>
          {agent.asset && (
            <p className="text-[9px] font-bold text-blue-400 mt-0.5">
              🔗 {agent.asset}
            </p>
          )}
        </div>

        {/* Stats */}
        <div className="hidden md:flex gap-6 text-center flex-shrink-0">
          <div>
            <p className="text-[8px] font-black text-zinc-600 uppercase">Events Sent</p>
            <p className="text-sm font-black text-white">{agent.total_events_sent}</p>
          </div>
          <div>
            <p className="text-[8px] font-black text-zinc-600 uppercase">Threats Found</p>
            <p className={`text-sm font-black ${agent.threats_detected > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
              {agent.threats_detected}
            </p>
          </div>
          <div>
            <p className="text-[8px] font-black text-zinc-600 uppercase">Last Seen</p>
            <p className="text-[10px] font-black text-zinc-400">{formatTime(agent.last_heartbeat)}</p>
          </div>
        </div>

        <button onClick={() => setExpanded(e => !e)} className="text-zinc-600 hover:text-emerald-400 transition-colors">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-zinc-800/50"
          >
            <div className="p-4 bg-black/30 space-y-3">
              <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Agent Details</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Agent ID', val: agent.id?.slice(0, 8) + '...' },
                  { label: 'OS', val: agent.os_type },
                  { label: 'Total Events', val: agent.total_events_sent },
                  { label: 'Threats Detected', val: agent.threats_detected },
                ].map(({ label, val }) => (
                  <div key={label} className="p-2 rounded-xl bg-zinc-900 border border-zinc-800">
                    <p className="text-[8px] font-black text-zinc-600 uppercase">{label}</p>
                    <p className="text-xs font-black text-white mt-0.5">{val}</p>
                  </div>
                ))}
              </div>
              <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800">
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-2">
                  <Terminal className="w-3 h-3 inline mr-1" />Start Agent Command
                </p>
                <code className="text-[10px] font-mono text-emerald-400 break-all">
                  python3 cybersandbox_agent.py --id {agent.id} --server http://localhost:8000 --key YOUR_KEY --interval 60
                </code>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────

const SystemConnections = ({ navigate }) => {
  const [data, setData] = useState(null);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRegister, setShowRegister] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAgents = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const res = await apiClient('/api/v1/agents/');
      if (res.ok) setData(await res.json());
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, []);

  const fetchAssets = useCallback(async () => {
    try {
      const res = await apiClient('/api/v1/assets/');
      if (res.ok) { const d = await res.json(); setAssets(d.results || d); }
    } catch {}
  }, []);

  useEffect(() => { fetchAgents(); fetchAssets(); }, []);
  // Poll every 30 seconds to refresh online status
  useEffect(() => {
    const id = setInterval(() => fetchAgents(true), 30000);
    return () => clearInterval(id);
  }, [fetchAgents]);

  const agents = data?.results || [];

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20">
              <Server className="w-5 h-5 text-blue-400" />
            </div>
            <h1 className="text-2xl font-black text-white uppercase tracking-tight">System Connections</h1>
          </div>
          <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest ml-12">
            Live monitoring agents connected to your servers
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => fetchAgents(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-900/20 bg-emerald-950/10 text-emerald-400 text-xs font-black uppercase"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setShowRegister(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black uppercase hover:bg-emerald-400 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Connect Server
          </button>
        </div>
      </div>

      {/* How It Works Banner */}
      <div className="p-4 rounded-2xl border border-blue-900/20 bg-blue-950/5">
        <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest mb-2">How CyberSandbox Connects to Your Infrastructure</p>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {[
            { step: '1', title: 'Register', desc: 'Click "Connect Server" and name your server. CyberSandbox generates a unique API key.' },
            { step: '2', title: 'Install Agent', desc: 'Copy the one-line command and run it on your server. No root required for basic monitoring.' },
            { step: '3', title: 'Agent Monitors', desc: 'The agent watches network connections, auth logs, and processes every 60 seconds.' },
            { step: '4', title: 'Auto Prioritize', desc: 'Suspicious activity is auto-classified by ML and appears in your Priority Queue ranked by business risk.' },
          ].map(({ step, title, desc }) => (
            <div key={step} className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-500/20 border border-blue-500/30 flex items-center justify-center flex-shrink-0">
                <span className="text-[10px] font-black text-blue-400">{step}</span>
              </div>
              <div>
                <p className="text-[10px] font-black text-white uppercase">{title}</p>
                <p className="text-[9px] text-zinc-500 font-bold mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      {data && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total Agents', val: data.total, icon: Server, color: 'text-blue-400' },
            { label: 'Online Now', val: data.online, icon: Wifi, color: 'text-emerald-400' },
            { label: 'Offline', val: data.offline, icon: WifiOff, color: 'text-red-400' },
          ].map(({ label, val, icon: Icon, color }) => (
            <Card key={label}>
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{label}</p>
                  <p className={`text-3xl font-black tracking-tighter mt-1 ${color}`}>{val}</p>
                </div>
                <div className={`p-3 rounded-xl bg-black border border-emerald-900/10 ${color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Agents List */}
      <div className="space-y-3">
        {loading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
          </div>
        )}
        {!loading && agents.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 gap-3 border border-zinc-800 rounded-2xl">
            <Server className="w-10 h-10 text-zinc-700" />
            <p className="text-sm font-black text-white uppercase">No Servers Connected</p>
            <p className="text-xs text-zinc-600 font-bold uppercase tracking-widest text-center max-w-xs">
              Click "Connect Server" to register your first server and install the monitoring agent.
            </p>
            <button
              onClick={() => setShowRegister(true)}
              className="mt-2 px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black uppercase hover:bg-emerald-400 transition-all"
            >
              + Connect First Server
            </button>
          </div>
        )}
        {agents.map((agent, i) => (
          <AgentCard key={agent.id} agent={agent} index={i} />
        ))}
      </div>

      {/* Download Agent */}
      <Card title="Download Agent Script" subtitle="Install on any Linux/Windows/macOS server">
        <div className="mt-4 space-y-3">
          <p className="text-[10px] text-zinc-500 font-bold">
            The CyberSandbox agent is a lightweight Python script (~200 lines, no external dependencies).
            It monitors your server and sends suspicious activity here in real-time.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="/static/agent/cybersandbox_agent.py"
              download
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-900/20 text-emerald-400 text-xs font-black uppercase hover:bg-emerald-950/20 transition-all"
            >
              ⬇ Download Agent (Python)
            </a>
            <button
              onClick={() => navigate('priority-queue')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-800 text-zinc-400 text-xs font-black uppercase hover:text-white transition-all"
            >
              View Priority Queue →
            </button>
          </div>
        </div>
      </Card>

      {showRegister && (
        <RegisterModal
          assets={assets}
          onClose={() => setShowRegister(false)}
          onRegistered={() => fetchAgents()}
        />
      )}
    </div>
  );
};

export default SystemConnections;
