import React, { useState, useEffect } from 'react';
import { 
  X, History, Sparkles, CheckCircle2, Flame, AlertCircle, ArrowRight, ShieldCheck, RefreshCw, Terminal, AlertTriangle
} from 'lucide-react';
import apiClient from '../../utils/apiClient';

const HistoricalMatchesModal = ({ threat, onClose, onSuccess }) => {
  const [matchData, setMatchData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  useEffect(() => {
    if (!threat) return;
    const fetchMatches = async () => {
      setLoading(true);
      try {
        const res = await apiClient(`/api/v1/threats/${threat.id}/historical_matches/`);
        if (res.ok) {
          const data = await res.json();
          setMatchData(data);
        }
      } catch (err) {
        console.error('Failed to fetch historical matches:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchMatches();
  }, [threat]);

  const handleApplySolution = async (historyId) => {
    setApplying(true);
    setStatusMsg(null);
    try {
      const res = await apiClient(`/api/v1/threats/${threat.id}/apply-past-solution/`, {
        method: 'POST',
        body: JSON.stringify({ history_id: historyId }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMsg({ type: 'success', text: data.message });
        setTimeout(() => {
          if (onSuccess) onSuccess();
          onClose();
        }, 1500);
      } else {
        setStatusMsg({ type: 'error', text: data.error || 'Failed to apply solution' });
      }
    } catch (err) {
      setStatusMsg({ type: 'error', text: 'Network error applying solution' });
    } finally {
      setApplying(false);
    }
  };

  if (!threat) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl space-y-0 text-slate-100 animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-500/10 text-cyan-400 rounded-xl border border-cyan-500/20">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-white flex items-center gap-2">
                Historical Remediation Intelligence
                <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                IoC Target: <span className="text-cyan-400">{threat.value}</span> ({threat.attack_class})
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {statusMsg && (
            <div className={`p-4 rounded-xl text-sm flex items-center gap-2 border ${
              statusMsg.type === 'success' 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
            }`}>
              <CheckCircle2 className="w-4 h-4" />
              <span>{statusMsg.text}</span>
            </div>
          )}

          {loading ? (
            <div className="text-center py-12">
              <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mx-auto mb-2" />
              <p className="text-slate-400 text-sm">Searching institutional knowledge base...</p>
            </div>
          ) : !matchData?.has_historical_match ? (
            <div className="text-center py-10 bg-slate-950/50 rounded-xl border border-slate-800">
              <AlertCircle className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <h4 className="text-base font-semibold text-slate-300">No Past Remediation Records</h4>
              <p className="text-slate-500 text-xs mt-1 max-w-md mx-auto">
                This is a newly observed threat value & category. Once remediated, its solution will automatically populate here for future occurrences.
              </p>
            </div>
          ) : (
            <>
              {/* AI Recommended Solution Banner */}
              {matchData.suggested_fix && (
                <div className="bg-gradient-to-r from-cyan-950/40 via-slate-900 to-amber-950/20 border border-cyan-500/30 rounded-xl p-4 space-y-3 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                        ⚡ Recommended Past Fix
                      </span>
                      <span className="text-xs text-slate-400">({matchData.suggested_fix.source})</span>
                    </div>

                    <span className="text-xs text-slate-400">
                      Resolved by <strong className="text-slate-200">{matchData.suggested_fix.resolved_by}</strong>
                    </span>
                  </div>

                  <p className="text-sm text-slate-200 font-medium">
                    {matchData.suggested_fix.solution_playbook}
                  </p>

                  {matchData.suggested_fix.firewall_rule && (
                    <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs font-mono text-emerald-400">
                      {matchData.suggested_fix.firewall_rule}
                    </div>
                  )}

                  {matchData.exact_matches?.[0] && (
                    <button
                      onClick={() => handleApplySolution(matchData.exact_matches[0].id)}
                      disabled={applying}
                      className="w-full mt-2 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20"
                    >
                      {applying ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-4 h-4" />
                      )}
                      1-Click Re-Apply This Proven Solution
                    </button>
                  )}
                </div>
              )}

              {/* Exact Matches Section */}
              {matchData.has_exact_match && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    Exact Historical Occurrences ({matchData.exact_matches.length})
                  </h4>

                  {matchData.exact_matches.map((item) => (
                    <div key={item.id} className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-emerald-400 font-semibold">{item.action_taken}</span>
                        <span className="text-slate-400">
                          Reused {item.times_reused}x • {new Date(item.resolved_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">{item.solution_playbook}</p>

                      <button
                        onClick={() => handleApplySolution(item.id)}
                        disabled={applying}
                        className="text-xs font-semibold px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-400 rounded-lg border border-slate-700 transition flex items-center gap-1 mt-2"
                      >
                        Apply Fix <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Category Matches Section */}
              {matchData.has_category_match && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-purple-400" />
                    Similar Class Solutions ({matchData.category_matches.length})
                  </h4>

                  {matchData.category_matches.map((item) => (
                    <div key={item.id} className="bg-slate-950/40 p-4 rounded-xl border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-purple-300 font-semibold">{item.attack_class}</span>
                        <span className="text-slate-500">{item.value}</span>
                      </div>
                      <p className="text-xs text-slate-300">{item.solution_playbook}</p>
                      
                      <button
                        onClick={() => handleApplySolution(item.id)}
                        disabled={applying}
                        className="text-xs font-semibold px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-400 rounded-lg border border-slate-700 transition flex items-center gap-1 mt-1"
                      >
                        Apply Solution Pattern <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

      </div>
    </div>
  );
};

export default HistoricalMatchesModal;
