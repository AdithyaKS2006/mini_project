import React, { useState, useEffect } from 'react';
import { 
  History, Search, RefreshCw, ShieldCheck, Zap, BookOpen, AlertTriangle, 
  User, Calendar, Flame, CheckCircle2, ChevronRight, Terminal, Filter, ArrowRight
} from 'lucide-react';
import apiClient from '../../utils/apiClient';

const API = '/api/v1/threats/history/';

const RemediationHistoryPage = ({ navigate }) => {
  const [historyData, setHistoryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const fetchHistory = async () => {
    setLoading(true);
    try {
      let url = API + '?';
      if (searchQuery) url += `q=${encodeURIComponent(searchQuery)}&`;
      if (typeFilter) url += `ioc_type=${encodeURIComponent(typeFilter)}&`;

      const res = await apiClient(url);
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
      <div className="flex flex-col sm:flex-row gap-3 bg-slate-900/30 p-4 rounded-xl border border-slate-800">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by IoC value, attack class, playbook action..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-slate-300 focus:outline-none focus:border-cyan-500"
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
        <div className="text-center py-16 bg-slate-900/20 rounded-2xl border border-slate-800">
          <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mx-auto mb-3" />
          <p className="text-slate-400 text-sm">Loading historical remediation records...</p>
        </div>
      ) : !historyData?.results || historyData.results.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/20 rounded-2xl border border-slate-800">
          <BookOpen className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-slate-300">No Remediation History Found</h3>
          <p className="text-slate-500 text-sm max-w-md mx-auto mt-1">
            When analysts block or resolve threats in the Threat Feed or Priority Queue, their solution playbooks are automatically recorded here for future reference.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {historyData.results.map((item) => (
            <div 
              key={item.id}
              className="bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-5 transition group"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-cyan-400 font-medium text-base bg-cyan-950/40 px-3 py-1 rounded-lg border border-cyan-900/40">
                      {item.value}
                    </span>

                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 uppercase">
                      {item.ioc_type}
                    </span>

                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20">
                      {item.attack_class}
                    </span>

                    {item.times_reused > 1 && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
                        <Flame className="w-3 h-3" /> Applied {item.times_reused}x
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-sm text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>{item.action_taken}</span>
                  </div>

                  <p className="text-slate-300 text-sm bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 font-sans">
                    {item.solution_playbook}
                  </p>

                  {item.firewall_rule && (
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 space-y-1 font-mono text-xs text-amber-300">
                      <div className="flex items-center gap-1.5 text-slate-400 font-sans text-xs">
                        <Terminal className="w-3.5 h-3.5 text-cyan-400" /> Generated Isolation Rule:
                      </div>
                      <div className="select-all overflow-x-auto text-emerald-400">
                        {item.firewall_rule}
                      </div>
                    </div>
                  )}
                </div>

                {/* Metadata & Actions */}
                <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between border-t lg:border-t-0 border-slate-800 pt-3 lg:pt-0 gap-2 min-w-[200px]">
                  <div className="text-xs text-slate-400 space-y-1 lg:text-right">
                    <div className="flex items-center gap-1 lg:justify-end text-slate-300">
                      <User className="w-3.5 h-3.5 text-cyan-400" />
                      <span>{item.resolved_by_name}</span>
                    </div>
                    <div className="flex items-center gap-1 lg:justify-end text-slate-500">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{new Date(item.resolved_at).toLocaleString()}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => navigate('threat-feed', { filter: item.attack_class })}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-400 hover:text-cyan-300 text-xs font-semibold rounded-lg border border-slate-700 transition mt-2"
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
