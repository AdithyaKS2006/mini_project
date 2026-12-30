import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Ban, Shield, Terminal, Copy, CheckCheck, Trash2, RefreshCw,
  Globe, Lock, Loader2, Clock, Server
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import apiClient from '../../utils/apiClient';
import toast from 'react-hot-toast';

const BlocklistPage = ({ navigate }) => {
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const fetchBlocklist = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const res = await apiClient('/api/v1/threats/blocklist/');
      if (res.ok) {
        const json = await res.json();
        setBlocks(json.results || []);
      } else {
        setError('Failed to load blocklist.');
      }
    } catch {
      setError('Network error. Is the backend running on :8000?');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchBlocklist(); }, [fetchBlocklist]);

  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success('Firewall rule copied to clipboard');
  };

  const handleUnblock = async (blockId, threatValue) => {
    try {
      const res = await apiClient(`/api/v1/threats/${blockId}/block/`, { method: 'DELETE' });
      if (res.ok) {
        toast.success(`Threat ${threatValue} unblocked`);
        setBlocks(prev => prev.filter(b => b.id !== blockId));
      } else {
        toast.error('Failed to unblock threat');
      }
    } catch {
      toast.error('Network error unblocking threat');
    }
  };

  const formatTimeAgo = (dateStr) => {
    if (!dateStr) return 'Unknown';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = (now - date) / 1000;
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
    return `${Math.floor(diff / 86400)} days ago`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
          <p className="text-xs text-zinc-500 font-black uppercase tracking-widest">Loading blocklist...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center">
          <p className="text-red-400 font-bold mb-4">{error}</p>
          <Button onClick={() => fetchBlocklist()} variant="secondary" size="sm">
            <RefreshCw className="w-4 h-4" /> Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/20">
              <Ban className="w-5 h-5 text-red-400" />
            </div>
            <h1 className="text-2xl font-black text-white uppercase tracking-tight">
              Active Blocklist
            </h1>
          </div>
          <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest ml-12">
            Threats neutralized and removed from your environment
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl border border-red-900/20 bg-red-950/10">
            <p className="text-[9px] font-black text-red-400 uppercase tracking-widest">Total Blocked</p>
            <p className="text-2xl font-black text-white">{blocks.length}</p>
          </div>
          <button
            onClick={() => fetchBlocklist(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-900/20 bg-emerald-950/10 text-emerald-400 hover:bg-emerald-950/30 transition-all text-xs font-black uppercase tracking-wider"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Empty State */}
      {blocks.length === 0 && (
        <Card className="flex flex-col items-center justify-center py-16">
          <Shield className="w-16 h-16 text-emerald-500/30 mb-4" />
          <p className="text-lg font-black text-zinc-400 mb-1">No active blocks — all clear</p>
          <p className="text-xs text-zinc-600 max-w-md text-center">
            Threats you block from the Priority Queue will appear here with their firewall rules.
          </p>
          <Button onClick={() => navigate('priority-queue')} variant="secondary" size="sm" className="mt-6">
            Go to Priority Queue
          </Button>
        </Card>
      )}

      {/* Blocklist */}
      <div className="space-y-4">
        <AnimatePresence>
          {blocks.map((block, i) => {
            const isExpanded = expandedId === block.id;
            const isCopied = copiedId === block.id;
            const commands = {};
            try {
              const raw = block.firewall_rule || '';
              if (raw.includes('iptables')) commands['linux iptables'] = raw;
              else if (raw.includes('ufw')) commands['linux ufw'] = raw;
              else if (raw.includes('netsh')) commands['windows firewall'] = raw;
              else if (raw.includes('aws ec2')) commands['aws nacl'] = raw;
              else if (raw.includes('nginx')) commands['nginx'] = raw;
              else if (raw.includes('/etc/hosts')) commands['linux hosts'] = raw;
              else if (raw.includes('C:\\\\')) commands['windows hosts'] = raw;
              else if (raw.includes('yara')) commands['yara rule'] = raw;
              else if (raw.includes('find /')) commands['linux quarantine'] = raw;
              else if (raw) commands['command'] = raw;
            } catch {}

            return (
              <motion.div
                key={block.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: i * 0.05 }}
                className="rounded-2xl border border-red-900/20 bg-zinc-950 overflow-hidden"
              >
                <div className="p-4">
                  <div className="flex flex-wrap items-start gap-3 mb-3">
                    <span className="text-[9px] font-black text-red-300 bg-red-950/50 border border-red-400/50 px-2 py-0.5 rounded uppercase tracking-wider animate-pulse">
                      🛡️ BLOCKED
                    </span>
                    <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                      {block.ioc_type}
                    </span>
                    <span className="text-[9px] font-black text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                      {block.attack_class}
                    </span>
                    <span className="text-[9px] font-black text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Score: {block.business_risk_score}/100
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <Globe className="w-3.5 h-3.5 text-zinc-600" />
                    <p className="text-sm font-mono text-white font-bold tracking-tight">{block.value}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-[10px] text-zinc-500 mb-4">
                    <div className="flex items-center gap-1.5">
                      <Lock className="w-3 h-3" />
                      <span className="font-bold uppercase">{block.block_method}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Shield className="w-3 h-3" />
                      <span>Blocked by <span className="text-zinc-300 font-bold">{block.blocked_by}</span></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3" />
                      <span>{formatTimeAgo(block.blocked_at)}</span>
                    </div>
                    {block.asset && (
                      <div className="flex items-center gap-1.5">
                        <Server className="w-3 h-3" />
                        <span className="text-zinc-300">{block.asset}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedId(isExpanded ? null : block.id)}
                      className="text-[10px] font-black uppercase tracking-wider"
                    >
                      <Terminal className="w-3 h-3" />
                      {isExpanded ? 'Hide' : 'View'} Firewall Rule
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleUnblock(block.id, block.value)}
                      className="text-[10px] font-black uppercase tracking-wider"
                    >
                      <Trash2 className="w-3 h-3" />
                      Unblock
                    </Button>
                  </div>
                </div>

                {/* Collapsible Firewall Rule */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 pt-2 border-t border-red-900/10">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                            Firewall Rule — copy and apply to your server
                          </p>
                          <button
                            onClick={() => handleCopy(block.id, block.firewall_rule)}
                            className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-zinc-500 hover:text-emerald-400 transition-colors"
                          >
                            {isCopied ? (
                              <><CheckCheck className="w-3 h-3 text-emerald-400" /> Copied!</>
                            ) : (
                              <><Copy className="w-3 h-3" /> Copy</>
                            )}
                          </button>
                        </div>
                        <pre className="text-[10px] font-mono text-zinc-300 p-3 bg-black rounded-xl border border-zinc-800 overflow-x-auto whitespace-pre-wrap">
                          {block.firewall_rule || 'No rule generated for this block method.'}
                        </pre>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default BlocklistPage;
