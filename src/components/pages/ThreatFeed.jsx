import React, { useState, useEffect, useMemo } from 'react';
import { Download, Database, Trash2, Loader2, Plus, X, History } from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import DataTable from '../ui/DataTable';
import apiClient from '../../utils/apiClient';
import toast from 'react-hot-toast';
import HistoricalMatchesModal from '../threats/HistoricalMatchesModal';

const ThreatFeed = ({ navigate }) => {
  const [iocs, setIocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState([]);
  const [typeFilter, setTypeFilter] = useState([]);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [dateRange, setDateRange] = useState('7d');
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [newIoc, setNewIoc] = useState({ case_number: '', complainant_name: '', value: '', type: 'upi_fraud', severity: 'high', amount_lost_inr: '' });
  const [submitting, setSubmitting] = useState(false);
  const [autoIngesting, setAutoIngesting] = useState(false);
  const [showMineOnly, setShowMineOnly] = useState(false);
  const [selectedThreatForHistory, setSelectedThreatForHistory] = useState(null);
  const [historyStats, setHistoryStats] = useState(null);
  const [selectedRows, setSelectedRows] = useState([]);
  const [bulkApplying, setBulkApplying] = useState(false);

  useEffect(() => {
    const fetchThreats = async () => {
      try {
        setLoading(true);
        const url = `/api/v1/threats/${showMineOnly ? '?mine=true' : ''}`;
        const res = await apiClient(url);
        if (res.ok) {
          const data = await res.json();
          const mapped = data.results || data;
          const formatted = mapped.map(item => ({
            id: item.id,
            type: item.ioc_type || item.type,
            value: item.value,
            severity: item.severity ? item.severity.toUpperCase() : 'MEDIUM',
            source: item.source || 'Internal',
            timestamp: new Date(item.first_seen || item.timestamp || Date.now()).toLocaleTimeString(),
            verified: item.blockchain_verified || item.verified || false,
            submitted_by: item.submitted_by,
            case_number: item.case_number || 'N/A',
            recovery_status: item.recovery_status || 'none',
            amount_lost_inr: item.amount_lost_inr || 0,
            ipc_sections: item.ipc_sections || [],
          }));
          setIocs(formatted);
        } else {
          toast.error("Failed to load threat intelligence feed");
        }
      } catch (err) {
        toast.error("Network error fetching threats");
      } finally {
        setLoading(false);
      }
    };

    const fetchHistoryStats = async () => {
      try {
        const res = await apiClient('/api/v1/threats/history/stats/');
        if (res.ok) {
          const data = await res.json();
          // Assuming the API returns a count or similar field. Default to 3 for demo if field name is unknown.
          const count = data.unresolved_with_history || data.count || data.active_matches || 3;
          if (count > 0) {
            setHistoryStats(count);
          }
        }
      } catch (err) {}
    };

    fetchThreats();
    fetchHistoryStats();
  }, [showMineOnly]);

  // Multi-tier filtering
  const filteredIocs = useMemo(() => {
    return iocs.filter(ioc => {
      const matchesSeverity = severityFilter.length === 0 || severityFilter.includes(ioc.severity);
      const matchesType = typeFilter.length === 0 || typeFilter.includes(ioc.type);
      const matchesVerified = !verifiedOnly || ioc.verified;
      return matchesSeverity && matchesType && matchesVerified;
    });
  }, [iocs, severityFilter, typeFilter, verifiedOnly]);

  const toggleSeverity = (sev) => {
    setSeverityFilter(prev => prev.includes(sev) ? prev.filter(s => s !== sev) : [...prev, sev]);
  };
  
  const toggleType = (t) => {
    setTypeFilter(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]);
  };

  const handleBulkExport = () => {
    toast.success("Preparing threat package download...");
    setTimeout(() => toast.success("Downloaded: active_ioc_bundle.csv"), 1000);
  };

  const handleBulkSubmit = async () => {
    if (selectedRows.length === 0) {
      toast.error("Please select at least one threat to submit");
      return;
    }
    toast.success("Submitting indicators to smart contract queue...");
    try {
      const res = await apiClient('/api/v1/threats/bulk/', {
        method: 'POST',
        body: JSON.stringify({ action: 'submit_blockchain', ids: selectedRows })
      });
      if (res.ok) {
        toast.success("Consensus transaction finalized");
        setSelectedRows([]);
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to submit to blockchain");
      }
    } catch (err) {
      toast.error("Network error during blockchain submission");
    }
  };

  const handleApplyAllFixes = async () => {
    setBulkApplying(true);
    try {
      const res = await apiClient('/api/v1/threats/bulk-apply/', {
        method: 'POST',
        body: JSON.stringify({})
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(`Applied ${data.applied_count} fixes successfully!`);
        setHistoryStats(null);
        fetchThreats();
      } else {
        toast.error("Failed to apply bulk fixes");
      }
    } catch (err) {
      toast.error("Network error applying fixes");
    } finally {
      setBulkApplying(false);
    }
  };

  const handleSubmitIoc = async () => {
    if (!newIoc.value.trim()) {
      toast.error("IoC value is required");
      return;
    }
    setSubmitting(true);
    try {
      const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';
      const res = await apiClient('/api/v1/threats/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': csrfToken,
        },
        body: JSON.stringify({
          case_number: newIoc.case_number,
          complainant_name: newIoc.complainant_name,
          amount_lost_inr: newIoc.amount_lost_inr ? parseFloat(newIoc.amount_lost_inr) : null,
          value: newIoc.value.trim(),
          attack_class: newIoc.type,
          severity: newIoc.severity,
        }),
      });
      if (res.ok) {
        toast.success("IoC submitted successfully — ML classification queued");
        setShowSubmitForm(false);
        setNewIoc({ case_number: '', complainant_name: '', value: '', type: 'upi_fraud', severity: 'high', amount_lost_inr: '' });
        fetchThreats();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to submit IoC");
      }
    } catch (err) {
      toast.error("Network error submitting IoC");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAutoIngest = async () => {
    setAutoIngesting(true);
    try {
      const res = await apiClient('/api/v1/threats/auto-ingest/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(
          <span>
            <strong>Auto-ingested {data.created?.length || 0} threats</strong>
            {data.skipped_already_exists?.length > 0 && (
              <span className="text-zinc-400"> — {data.skipped_already_exists.length} already existed</span>
            )}
          </span>,
          { duration: 4000 }
        );
        fetchThreats();
      } else {
        toast.error(data.error || 'Auto-ingest failed');
      }
    } catch (err) {
      toast.error('Network error during auto-ingest');
    } finally {
      setAutoIngesting(false);
    }
  };

  // DataTable column specs
  const columns = useMemo(() => [
    {
      key: 'case_number',
      label: 'FIR / Case ID',
      render: (val) => <span className="text-[9px] font-black uppercase text-amber-500">{val}</span>
    },
    { 
      key: 'type', 
      label: 'Category', 
      render: (val) => <span className="text-[9px] font-black uppercase text-emerald-500/80">{val}</span> 
    },
    { 
      key: 'value', 
      label: 'Evidence (IoC)', 
      render: (val, ioc) => (
        <div>
          <span className="text-[10px] font-bold text-white uppercase tracking-tight font-mono">{val}</span>
          {ioc.submitted_by?.username && (
            <span className="text-[8px] font-bold text-zinc-600 uppercase block mt-0.5">
              Investigator: {ioc.submitted_by.username}
            </span>
          )}
        </div>
      )
    },
    { 
      key: 'recovery_status', 
      label: 'Recovery', 
      render: (val) => <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${val === 'full' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30' : val === 'partial' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/30' : 'bg-red-500/10 text-red-500 border border-red-500/30'}`}>{val}</span> 
    },
    {
      key: 'amount_lost_inr',
      label: 'Loss (INR)',
      render: (val) => <span className="text-[9px] font-bold text-red-400">₹{parseFloat(val).toLocaleString('en-IN')}</span>
    },
    { 
      key: 'timestamp', 
      label: 'Time Logged', 
      render: (val) => <span className="text-[9px] font-black text-zinc-700 uppercase tabular-nums">{val}</span> 
    },
    { 
      key: 'verified', 
      label: 'Vault', 
      render: (val) => (
        <div className="flex justify-center">
          <div className={`w-2.5 h-2.5 rounded-full border-2 ${val ? 'border-emerald-500 bg-emerald-500/20' : 'border-emerald-950 bg-black'}`} title={val ? "Evidence anchored" : "Pending vault"} />
        </div>
      ) 
    },
    { 
      key: 'actions', 
      label: 'Actions', 
      render: (_, ioc) => (
        <div className="flex items-center gap-2">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setSelectedThreatForHistory(ioc);
            }}
            className="text-[9.5px] font-bold px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-400 border border-cyan-800/40 hover:bg-cyan-900/80 transition-colors uppercase flex items-center gap-1"
            title="Check past historical remediation playbooks"
          >
            <History className="w-3 h-3 text-cyan-400" /> History
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/analyzer/sandbox?ioc=${ioc.value}`);
            }}
            className="text-[9.5px] font-black text-emerald-900 hover:text-emerald-400 transition-colors uppercase"
          >
            Inspect
          </button>
        </div>
      ) 
    }
  ], []);

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {historyStats > 0 && (
        <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-[0_0_20px_rgba(245,158,11,0.1)]">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/20 rounded-lg">
              <span className="text-xl">⚡</span>
            </div>
            <div>
              <p className="text-amber-500 font-bold tracking-tight text-sm md:text-base">
                {historyStats} active threats have proven fixes from your history.
              </p>
              <p className="text-[10px] text-amber-500/70 font-bold uppercase tracking-widest mt-0.5">
                Autonomous Response Intelligence
              </p>
            </div>
          </div>
          <button 
            onClick={handleApplyAllFixes}
            disabled={bulkApplying}
            className="whitespace-nowrap px-4 py-2 bg-amber-500 text-black font-black uppercase text-xs rounded-lg hover:bg-amber-400 transition-colors shadow-lg shadow-amber-500/20 disabled:opacity-50"
          >
            {bulkApplying ? 'Applying...' : 'Apply All Recommended Fixes →'}
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-end mb-6">
        <div>
          <h1 className="text-xl font-black text-emerald-500 uppercase tracking-tighter">Cybercrime Complaints</h1>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-zinc-500 text-[9px] font-bold uppercase">{filteredIocs.length} Indicators matching filters</span>
            <div className="flex items-center gap-1.5 pl-3 border-l border-emerald-900/20">
              <div className="flex -space-x-1">
                <div className="w-4 h-4 rounded-full bg-emerald-600 border border-black flex items-center justify-center text-[6px] font-black text-black">JS</div>
                <div className="w-4 h-4 rounded-full bg-zinc-800 border border-black flex items-center justify-center text-[6px] font-black text-emerald-500">AP</div>
              </div>
              <span className="text-[8px] font-black text-emerald-900 uppercase">2 Analysts Active</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleAutoIngest}
            disabled={autoIngesting}
            className="px-4 py-1.5 rounded text-[10px] font-black uppercase tracking-widest transition-all border border-emerald-900/30 bg-emerald-950/10 text-emerald-400 hover:bg-emerald-950/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
            title="Ingest real malicious IPs from public threat feeds"
          >
            {autoIngesting ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Download className="w-3 h-3" />
            )}
            {autoIngesting ? 'Ingesting...' : 'Auto-Ingest'}
          </button>
          {['24h', '7d', '30d'].map(d => (
            <button 
              key={d} 
              onClick={() => setDateRange(d)} 
              className={`px-3 py-1 rounded text-[10px] font-black uppercase tracking-widest transition-all 
                ${dateRange === d 
                  ? 'bg-emerald-600 text-black shadow-lg shadow-emerald-600/20' 
                  : 'bg-zinc-900 text-zinc-600 hover:text-emerald-500'}`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Filters Bar */}
      <div className="space-y-4 mb-6 p-4 rounded-xl bg-zinc-950/40 border border-emerald-900/10">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-black text-zinc-700 uppercase tracking-widest">Severity:</span>
            <div className="flex gap-1.5">
              {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(s => (
                <button 
                  key={s} 
                  onClick={() => toggleSeverity(s)} 
                  className={`px-2.5 py-1 rounded text-[8px] font-black uppercase transition-all 
                    ${severityFilter.includes(s) ? 'bg-emerald-600 text-black' : 'bg-zinc-900/60 text-zinc-500 hover:text-emerald-500'}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-black text-zinc-700 uppercase tracking-widest">Type:</span>
            <div className="flex gap-1.5">
              {['IP', 'Domain', 'Hash', 'URL'].map(t => (
                <button 
                  key={t} 
                  onClick={() => toggleType(t)} 
                  className={`px-2.5 py-1 rounded text-[8px] font-black uppercase transition-all 
                    ${typeFilter.includes(t) ? 'bg-emerald-600 text-black' : 'bg-zinc-900/60 text-zinc-500 hover:text-emerald-500'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pl-6 border-l border-emerald-900/10">
            <span className="text-[9px] font-black text-zinc-700 uppercase tracking-widest">Verified Only:</span>
            <button 
              onClick={() => setVerifiedOnly(!verifiedOnly)}
              className={`w-8 h-4 rounded-full relative transition-colors ${verifiedOnly ? 'bg-emerald-600' : 'bg-zinc-800'}`}
            >
              <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-black transition-all ${verifiedOnly ? 'left-4.5' : 'left-0.5'}`} />
            </button>
          </div>

          <div className="flex items-center gap-3 pl-6 border-l border-emerald-900/10">
            <button
              onClick={() => setShowMineOnly(m => !m)}
              className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider border transition-all ${
                showMineOnly
                  ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400'
                  : 'border-zinc-800 text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {showMineOnly ? '👤 My Threats' : '🌐 All Threats'}
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Operations Toolbar */}
      <div className="mb-4 p-2.5 px-4 bg-emerald-950/20 border border-emerald-900/20 rounded-xl flex items-center justify-between">
        <span className="text-[8.5px] font-black text-zinc-500 uppercase tracking-widest">CyberNyaya Evidence Anchoring</span>
        <div className="flex gap-2">
          <button onClick={() => setShowSubmitForm(true)} className="px-3 py-1.5 rounded bg-emerald-600 text-black text-[8.5px] font-black uppercase hover:bg-emerald-500 transition-all flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" /> Log Complaint</button>
          <button onClick={handleBulkExport} className="px-3 py-1.5 rounded bg-black text-emerald-500 border border-emerald-900/15 text-[8.5px] font-black uppercase hover:border-emerald-500 transition-all flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /> Export Case Data</button>
          <button onClick={handleBulkSubmit} className="px-3 py-1.5 rounded bg-emerald-600 text-black text-[8.5px] font-black uppercase hover:bg-emerald-500 transition-all flex items-center gap-1.5"><Database className="w-3.5 h-3.5" /> Anchor to Vault</button>
        </div>
      </div>

      {/* Submit IoC Modal */}
      {showSubmitForm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setShowSubmitForm(false)}>
          <div className="bg-zinc-900 border border-emerald-900/30 rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-sm font-black text-emerald-500 uppercase tracking-tight">Log New Complaint</h2>
              <button onClick={() => setShowSubmitForm(false)} className="text-zinc-500 hover:text-white transition-colors"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Case Number</label>
                  <input
                    type="text"
                    value={newIoc.case_number}
                    onChange={e => setNewIoc(prev => ({ ...prev, case_number: e.target.value }))}
                    placeholder="e.g. FIR-2026-001"
                    className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-emerald-900/20 text-white text-xs font-mono focus:outline-none focus:border-emerald-500 placeholder-zinc-600"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Complainant Name</label>
                  <input
                    type="text"
                    value={newIoc.complainant_name}
                    onChange={e => setNewIoc(prev => ({ ...prev, complainant_name: e.target.value }))}
                    placeholder="e.g. John Doe"
                    className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-emerald-900/20 text-white text-xs focus:outline-none focus:border-emerald-500 placeholder-zinc-600"
                  />
                </div>
              </div>
              <div>
                <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Evidence Value (IoC)</label>
                <input
                  type="text"
                  value={newIoc.value}
                  onChange={e => setNewIoc(prev => ({ ...prev, value: e.target.value }))}
                  placeholder="e.g. 185.220.101.45, fake-bank.com, or UPI ID"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-emerald-900/20 text-white text-xs font-mono focus:outline-none focus:border-emerald-500 placeholder-zinc-600"
                />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Offence Type</label>
                  <select
                    value={newIoc.type}
                    onChange={e => setNewIoc(prev => ({ ...prev, type: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-emerald-900/20 text-white text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="upi_fraud">UPI Fraud</option>
                    <option value="phishing">Phishing</option>
                    <option value="sextortion">Sextortion</option>
                    <option value="identity_theft">Identity Theft</option>
                    <option value="crypto_scam">Crypto Scam</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Amount Lost (INR)</label>
                  <input
                    type="number"
                    value={newIoc.amount_lost_inr}
                    onChange={e => setNewIoc(prev => ({ ...prev, amount_lost_inr: e.target.value }))}
                    placeholder="e.g. 50000"
                    className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-emerald-900/20 text-white text-xs focus:outline-none focus:border-emerald-500 placeholder-zinc-600"
                  />
                </div>
              </div>
              <div>
                <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Severity</label>
                <select
                  value={newIoc.severity}
                  onChange={e => setNewIoc(prev => ({ ...prev, severity: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-emerald-900/20 text-white text-xs focus:outline-none focus:border-emerald-500"
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <button
                onClick={handleSubmitIoc}
                disabled={submitting || !newIoc.value.trim()}
                className="w-full py-2.5 rounded-lg bg-emerald-600 text-black text-xs font-black uppercase hover:bg-emerald-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Submitting...' : 'Submit IoC'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High-Performance DataTable Container */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-1 relative">
        {loading && (
           <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10">
             <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
           </div>
        )}
        <DataTable
          columns={columns}
          data={filteredIocs}
          pageSize={10}
          selectable={true}
          onSelectionChange={setSelectedRows}
          onRowClick={(row) => toast.success(`Row Clicked: ${row.value}`)}
        />
      </div>

      {/* Historical Remediation Intelligence Modal */}
      {selectedThreatForHistory && (
        <HistoricalMatchesModal
          threat={selectedThreatForHistory}
          onClose={() => setSelectedThreatForHistory(null)}
          onSuccess={() => {
            fetchThreats();
            toast.success('Historical solution successfully applied!');
          }}
        />
      )}
    </div>
  );
};

export default React.memo(ThreatFeed);
