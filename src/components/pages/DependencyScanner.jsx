import React, { useState, useRef, useCallback } from 'react';
import { Upload, Shield, AlertTriangle, CheckCircle, X, RefreshCw, Package, Eye, Zap, Search } from 'lucide-react';
import apiClient from '../../utils/apiClient';

const SEV_CONFIG = {
  CRITICAL: { color: '#ef4444', bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.3)' },
  HIGH:     { color: '#f97316', bg: 'rgba(249,115,22,0.12)', border: 'rgba(249,115,22,0.3)' },
  MEDIUM:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)' },
  LOW:      { color: '#6b7280', bg: 'rgba(107,114,128,0.12)', border: 'rgba(107,114,128,0.3)' },
  SAFE:     { color: '#10b981', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)' },
};

function Badge({ text, sev }) {
  const c = SEV_CONFIG[sev] || SEV_CONFIG.SAFE;
  return (
    <span style={{ background: c.bg, color: c.color, border: `1px solid ${c.border}`, padding: '2px 9px', borderRadius: 6, fontSize: 11, fontWeight: 700, fontFamily: 'monospace' }}>
      {text}
    </span>
  );
}

function ScoreBar({ score }) {
  const color = score >= 65 ? '#ef4444' : score >= 40 ? '#f97316' : score >= 20 ? '#f59e0b' : '#10b981';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, height: 6, background: '#1e293b', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ width: `${score}%`, height: '100%', background: color, borderRadius: 3, transition: 'width 0.6s ease' }} />
      </div>
      <span style={{ fontSize: 12, color, fontWeight: 700, minWidth: 32 }}>{score}</span>
    </div>
  );
}

