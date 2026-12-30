import React, { useState, useEffect, useCallback } from 'react';
import {
  Cpu, Shield, Zap, AlertTriangle, CheckCircle, Clock,
  RefreshCw, ChevronDown, X, Eye, FileText, Activity,
  Lock, Flag, Info, TrendingUp
} from 'lucide-react';
import apiClient from '../../utils/apiClient';

// ── Helpers ──────────────────────────────────────────────────────

const ACTION_CONFIG = {
  auto_blocked:      { label: 'Auto Blocked',        color: '#ef4444', bg: 'rgba(239,68,68,0.15)',    icon: Lock },
  flagged_expert:    { label: 'Flagged for Expert',  color: '#f59e0b', bg: 'rgba(245,158,11,0.15)',   icon: Flag },
  logged_suspicious: { label: 'Logged Suspicious',   color: '#6b7280', bg: 'rgba(107,114,128,0.15)',  icon: Eye },
  no_action:         { label: 'No Action (Clean)',   color: '#10b981', bg: 'rgba(16,185,129,0.15)',   icon: CheckCircle },
  failed:            { label: 'Response Failed',     color: '#dc2626', bg: 'rgba(220,38,38,0.15)',    icon: AlertTriangle },
};

const STATUS_CONFIG = {
  completed:       { label: 'Completed',       color: '#10b981' },
  running:         { label: 'Running…',        color: '#06b6d4' },
  partial_failure: { label: 'Partial Failure', color: '#f59e0b' },
  failed:          { label: 'Failed',          color: '#ef4444' },
};

const CLASS_COLORS = {
  Phishing:       '#f59e0b', DDoS:        '#ef4444', 'Brute Force': '#f97316',
  'SQL Injection':'#a855f7', Malware:     '#dc2626', Ransomware:   '#be185d',
  'Data Extortion':'#7c3aed', Botnet:    '#2563eb', Clean:        '#10b981',
  Unknown:        '#6b7280',
};

function Badge({ text, color, bg }) {
  return (
    <span style={{
      background: bg || `${color}22`, color, border: `1px solid ${color}44`,
      padding: '2px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700,
      fontFamily: 'monospace', whiteSpace: 'nowrap',
    }}>{text}</span>
  );
}

function ConfidenceBar({ value }) {
  const pct = Math.round((value || 0) * 100);
  const color = pct >= 85 ? '#ef4444' : pct >= 60 ? '#f59e0b' : '#6b7280';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ flex: 1, height: 6, background: '#1e293b', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 3,
          transition: 'width 0.8s ease', boxShadow: `0 0 6px ${color}88` }} />
      </div>
      <span style={{ fontSize: 12, color, fontWeight: 700, minWidth: 36 }}>{pct}%</span>
    </div>
  );
}

// ── Report Modal ─────────────────────────────────────────────────

