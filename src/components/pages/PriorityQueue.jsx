import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle, Shield, Cpu, Globe, Clock, Zap, ChevronDown,
  ChevronUp, RefreshCw, TrendingUp, Server, Lock, Brain,
  ExternalLink, CheckCircle, XCircle, Loader2, Info, Building2,
  Ban, Copy, Terminal, CheckCheck
} from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import apiClient from '../../utils/apiClient';
import toast from 'react-hot-toast';
import CorrelationGraph from '../analytics/CorrelationGraph';

// ─── Helpers ────────────────────────────────────────────────────────────────

const SLA_CONFIG = {
  critical: { bg: 'bg-red-500/10', border: 'border-red-500/40', text: 'text-red-400', dot: 'bg-red-500', ring: 'shadow-[0_0_12px_rgba(239,68,68,0.4)]' },
  high:     { bg: 'bg-orange-500/10', border: 'border-orange-500/40', text: 'text-orange-400', dot: 'bg-orange-500', ring: 'shadow-[0_0_12px_rgba(249,115,22,0.35)]' },
  medium:   { bg: 'bg-amber-500/10', border: 'border-amber-500/40', text: 'text-amber-400', dot: 'bg-amber-500', ring: '' },
  low:      { bg: 'bg-zinc-800/50', border: 'border-zinc-700/40', text: 'text-zinc-400', dot: 'bg-zinc-500', ring: '' },
};

const RANK_COLORS = ['text-red-400', 'text-orange-400', 'text-amber-400', 'text-zinc-400'];

