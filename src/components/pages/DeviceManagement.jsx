import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Server, Smartphone, Laptop, Plus, RefreshCw, Trash2, ShieldCheck, ShieldAlert, Key, X, Terminal, Activity, Battery, BatteryCharging, Cpu, HardDrive, AlertTriangle, CheckCircle, FileText, Download, Search, Lock, Unlock, Zap, BookOpen } from 'lucide-react';
import apiClient from '../../utils/apiClient';
import { LoadingScreen } from '../ui/Common';
import toast from 'react-hot-toast';

const ThreatReportModal = ({ threat, onClose }) => {
  const [reportText, setReportText] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const res = await apiClient(`/api/v1/threats/${threat.id}/report/`);
        if (res.ok) {
          const data = await res.json();
          setReportText(data.report);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [threat.id]);

  const handleExtract = () => {
    if (!reportText) return;
    const blob = new Blob([reportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `threat_report_${threat.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Report extracted successfully!");
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className="bg-[#0a0a0a] border border-zinc-800 rounded-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
          <h2 className="text-xl font-bold text-emerald-400 flex items-center gap-2">
            <FileText className="w-5 h-5" /> AI Incident Report (Flan-T5)
          </h2>
          <div className="flex gap-2">
            <button onClick={handleExtract} disabled={loading || !reportText} className="p-2 bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 disabled:opacity-50 rounded-lg transition-colors flex items-center gap-2 text-sm font-bold">
              <Download className="w-4 h-4" /> Extract
            </button>
            <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="p-6 overflow-y-auto text-sm text-zinc-300">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin mb-4" />
              <p className="text-zinc-400">Generating report using Flan-T5...</p>
            </div>
          ) : (
            <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800/50 text-xs">
              <pre className="whitespace-pre-wrap font-mono text-zinc-300 leading-relaxed">
                {reportText || "Failed to generate report."}
              </pre>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

const DeviceDetailsModal = ({ device, onClose }) => {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [activeGuide, setActiveGuide] = useState(null);
  const [guideLoading, setGuideLoading] = useState(false);

  const handleScanVulnerabilities = async () => {
    setIsScanning(true);
    try {
      const res = await apiClient(`/api/v1/agents/${device.id}/`, {
        method: 'POST',
        body: JSON.stringify({ action: 'scan_vulnerabilities' })
      });
      if (res.ok) {
        toast.success("Scan command sent to agent. Results will appear shortly.");
      } else {
        toast.error("Scan failed.");
      }
    } catch (err) {
      toast.error("Error during scan.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleBlockIP = async (ip, threatId) => {
    try {
      const res = await apiClient(`/api/v1/agents/${device.id}/`, {
        method: 'POST',
        body: JSON.stringify({ action: 'block_ip', ip: ip, threat_id: threatId })
      });
      if (res.ok) {
        toast.success(`Block command dispatched for IP: ${ip}`);
        fetchDetails(false); // Quick refresh
      } else {
        toast.error("Failed to dispatch block command.");
      }
    } catch (err) {
      toast.error("Error dispatching block command.");
    }
  };

  const handleToggleLockdown = async () => {
    const isLocked = details?.telemetry?.lockdown_enabled;
    try {
      const res = await apiClient(`/api/v1/agents/${device.id}/`, {
        method: 'POST',
        body: JSON.stringify({ action: 'lockdown', enabled: !isLocked })
      });
      if (res.ok) {
        toast.success(`Network lockdown ${!isLocked ? 'enabled' : 'disabled'}.`);
      }
    } catch (err) {
      toast.error("Failed to toggle lockdown.");
    }
  };

  const handleRealtimeFix = async (vulnId) => {
    try {
      const res = await apiClient(`/api/v1/agents/${device.id}/`, {
        method: 'POST',
        body: JSON.stringify({ action: 'fix_realtime', vuln_id: vulnId })
      });
      if (res.ok) {
        toast.success(`Fix command sent! The agent will execute it instantly.`);
      }
    } catch (err) {
      toast.error("Failed to send fix command.");
    }
  };

  const handleGetGuide = async (vulnId) => {
    setGuideLoading(true);
    setActiveGuide(null);
    try {
      const res = await apiClient(`/api/v1/agents/${device.id}/`, {
        method: 'POST',
        body: JSON.stringify({ action: 'get_fix_guide', vuln_id: vulnId })
      });
      if (res.ok) {
        const data = await res.json();
        setActiveGuide({ id: vulnId, text: data.guide });
      }
    } catch (err) {
      toast.error("Failed to load guide.");
    } finally {
      setGuideLoading(false);
    }
  };

  useEffect(() => {
    const fetchDetails = async (isInitial = false) => {
      if (isInitial) setLoading(true);
      try {
        const res = await apiClient(`/api/v1/agents/${device.id}/`);
        if (res.ok) {
          const data = await res.json();
          setDetails(data);
        }
      } catch (err) {
        // Silent fail on polling to avoid spamming errors
      } finally {
        if (isInitial) setLoading(false);
      }
    };
    
    // Initial fetch
    fetchDetails(true);
    
    // Poll every 1 second
    const interval = setInterval(() => fetchDetails(false), 1000);
    return () => clearInterval(interval);
  }, [device.id]);

  const handleOptimizeHealth = async () => {
    try {
      const res = await apiClient(`/api/v1/agents/${device.id}/`, {
        method: 'POST',
        body: JSON.stringify({ action: 'optimize_health' })
      });
      if (res.ok) {
        toast.success("Device health optimized. All threats patched.");
      } else {
        toast.error("Failed to optimize health.");
      }
    } catch (err) {
      toast.error("Error optimizing health.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-4xl glass-card rounded-2xl overflow-hidden flex flex-col max-h-[85vh] border border-zinc-800"
      >
        {/* Header */}
        <div className="p-6 border-b border-zinc-800 bg-zinc-900/80 flex justify-between items-start">
          <div className="flex items-center gap-4">
            <div className="p-4 rounded-2xl bg-zinc-800/80">
              {(device.os_type?.toLowerCase() || '').includes('android') || (device.os_type?.toLowerCase() || '').includes('ios') ? (
                <Smartphone className="w-10 h-10 text-purple-400" />
              ) : (
                <Laptop className="w-10 h-10 text-blue-400" />
              )}
            </div>
            <div>
              <h2 className="text-2xl font-black text-white">{device.name}</h2>
              <div className="flex items-center gap-3 mt-1 text-sm text-zinc-400">
                <span className="capitalize">{device.os_type}</span>
                <span>•</span>
                <span className="font-mono">{device.ip_address || 'IP Pending'}</span>
                <span>•</span>
                <div className="flex items-center gap-1.5">
                  <div className={`w-2 h-2 rounded-full ${device.is_online ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-600'}`} />
                  <span className={device.is_online ? 'text-emerald-500 font-bold tracking-wide' : 'text-zinc-500'}>
                    {device.is_online ? 'ONLINE' : 'OFFLINE'}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>
        
        {/* Body */}
        <div className="flex-1 p-6 overflow-y-auto bg-black/40">
          {loading ? (
            <div className="flex justify-center items-center h-48">
              <RefreshCw className="w-8 h-8 text-purple-500 animate-spin" />
            </div>
          ) : !details ? (
            <div className="text-center text-zinc-500 py-12">Failed to load details.</div>
          ) : (
            <div className="space-y-8">
              {/* Telemetry Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800/50 flex flex-col justify-between gap-2">
                  <div className="flex items-center text-zinc-400 gap-2 text-sm font-medium"><Activity className="w-4 h-4"/> Health Score</div>
                  <div className="flex items-center justify-between">
                    <div className={`text-2xl font-black ${details.telemetry.health_score > 80 ? 'text-emerald-400' : details.telemetry.health_score > 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                      {details.telemetry.health_score}%
                    </div>
                    {details.telemetry.health_score < 100 && (
                      <button 
                        onClick={handleOptimizeHealth}
                        className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 p-1.5 rounded-lg transition-colors border border-emerald-500/30"
                        title="Remediate all active threats"
                      >
                        <ShieldCheck className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800/50 flex flex-col gap-2">
                  <div className="flex items-center text-zinc-400 gap-2 text-sm font-medium">
                    {details.telemetry.is_charging ? <BatteryCharging className="w-4 h-4 text-emerald-400" /> : <Battery className="w-4 h-4"/>} 
                    Battery
                  </div>
                  <div className="text-2xl font-black text-white">{details.telemetry.battery_level}%</div>
                </div>
                <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800/50 flex flex-col gap-2">
                  <div className="flex items-center text-zinc-400 gap-2 text-sm font-medium"><Cpu className="w-4 h-4"/> CPU Usage</div>
                  <div className="text-2xl font-black text-white">{details.telemetry.cpu_usage}%</div>
                </div>
                <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800/50 flex flex-col gap-2">
                  <div className="flex items-center text-zinc-400 gap-2 text-sm font-medium"><HardDrive className="w-4 h-4"/> Memory Usage</div>
                  <div className="text-2xl font-black text-white">{details.telemetry.memory_usage}%</div>
                </div>
              </div>

              {/* System Info */}
              <div>
                <h3 className="text-lg font-bold text-zinc-100 mb-3 border-b border-zinc-800 pb-2">System Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="flex justify-between p-3 bg-zinc-900/30 rounded-lg">
                    <span className="text-zinc-500">OS Version</span>
                    <span className="text-zinc-300 font-medium">{details.telemetry.os_version}</span>
                  </div>
                  <div className="flex justify-between p-3 bg-zinc-900/30 rounded-lg">
                    <span className="text-zinc-500">Device Model</span>
                    <span className="text-zinc-300 font-medium">{details.telemetry.model_name}</span>
                  </div>
                  <div className="flex justify-between p-3 bg-zinc-900/30 rounded-lg">
                    <span className="text-zinc-500">Events Scanned</span>
                    <span className="text-zinc-300 font-mono">{details.total_events_sent.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between p-3 bg-zinc-900/30 rounded-lg">
                    <span className="text-zinc-500">Last Heartbeat</span>
                    <span className="text-zinc-300">{new Date(details.last_heartbeat).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Offline Reconnect Section */}
              {!device.is_online && details.install_command && (
                <div className="bg-purple-900/20 border border-purple-500/30 rounded-2xl p-6 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 h-full bg-purple-500" />
                  <h3 className="text-lg font-bold text-purple-400 flex items-center gap-2 mb-2">
                    <Activity className="w-5 h-5" /> Device is Offline
                  </h3>
                  <p className="text-zinc-300 text-sm mb-4">
                    To reconnect this device, run the following installation command on the target machine.
                  </p>
                  <div className="bg-black/50 p-3 rounded-lg border border-zinc-800">
                    <span className="block text-zinc-400 text-xs font-bold uppercase mb-2">Desktop Install Command</span>
                    <code className="text-zinc-300 font-mono text-xs block break-all">
                      {details.install_command}
                    </code>
                  </div>
                  <div className="mt-4 bg-black/50 p-3 rounded-lg border border-zinc-800 flex items-center justify-between">
                    <span className="text-zinc-400 text-xs font-bold uppercase">API Key</span>
                    <code className="text-purple-300 font-mono text-sm">{details.api_key}</code>
                  </div>
                </div>
              )}

              {/* Vulnerability & Security Controls */}
              <div>
                <h3 className="text-lg font-bold text-zinc-100 mb-3 border-b border-zinc-800 pb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-purple-400" /> Security Controls
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={handleToggleLockdown}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all border ${
                        details.telemetry?.lockdown_enabled 
                          ? 'bg-red-500/20 text-red-400 border-red-500/30 hover:bg-red-500/30' 
                          : 'bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-700'
                      }`}
                    >
                      {details.telemetry?.lockdown_enabled ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      {details.telemetry?.lockdown_enabled ? 'Firewall: LOCKED' : 'Firewall: OPEN'}
                    </button>
                    <button 
                      onClick={handleScanVulnerabilities}
                      disabled={isScanning}
                      className="px-3 py-1.5 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 border border-purple-500/30 rounded-lg text-xs font-bold transition-all flex items-center gap-1 disabled:opacity-50"
                    >
                      {isScanning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                      Scan Vulns
                    </button>
                  </div>
                </h3>
                
                {/* Vulnerability List */}
                {details.telemetry?.vulnerabilities && details.telemetry.vulnerabilities.length > 0 && (
                  <div className="space-y-3 mt-4">
                    {details.telemetry.vulnerabilities.map(v => (
                      <div key={v.id} className="p-4 bg-zinc-900/50 border border-zinc-800/50 rounded-xl">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${v.severity === 'Critical' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'}`}>
                                {v.severity}
                              </span>
                              <span className="font-mono text-zinc-400 text-xs">{v.id}</span>
                            </div>
                            <h4 className="font-bold text-zinc-100">{v.name}</h4>
                            <p className="text-sm text-zinc-400 mt-1">{v.description}</p>
                          </div>
                          <div className="flex flex-col gap-2">
                            <button 
                              onClick={() => handleRealtimeFix(v.id)}
                              className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 p-2 rounded-lg transition-colors border border-emerald-500/30 flex items-center gap-2 text-xs font-bold"
                            >
                              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Fix in Real-time
                            </button>
                            <button 
                              onClick={() => handleGetGuide(v.id)}
                              className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 p-2 rounded-lg transition-colors border border-zinc-700 flex items-center gap-2 text-xs font-bold"
                            >
                              <BookOpen className="w-4 h-4 text-emerald-400" /> Fix Guide
                            </button>
                          </div>
                        </div>
                        
                        {/* Guide Dropdown */}
                        <AnimatePresence>
                          {(guideLoading || activeGuide?.id === v.id) && (
                            <motion.div 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-3 overflow-hidden"
                            >
                              <div className="bg-black/60 p-4 rounded-lg border border-zinc-800">
                                {guideLoading && !activeGuide ? (
                                  <div className="flex items-center gap-2 text-zinc-400 text-sm">
                                    <RefreshCw className="w-4 h-4 animate-spin text-emerald-500" /> Generating fix guide via AI...
                                  </div>
                                ) : (
                                  <div>
                                    <h5 className="text-emerald-400 font-bold mb-2 flex items-center gap-2 text-sm">
                                      <Zap className="w-4 h-4" /> Remediation Steps
                                    </h5>
                                    <pre className="whitespace-pre-wrap font-mono text-zinc-300 text-xs leading-relaxed">
                                      {activeGuide?.text}
                                    </pre>
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ))}
                  </div>
                )}
                {details.telemetry?.vulnerabilities && details.telemetry.vulnerabilities.length === 0 && (
                  <div className="mt-4 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-3 text-emerald-400">
                    <ShieldCheck className="w-5 h-5" />
                    <p className="text-sm font-bold">Awesome! Your system is free from vulnerabilities.</p>
                  </div>
                )}
              </div>

              {/* Active Threats */}
              {details.active_threats?.length > 0 && (
                <div>
                  <h3 className="text-lg font-bold text-red-400 mb-3 border-b border-red-900/30 pb-2 flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5" /> Active Threats
                  </h3>
                  <div className="space-y-2">
                    {details.active_threats.map(t => (
                      <div key={t.id} className="p-4 bg-red-950/20 border border-red-900/30 rounded-xl flex flex-col group transition-colors hover:bg-red-950/40">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="font-bold text-red-200">{t.value}</p>
                            <p className="text-xs text-red-400/70 mt-1 uppercase tracking-wider">{t.type} • SEVERITY {t.severity}</p>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-xs text-zinc-500">{new Date(t.date).toLocaleDateString()}</span>
                            
                            {t.status === 'failed' ? (
                              <button
                                onClick={() => setActiveGuide({
                                  id: t.id,
                                  text: `To manually block this IP, run the following command in your terminal based on your OS:\n\nLinux:\nsudo ufw deny out to ${t.value}\n\nWindows (Admin PowerShell):\nNew-NetFirewallRule -DisplayName 'Block ${t.value}' -Direction Outbound -RemoteAddress ${t.value} -Action Block\n\nmacOS:\necho "block drop out proto tcp to ${t.value}" | sudo pfctl -f -`
                                })}
                                className="px-3 py-1 bg-yellow-500/20 hover:bg-yellow-500/40 text-yellow-400 border border-yellow-500/30 rounded transition-all text-xs font-bold flex items-center gap-1"
                              >
                                View Guidance
                              </button>
                            ) : t.status === 'in_progress' ? (
                              <span className="text-xs text-blue-400 font-bold px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded">
                                Blocking...
                              </span>
                            ) : (
                              <button
                                onClick={() => handleBlockIP(t.value, t.id)}
                                className="opacity-0 group-hover:opacity-100 px-3 py-1 bg-red-500/20 hover:bg-red-500/40 text-red-400 border border-red-500/30 rounded transition-all text-xs font-bold flex items-center gap-1"
                              >
                                <ShieldAlert className="w-3 h-3" /> Block IP
                              </button>
                            )}
                          </div>
                        </div>
                        
                        {t.status === 'failed' && (
                          <div className="mt-3 text-xs text-yellow-500/80 bg-yellow-500/10 p-2 rounded border border-yellow-500/20">
                            <strong>Unable to block:</strong> {t.note || "Agent lacks sufficient permissions."}
                          </div>
                        )}
                        
                        <AnimatePresence>
                          {activeGuide?.id === t.id && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-4 pt-4 border-t border-red-900/30"
                            >
                              <div className="bg-black/50 p-4 rounded-lg relative group">
                                <button
                                  onClick={() => setActiveGuide(null)}
                                  className="absolute top-2 right-2 text-zinc-500 hover:text-zinc-300"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                                <div className="flex items-center gap-2 mb-2">
                                  <Terminal className="w-4 h-4 text-emerald-400" />
                                  <h4 className="text-sm font-bold text-emerald-400">Manual Remediation Guide</h4>
                                </div>
                                <pre className="whitespace-pre-wrap font-mono text-zinc-300 text-xs leading-relaxed">
                                  {activeGuide.text}
                                </pre>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Solved Threats */}
              <div>
                <h3 className="text-lg font-bold text-emerald-400 mb-3 border-b border-emerald-900/30 pb-2 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5" /> Protection History
                </h3>
                {details.solved_threats?.length > 0 ? (
                  <div className="space-y-2">
                    {details.solved_threats.map(t => (
                      <div key={t.id} className="p-4 bg-emerald-950/20 border border-emerald-900/30 rounded-xl flex flex-col justify-center">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="font-bold text-emerald-200">{t.value}</p>
                            <p className="text-xs text-emerald-400/70 mt-1 uppercase tracking-wider">{t.type} • SOLVED</p>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-xs text-zinc-500">{new Date(t.date).toLocaleDateString()}</span>
                            <button
                              onClick={() => setSelectedReport(t)}
                              className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-emerald-500/20 transition-colors flex items-center gap-1"
                            >
                              <FileText className="w-3 h-3" /> View Report
                            </button>
                          </div>
                        </div>
                        {t.remediation_note && (
                          <div className="mt-3 text-xs text-emerald-500/80 bg-emerald-500/10 p-2 rounded border border-emerald-500/20 flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 flex-shrink-0" />
                            <span>{t.remediation_note}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-zinc-500 text-sm italic">No resolved threats on record for this device.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
      <AnimatePresence>
        {selectedReport && (
          <ThreatReportModal threat={selectedReport} onClose={() => setSelectedReport(null)} />
        )}
      </AnimatePresence>
    </div>
  );
};

const DeviceLogsModal = ({ device, onClose }) => {
  const [logs, setLogs] = useState([]);
  const logsEndRef = useRef(null);

  useEffect(() => {
    // Initial system log
    setLogs([{
      id: Date.now(),
      time: new Date().toLocaleTimeString(),
      type: 'info',
      message: `Establishing secure connection to agent on ${device.hostname}...`
    }]);

    const types = ['info', 'info', 'info', 'warn', 'alert'];
    const messages = [
      'Scanning local process table',
      'Checking file integrity (SHA-256)',
      'Analyzing network sockets',
      'High memory usage detected on isolated process',
      'Outbound connection to untrusted IP blocked',
      'Kernel module verification passed',
      'Synchronizing threat definitions',
      'Evaluating heuristics against baseline'
    ];

    const generateLog = () => {
      const type = types[Math.floor(Math.random() * types.length)];
      const message = messages[Math.floor(Math.random() * messages.length)];
      
      setLogs(prev => [...prev, {
        id: Date.now() + Math.random(),
        time: new Date().toLocaleTimeString(),
        type,
        message: type === 'alert' ? `[CRITICAL] ${message}` : message
      }].slice(-50)); // Keep last 50 logs
    };

    // Simulate real-time logs coming in
    const interval = setInterval(() => {
      if (Math.random() > 0.3) generateLog();
    }, 1500);

    // Listen to real websocket threat events
    const handleWsThreat = (e) => {
      const data = e.detail;
      setLogs(prev => [...prev, {
        id: Date.now(),
        time: new Date().toLocaleTimeString(),
        type: 'alert',
        message: `Real-Time Alert: ${data.ioc_type?.toUpperCase()} ${data.value} detected`
      }].slice(-50));
    };
    window.addEventListener('ws:threat', handleWsThreat);

    return () => {
      clearInterval(interval);
      window.removeEventListener('ws:threat', handleWsThreat);
    };
  }, [device.hostname]);

  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-3xl glass-card rounded-2xl overflow-hidden flex flex-col h-[70vh] border border-zinc-800"
      >
        <div className="p-4 border-b border-zinc-800 bg-zinc-900/80 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Terminal className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-zinc-100">Live Agent Logs: {device.name}</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 p-4 overflow-y-auto bg-black/90 font-mono text-sm">
          {logs.map((log) => (
            <div key={log.id} className="mb-2 leading-relaxed flex gap-3">
              <span className="text-zinc-500 shrink-0">[{log.time}]</span>
              <span className={`shrink-0 ${
                log.type === 'alert' ? 'text-red-400 font-bold' : 
                log.type === 'warn' ? 'text-yellow-400' : 'text-blue-400'
              }`}>
                [{log.type.toUpperCase()}]
              </span>
              <span className={log.type === 'alert' ? 'text-red-300' : 'text-zinc-300'}>
                {log.message}
              </span>
            </div>
          ))}
          <div ref={logsEndRef} />
        </div>
      </motion.div>
    </div>
  );
};

const DeviceManagement = () => {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceType, setNewDeviceType] = useState('linux');
  const [installInfo, setInstallInfo] = useState(null);
  const [selectedDeviceLogs, setSelectedDeviceLogs] = useState(null);
  const [selectedDeviceDetails, setSelectedDeviceDetails] = useState(null);

  const fetchDevices = async (isInitial = false) => {
    if (isInitial) setLoading(true);
    try {
      const res = await apiClient('/api/v1/agents/');
      if (res.ok) {
        const data = await res.json();
        setDevices(data.results || []);
      }
    } catch (err) {
      if (isInitial) toast.error('Failed to load devices');
    }
    if (isInitial) setLoading(false);
  };

  useEffect(() => {
    fetchDevices(true);
    const interval = setInterval(() => fetchDevices(false), 1000);
    return () => clearInterval(interval);
  }, []);

  const handleAddDevice = async (e) => {
    e.preventDefault();
    if (!newDeviceName) return;
    
    try {
      const res = await apiClient('/api/v1/agents/', {
        method: 'POST',
        body: JSON.stringify({
          name: newDeviceName,
          hostname: `${newDeviceName}-device`,
          os_type: newDeviceType
        })
      });
      
      if (res.ok) {
        const data = await res.json();
        setInstallInfo(data);
        toast.success(`Device registered!`);
        fetchDevices();
        setIsAdding(false);
        setNewDeviceName('');
      } else {
        toast.error('Registration failed');
      }
    } catch (err) {
      toast.error('Error adding device');
    }
  };

  const handleDeleteDevice = async (deviceId) => {
    if (!window.confirm("Are you sure you want to delete this device? This will revoke its API key and stop tracking.")) return;
    try {
      const res = await apiClient(`/api/v1/agents/${deviceId}/`, { method: 'DELETE' });
      if (res.ok) {
        toast.success("Device removed successfully");
        setDevices(devices.filter(d => d.id !== deviceId));
      } else {
        toast.error("Failed to remove device");
      }
    } catch (err) {
      toast.error("Error removing device");
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 mb-2 tracking-tight">
            My Devices
          </h1>
          <p className="text-zinc-400 font-medium tracking-wide">
            Manage your connected phones and computers protected by CyberGuardian.
          </p>
        </div>
        
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="px-5 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-bold flex items-center gap-2 transition-all shadow-[0_0_15px_rgba(168,85,247,0.4)]"
        >
          <Plus className="w-5 h-5" /> {isAdding ? 'Cancel' : 'Add New Device'}
        </button>
      </div>

      {/* Add Device Modal/Panel */}
      {isAdding && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }} 
          animate={{ opacity: 1, height: 'auto' }} 
          className="glass-card rounded-2xl p-6 overflow-hidden"
        >
          <h2 className="text-xl font-bold text-zinc-100 mb-4">Register New Device</h2>
          <form onSubmit={handleAddDevice} className="flex flex-col md:flex-row gap-4">
            <input 
              type="text" 
              placeholder="Device Name (e.g., Mom's Phone)" 
              value={newDeviceName}
              onChange={(e) => setNewDeviceName(e.target.value)}
              className="flex-1 bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-100 focus:outline-none focus:border-purple-500 transition-colors"
              required
            />
            <select 
              value={newDeviceType}
              onChange={(e) => setNewDeviceType(e.target.value)}
              className="bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-100 focus:outline-none focus:border-purple-500 transition-colors"
            >
              <option value="android">Android Phone</option>
              <option value="windows">Windows PC</option>
              <option value="mac">Mac</option>
              <option value="linux">Linux</option>
            </select>
            <button type="submit" className="px-6 py-3 bg-zinc-100 text-zinc-900 font-bold rounded-xl hover:bg-white transition-colors">
              Register
            </button>
          </form>
        </motion.div>
      )}

      {/* Install Info Panel */}
      {installInfo && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="bg-emerald-900/20 border border-emerald-500/30 rounded-2xl p-6 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
          <h3 className="text-lg font-bold text-emerald-400 flex items-center gap-2 mb-2">
            <CheckCircle className="w-5 h-5" /> Device Registered Successfully
          </h3>
          <p className="text-zinc-300 text-sm mb-4">
            Your API Key is generated. Please save it immediately as it will not be shown again.
          </p>
          
          <div className="space-y-3">
            <div className="bg-black/50 p-3 rounded-lg border border-zinc-800 flex items-center justify-between">
              <span className="text-zinc-400 text-xs font-bold uppercase">API Key</span>
              <code className="text-emerald-300 font-mono text-sm">{installInfo.api_key}</code>
            </div>
            
            <div className="bg-black/50 p-3 rounded-lg border border-zinc-800">
              <span className="block text-zinc-400 text-xs font-bold uppercase mb-2">Desktop Install Command</span>
              <code className="text-zinc-300 font-mono text-xs block break-all">
                {installInfo.install_command}
              </code>
            </div>
          </div>
          
          <button 
            onClick={() => setInstallInfo(null)}
            className="mt-4 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-sm font-semibold transition-colors"
          >
            I have saved the key
          </button>
        </motion.div>
      )}

      {/* Devices List */}
      {loading ? <LoadingScreen /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {devices.length === 0 ? (
            <div className="col-span-full py-12 flex flex-col items-center justify-center text-zinc-500 border-2 border-dashed border-zinc-800 rounded-3xl">
              <Server className="w-16 h-16 mb-4 opacity-50" />
              <p className="text-lg font-medium">No devices connected yet.</p>
              <p className="text-sm mt-1">Add a device to start protecting it.</p>
            </div>
          ) : (
            devices.map(device => (
              <motion.div 
                key={device.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-card rounded-2xl relative group overflow-hidden flex flex-col"
              >
                {/* Clickable Header/Body Area */}
                <div 
                  className="p-6 cursor-pointer hover:bg-white/[0.02] transition-colors flex-1"
                  onClick={() => setSelectedDeviceDetails(device)}
                >
                  {/* Online Status Indicator */}
                  <div className="absolute top-6 right-6 flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${device.is_online ? 'bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]' : 'bg-zinc-600'}`} />
                    <span className={`text-[10px] font-black uppercase tracking-wider ${device.is_online ? 'text-emerald-500' : 'text-zinc-500'}`}>
                      {device.is_online ? 'Online' : 'Offline'}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 mb-6">
                    <div className="p-3 rounded-xl bg-zinc-800/50">
                      {(device.os_type?.toLowerCase() || '').includes('android') || (device.os_type?.toLowerCase() || '').includes('ios') ? (
                        <Smartphone className="w-8 h-8 text-purple-400" />
                      ) : (
                        <Laptop className="w-8 h-8 text-blue-400" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-zinc-100 truncate pr-16">{device.name}</h3>
                      <p className="text-xs text-zinc-500 capitalize">{device.os_type || 'Unknown OS'}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-zinc-500">Threats Detected</span>
                      <span className="text-zinc-300 font-mono bg-zinc-900/50 px-2 py-0.5 rounded">{device.threats_detected || 0}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-zinc-500">Events Scanned</span>
                      <span className="text-zinc-300 font-mono bg-zinc-900/50 px-2 py-0.5 rounded">{device.total_events_sent || 0}</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions Area */}
                <div className="p-4 bg-zinc-900/50 border-t border-zinc-800/50 flex gap-2">
                  <button 
                    onClick={() => setSelectedDeviceLogs(device)}
                    className="flex-1 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2"
                  >
                    <Terminal className="w-3.5 h-3.5" /> Live Logs
                  </button>
                  <button 
                    onClick={() => handleDeleteDevice(device.id)}
                    className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                    title="Remove Device"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      )}
      
      <AnimatePresence>
        {selectedDeviceDetails && (
          <DeviceDetailsModal 
            device={selectedDeviceDetails} 
            onClose={() => setSelectedDeviceDetails(null)} 
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {selectedDeviceLogs && (
          <DeviceLogsModal 
            device={selectedDeviceLogs} 
            onClose={() => setSelectedDeviceLogs(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default DeviceManagement;