function CVEModal({ pkg, onClose }) {
  if (!pkg) return null;
  const c = SEV_CONFIG[pkg.severity] || SEV_CONFIG.SAFE;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 16, width: '100%', maxWidth: 700, maxHeight: '88vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #1e293b', background: 'linear-gradient(135deg,#0f172a,#1e293b)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <Package size={18} color={c.color} />
              <span style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', fontFamily: 'monospace' }}>{pkg.package_name}=={pkg.version || 'any'}</span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Badge text={pkg.severity} sev={pkg.severity} />
              <Badge text={`Score: ${pkg.risk_score}/100`} sev={pkg.severity} />
              {pkg.cves.length > 0 && <Badge text={`${pkg.cves.length} CVE(s)`} sev="HIGH" />}
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}><X size={20} /></button>
        </div>
        <div style={{ overflowY: 'auto', flex: 1, padding: 24 }}>
          {pkg.ai_summary && (
            <div style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)', borderRadius: 10, padding: '12px 16px', marginBottom: 20 }}>
              <div style={{ color: '#06b6d4', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>🤖 AI IMPACT ANALYSIS (Flan-T5)</div>
              <div style={{ color: '#cbd5e1', fontSize: 13, lineHeight: 1.6 }}>{pkg.ai_summary}</div>
            </div>
          )}
          {pkg.flags.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', marginBottom: 10 }}>Security Flags</div>
              {pkg.flags.map((f, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, padding: '10px 14px', background: '#1e293b', borderRadius: 8, marginBottom: 8, borderLeft: `3px solid ${c.color}` }}>
                  <AlertTriangle size={14} color={c.color} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span style={{ color: '#94a3b8', fontSize: 13 }}>{f}</span>
                </div>
              ))}
            </div>
          )}
          {pkg.cve_details.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', marginBottom: 10 }}>Known CVEs</div>
              {pkg.cve_details.map((cve, i) => (
                <div key={i} style={{ background: '#1e293b', borderRadius: 8, padding: '12px 16px', marginBottom: 8, border: '1px solid #334155' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ color: '#ef4444', fontWeight: 700, fontSize: 13, fontFamily: 'monospace' }}>{cve.id}</span>
                    {cve.severity && <span style={{ color: '#f59e0b', fontSize: 12 }}>{cve.severity}</span>}
                  </div>
                  <div style={{ color: '#94a3b8', fontSize: 13 }}>{cve.summary}</div>
                  {cve.published && <div style={{ color: '#475569', fontSize: 11, marginTop: 4 }}>Published: {cve.published}</div>}
                </div>
              ))}
            </div>
          )}
          {pkg.typosquat_of && (
            <div style={{ background: 'rgba(249,115,22,0.08)', border: '1px solid rgba(249,115,22,0.2)', borderRadius: 10, padding: '12px 16px', marginBottom: 16 }}>
              <div style={{ color: '#f97316', fontWeight: 700, fontSize: 13, marginBottom: 4 }}>⚠ Typosquatting Alert</div>
              <div style={{ color: '#94a3b8', fontSize: 13 }}>This package name is <strong style={{ color: '#f97316' }}>{Math.round(pkg.typosquat_score * 100)}% similar</strong> to <code style={{ color: '#10b981' }}>{pkg.typosquat_of}</code>. Did you mean to install <code style={{ color: '#10b981' }}>{pkg.typosquat_of}</code>?</div>
            </div>
          )}
          {pkg.safe_alternative && (
            <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 10, padding: '12px 16px' }}>
              <div style={{ color: '#10b981', fontWeight: 700, fontSize: 13, marginBottom: 4 }}>✓ Safe Alternative</div>
              <code style={{ color: '#10b981', fontSize: 14 }}>{pkg.safe_alternative}</code>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function QuickScanPanel({ onResult }) {
  const [name, setName] = useState('');
  const [version, setVersion] = useState('');
  const [eco, setEco] = useState('pypi');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const scan = async () => {
    if (!name.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const r = await apiClient('/api/v1/dependency/scan/quick/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), version: version.trim(), ecosystem: eco }) });
      const data = await r.json();
      setResult(data);
    } catch (e) {
      setResult({ error: 'Scan failed. Check backend.' });
    } finally { setLoading(false); }
  };

  const c = result && !result.error ? (SEV_CONFIG[result.severity] || SEV_CONFIG.SAFE) : null;

  return (
    <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 20, marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <Search size={16} color="#06b6d4" />
        <span style={{ color: '#f1f5f9', fontWeight: 700, fontSize: 14 }}>Quick Package Check</span>
        <span style={{ color: '#475569', fontSize: 12 }}>— No file needed</span>
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && scan()} placeholder="Package name (e.g. requests)" style={{ flex: 2, minWidth: 160, background: '#1e293b', border: '1px solid #334155', borderRadius: 8, padding: '9px 12px', color: '#f1f5f9', fontSize: 13, outline: 'none' }} />
        <input value={version} onChange={e => setVersion(e.target.value)} placeholder="Version (e.g. 2.25.0)" style={{ flex: 1, minWidth: 120, background: '#1e293b', border: '1px solid #334155', borderRadius: 8, padding: '9px 12px', color: '#f1f5f9', fontSize: 13, outline: 'none' }} />
        <select value={eco} onChange={e => setEco(e.target.value)} style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, padding: '9px 12px', color: '#f1f5f9', fontSize: 13 }}>
          <option value="pypi">PyPI</option>
          <option value="npm">npm</option>
        </select>
        <button onClick={scan} disabled={loading || !name.trim()} style={{ background: 'rgba(6,182,212,0.15)', border: '1px solid rgba(6,182,212,0.4)', borderRadius: 8, padding: '9px 18px', color: '#06b6d4', cursor: 'pointer', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
          {loading ? <RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Zap size={14} />} Scan
        </button>
      </div>
      {result && !result.error && c && (
        <div style={{ marginTop: 14, padding: '12px 16px', background: c.bg, border: `1px solid ${c.border}`, borderRadius: 10, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <Badge text={result.severity} sev={result.severity} />
          <span style={{ color: '#94a3b8', fontSize: 13 }}>Risk Score: <strong style={{ color: c.color }}>{result.risk_score}/100</strong></span>
          {result.cves.length > 0 && <span style={{ color: '#ef4444', fontSize: 13 }}>CVEs: {result.cves.slice(0, 3).join(', ')}</span>}
          {result.typosquat_of && <span style={{ color: '#f97316', fontSize: 13 }}>⚠ Resembles <code>{result.typosquat_of}</code></span>}
          {result.severity === 'SAFE' && <span style={{ color: '#10b981', fontSize: 13 }}>✓ No issues found</span>}
        </div>
      )}
      {result?.error && <div style={{ marginTop: 12, color: '#ef4444', fontSize: 13 }}>{result.error}</div>}
    </div>
  );
}

export default function DependencyScanner() {
  const [dragging, setDragging] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [session, setSession] = useState(null);
  const [polling, setPolling] = useState(false);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState(null);
  const fileRef = useRef();
  const pollRef = useRef();

  const startScan = useCallback(async (file) => {
    setError(null);
    setSession(null);
    setSessionId(null);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const r = await apiClient('/api/v1/dependency/scan/upload/', { method: 'POST', body: fd });
      const data = await r.json();
      if (!r.ok) { setError(data.error || 'Upload failed'); return; }
      setSessionId(data.session_id);
      setPolling(true);
      pollRef.current = setInterval(async () => {
        try {
          const sr = await apiClient(`/api/v1/dependency/scan/${data.session_id}/status/`);
          const sd = await sr.json();
          setSession(sd);
          if (sd.status === 'complete' || sd.status === 'failed') {
            clearInterval(pollRef.current);
            setPolling(false);
          }
        } catch { clearInterval(pollRef.current); setPolling(false); }
      }, 1500);
    } catch (e) { setError('Failed to connect to backend.'); }
  }, []);

  const onDrop = e => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) startScan(file);
  };

  const results = session?.package_risks || [];
  const filtered = filter ? results.filter(p => p.severity === filter) : results;
  const critical = results.filter(p => p.severity === 'CRITICAL').length;
  const high = results.filter(p => p.severity === 'HIGH').length;
  const safe = results.filter(p => p.severity === 'SAFE').length;

  return (
    <div className="min-h-screen bg-transparent text-slate-100 font-sans pb-12">
      {/* Header */}
      <div className="glass-card rounded-2xl p-8 mb-8 mt-4 mx-4 lg:mx-8">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 8 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg,#f97316,#ef4444)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 20px rgba(249,115,22,0.4)' }}>
            <Package size={24} color="white" />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: '#f1f5f9', margin: 0 }}>Supply Chain Guardian</h1>
            <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0' }}>Upload your dependencies file — AI scans every package for CVEs, typosquatting & malicious patterns</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          {['requirements.txt', 'package.json', 'pyproject.toml'].map(f => (
            <span key={f} style={{ background: 'rgba(249,115,22,0.1)', border: '1px solid rgba(249,115,22,0.25)', borderRadius: 6, padding: '3px 10px', fontSize: 11, color: '#f97316', fontFamily: 'monospace' }}>{f}</span>
          ))}
          <span style={{ color: '#475569', fontSize: 12, marginLeft: 4, alignSelf: 'center' }}>supported formats</span>
        </div>
      </div>

      <div className="mx-4 lg:mx-8">
        <QuickScanPanel />

        {/* Upload Zone */}
        {!session && !polling && (
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
            style={{ border: `2px dashed ${dragging ? '#f97316' : '#334155'}`, borderRadius: 16, padding: '56px 32px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s', background: dragging ? 'rgba(249,115,22,0.05)' : '#0f172a', marginBottom: 24 }}>
            <input ref={fileRef} type="file" accept=".txt,.json,.toml,.lock" style={{ display: 'none' }} onChange={e => e.target.files[0] && startScan(e.target.files[0])} />
            <Upload size={40} color={dragging ? '#f97316' : '#334155'} style={{ marginBottom: 16 }} />
            <div style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', marginBottom: 8 }}>Drop your dependency file here</div>
            <div style={{ fontSize: 13, color: '#64748b' }}>or click to browse — requirements.txt, package.json, pyproject.toml</div>
          </div>
        )}

        {error && <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 10, padding: 16, color: '#ef4444', marginBottom: 20 }}>{error}</div>}

        {/* Scanning Progress */}
        {polling && (
          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 32, textAlign: 'center', marginBottom: 24 }}>
            <RefreshCw size={32} color="#f97316" style={{ animation: 'spin 1s linear infinite', marginBottom: 12 }} />
            <div style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', marginBottom: 8 }}>Scanning packages…</div>
            <div style={{ color: '#64748b', fontSize: 13 }}>Checking CVEs via OSV.dev · Typosquat ML analysis · Flan-T5 impact summaries</div>
            {session && <div style={{ marginTop: 12, color: '#f97316', fontSize: 14, fontFamily: 'monospace' }}>{session.total_packages} packages queued</div>}
          </div>
        )}

        {/* Results */}
        {session?.status === 'complete' && (
          <>
            {/* KPI cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 24 }}>
              {[
                { label: 'Total Packages', value: session.total_packages, color: '#06b6d4' },
                { label: 'Critical', value: session.critical_count, color: '#ef4444' },
                { label: 'High Risk', value: session.high_count, color: '#f97316' },
                { label: 'Safe', value: safe, color: '#10b981' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ background: '#0f172a', border: `1px solid ${color}33`, borderRadius: 12, padding: '18px 20px' }}>
                  <div style={{ color: '#64748b', fontSize: 12, marginBottom: 6 }}>{label}</div>
                  <div style={{ fontSize: 32, fontWeight: 800, color, fontFamily: 'monospace' }}>{value}</div>
                </div>
              ))}
            </div>

            {/* Filter bar */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ color: '#64748b', fontSize: 13 }}>Filter:</span>
              {['', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'SAFE'].map(sev => (
                <button key={sev} onClick={() => setFilter(sev)} style={{ background: filter === sev ? 'rgba(249,115,22,0.2)' : '#1e293b', border: `1px solid ${filter === sev ? '#f97316' : '#334155'}`, borderRadius: 8, padding: '5px 14px', color: filter === sev ? '#f97316' : '#94a3b8', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
                  {sev || 'All'}
                </button>
              ))}
              <button onClick={() => { setSession(null); setSessionId(null); setFilter(''); }} style={{ marginLeft: 'auto', background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.3)', borderRadius: 8, padding: '5px 14px', color: '#06b6d4', cursor: 'pointer', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Upload size={12} /> Scan Another File
              </button>
            </div>

            {/* Package risk rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filtered.map(pkg => {
                const c = SEV_CONFIG[pkg.severity] || SEV_CONFIG.SAFE;
                return (
                  <div key={pkg.id} style={{ background: '#0f172a', border: `1px solid #1e293b`, borderLeft: `4px solid ${c.color}`, borderRadius: 12, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                        <span style={{ color: '#f1f5f9', fontFamily: 'monospace', fontSize: 14, fontWeight: 700 }}>{pkg.package_name}</span>
                        {pkg.version && <span style={{ color: '#475569', fontFamily: 'monospace', fontSize: 12 }}>{pkg.version}</span>}
                        <Badge text={pkg.severity} sev={pkg.severity} />
                        {pkg.cves.length > 0 && <Badge text={`${pkg.cves.length} CVE`} sev="HIGH" />}
                        {pkg.typosquat_of && <Badge text="TYPOSQUAT" sev="CRITICAL" />}
                      </div>
                      <div style={{ maxWidth: 400 }}><ScoreBar score={pkg.risk_score} /></div>
                      {pkg.flags.length > 0 && <div style={{ color: '#64748b', fontSize: 12, marginTop: 6 }}>{pkg.flags[0]}</div>}
                    </div>
                    <button onClick={() => setSelected(pkg)} style={{ background: 'rgba(249,115,22,0.1)', border: '1px solid rgba(249,115,22,0.3)', borderRadius: 8, padding: '6px 12px', color: '#f97316', cursor: 'pointer', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <Eye size={12} /> Details
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {selected && <CVEModal pkg={selected} onClose={() => setSelected(null)} />}
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
