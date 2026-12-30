import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Calendar, Shield, Settings, Sliders, CheckSquare, Trash2, Download, Plus, X, ArrowRight, ArrowLeft } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

const ReportsPage = () => {
  const [reports, setReports] = useState([
    { id: 'r1', name: 'Weekly SOC Summary', type: 'SOC', generated: '2024-05-20', status: 'Ready', format: 'PDF', size: '2.4MB' },
    { id: 'r2', name: 'Threat Intelligence Digest', type: 'Intelligence', generated: '2024-05-19', status: 'Ready', format: 'JSON', size: '847KB' },
    { id: 'r3', name: 'Compliance Audit Q2 2024', type: 'Compliance', generated: '2024-05-18', status: 'Ready', format: 'PDF', size: '5.1MB' },
    { id: 'r4', name: 'Incident Post-Mortem INC-001', type: 'Incident', generated: '2024-05-17', status: 'Ready', format: 'PDF', size: '1.8MB' },
    { id: 'r5', name: 'Executive Monthly Brief', type: 'Executive', generated: '2024-05-15', status: 'Ready', format: 'PDF', size: '3.2MB' },
    { id: 'r6', name: 'STIX IoC Export', type: 'Intelligence', generated: '2024-05-14', status: 'Ready', format: 'STIX', size: '1.1MB' },
    { id: 'r7', name: 'Endpoint Detonation Log', type: 'Sandbox', generated: '2024-05-12', status: 'Ready', format: 'JSON', size: '420KB' },
    { id: 'r8', name: 'GDPR Compliance Check', type: 'Compliance', generated: '2024-05-10', status: 'Ready', format: 'PDF', size: '4.8MB' },
    { id: 'r9', name: 'Blockchain Contract Audit', type: 'Audit', generated: '2024-05-08', status: 'Ready', format: 'STIX', size: '2.1MB' },
    { id: 'r10', name: 'API Key Access Logs', type: 'SOC', generated: '2024-05-05', status: 'Ready', format: 'JSON', size: '98KB' }
  ]);

  const [generateOpen, setGenerateOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [scheduled, setScheduled] = useState(false);
  const [scheduleTime, setScheduleTime] = useState('weekly');
  const [scheduleEmail, setScheduleEmail] = useState('');

  // Generation Modal States
  const [step, setStep] = useState(1);
  const [genConfig, setGenConfig] = useState({
    startDate: '',
    endDate: '',
    severity: { critical: true, high: true, medium: true, low: false },
    sections: { threats: true, incidents: true, blockchain: true, aiFindings: false },
    format: 'PDF'
  });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let t;
    if (generating) {
      setProgress(0);
      t = setInterval(() => {
        setProgress(p => {
          if (p >= 100) {
            clearInterval(t);
            setGenerating(false);
            setGenerateOpen(false);
            
            // Add new mock report
            const newReport = {
              id: `r-${Date.now()}`,
              name: `Generated Report ${new Date().toISOString().split('T')[0]}`,
              type: 'SOC',
              generated: new Date().toISOString().split('T')[0],
              status: 'Ready',
              format: genConfig.format,
              size: '1.5MB'
            };
            setReports(prev => [newReport, ...prev]);
            toast.success(`Report "${newReport.name}" created and downloading!`);
            return 100;
          }
          return p + 4; // Increments over ~2.5 seconds
        });
      }, 100);
    }
    return () => clearInterval(t);
  }, [generating]);

  const handleDownload = (name) => {
    toast.success(`Downloading ${name}...`);
  };

  const handleDelete = (id, name) => {
    setReports(prev => prev.filter(r => r.id !== id));
    toast.success(`Report "${name}" purged successfully.`);
  };

  const handleSaveSchedule = () => {
    if (!scheduleEmail) {
      toast.error("Please enter a destination email.");
      return;
    }
    toast.success(`Schedule saved: Sending ${scheduleTime} updates to ${scheduleEmail}`);
  };

  const getFormatBadgeClass = (fmt) => {
    switch (fmt) {
      case 'PDF': return 'text-red-500 bg-red-950/20 border-red-500/20';
      case 'JSON': return 'text-blue-400 bg-blue-950/20 border-blue-500/20';
      case 'STIX': return 'text-emerald-400 bg-emerald-950/20 border-emerald-500/20';
      default: return 'text-zinc-400 bg-zinc-950/20 border-zinc-500/20';
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-white uppercase tracking-tighter">Reports Center</h1>
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Audit logs & compliance documentation</p>
        </div>
        <Button onClick={() => { setStep(1); setGenerateOpen(true); }} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          <span>GENERATE REPORT</span>
        </Button>
      </div>

      {/* Row 1: Scheduled Reporting Configuration */}
      <Card title="Automated Reporting Schedule" subtitle="Dispatch system compliance logs periodically" className="relative overflow-hidden border-emerald-900/10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mt-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setScheduled(!scheduled)}
              className={`w-12 h-6 rounded-full p-1 transition-all ${scheduled ? 'bg-emerald-500' : 'bg-zinc-900 border border-zinc-800'}`}
            >
              <div className={`w-4 h-4 rounded-full bg-black transition-all ${scheduled ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
            <div>
              <p className="text-[10px] font-black text-white uppercase">Schedule Trigger</p>
              <p className="text-[9px] text-zinc-500 uppercase">{scheduled ? 'Active cron scheduled' : 'Inactive'}</p>
            </div>
          </div>

          <AnimatePresence>
            {scheduled && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="flex-1 w-full flex flex-col sm:flex-row items-end sm:items-center gap-4"
              >
                <div className="w-full sm:w-auto">
                  <label className="text-[8px] font-bold text-zinc-500 uppercase block mb-1">Interval</label>
                  <select
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    className="w-full sm:w-40 bg-black border border-emerald-900/20 rounded-lg p-2.5 text-xs text-emerald-500 outline-none focus:border-emerald-500 font-mono"
                  >
                    <option value="daily">DAILY INCIDENTS</option>
                    <option value="weekly">WEEKLY SOC SUMMARY</option>
                    <option value="monthly">MONTHLY AUDIT</option>
                  </select>
                </div>

                <div className="flex-1 w-full">
                  <label className="text-[8px] font-bold text-zinc-500 uppercase block mb-1">Destination Address</label>
                  <input
                    type="email"
                    placeholder="soc@enterprise.security"
                    value={scheduleEmail}
                    onChange={(e) => setScheduleEmail(e.target.value)}
                    className="w-full bg-black border border-emerald-900/20 rounded-lg p-2.5 text-xs text-emerald-500 outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                <Button onClick={handleSaveSchedule} variant="outline" className="w-full sm:w-auto text-xs py-2 px-4 h-10 border-emerald-500/20 text-emerald-500 hover:bg-emerald-950/20">
                  SAVE SCHEDULE
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Card>

      {/* Row 2: Reports History List */}
      <Card title="Documentation Archive" subtitle="Retained telemetry and audit packages">
        <div className="overflow-x-auto w-full mt-4 custom-scrollbar">
          <table className="w-full border-collapse text-left font-mono">
            <thead>
              <tr className="border-b border-emerald-900/10 text-[9px] font-black text-zinc-500 uppercase">
                <th className="pb-3 pl-2">Report Name</th>
                <th className="pb-3">Type</th>
                <th className="pb-3">Generated</th>
                <th className="pb-3 text-center">Format</th>
                <th className="pb-3 text-right">Size</th>
                <th className="pb-3 text-center pr-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/5 text-xs">
              {reports.map((report) => (
                <tr key={report.id} className="hover:bg-zinc-950/20 group transition-all">
                  <td className="py-3.5 pl-2 font-bold text-white uppercase">{report.name}</td>
                  <td className="py-3.5"><span className="text-[9px] bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded text-zinc-400 font-bold uppercase">{report.type}</span></td>
                  <td className="py-3.5 text-zinc-500">{report.generated}</td>
                  <td className="py-3.5 text-center">
                    <span className={`text-[9px] border px-2 py-0.5 rounded font-black uppercase ${getFormatBadgeClass(report.format)}`}>
                      {report.format}
                    </span>
                  </td>
                  <td className="py-3.5 text-right text-zinc-400">{report.size}</td>
                  <td className="py-3.5 text-center pr-2">
                    <div className="flex justify-center items-center gap-2">
                      <button
                        onClick={() => handleDownload(report.name)}
                        className="p-1.5 rounded-lg bg-zinc-900 border border-emerald-900/10 text-emerald-500 hover:bg-emerald-500 hover:text-black transition-colors"
                        title="Download Document"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(report.id, report.name)}
                        className="p-1.5 rounded-lg bg-zinc-900 border border-red-950 text-zinc-500 hover:bg-red-600 hover:text-white transition-colors"
                        title="Delete Document"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* STEP GENERATE MODAL */}
      <AnimatePresence>
        {generateOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !generating && setGenerateOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-lg bg-zinc-950 border border-emerald-500/20 rounded-2xl overflow-hidden shadow-2xl p-6 space-y-6"
            >
              <div className="flex justify-between items-center border-b border-emerald-900/10 pb-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-500 animate-pulse" />
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">Report Generator Wizard</h3>
                </div>
                {!generating && (
                  <button onClick={() => setGenerateOpen(false)} className="text-zinc-500 hover:text-white transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              {/* Progress Steps header */}
              <div className="grid grid-cols-3 gap-2 text-center text-[8px] font-mono font-black uppercase text-zinc-600">
                <div className={`${step >= 1 ? 'text-emerald-500' : ''}`}>1. CONFIGURATION</div>
                <div className={`${step >= 2 ? 'text-emerald-500' : ''}`}>2. DATA FORMAT</div>
                <div className={`${step >= 3 ? 'text-emerald-500' : ''}`}>3. PRODUCTION</div>
              </div>

              {/* Steps Body */}
              <div className="min-h-[220px]">
                
                {/* STEP 1: CONFIGURE */}
                {step === 1 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[8px] font-mono font-black text-zinc-500 uppercase block mb-1">Start Date</label>
                        <input
                          type="date"
                          value={genConfig.startDate}
                          onChange={(e) => setGenConfig({ ...genConfig, startDate: e.target.value })}
                          className="w-full bg-black border border-emerald-900/20 rounded-lg p-3 text-xs text-emerald-500 outline-none focus:border-emerald-500 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[8px] font-mono font-black text-zinc-500 uppercase block mb-1">End Date</label>
                        <input
                          type="date"
                          value={genConfig.endDate}
                          onChange={(e) => setGenConfig({ ...genConfig, endDate: e.target.value })}
                          className="w-full bg-black border border-emerald-900/20 rounded-lg p-3 text-xs text-emerald-500 outline-none focus:border-emerald-500 font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[8px] font-mono font-black text-zinc-500 uppercase block mb-2">Filter Severity Thresholds</label>
                      <div className="grid grid-cols-4 gap-2">
                        {['critical', 'high', 'medium', 'low'].map((sev) => (
                          <button
                            key={sev}
                            type="button"
                            onClick={() => setGenConfig({
                              ...genConfig,
                              severity: { ...genConfig.severity, [sev]: !genConfig.severity[sev] }
                            })}
                            className={`p-2 border rounded-lg text-[9px] font-black uppercase text-center transition-all
                              ${genConfig.severity[sev] ? 'border-emerald-500 bg-emerald-950/10 text-emerald-400' : 'border-zinc-900 bg-black text-zinc-600'}`}
                          >
                            {sev}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-[8px] font-mono font-black text-zinc-500 uppercase block mb-2">Telemetry Scope Sections</label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { key: 'threats', label: 'THREAT INGRESS' },
                          { key: 'incidents', label: 'ACTIVE REMEDIATION' },
                          { key: 'blockchain', label: 'LEDGER HASHSUMS' },
                          { key: 'aiFindings', label: 'AI ANOMALIES' }
                        ].map((sec) => (
                          <button
                            key={sec.key}
                            type="button"
                            onClick={() => setGenConfig({
                              ...genConfig,
                              sections: { ...genConfig.sections, [sec.key]: !genConfig.sections[sec.key] }
                            })}
                            className={`p-3 border rounded-xl flex items-center gap-2 text-left font-mono text-[9px] font-black transition-all
                              ${genConfig.sections[sec.key] ? 'border-emerald-500 bg-emerald-950/5 text-emerald-400' : 'border-zinc-900 bg-black text-zinc-700'}`}
                          >
                            <CheckSquare className={`w-3.5 h-3.5 ${genConfig.sections[sec.key] ? 'text-emerald-400' : 'text-zinc-700'}`} />
                            <span>{sec.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: FORMAT */}
                {step === 2 && (
                  <div className="space-y-4">
                    <label className="text-[8px] font-mono font-black text-zinc-500 uppercase block">Selected Standard Output Type</label>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { id: 'PDF', label: 'Portable Document', icon: '📄', desc: 'Standard business audit PDF' },
                        { id: 'JSON', label: 'Structured Logs', icon: '{}', desc: 'Custom JSON object arrays' },
                        { id: 'STIX', label: 'STIX 2.1 Threat Intel', icon: '🔄', desc: 'Normalized indicators exchange' }
                      ].map((fmt) => (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => setGenConfig({ ...genConfig, format: fmt.id })}
                          className={`p-4 border rounded-xl flex flex-col items-center justify-between text-center gap-3 transition-all min-h-[140px]
                            ${genConfig.format === fmt.id ? 'border-emerald-500 bg-emerald-950/10' : 'border-zinc-900 bg-black'}`}
                        >
                          <span className="text-2xl">{fmt.icon}</span>
                          <div>
                            <p className={`text-[10px] font-black uppercase ${genConfig.format === fmt.id ? 'text-emerald-400' : 'text-zinc-400'}`}>{fmt.id}</p>
                            <p className="text-[7px] text-zinc-500 font-bold uppercase mt-1 leading-tight">{fmt.desc}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* STEP 3: PRODUCTION SUMMARY */}
                {step === 3 && (
                  <div className="space-y-6">
                    {!generating ? (
                      <div className="p-4 bg-zinc-900/50 border border-emerald-900/10 rounded-xl space-y-3 font-mono text-[9px] text-zinc-400 uppercase">
                        <p className="text-xs font-black text-white">PROVISIONING COMPLIANCE SUM SUMMARY</p>
                        <div className="grid grid-cols-2 gap-2 mt-2">
                          <div>
                            <span className="text-zinc-600 block">Date Range:</span>
                            <span className="text-emerald-500 font-bold">{genConfig.startDate || '2024-05-01'} to {genConfig.endDate || '2024-05-20'}</span>
                          </div>
                          <div>
                            <span className="text-zinc-600 block">Output Format:</span>
                            <span className="text-emerald-500 font-bold">{genConfig.format} File</span>
                          </div>
                          <div>
                            <span className="text-zinc-600 block">Severities:</span>
                            <span className="text-white">
                              {Object.keys(genConfig.severity).filter(k => genConfig.severity[k]).join(', ')}
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-600 block">Scope Sections:</span>
                            <span className="text-white">
                              {Object.keys(genConfig.sections).filter(k => genConfig.sections[k]).join(', ')}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4 py-8 flex flex-col items-center justify-center">
                        <div className="w-full max-w-sm bg-zinc-900 border border-emerald-950/20 h-3 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 h-full shadow-[0_0_8px_#10b981] transition-all duration-100" style={{ width: `${progress}%` }} />
                        </div>
                        <p className="text-xs font-mono font-black text-emerald-500 uppercase tracking-widest animate-pulse">ASSEMBLING CYBER CONTEXT PROTOCOL: {progress}%</p>
                      </div>
                    )}
                  </div>
                )}

              </div>

              {/* Navigation Actions Footer */}
              {!generating && (
                <div className="flex justify-between items-center border-t border-emerald-900/10 pt-4">
                  {step > 1 ? (
                    <Button onClick={() => setStep(step - 1)} variant="outline" className="flex items-center gap-2 border-emerald-500/15 text-emerald-500">
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </Button>
                  ) : <div />}

                  {step < 3 ? (
                    <Button onClick={() => setStep(step + 1)} className="flex items-center gap-2">
                      <span>Next</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  ) : (
                    <Button onClick={() => setGenerating(true)} className="flex items-center gap-2">
                      <span>GENERATE REPORT</span>
                    </Button>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ReportsPage;
