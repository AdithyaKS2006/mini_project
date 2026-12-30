import React, { useEffect, useMemo, useState } from 'react';
import {
  Upload, Download, ShieldAlert, BarChart3, Info, CheckCircle2, Loader2, ListOrdered, Search, FileDown, ScanSearch
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

const API_BASE = '/api/v1/cve-priority';

const CVEPrioritizer = () => {
  const [metrics, setMetrics] = useState(null);
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [scoreSource, setScoreSource] = useState('lgbm');
  const [selectedFile, setSelectedFile] = useState(null);
  const [ranking, setRanking] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'kev' | 'internet'
  const [scanning, setScanning] = useState(false);
  const [lastScanInfo, setLastScanInfo] = useState(null);

  const handleAutoScan = async () => {
    setScanning(true);
    try {
      const res = await fetch(`${API_BASE}/auto-scan/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score_source: scoreSource }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Auto-scan failed');
        return;
      }
      setRanking(data);
      setLastScanInfo({
        packagesScanned: data.packages_scanned,
        count: data.count,
        csvUrl: data.csv_download_url,
        mode: data.scan_mode,
      });
      toast.success(`Scanned ${data.packages_scanned} packages → generated CSV & ranked ${data.count} CVEs`);
    } catch (err) {
      toast.error('Could not run local server scan');
    } finally {
      setScanning(false);
    }
  };

  const handleRankFile = async (fileToUpload, source = scoreSource, quiet = false) => {
    if (!fileToUpload) {
      if (!quiet) toast.error('Please choose a CSV file first');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('file', fileToUpload);
      formData.append('score_source', source);
      const res = await fetch(`${API_BASE}/rank/`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        if (!quiet) toast.error(data.error || 'Ranking failed');
        return;
      }
      setRanking(data);
      if (!quiet) toast.success(`Ranked ${data.count} CVE-asset entries`);
    } catch (err) {
      if (!quiet) toast.error('Could not reach ranking endpoint');
    } finally {
      setSubmitting(false);
    }
  };

  const loadSampleInventory = async (source = scoreSource, quiet = false) => {
    setSubmitting(true);
    try {
      const sampleRes = await fetch(`${API_BASE}/sample/`);
      if (!sampleRes.ok) {
        if (!quiet) toast.error('Sample CSV unavailable');
        return;
      }
      const csvText = await sampleRes.text();
      const file = new File([csvText], 'sample_cve_assets.csv', { type: 'text/csv' });
      setSelectedFile(file);
      await handleRankFile(file, source, quiet);
    } catch (err) {
      if (!quiet) toast.error('Failed to load sample CSV');
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetch(`${API_BASE}/metrics/`);
        if (res.ok) {
          setMetrics(await res.json());
        }
      } catch (err) {
        toast.error('Failed to load model evaluation metrics');
      } finally {
        setLoadingMetrics(false);
      }
      await loadSampleInventory('lgbm', true);
    };
    init();
  }, []);

  const handleSourceChange = (nextSource) => {
    setScoreSource(nextSource);
    if (selectedFile) {
      handleRankFile(selectedFile, nextSource);
    }
  };

  const filteredResults = useMemo(() => {
    if (!ranking?.results) return [];
    const q = searchQuery.trim().toLowerCase();
    return ranking.results.filter((item) => {
      if (filterMode === 'kev' && !item.in_kev) return false;
      if (filterMode === 'internet' && !item.internet_facing) return false;
      if (!q) return true;
      return (
        item.cve_id.toLowerCase().includes(q) ||
        item.asset_name.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q)
      );
    });
  }, [ranking, searchQuery, filterMode]);

  const handleExportCSV = () => {
    if (!filteredResults.length) return;
    const headers = [
      'rank', 'cve_id', 'asset_name', 'internet_facing', 'criticality',
      'data_sensitivity', 'final_priority', 'model_score', 'asset_importance',
      'cvss_score', 'epss_score', 'in_kev', 'reason'
    ];
    const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filteredResults.map((r) => headers.map((h) => escape(r[h])).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ranked_vulnerabilities_${scoreSource}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 p-6 text-zinc-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
            <ListOrdered className="w-6 h-6 text-emerald-400" />
            Smart Vulnerability Prioritization
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Fix the highest-risk CVEs first by combining real exploitation likelihood with asset business importance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`${API_BASE}/sample/`}
            download="sample_cve_assets.csv"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-semibold hover:bg-zinc-800 transition"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            Sample CSV
          </a>
          <button
            onClick={handleExportCSV}
            disabled={!filteredResults.length}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 disabled:opacity-50 transition"
          >
            <FileDown className="w-4 h-4" />
            Export Ranked CSV
          </button>
        </div>
      </div>

      {/* Transparency Notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
        <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-400" />
        <div>
          <span className="font-bold">Honest Scope:</span> CVE data (NVD, CISA KEV, EPSS) and model scores are{' '}
          <span className="font-semibold">real</span>. Computer/asset details are{' '}
          <span className="font-semibold">simulated</span> because real company inventories are private. No live network scanning or auto-patching is performed.
        </div>
      </div>

      {/* Upload & Model Switcher */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold">Upload Vulnerabilities + Computers (CSV)</h2>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-zinc-400">Rank by:</span>
            {['lgbm', 'epss', 'cvss'].map((src) => (
              <button
                key={src}
                onClick={() => handleSourceChange(src)}
                className={`px-3 py-1.5 rounded-lg border font-semibold uppercase transition ${
                  scoreSource === src
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-white'
                }`}
              >
                {src === 'lgbm' ? 'LightGBM' : src}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-zinc-400 mb-4">
          Required columns: <code>cve_id, asset_name, internet_facing, criticality, data_sensitivity</code>.
          Priority formula: <code>model_score × asset_importance</code>.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={handleAutoScan} disabled={scanning}>
            <span className="inline-flex items-center gap-2">
              {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanSearch className="w-4 h-4" />}
              {scanning ? 'Scanning Local Server...' : 'Auto-Scan Server → Prioritize'}
            </span>
          </Button>
          <input
            type="file"
            accept=".csv"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            className="text-xs text-zinc-300 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-zinc-800 file:text-white file:font-semibold hover:file:bg-zinc-700"
          />
          <Button onClick={() => handleRankFile(selectedFile)} disabled={submitting || !selectedFile}>
            {submitting ? 'Ranking...' : 'Rank Uploaded CSV'}
          </Button>
          <Button variant="secondary" onClick={() => loadSampleInventory(scoreSource)} disabled={submitting}>
            Reload Simulated Sample
          </Button>
        </div>

        {lastScanInfo && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
            <span>
              Auto-scan complete ({lastScanInfo.mode}): scanned <strong>{lastScanInfo.packagesScanned}</strong> local packages,
              generated <code>auto_scan_result.csv</code>, and prioritized <strong>{lastScanInfo.count}</strong> findings.
            </span>
            <a
              href={lastScanInfo.csvUrl}
              download="auto_scan_result.csv"
              className="inline-flex items-center gap-1 font-bold underline hover:text-white"
            >
              <Download className="w-3.5 h-3.5" /> Download Generated CSV
            </a>
          </div>
        )}
      </Card>

      {/* Ranked Results Table */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-400" />
            <h2 className="text-lg font-bold">
              Prioritized Remediation List ({filteredResults.length} shown · {scoreSource.toUpperCase()})
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search CVE, host, reason..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
            {[
              { id: 'all', label: 'All' },
              { id: 'kev', label: 'KEV Only' },
              { id: 'internet', label: 'Internet-Facing' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilterMode(f.id)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition ${
                  filterMode === f.id
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {submitting && !ranking ? (
          <div className="flex items-center gap-2 text-zinc-400 text-sm py-8">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading prioritized inventory...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 uppercase">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 px-2">CVE</th>
                  <th className="py-2 px-2">Asset (Simulated)</th>
                  <th className="py-2 px-2">Priority</th>
                  <th className="py-2 px-2">Model</th>
                  <th className="py-2 px-2">Asset ×</th>
                  <th className="py-2 px-2">CVSS</th>
                  <th className="py-2 px-2">EPSS</th>
                  <th className="py-2 px-2">KEV</th>
                  <th className="py-2 pl-2">Reason</th>
                </tr>
              </thead>
              <tbody>
                {filteredResults.map((item) => (
                  <tr key={`${item.rank}-${item.cve_id}-${item.asset_name}`} className="border-b border-zinc-900">
                    <td className="py-2.5 pr-3 font-black text-zinc-300">{item.rank}</td>
                    <td className="py-2.5 px-2 font-mono font-bold text-white whitespace-nowrap">{item.cve_id}</td>
                    <td className="py-2.5 px-2 text-zinc-300 whitespace-nowrap">
                      {item.asset_name}
                      {item.internet_facing && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 text-[10px]">
                          Internet
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 font-black text-emerald-400">{item.final_priority.toFixed(4)}</td>
                    <td className="py-2.5 px-2">{item.model_score.toFixed(4)}</td>
                    <td className="py-2.5 px-2">{item.asset_importance.toFixed(2)}×</td>
                    <td className="py-2.5 px-2">{item.cvss_score.toFixed(1)}</td>
                    <td className="py-2.5 px-2">{item.epss_score.toFixed(3)}</td>
                    <td className="py-2.5 px-2">
                      {item.in_kev ? (
                        <span className="inline-flex items-center gap-1 text-red-400 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Yes
                        </span>
                      ) : (
                        <span className="text-zinc-500">No</span>
                      )}
                    </td>
                    <td className="py-2.5 pl-2 text-zinc-300 min-w-[260px]">{item.reason}</td>
                  </tr>
                ))}
                {filteredResults.length === 0 && (
                  <tr>
                    <td colSpan={10} className="py-6 text-center text-zinc-500">
                      No matching CVEs found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Honest Model Evaluation */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-5 h-5 text-emerald-400" />
          <h2 className="text-lg font-bold">Honest Benchmark: CVSS vs EPSS vs LightGBM</h2>
        </div>

        {loadingMetrics ? (
          <div className="flex items-center gap-2 text-zinc-400 text-sm py-4">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading evaluation metrics...
          </div>
        ) : metrics ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
                <p className="text-zinc-500">Total CVEs</p>
                <p className="text-lg font-black text-white">{metrics.total_cves?.toLocaleString()}</p>
              </div>
              <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
                <p className="text-zinc-500">Train (Older CVEs)</p>
                <p className="text-lg font-black text-white">
                  {metrics.train_cves?.toLocaleString()} ({metrics.train_positives} KEV+)
                </p>
              </div>
              <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
                <p className="text-zinc-500">Test (Unseen Newer)</p>
                <p className="text-lg font-black text-white">
                  {metrics.test_cves?.toLocaleString()} ({metrics.test_positives} KEV+)
                </p>
              </div>
              <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
                <p className="text-zinc-500">Test Window</p>
                <p className="text-sm font-bold text-emerald-400">{metrics.test_date_range}</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 text-xs uppercase">
                    <th className="py-2 pr-4">Method</th>
                    <th className="py-2 px-3">Precision@50</th>
                    <th className="py-2 px-3">Precision@100</th>
                    <th className="py-2 px-3">Recall@100</th>
                    <th className="py-2 px-3">ROC-AUC</th>
                    <th className="py-2 px-3">PR-AUC</th>
                  </tr>
                </thead>
                <tbody>
                  {(metrics.results || []).map((row) => (
                    <tr key={row.method} className="border-b border-zinc-900">
                      <td className="py-2.5 pr-4 font-semibold text-white">{row.method}</td>
                      <td className="py-2.5 px-3">{(row.precision_at_50 * 100).toFixed(1)}%</td>
                      <td className="py-2.5 px-3">{(row.precision_at_100 * 100).toFixed(1)}%</td>
                      <td className="py-2.5 px-3 font-bold text-emerald-400">
                        {(row.recall_at_100 * 100).toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-3">{row.roc_auc.toFixed(4)}</td>
                      <td className="py-2.5 px-3">{row.pr_auc.toFixed(4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs text-zinc-500">
              {metrics.label_definition} {metrics.epss_caveat}
            </p>
          </div>
        ) : (
          <p className="text-sm text-zinc-400">No evaluation results found. Run <code>ml/train_and_eval.py</code>.</p>
        )}
      </Card>
    </div>
  );
};

export default CVEPrioritizer;
