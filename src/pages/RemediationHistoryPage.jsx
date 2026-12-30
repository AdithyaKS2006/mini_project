import React, { useState, useEffect } from 'react';
import { 
  History, Search, RefreshCw, ShieldCheck, Zap, BookOpen, AlertTriangle, 
  User, Calendar, Flame, CheckCircle2, ChevronRight, Terminal, Filter, ArrowRight
} from 'lucide-react';
import { getAuthHeader } from '../utils/auth';

const API = '/api/v1/threats/history/';

const RemediationHistoryPage = ({ navigate }) => {
  const [historyData, setHistoryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      let url = API + '?';
      if (searchQuery) url += `q=${encodeURIComponent(searchQuery)}&`;
      if (typeFilter) url += `ioc_type=${encodeURIComponent(typeFilter)}&`;

      const res = await fetch(url, { headers: getAuthHeader() });
      if (res.ok) {
        const data = await res.json();
        setHistoryData(data);
      }
    } catch (err) {
      console.error('Error fetching remediation history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [searchQuery, typeFilter]);

  return (
    <div className="p-6 space-y-6 text-slate-100 min-h-screen bg-slate-950">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-6 rounded-2xl border border-slate-800 backdrop-blur-xl">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-cyan-500/10 rounded-xl border border-cyan-500/20 text-cyan-400">
              <History className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                Remediation Intelligence & History
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  Institutional Memory
                </span>
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                Track historical threat resolutions, auto-reuse past playbooks, and accelerate response times for recurring incidents.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={fetchHistory}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-xl border border-slate-700 transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
          Refresh Knowledge Base
        </button>
      </div>

      {/* Analytics Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/40 p-5 rounded-xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Resolved Threats</p>
            <h3 className="text-2xl font-bold text-white mt-1">
              {historyData?.total_remediated ?? 0}
            </h3>
            <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Scoped to Organization
            </p>
          </div>
          <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900/40 p-5 rounded-xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Solutions Re-Applied</p>
            <h3 className="text-2xl font-bold text-amber-400 mt-1">
              {historyData?.times_reused_total ?? 0}
            </h3>
            <p className="text-xs text-amber-400/80 mt-1 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" /> Time saved via automation
            </p>
          </div>
          <div className="p-3 bg-amber-500/10 rounded-xl text-amber-400">
            <Zap className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900/40 p-5 rounded-xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Active Playbooks</p>
            <h3 className="text-2xl font-bold text-cyan-400 mt-1">
              {historyData?.results?.length ?? 0}
            </h3>
            <p className="text-xs text-cyan-400/80 mt-1 flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" /> Reusable Mitigation Steps
            </p>
          </div>
          <div className="p-3 bg-cyan-500/10 rounded-xl text-cyan-400">
            <BookOpen className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900/40 p-5 rounded-xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Top Threat Class</p>
            <h3 className="text-lg font-bold text-purple-300 mt-1 truncate max-w-[150px]">
              {historyData?.top_attack_classes?.[0]?.attack_class || 'None'}
            </h3>
            <p className="text-xs text-purple-400 mt-1">
              {historyData?.top_attack_classes?.[0]?.cnt || 0} Incident Records
            </p>
          </div>
          <div className="p-3 bg-purple-500/10 rounded-xl text-purple-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 glass-subtle p-4 rounded-xl border border-emerald-900/30 shadow-[0_0_15px_rgba(16,185,129,0.05)]">
        <div className="relative flex-1 group">
          <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-emerald-500/50 group-focus-within:text-emerald-400 transition-colors" />
          <input
            type="text"
            placeholder="Search by IoC value, attack class, playbook action..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-black/40 border border-emerald-900/30 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-emerald-500/50 focus:shadow-[0_0_15px_rgba(16,185,129,0.15)] transition-all"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="bg-black/40 border border-emerald-900/30 rounded-xl px-4 py-3 text-sm text-zinc-300 outline-none focus:border-emerald-500/50 focus:shadow-[0_0_15px_rgba(16,185,129,0.15)] transition-all"
        >
          <option value="">All IoC Types</option>
          <option value="ip">IP Address</option>
          <option value="domain">Domain</option>
          <option value="hash">File Hash</option>
          <option value="url">URL</option>
          <option value="email">Email</option>
        </select>
      </div>

      {/* History Grid */}
      {loading ? (
        <div className="text-center py-16 glass-subtle rounded-2xl">
          <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin mx-auto mb-3" />
          <p className="text-zinc-400 text-sm">Loading historical remediation records...</p>
        </div>
      ) : !historyData?.results || historyData.results.length === 0 ? (
        <div className="text-center py-16 glass-subtle rounded-2xl">
          <BookOpen className="w-12 h-12 text-emerald-900/50 mx-auto mb-4" />
          <h3 className="text-lg font-black text-white uppercase tracking-widest">No Remediation History Found</h3>
          <p className="text-zinc-500 text-sm max-w-md mx-auto mt-2 leading-relaxed">
            When analysts block or resolve threats in the Threat Feed or Priority Queue, their solution playbooks are automatically recorded here for future reference.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {historyData.results.map((item) => (
            <div 
              key={item.id}
              className="glass-card hover:bg-black/20 hover:border-emerald-500/30 rounded-xl p-5 transition-all duration-300 group"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-emerald-400 font-bold text-base bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20 drop-shadow-[0_0_8px_rgba(16,185,129,0.2)]">
                      {item.value}
                    </span>

                    <span className="text-[9px] font-black px-2.5 py-1 rounded bg-zinc-900 text-zinc-300 border border-zinc-700 uppercase tracking-widest">
                      {item.ioc_type}
                    </span>

                    <span className="text-[9px] font-black px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 uppercase tracking-widest">
                      {item.attack_class}
                    </span>

                    {item.times_reused > 1 && (
                      <span className="text-[9px] font-black px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1 uppercase tracking-widest">
                        <Flame className="w-3 h-3" /> Applied {item.times_reused}x
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-sm text-emerald-400 font-black tracking-wide">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 drop-shadow-[0_0_5px_rgba(16,185,129,0.4)]" />
                    <span className="uppercase">{item.action_taken}</span>
                  </div>

                  <p className="text-zinc-300 text-sm bg-black/40 p-4 rounded-xl border border-emerald-900/20 font-sans leading-relaxed">
                    {item.solution_playbook}
                  </p>

                  {item.firewall_rule && (
                    <div className="bg-black/60 p-4 rounded-xl border border-emerald-900/30 space-y-2 font-mono text-xs">
                      <div className="flex items-center gap-1.5 text-zinc-400 font-sans text-[10px] font-black uppercase tracking-widest">
                        <Terminal className="w-3.5 h-3.5 text-emerald-500" /> Generated Isolation Rule:
                      </div>
                      <div className="select-all overflow-x-auto text-emerald-400">
                        {item.firewall_rule}
                      </div>
                    </div>
                  )}
                </div>

                {/* Metadata & Actions */}
                <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between border-t lg:border-t-0 border-emerald-900/20 pt-4 lg:pt-0 gap-3 min-w-[200px]">
                  <div className="text-[10px] font-black uppercase tracking-widest text-zinc-500 space-y-2 lg:text-right">
                    <div className="flex items-center gap-1.5 lg:justify-end text-zinc-300">
                      <User className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{item.resolved_by_name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 lg:justify-end text-zinc-600">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{new Date(item.resolved_at).toLocaleString()}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => navigate('threat-feed', { filter: item.attack_class })}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest rounded-lg border border-emerald-500/20 transition-all hover:shadow-[0_0_15px_rgba(16,185,129,0.2)] mt-2"
                  >
                    Find Matching Threats
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RemediationHistoryPage;