const ScoreRing = ({ score }) => {
  const radius = 24;
  const circ = 2 * Math.PI * radius;
  const filled = (score / 100) * circ;
  const color = score >= 70 ? '#ef4444' : score >= 45 ? '#f97316' : score >= 25 ? '#f59e0b' : '#52525b';
  return (
    <div className="relative w-16 h-16 flex items-center justify-center flex-shrink-0">
      <svg className="absolute inset-0 -rotate-90" width="64" height="64">
        <circle cx="32" cy="32" r={radius} stroke="#1c1c1c" strokeWidth="4" fill="none" />
        <motion.circle
          cx="32" cy="32" r={radius}
          stroke={color} strokeWidth="4" fill="none"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ - filled }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
      </svg>
      <span className="text-[11px] font-black text-white z-10">{score}</span>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, color }) => (
  <Card className="group">
    <div className="flex justify-between items-start">
      <div className="space-y-1">
        <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{label}</p>
        <p className={`text-3xl font-black tracking-tighter ${color}`}>{value}</p>
      </div>
      <div className={`p-3 rounded-xl bg-black border border-emerald-900/10 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  </Card>
);

// ─── Block Commands Modal ────────────────────────────────────────────────────

const BlockCommandsModal = ({ commands, iocValue, onClose }) => {
  const [copied, setCopied] = useState(null);

  const handleCopy = (key, text) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  if (!commands) return null;

  const entries = Object.entries(commands).filter(([k]) => k !== 'summary' && k !== 'note');

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-zinc-950 border border-red-500/30 rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-4 border-b border-red-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/20">
              <Ban className="w-4 h-4 text-red-400" />
            </div>
            <div>
              <p className="text-xs font-black text-white uppercase tracking-wider">Threat Blocked</p>
              <p className="text-[10px] text-zinc-500 font-mono">{iocValue}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors text-xs font-black uppercase">
            ✕ Close
          </button>
        </div>

        {/* Summary */}
        <div className="px-4 py-3 bg-red-950/20 border-b border-red-500/10">
          <p className="text-xs text-red-300 font-bold">{commands.summary || commands.note}</p>
        </div>

        {/* Commands */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
          <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
            Apply ONE of these commands on your system to block this threat:
          </p>
          {entries.map(([key, value]) => (
            <div key={key} className="rounded-xl border border-zinc-800 overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 bg-zinc-900">
                <div className="flex items-center gap-2">
                  <Terminal className="w-3 h-3 text-emerald-500" />
                  <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">
                    {key.replace(/_/g, ' ')}
                  </span>
                </div>
                <button
                  onClick={() => handleCopy(key, value)}
                  className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-zinc-500 hover:text-emerald-400 transition-colors"
                >
                  {copied === key
                    ? <><CheckCheck className="w-3 h-3 text-emerald-400" /> Copied!</>
                    : <><Copy className="w-3 h-3" /> Copy</>
                  }
                </button>
              </div>
              <pre className="text-[10px] font-mono text-zinc-300 p-3 bg-black overflow-x-auto whitespace-pre-wrap">
                {value}
              </pre>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-900/50">
          <p className="text-[9px] text-zinc-600 font-bold uppercase text-center">
            ⚠️ Run these commands as Administrator/Root on your server or firewall to activate blocking.
            The threat is marked as blocked in CyberSandbox and removed from Priority Queue.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

// ─── Threat Row ──────────────────────────────────────────────────────────────

const ThreatRow = ({ item, rank, onExplain, onRemediate, onBlock, onLinkAsset, assets }) => {
  const [expanded, setExpanded] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const [remediationNote, setRemediationNote] = useState('');
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [breakdown, setBreakdown] = useState(null);
  const [loadingBreakdown, setLoadingBreakdown] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const [blockCommands, setBlockCommands] = useState(null);
  const [isBlocked, setIsBlocked] = useState(item.remediation_status === 'patched');
  const sla = SLA_CONFIG[item.sla_color] || SLA_CONFIG.low;
  const rankColor = RANK_COLORS[Math.min(rank - 1, 3)];

  const handleExplain = async () => {
    setExplaining(true);
    await onExplain(item.id);
    setExplaining(false);
    setExpanded(true);
  };

  const handleBreakdown = async () => {
    setLoadingBreakdown(true);
    try {
      const res = await apiClient(`/api/v1/threats/${item.id}/score-breakdown/`);
      if (res.ok) {
        const data = await res.json();
        setBreakdown(data);
        setShowBreakdown(true);
      } else {
        toast.error('Failed to load score breakdown');
      }
    } catch {
      toast.error('Network error loading breakdown');
    } finally {
      setLoadingBreakdown(false);
    }
  };

  const handleBlock = async () => {
    setBlocking(true);
    try {
      const res = await apiClient(`/api/v1/threats/${item.id}/block/`, {
        method: 'POST',
        body: JSON.stringify({
          block_method: 'firewall',
          block_note: 'Blocked via Priority Queue one-click action'
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setBlockCommands(data.commands);
        setIsBlocked(true);
        onBlock(item.id);
      }
    } catch {}
    setBlocking(false);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: rank * 0.05 }}
      className={`rounded-2xl border ${sla.border} ${sla.bg} ${sla.ring} overflow-hidden ${isBlocked ? 'opacity-60' : ''}`}
    >
      {/* Main row */}
      <div className="p-4 flex items-center gap-4">
        {/* Rank */}
        <div className="flex-shrink-0 w-8 text-center">
          <span className={`text-xl font-black ${rankColor}`}>#{rank}</span>
        </div>

        {/* Score Ring */}
        <div className="relative flex-shrink-0">
          <ScoreRing score={item.business_risk_score} />
          {isBlocked && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[8px] font-black text-red-400 bg-black px-1 rounded border border-red-500/50 rotate-[-15deg]">
                BLOCKED
              </span>
            </div>
          )}
        </div>

        {/* Identity */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${sla.bg} ${sla.text} border ${sla.border}`}>
              {item.attack_class || 'Unknown'}
            </span>
            {item.exploit_available && (
              <span className="text-[9px] font-black text-red-400 bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded uppercase tracking-wider">
                🔥 Exploit Public
              </span>
            )}
            {item.cisa_kev && (
              <span className="text-[9px] font-black text-red-300 bg-red-950/50 border border-red-400/50 px-2 py-0.5 rounded uppercase tracking-wider animate-pulse" title="On CISA's Known Exploited Vulnerabilities list — actively being used by hackers right now">
                🇺🇸 CISA KEV
              </span>
            )}
            {item.blockchain_verified && (
              <span className="text-[9px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded uppercase tracking-wider">
                ⛓ Verified
              </span>
            )}
            {item.cve_id && (
              <span className="text-[9px] font-black text-blue-400 bg-blue-500/10 border border-blue-500/30 px-2 py-0.5 rounded uppercase tracking-wider">
                {item.cve_id}
              </span>
            )}
          </div>
          <p className="text-xs font-mono text-zinc-300 mt-1 truncate">{item.value}</p>
          {item.submitted_by?.username && (
            <span className="text-[8px] font-bold text-zinc-600 uppercase">
              Submitted by: {item.submitted_by.username}
            </span>
          )}
          <div className="flex items-center gap-3 mt-1">
            <span className="text-[9px] font-bold text-zinc-600 uppercase">{item.ioc_type}</span>
            <span className="text-[9px] font-bold text-zinc-800">•</span>
            <span className="text-[9px] font-bold text-zinc-600 uppercase">
              ML: {(item.ml_confidence * 100).toFixed(0)}%
            </span>
          </div>
        </div>

        {/* Asset info */}
        {item.asset && (
          <div className="hidden md:block text-right flex-shrink-0">
            <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Target Asset</p>
            <p className="text-[10px] font-black text-white mt-0.5">{item.asset.name}</p>
            <div className="flex items-center gap-1 justify-end mt-1">
              {item.asset.is_internet_facing && (
                <span className="text-[8px] font-black text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded border border-orange-500/20">PUBLIC</span>
              )}
              {(item.asset.regulatory_scope || []).slice(0, 2).map(r => (
                <span key={r} className="text-[8px] font-black text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-500/20">{r}</span>
              ))}
            </div>
          </div>
        )}

        {/* SLA */}
        <div className="flex-shrink-0 text-center">
          <div className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border ${sla.border} ${sla.bg}`}>
            <div className={`w-2 h-2 rounded-full ${sla.dot} animate-pulse`} />
            <span className={`text-[11px] font-black uppercase ${sla.text}`}>{item.sla_label}</span>
          </div>
          <p className="text-[8px] font-bold text-zinc-600 uppercase mt-1">SLA</p>
        </div>

        {/* Actions */}
        <div className="flex-shrink-0 flex flex-col gap-2">
          <button
            onClick={() => setExpanded(e => !e)}
            className="p-2 text-zinc-600 hover:text-emerald-400 transition-colors"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            onClick={handleExplain}
            disabled={explaining}
            title="Generate AI risk explanation"
            className="p-2 text-zinc-600 hover:text-purple-400 transition-colors"
          >
            {explaining ? <Loader2 className="w-4 h-4 animate-spin text-purple-400" /> : <Brain className="w-4 h-4" />}
          </button>
          <button
            onClick={handleBlock}
            disabled={blocking || isBlocked}
            title={isBlocked ? "Already blocked" : "Block this threat"}
            className={`p-2 transition-colors ${
              isBlocked
                ? 'text-red-500 cursor-not-allowed'
                : 'text-zinc-600 hover:text-red-400'
            }`}
          >
            {blocking
              ? <Loader2 className="w-4 h-4 animate-spin text-red-400" />
              : <Ban className={`w-4 h-4 ${isBlocked ? 'text-red-500' : ''}`} />
            }
          </button>
        </div>
      </div>

      {/* Expanded Panel */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="border-t border-zinc-800/60"
          >
            <div className="p-4 space-y-4 bg-black/40">
              {/* AI Explanation */}
              {item.risk_explanation && (
                <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/20">
                  <div className="flex items-center gap-2 mb-2">
                    <Brain className="w-3.5 h-3.5 text-purple-400" />
                    <span className="text-[9px] font-black text-purple-400 uppercase tracking-widest">Gemini AI Risk Explanation</span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">{item.risk_explanation}</p>
                </div>
              )}

              {/* Score Breakdown */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Business Risk', val: `${item.business_risk_score}/100`, icon: TrendingUp, color: 'text-red-400' },
                  { label: 'ML Confidence', val: `${(item.ml_confidence * 100).toFixed(0)}%`, icon: Cpu, color: 'text-emerald-400' },
                  { label: 'Exploit Available', val: item.exploit_available ? 'YES' : 'NO', icon: item.exploit_available ? XCircle : CheckCircle, color: item.exploit_available ? 'text-red-400' : 'text-emerald-400' },
                  { label: 'SLA Deadline', val: item.sla_label, icon: Clock, color: sla.text },
                ].map(({ label, val, icon: Icon, color }) => (
                  <div key={label} className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/60">
                    <div className={`flex items-center gap-1.5 mb-1 ${color}`}>
                      <Icon className="w-3 h-3" />
                      <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
                    </div>
                    <p className={`text-sm font-black ${color}`}>{val}</p>
                  </div>
                ))}
              </div>

              {/* Asset context detail */}
              {item.asset && (
                <div className="p-3 rounded-xl bg-zinc-900/50 border border-zinc-800">
                  <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-2">Asset Context</p>
                  <div className="flex flex-wrap gap-3">
                    <span className="text-[10px] text-zinc-300"><span className="text-zinc-600 font-bold">Asset:</span> {item.asset.name}</span>
                    <span className="text-[10px] text-zinc-300"><span className="text-zinc-600 font-bold">Criticality:</span> {item.asset.criticality}</span>
                    <span className="text-[10px] text-zinc-300"><span className="text-zinc-600 font-bold">Internet-facing:</span> {item.asset.is_internet_facing ? 'Yes' : 'No'}</span>
                    <span className="text-[10px] text-zinc-300"><span className="text-zinc-600 font-bold">Regulations:</span> {(item.asset.regulatory_scope || []).join(', ') || 'None'}</span>
                  </div>
                </div>
              )}

              {/* Cross-Vector Correlation Graph */}
              <div className="mt-4">
                <CorrelationGraph iocId={item.id} />
              </div>

               {/* No explanation yet */}
               {!item.risk_explanation && (
                 <button
                   onClick={handleExplain}
                   disabled={explaining}
                   className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-purple-500/30 bg-purple-950/10 text-purple-400 hover:bg-purple-950/30 transition-all text-xs font-black uppercase tracking-wider"
                 >
                   {explaining ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
                   {explaining ? 'Generating Gemini explanation...' : 'Generate AI Risk Explanation'}
                 </button>
               )}

               {/* Remediation Actions */}
               <div className="space-y-2">
                 <input
                   type="text"
                   placeholder="Remediation note (optional)..."
                   value={remediationNote}
                   onChange={e => setRemediationNote(e.target.value)}
                   className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500/50"
                 />
                 <div className="flex flex-wrap gap-2">
                   <button
                     onClick={() => onRemediate(item.id, 'in_progress', remediationNote)}
                     className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-500/30 text-blue-400 bg-blue-950/20 hover:bg-blue-950/40 transition-all text-[10px] font-black uppercase tracking-wider"
                   >
                     <Loader2 className="w-3 h-3" />
                     Mark In Progress
                   </button>
                   <button
                     onClick={() => onRemediate(item.id, 'patched', remediationNote)}
                     className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-500/30 text-emerald-400 bg-emerald-950/20 hover:bg-emerald-950/40 transition-all text-[10px] font-black uppercase tracking-wider"
                   >
                     <CheckCircle className="w-3 h-3" />
                     Mark Patched
                   </button>
                   <button
                     onClick={() => onRemediate(item.id, 'accepted_risk', remediationNote)}
                     className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-yellow-500/30 text-yellow-400 bg-yellow-950/20 hover:bg-yellow-950/40 transition-all text-[10px] font-black uppercase tracking-wider"
                   >
                     <XCircle className="w-3 h-3" />
                     Accept Risk
                   </button>
                 </div>
               </div>

               {/* Score Breakdown */}
               <div className="pt-2">
                 <button
                   onClick={handleBreakdown}
                   disabled={loadingBreakdown}
                   className="flex items-center gap-2 px-3 py-2 rounded-xl border border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:text-white hover:border-zinc-700 transition-all text-[10px] font-black uppercase tracking-wider"
                 >
                   {loadingBreakdown ? (
                     <Loader2 className="w-3 h-3 animate-spin" />
                   ) : (
                     <TrendingUp className="w-3 h-3" />
                   )}
                   {showBreakdown ? 'Hide' : 'Show'} Score Breakdown
                 </button>

                 {showBreakdown && breakdown && (
                   <motion.div
                     initial={{ opacity: 0, y: 10 }}
                     animate={{ opacity: 1, y: 0 }}
                     className="mt-3 p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-2"
                   >
                     <div className="flex items-center justify-between mb-3">
                       <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">How this score was calculated</p>
                       <div className="flex items-center gap-2">
                         <span className="text-[9px] font-bold text-zinc-600">Stored:</span>
                         <span className="text-sm font-black text-white">{breakdown.stored_score}/100</span>
                         <span className="text-[9px] font-bold text-zinc-600">Live:</span>
                         <span className="text-sm font-black text-emerald-400">{breakdown.live_calculated_score}/100</span>
                       </div>
                     </div>
                     {breakdown.steps.map((step, i) => (
                       <div key={i} className="flex items-center justify-between py-1.5 border-b border-zinc-800/60 last:border-0">
                         <span className="text-[10px] font-bold text-zinc-500">{step.label}</span>
                         <span className="text-[10px] text-zinc-400 flex-1 text-center px-2">{step.detail}</span>
                         <span className="text-[10px] font-black text-white w-8 text-right">+{step.value}</span>
                       </div>
                     ))}
                     <div className="pt-2 mt-2 border-t border-zinc-700">
                       <p className="text-[9px] font-mono text-zinc-500 text-center">{breakdown.formula}</p>
                     </div>
                   </motion.div>
                 )}
               </div>
             </div>
           </motion.div>
         )}
        </AnimatePresence>
        {blockCommands && (
          <BlockCommandsModal
            commands={blockCommands}
            iocValue={item.value}
            onClose={() => setBlockCommands(null)}
          />
        )}
      </motion.div>
    );
  };

// ─── Main Page ───────────────────────────────────────────────────────────────

const PriorityQueue = ({ navigate }) => {
  const [data, setData] = useState(null);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [limit, setLimit] = useState(10);
  const [error, setError] = useState(null);
  const [mttr, setMttr] = useState(null);
  const [showMineOnly, setShowMineOnly] = useState(false);

  const fetchQueue = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const url = `/api/v1/threats/priority-queue/${showMineOnly ? '?mine=true' : ''}?limit=${limit}`;
      const res = await apiClient(url);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      } else {
        setError('Failed to load priority queue. Check that the Django server is running.');
      }
    } catch {
      setError('Network error. Is the backend running on :8000?');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [limit, showMineOnly]);

  const fetchMTTR = useCallback(async () => {
    try {
      const res = await apiClient('/api/v1/threats/mttr-stats/');
      if (res.ok) {
        const json = await res.json();
        setMttr(json);
      }
    } catch {}
  }, []);

  const fetchAssets = useCallback(async () => {
    try {
      const res = await apiClient('/api/v1/assets/');
      if (res.ok) {
        const json = await res.json();
        setAssets(json.results || json);
      }
    } catch {}
  }, []);

  useEffect(() => { fetchQueue(); fetchAssets(); fetchMTTR(); }, [fetchQueue, fetchMTTR]);

  const handleExplain = useCallback(async (iocId) => {
    try {
      const res = await apiClient(`/api/v1/threats/${iocId}/risk-explanation/`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const json = await res.json();
        setData(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            results: prev.results.map(item =>
              item.id === iocId
                ? { ...item, risk_explanation: json.risk_explanation }
                : item
            ),
          };
        });
      }
    } catch {}
  }, []);

  const handleBlock = useCallback((iocId) => {
    setTimeout(() => {
      setData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          results: prev.results.filter(item => item.id !== iocId),
          critical_count: prev.critical_count > 0 ? prev.critical_count - 1 : 0,
        };
      });
    }, 1500);
  }, []);

  const handleRemediate = useCallback(async (iocId, status, note = '') => {
    try {
      const res = await apiClient(`/api/v1/threats/${iocId}/remediate/`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note }),
      });
      if (res.ok) {
        toast.success(`Threat marked as ${status.replace('_', ' ')}`);
        if (status === 'patched' || status === 'accepted_risk') {
          setData(prev => {
            if (!prev) return prev;
            return {
              ...prev,
              results: prev.results.filter(item => item.id !== iocId),
            };
          });
        }
      } else {
        toast.error('Failed to update remediation status');
      }
    } catch {
      toast.error('Network error updating remediation');
    }
  }, []);

  const stats = data
    ? [
        { icon: AlertTriangle, label: 'Critical Threats', value: data.critical_count, color: 'text-red-400' },
        { icon: Zap, label: 'High Risk', value: data.high_count, color: 'text-orange-400' },
        { icon: Shield, label: 'Total Tracked', value: data.total_threats, color: 'text-emerald-400' },
        { icon: TrendingUp, label: 'Avg Risk Score', value: data.average_risk_score, color: 'text-blue-400' },
        { icon: Clock, label: 'Open', value: data.open_count, color: 'text-yellow-400' },
        { icon: Loader2, label: 'In Progress', value: data.in_progress_count, color: 'text-blue-400' },
        { icon: CheckCircle, label: 'Patched Today', value: data.patched_today, color: 'text-emerald-400' },
      ]
    : [];

  return (
    <div className="space-y-8 pb-16">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/20">
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
            <h1 className="text-2xl font-black text-white uppercase tracking-tight">
              Priority Queue
            </h1>
          </div>
          <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest ml-12">
            Contextual Business Risk — not just CVSS
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={limit}
            onChange={e => setLimit(Number(e.target.value))}
            className="bg-zinc-900 border border-emerald-900/20 text-zinc-300 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500/50"
          >
            {[5, 10, 20, 50].map(n => (
              <option key={n} value={n}>Top {n}</option>
            ))}
          </select>
          <button
            onClick={() => fetchQueue(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-900/20 bg-emerald-950/10 text-emerald-400 hover:bg-emerald-950/30 transition-all text-xs font-black uppercase tracking-wider"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setShowMineOnly(m => !m)}
            className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider border transition-all ${
              showMineOnly
                ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400'
                : 'border-zinc-800 text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {showMineOnly ? '👤 My Queue' : '🌐 All Threats'}
          </button>
          <button
            onClick={() => navigate('threat-feed')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-white transition-all text-xs font-black uppercase tracking-wider"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Threat Feed
          </button>
        </div>
      </div>

      {/* Formula Banner */}
      <div className="p-4 rounded-2xl border border-emerald-900/20 bg-emerald-950/5">
        <div className="flex items-start gap-3">
          <Info className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">Business Risk Score Formula</p>
            <p className="text-xs text-zinc-400 font-mono">
              Score = (ML Confidence × 40) + max(VirusTotal, AbuseIPDB) + ExploitBonus + AttackClassWeight
              <span className="text-emerald-500 ml-2">× Asset Criticality Multiplier</span>
              <span className="text-blue-400 ml-2">+ Internet-Facing Bonus</span>
              <span className="text-purple-400 ml-2">+ Regulatory Scope Bonus (PCI+20, HIPAA+15, GDPR+15)</span>
            </p>
          </div>
        </div>
      </div>

      {/* MTTR Stats Bar */}
      {mttr && (
        <div className="p-4 rounded-2xl border border-blue-900/20 bg-blue-950/5 flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest">Your MTTR</p>
            <p className="text-2xl font-black text-white">{mttr.average_mttr_hours}h</p>
          </div>
          <div>
            <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Industry Average</p>
            <p className="text-2xl font-black text-zinc-600">4728h</p>
          </div>
          <div>
            <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">You are faster by</p>
            <p className="text-2xl font-black text-emerald-400">{mttr.improvement_percentage}%</p>
          </div>
          <div>
            <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">SLA Compliance</p>
            <p className="text-2xl font-black text-white">{mttr.sla_compliance_rate}%</p>
          </div>
        </div>
      )}

      {/* Stats Row */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s, i) => (
            <StatCard key={i} {...s} />
          ))}
        </div>
      )}

      {/* Main List */}
      <div className="space-y-3">
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            <p className="text-xs font-black text-zinc-600 uppercase tracking-widest">Calculating Business Risk Scores...</p>
          </div>
        )}

        {error && !loading && (
          <div className="p-6 rounded-2xl border border-red-500/20 bg-red-500/5 text-center">
            <XCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
            <p className="text-sm font-black text-red-400">{error}</p>
            <button
              onClick={() => fetchQueue()}
              className="mt-3 text-xs font-black text-zinc-400 hover:text-white uppercase tracking-wider transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && data?.results?.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 gap-3 border border-zinc-800 rounded-2xl">
            <CheckCircle className="w-10 h-10 text-emerald-500" />
            <p className="text-sm font-black text-white uppercase">All Clear</p>
            <p className="text-xs text-zinc-600 font-bold uppercase tracking-widest">No threats in the queue</p>
            <button
              onClick={() => navigate('threat-feed')}
              className="mt-2 px-4 py-2 rounded-xl border border-emerald-900/20 text-emerald-400 text-xs font-black uppercase hover:bg-emerald-950/20 transition-all"
            >
              Submit IoCs to Threat Feed
            </button>
          </div>
        )}

        {!loading && !error && (data?.results || []).map((item, i) => (
          <ThreatRow
            key={item.id}
            item={item}
            rank={i + 1}
            onExplain={handleExplain}
            onRemediate={handleRemediate}
            onBlock={handleBlock}
            onLinkAsset={() => {}}
            assets={assets}
          />
        ))}
      </div>

      {/* Asset Inventory CTA */}
      {!loading && (
        <Card title="Asset Inventory" subtitle="Register your assets to enable contextual risk scoring">
          <div className="mt-4">
            {assets.length === 0 ? (
              <div className="text-center py-6 border border-dashed border-zinc-800 rounded-xl">
                <Building2 className="w-8 h-8 text-zinc-700 mx-auto mb-2" />
                <p className="text-xs font-black text-zinc-600 uppercase tracking-widest mb-1">No assets registered</p>
                <p className="text-[10px] text-zinc-700 font-bold uppercase">
                  Without asset context, Business Risk Scores use technical signals only.
                  Register your production servers, databases, and APIs to enable full contextual scoring.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {assets.slice(0, 6).map(asset => (
                  <div key={asset.id} className="p-3 rounded-xl bg-zinc-900/50 border border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-white uppercase">{asset.name}</span>
                      <span className={`text-[8px] font-black px-2 py-0.5 rounded uppercase ${
                        asset.business_criticality >= 4 ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                        asset.business_criticality === 3 ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' :
                        'bg-zinc-800 text-zinc-500 border border-zinc-700'
                      }`}>
                        {asset.business_criticality_display}
                      </span>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      {asset.is_internet_facing && (
                        <span className="text-[8px] font-black text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded border border-orange-500/20">PUBLIC</span>
                      )}
                      {(asset.regulatory_scope || []).map(r => (
                        <span key={r} className="text-[8px] font-black text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-500/20">{r}</span>
                      ))}
                    </div>
                    <p className="text-[9px] text-zinc-600 font-bold uppercase">
                      {asset.threat_count || 0} active threats
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
};

export default PriorityQueue;