function ReportModal({ log, onClose }) {
  if (!log) return null;
  const action = ACTION_CONFIG[log.response_action] || ACTION_CONFIG.logged_suspicious;
  const ActionIcon = action.icon;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: '#0f172a', border: '1px solid #1e293b', borderRadius: 16,
        width: '100%', maxWidth: 860, maxHeight: '90vh',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px', borderBottom: '1px solid #1e293b',
          background: 'linear-gradient(135deg, #0f172a, #1e293b)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <Cpu size={20} color="#06b6d4" />
              <span style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9' }}>
                Autonomous Response Report
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Badge text={log.detected_class || 'Unknown'} color={CLASS_COLORS[log.detected_class] || '#6b7280'} />
              <Badge text={action.label} color={action.color} bg={action.bg} />
              {log.is_zero_day && <Badge text="⚠️ ZERO-DAY" color="#a855f7" bg="rgba(168,85,247,0.15)" />}
              <Badge text={log.model_used || 'LightGBM-v2.0'} color="#06b6d4" />
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div style={{ overflowY: 'auto', flex: 1, padding: 24 }}>
          {/* Expert Warning */}
          {log.expert_action_required && (
            <div style={{
              background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)',
              borderRadius: 10, padding: '12px 16px', marginBottom: 20,
              display: 'flex', gap: 10,
            }}>
              <AlertTriangle size={18} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ color: '#f59e0b', fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                  Expert Action Required
                </div>
                <div style={{ color: '#94a3b8', fontSize: 13 }}>{log.expert_action_notes}</div>
              </div>
            </div>
          )}

          {/* 4 Stage Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginBottom: 20 }}>
            {[
              { stage: '1', label: 'Detection', icon: Shield, details: [
                `Class: ${log.detected_class}`,
                `Confidence: ${Math.round((log.detection_confidence||0)*100)}%`,
                `Zero-Day: ${log.is_zero_day ? 'YES ⚠️' : 'NO'}`,
                `Model: ${log.model_used}`,
              ]},
              { stage: '2', label: 'Analysis', icon: Activity, details: [
                `Known Threat: ${log.is_known_threat ? 'YES' : 'NO'}`,
                `Vuln Type: ${log.vulnerability_type || 'N/A'}`,
                `MITRE: ${(log.mitre_techniques||[]).join(', ') || 'N/A'}`,
                `Source: ${log.analysis_source}`,
              ]},
              { stage: '3', label: 'Response', icon: ActionIcon, details: [
                `Action: ${action.label}`,
                `Success: ${log.response_success ? 'YES' : 'NO'}`,
                log.firewall_rule_applied ? 'Firewall rule applied' : 'No firewall rule',
                log.response_error || 'No errors',
              ]},
              { stage: '4', label: 'Report', icon: FileText, details: [
                `Generated: ${log.report_generated ? 'YES' : 'Pending'}`,
                `Duration: ${log.duration_seconds ? `${log.duration_seconds.toFixed(1)}s` : 'N/A'}`,
                `Analysis source: ${log.analysis_source}`,
                `Pipeline: ${log.pipeline_status}`,
              ]},
            ].map(({ stage, label, icon: Icon, details }) => (
              <div key={stage} style={{
                background: '#1e293b', borderRadius: 10, padding: '14px 16px',
                border: '1px solid #334155',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: '50%',
                    background: 'rgba(6,182,212,0.2)', display: 'flex', alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <span style={{ color: '#06b6d4', fontSize: 11, fontWeight: 800 }}>{stage}</span>
                  </div>
                  <Icon size={14} color="#06b6d4" />
                  <span style={{ color: '#06b6d4', fontWeight: 700, fontSize: 13 }}>{label}</span>
                </div>
                {details.map((d, i) => (
                  <div key={i} style={{ color: '#94a3b8', fontSize: 12, marginBottom: 4, fontFamily: 'monospace' }}>{d}</div>
                ))}
              </div>
            ))}
          </div>

          {/* Firewall Rule */}
          {log.firewall_rule_applied && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ color: '#64748b', fontSize: 12, fontWeight: 700, marginBottom: 8, textTransform: 'uppercase' }}>
                Firewall Rule Applied
              </div>
              <pre style={{
                background: '#020617', border: '1px solid #1e293b', borderRadius: 8,
                padding: 14, fontSize: 12, color: '#10b981', overflowX: 'auto',
                fontFamily: 'monospace', whiteSpace: 'pre-wrap',
              }}>{log.firewall_rule_applied}</pre>
            </div>
          )}

          {/* AI Report */}
          <div>
            <div style={{ color: '#64748b', fontSize: 12, fontWeight: 700, marginBottom: 8, textTransform: 'uppercase' }}>
              AI-Generated Incident Report
            </div>
            {log.report_generated ? (
              <div style={{
                background: '#020617', border: '1px solid #1e293b', borderRadius: 8,
                padding: 16, color: '#cbd5e1', fontSize: 13, lineHeight: 1.7,
                whiteSpace: 'pre-wrap', fontFamily: 'monospace',
              }}>
                {log.full_report_markdown}
              </div>
            ) : (
              <div style={{ color: '#64748b', fontStyle: 'italic', fontSize: 13 }}>
                Report generation pending… Pipeline status: {log.pipeline_status}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────

export default function AutoResponseDashboard() {
  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [selected, setSelected] = useState(null);
  const [actionFilter, setActionFilter] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const url = actionFilter
        ? `/api/v1/threats/auto-response/?action=${actionFilter}`
        : '/api/v1/threats/auto-response/';
      const res = await apiClient(url);
      const json = await res.json();
      setData(json);
      setLastUpdated(new Date());
      setError(null);
    } catch (e) {
      setError('Failed to load autonomous response data.');
    } finally {
      setLoading(false);
    }
  }, [actionFilter]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const analytics = data?.analytics || {};
  const results   = data?.results || [];

  const kpis = [
    { label: 'Threats Processed', value: analytics.total ?? 0,        icon: Activity,   color: '#06b6d4' },
    { label: 'Auto Blocked',      value: analytics.auto_blocked ?? 0,  icon: Lock,       color: '#ef4444' },
    { label: 'Expert Review',     value: analytics.flagged_expert ?? 0, icon: Flag,      color: '#f59e0b' },
    { label: 'Zero-Day Detected', value: analytics.zero_days ?? 0,     icon: AlertTriangle, color: '#a855f7' },
  ];

  return (
    <div className="min-h-screen bg-transparent text-slate-100 font-sans pb-12">
      {/* Header */}
      <div className="glass-card rounded-2xl p-8 mb-8 mt-4 mx-4 lg:mx-8">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: 'linear-gradient(135deg, #06b6d4, #0284c7)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 0 20px rgba(6,182,212,0.4)',
              }}>
                <Cpu size={24} color="white" />
              </div>
              <div>
                <h1 style={{ fontSize: 22, fontWeight: 800, color: '#f1f5f9', margin: 0 }}>
                  Autonomous AI Response Engine
                </h1>
                <p style={{ fontSize: 13, color: '#64748b', margin: 0, marginTop: 2 }}>
                  Real-time autonomous threat detection, analysis, and elimination
                </p>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* LIVE indicator */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)',
              borderRadius: 20, padding: '6px 14px',
            }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%', background: '#10b981',
                animation: 'pulse 1.5s infinite',
                boxShadow: '0 0 6px #10b981',
              }} />
              <span style={{ color: '#10b981', fontSize: 12, fontWeight: 700 }}>LIVE</span>
            </div>
            {lastUpdated && (
              <span style={{ color: '#475569', fontSize: 12 }}>
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <button onClick={fetchData} style={{
              background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.3)',
              borderRadius: 8, padding: '8px 14px', color: '#06b6d4', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600,
            }}>
              <RefreshCw size={14} />
              Refresh
            </button>
          </div>
        </div>

        {/* Pipeline legend */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
          {['1 DETECT', '2 ANALYZE', '3 KILL', '4 REPORT'].map((s, i) => (
            <React.Fragment key={s}>
              <div style={{
                background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.25)',
                borderRadius: 6, padding: '4px 10px', fontSize: 11, fontWeight: 700,
                color: '#06b6d4', fontFamily: 'monospace',
              }}>{s}</div>
              {i < 3 && <span style={{ color: '#334155', fontSize: 14 }}>→</span>}
            </React.Fragment>
          ))}
          <span style={{ color: '#475569', fontSize: 12, marginLeft: 8 }}>
            LightGBM v2.0 + Isolation Forest + Flan-T5 (Local AI)
          </span>
        </div>
      </div>

      <div className="mx-4 lg:mx-8">
        {/* KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          {kpis.map(({ label, value, icon: Icon, color }) => (
            <div key={label} style={{
              background: '#0f172a', border: `1px solid ${color}33`, borderRadius: 12, padding: '18px 20px',
              boxShadow: `0 0 20px ${color}11`,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ color: '#64748b', fontSize: 12, marginBottom: 6 }}>{label}</div>
                  <div style={{ fontSize: 32, fontWeight: 800, color, fontFamily: 'monospace' }}>{value}</div>
                </div>
                <div style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon size={20} color={color} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Filter Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <span style={{ color: '#64748b', fontSize: 13 }}>Filter by action:</span>
          {['', 'auto_blocked', 'flagged_expert', 'logged_suspicious'].map(v => (
            <button key={v} onClick={() => setActionFilter(v)} style={{
              background: actionFilter === v ? 'rgba(6,182,212,0.2)' : '#1e293b',
              border: `1px solid ${actionFilter === v ? '#06b6d4' : '#334155'}`,
              borderRadius: 8, padding: '6px 14px', color: actionFilter === v ? '#06b6d4' : '#94a3b8',
              cursor: 'pointer', fontSize: 12, fontWeight: 600,
            }}>
              {v === '' ? 'All' : ACTION_CONFIG[v]?.label || v}
            </button>
          ))}
          <span style={{ marginLeft: 'auto', color: '#475569', fontSize: 12 }}>
            {results.length} events shown
          </span>
        </div>

        {/* Error / Loading */}
        {loading && (
          <div style={{ textAlign: 'center', padding: 60, color: '#64748b' }}>
            <Cpu size={32} color="#06b6d4" style={{ marginBottom: 12, animation: 'spin 1s linear infinite' }} />
            <div>Loading autonomous response logs…</div>
          </div>
        )}
        {error && (
          <div style={{
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: 10, padding: 16, color: '#ef4444', marginBottom: 20,
          }}>{error}</div>
        )}

        {/* Log Feed */}
        {!loading && results.length === 0 && (
          <div style={{
            textAlign: 'center', padding: 60, color: '#64748b',
            background: '#0f172a', borderRadius: 12, border: '1px solid #1e293b',
          }}>
            <Activity size={40} color="#1e293b" style={{ marginBottom: 12 }} />
            <div style={{ fontWeight: 600, marginBottom: 6 }}>No autonomous response events yet</div>
            <div style={{ fontSize: 13 }}>Submit a threat IoC to trigger the autonomous pipeline</div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {results.map(log => {
            const action = ACTION_CONFIG[log.response_action] || ACTION_CONFIG.logged_suspicious;
            const status = STATUS_CONFIG[log.pipeline_status] || STATUS_CONFIG.running;
            const ActionIcon = action.icon;
            const classColor = CLASS_COLORS[log.detected_class] || '#6b7280';
            const conf = Math.round((log.detection_confidence || 0) * 100);

            return (
              <div key={log.id} style={{
                background: '#0f172a', border: `1px solid #1e293b`, borderRadius: 12, padding: '16px 20px',
                transition: 'border-color 0.2s',
                borderLeft: `4px solid ${action.color}`,
              }}
                onMouseEnter={e => e.currentTarget.style.borderColor = action.color}
                onMouseLeave={e => e.currentTarget.style.borderColor = '#1e293b'}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                  {/* Action Icon */}
                  <div style={{
                    width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                    background: action.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <ActionIcon size={18} color={action.color} />
                  </div>

                  {/* Main content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                      {/* IoC value */}
                      <span style={{
                        color: '#f1f5f9', fontFamily: 'monospace', fontSize: 14, fontWeight: 700,
                        maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      }}>
                        {log.ioc?.value || 'N/A'}
                      </span>
                      <Badge text={log.detected_class || 'Unknown'} color={classColor} />
                      <Badge text={action.label} color={action.color} bg={action.bg} />
                      {log.is_zero_day && <Badge text="ZERO-DAY" color="#a855f7" bg="rgba(168,85,247,0.15)" />}
                      {log.is_known_threat && <Badge text="SEEN BEFORE" color="#06b6d4" bg="rgba(6,182,212,0.15)" />}
                    </div>

                    {/* Confidence bar */}
                    <div style={{ marginBottom: 8, maxWidth: 300 }}>
                      <ConfidenceBar value={log.detection_confidence} />
                    </div>

                    <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                      <span style={{ color: '#64748b', fontSize: 12 }}>
                        Type: <span style={{ color: '#94a3b8' }}>{log.ioc?.ioc_type || 'N/A'}</span>
                      </span>
                      <span style={{ color: '#64748b', fontSize: 12 }}>
                        Model: <span style={{ color: '#94a3b8', fontFamily: 'monospace' }}>{log.model_used}</span>
                      </span>
                      {log.mitre_techniques?.length > 0 && (
                        <span style={{ color: '#64748b', fontSize: 12 }}>
                          MITRE: <span style={{ color: '#94a3b8', fontFamily: 'monospace' }}>
                            {log.mitre_techniques.slice(0, 3).join(', ')}
                          </span>
                        </span>
                      )}
                      <span style={{ color: '#64748b', fontSize: 12 }}>
                        {log.pipeline_start
                          ? new Date(log.pipeline_start).toLocaleString()
                          : 'N/A'}
                      </span>
                    </div>
                  </div>

                  {/* Right side */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, flexShrink: 0 }}>
                    {/* Pipeline status */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: status.color,
                        boxShadow: log.pipeline_status === 'running' ? `0 0 6px ${status.color}` : 'none',
                      }} />
                      <span style={{ color: status.color, fontSize: 12, fontWeight: 700 }}>{status.label}</span>
                    </div>
                    {log.duration_seconds && (
                      <div style={{ color: '#475569', fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={11} />
                        {log.duration_seconds.toFixed(1)}s
                      </div>
                    )}
                    <button
                      onClick={() => setSelected(log)}
                      style={{
                        background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.3)',
                        borderRadius: 8, padding: '6px 12px', color: '#06b6d4',
                        cursor: 'pointer', fontSize: 12, fontWeight: 600,
                        display: 'flex', alignItems: 'center', gap: 6,
                      }}
                    >
                      <FileText size={12} />
                      View Report
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Report Modal */}
      {selected && <ReportModal log={selected} onClose={() => setSelected(null)} />}

      <style>{`
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.3; } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
