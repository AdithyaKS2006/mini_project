import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { UploadCloud, Shield, FileText, CheckCircle, AlertTriangle, AlertCircle, RefreshCw, X, HardDrive, Download, Sparkles } from 'lucide-react';
import apiClient from '../../utils/apiClient';
import { LoadingScreen } from '../ui/Common';
import toast from 'react-hot-toast';

const SecureSandboxPortal = ({ queryString }) => {
  const [file, setFile] = useState(null);
  const [iocText, setIocText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedEngine, setSelectedEngine] = useState('docker');
  const [activeJobId, setActiveJobId] = useState(null);
  const [jobStatus, setJobStatus] = useState(null);
  const [history, setHistory] = useState([]);
  const [showReportModal, setShowReportModal] = useState(false);
  
  const fileInputRef = useRef(null);

  const handleExportMarkdown = (job) => {
    const reportContent = job.report_text || job.summary || "No report content available.";
    const blob = new Blob([reportContent], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FLAN_T5_Threat_Report_${(job.input_filename || 'sample').replace(/[^a-z0-9]/gi, '_')}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('AI Threat Report downloaded (.md)');
  };

  const handleExportJSON = (job) => {
    const jsonStr = JSON.stringify(job, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Sandbox_Telemetry_${job.id.slice(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Sandbox Telemetry exported (.json)');
  };

  const fetchHistory = async () => {
    try {
      const res = await apiClient('/api/v1/sandbox/history/');
      if (res.ok) {
        const data = await res.json();
        setHistory(data.results || data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchHistory();
    if (queryString) {
      const params = new URLSearchParams(queryString);
      const iocParam = params.get('ioc');
      if (iocParam) {
        setIocText(iocParam);
      }
    }
  }, [queryString]);

  // Poll for job status
  useEffect(() => {
    let interval;
    if (activeJobId && (!jobStatus || jobStatus.status !== 'complete' && jobStatus.status !== 'failed')) {
      interval = setInterval(async () => {
        try {
          const res = await apiClient(`/api/v1/sandbox/${activeJobId}/`);
          if (res.ok) {
            const data = await res.json();
            setJobStatus(data);
            if (data.status === 'complete' || data.status === 'failed') {
              fetchHistory();
            }
          }
        } catch (err) {
          console.error(err);
        }
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [activeJobId, jobStatus]);

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => { setIsDragging(false); };
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
    }
  };
  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file && !iocText.trim()) return;
    setUploading(true);
    
    const formData = new FormData();
    if (file) {
      formData.append('file', file);
      formData.append('input_type', 'file');
    } else {
      formData.append('ioc_text', iocText.trim());
      formData.append('input_type', 'text');
    }
    formData.append('target_os', 'windows10'); // Default
    formData.append('sandbox_engine', selectedEngine);

    try {
      const res = await apiClient('/api/v1/sandbox/submit/', {
        method: 'POST',
        body: formData,
        headers: {
          // Remove default Content-Type so browser sets it with boundary
        }
      });
      
      if (res.ok) {
        const data = await res.json();
        setActiveJobId(data.job_id);
        setJobStatus({ status: 'queued', progress_percent: 0, sandbox_engine: selectedEngine });
        setFile(null);
        toast.success(`File sent to ${selectedEngine.toUpperCase()} Sandbox`);
      } else {
        toast.error('Failed to submit file');
      }
    } catch (err) {
      toast.error('Upload error');
    }
    setUploading(false);
  };

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400 mb-2 tracking-tight">
          Secure Sandbox Portal
        </h1>
        <p className="text-zinc-400 font-medium tracking-wide">
          Safely detonate suspicious files and applications in our cloud quarantine to check for hidden threats.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upload Zone */}
        <div className="space-y-6">
          <div 
            className={`border-2 border-dashed rounded-3xl p-10 flex flex-col items-center justify-center text-center transition-all duration-300
              ${isDragging ? 'border-blue-500 bg-blue-500/10 scale-[1.02]' : 'border-zinc-700 hover:border-zinc-500 glass-card'}
              ${file ? 'border-emerald-500 bg-emerald-500/5' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {file ? (
              <div className="flex flex-col items-center">
                <div className="p-4 bg-emerald-500/10 rounded-full mb-4">
                  <FileText className="w-10 h-10 text-emerald-400" />
                </div>
                <h3 className="text-xl font-bold text-zinc-100">{file.name}</h3>
                <p className="text-zinc-400 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                <button 
                  onClick={() => setFile(null)}
                  className="mt-4 text-xs text-zinc-500 hover:text-red-400 transition-colors"
                >
                  Remove File
                </button>
              </div>
            ) : (
              <>
                <div className="p-5 bg-blue-500/10 rounded-full mb-4 group-hover:scale-110 transition-transform">
                  <UploadCloud className="w-12 h-12 text-blue-400" />
                </div>
                <h3 className="text-xl font-bold text-zinc-100 mb-2">Drag & Drop a File</h3>
                <p className="text-zinc-400 mb-6 text-sm">Upload suspicious PDFs, executables, Python scripts, or APKs.</p>
                
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  onChange={handleFileSelect} 
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold rounded-xl transition-colors"
                >
                  Browse Files
                </button>
              </>
            )}
          </div>

          <div className="text-sm">
            <span>Target Isolation Engine:</span>
            <span className="text-indigo-400 font-bold ml-2">
              {selectedEngine === 'firejail' && 'Firejail Application Sandbox'}
              {selectedEngine === 'docker' && 'Disposable Docker Container'}
              {selectedEngine === 'cape' && 'Forensic VM Sandbox (CAPEv2)'}
            </span>
          </div>

          {/* IOC Text Input */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Or enter Indicator of Compromise (URL, IP, Domain):</label>
            <input 
              type="text" 
              value={iocText}
              onChange={(e) => setIocText(e.target.value)}
              placeholder="e.g. 2001:4860:4860::8888"
              className="w-full bg-black/50 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <button 
            onClick={handleUpload}
            disabled={(!file && !iocText.trim()) || uploading}
            className={`w-full py-4 rounded-2xl font-black text-lg transition-all shadow-lg
              ${(file || iocText.trim()) && !uploading ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white hover:scale-[1.02] shadow-blue-500/25' : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'}`}
          >
            {uploading ? (
              <span className="flex items-center justify-center gap-2">
                <RefreshCw className="w-5 h-5 animate-spin" /> Uploading to Sandbox...
              </span>
            ) : 'Detonate File'}
          </button>
        </div>

        {/* Active Job / Results */}
        <div className="space-y-6">
          {jobStatus ? (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-card rounded-3xl p-6 relative overflow-hidden h-full"
            >
              <div className="flex items-center gap-3 mb-6">
                <HardDrive className="w-6 h-6 text-indigo-400" />
                <h2 className="text-xl font-bold text-zinc-100">Live Analysis</h2>
                
                {jobStatus.status === 'complete' && <span className="ml-auto px-2 py-1 text-xs font-bold bg-emerald-500/20 text-emerald-400 rounded uppercase">Done</span>}
                {jobStatus.status === 'failed' && <span className="ml-auto px-2 py-1 text-xs font-bold bg-red-500/20 text-red-400 rounded uppercase">Failed</span>}
              </div>

              {/* Progress Bar */}
              <div className="mb-8">
                <div className="flex justify-between text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">
                  <span>Engine: {jobStatus.sandbox_engine || selectedEngine}</span>
                  <span>{jobStatus.progress_percent}%</span>
                </div>
                <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${jobStatus.progress_percent}%` }}
                    className={`h-full ${jobStatus.status === 'complete' ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {jobStatus.status === 'complete' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  
                  <div className={`p-4 rounded-2xl flex items-start gap-4 
                    ${jobStatus.threat_score > 60 ? 'bg-red-500/10 border border-red-500/20' : 'bg-emerald-500/10 border border-emerald-500/20'}`}>
                    
                    {jobStatus.threat_score > 60 ? (
                      <AlertTriangle className="w-8 h-8 text-red-500 mt-1" />
                    ) : (
                      <CheckCircle className="w-8 h-8 text-emerald-500 mt-1" />
                    )}
                    
                    <div>
                      <h3 className={`text-lg font-black ${jobStatus.threat_score > 60 ? 'text-red-400' : 'text-emerald-400'}`}>
                        {jobStatus.attack_class === 'Clean' ? 'File is Safe' : 'Threat Detected'}
                      </h3>
                      <p className="text-sm text-zinc-300 mt-1">{jobStatus.summary}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-black/30 p-4 rounded-xl border border-zinc-800/50">
                      <p className="text-xs text-zinc-500 font-bold uppercase mb-1">Threat Score</p>
                      <p className="text-2xl font-black text-zinc-100">{jobStatus.threat_score}<span className="text-sm text-zinc-600">/100</span></p>
                    </div>
                    <div className="bg-black/30 p-4 rounded-xl border border-zinc-800/50">
                      <p className="text-xs text-zinc-500 font-bold uppercase mb-1">Family</p>
                      <p className="text-lg font-black text-zinc-100 truncate">{jobStatus.malware_family || 'N/A'}</p>
                    </div>
                  </div>

                  {/* FLAN-T5 AI Threat Report Action Bar & Extract Buttons */}
                  <div className="p-4 bg-indigo-950/20 border border-indigo-500/30 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm">
                        <Sparkles className="w-4 h-4" /> FLAN-T5 AI Threat Report
                      </div>
                      <button
                        onClick={() => setShowReportModal(true)}
                        className="text-xs px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg transition-colors"
                      >
                        View Full AI Report
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleExportMarkdown(jobStatus)}
                        className="flex-1 flex items-center justify-center gap-2 py-2 bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 rounded-xl transition-colors"
                      >
                        <Download className="w-4 h-4 text-emerald-400" /> Export (.md)
                      </button>
                      <button
                        onClick={() => handleExportJSON(jobStatus)}
                        className="flex-1 flex items-center justify-center gap-2 py-2 bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 rounded-xl transition-colors"
                      >
                        <Download className="w-4 h-4 text-sky-400" /> Export (.json)
                      </button>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => { setActiveJobId(null); setJobStatus(null); }}
                    className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded-xl transition-colors"
                  >
                    Scan Another File
                  </button>
                </motion.div>
              )}

            </motion.div>
          ) : (
            <div className="h-full border-2 border-dashed border-zinc-800/50 rounded-3xl flex flex-col items-center justify-center p-10 text-center text-zinc-500">
              <Shield className="w-16 h-16 mb-4 opacity-20" />
              <p className="font-medium text-lg text-zinc-400">Waiting for submission</p>
              <p className="text-sm mt-2 max-w-xs">Upload a file on the left and select your preferred Virtual Sandbox engine below.</p>
            </div>
          )}
        </div>
      </div>

      {/* Virtual Sandboxes Interactive Card Selector */}
      <div className="glass-card rounded-3xl p-6 mt-8 relative overflow-hidden border border-zinc-800/50">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-indigo-400" />
            <h2 className="text-xl font-bold text-zinc-100">Virtual Sandboxes</h2>
          </div>
          <span className="text-xs font-mono text-zinc-400 uppercase tracking-widest bg-zinc-800/80 px-3 py-1 rounded-full">
            Select Active Engine
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Engine 1: Firejail */}
          <div 
            onClick={() => setSelectedEngine('firejail')}
            className={`p-5 rounded-2xl border cursor-pointer transition-all duration-300 relative flex flex-col justify-between
              ${selectedEngine === 'firejail' 
                ? 'bg-blue-500/10 border-blue-500 shadow-lg shadow-blue-500/10 ring-2 ring-blue-500' 
                : 'bg-black/30 border-zinc-800/50 hover:bg-black/50 hover:border-zinc-700'}`}
          >
            <div>
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-bold text-blue-400">1. Application Sandbox</h3>
                {selectedEngine === 'firejail' && (
                  <span className="px-2 py-0.5 text-[10px] font-black bg-blue-500 text-black rounded uppercase">Active</span>
                )}
              </div>
              <p className="text-xs font-mono text-blue-300 mb-2">Firejail / Linux Namespace</p>
              <p className="text-sm text-zinc-400">Uses Linux namespaces to isolate viewing of suspicious documents. Restricts network and filesystem access entirely.</p>
            </div>
          </div>

          {/* Engine 2: Docker Container */}
          <div 
            onClick={() => setSelectedEngine('docker')}
            className={`p-5 rounded-2xl border cursor-pointer transition-all duration-300 relative flex flex-col justify-between
              ${selectedEngine === 'docker' 
                ? 'bg-emerald-500/10 border-emerald-500 shadow-lg shadow-emerald-500/10 ring-2 ring-emerald-500' 
                : 'bg-black/30 border-zinc-800/50 hover:bg-black/50 hover:border-zinc-700'}`}
          >
            <div>
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-bold text-emerald-400">2. Disposable Container</h3>
                {selectedEngine === 'docker' && (
                  <span className="px-2 py-0.5 text-[10px] font-black bg-emerald-500 text-black rounded uppercase">Active</span>
                )}
              </div>
              <p className="text-xs font-mono text-emerald-300 mb-2">Docker Ephemeral Instance</p>
              <p className="text-sm text-zinc-400">Spins up a lightweight, isolated container for executing suspicious scripts with 512MB RAM cap & air-gapped network, automatically destroyed after use.</p>
            </div>
          </div>

          {/* Engine 3: Forensic CAPEv2 */}
          <div 
            onClick={() => setSelectedEngine('cape')}
            className={`p-5 rounded-2xl border cursor-pointer transition-all duration-300 relative flex flex-col justify-between
              ${selectedEngine === 'cape' 
                ? 'bg-purple-500/10 border-purple-500 shadow-lg shadow-purple-500/10 ring-2 ring-purple-500' 
                : 'bg-black/30 border-zinc-800/50 hover:bg-black/50 hover:border-zinc-700'}`}
          >
            <div>
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-bold text-purple-400">3. Forensic Sandbox</h3>
                {selectedEngine === 'cape' && (
                  <span className="px-2 py-0.5 text-[10px] font-black bg-purple-500 text-black rounded uppercase">Active</span>
                )}
              </div>
              <p className="text-xs font-mono text-purple-300 mb-2">Cuckoo / CAPEv2 VM</p>
              <p className="text-sm text-zinc-400">Automated malware analysis using hidden Virtual Machines to monitor and record behavioral registry and network activity.</p>
            </div>
          </div>
        </div>
      </div>

      {/* FLAN-T5 AI Incident Report Modal */}
      {showReportModal && jobStatus && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-zinc-900 border border-zinc-700/80 rounded-3xl max-w-3xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] flex flex-col"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-zinc-100">FLAN-T5 AI Threat Report</h3>
                  <p className="text-xs text-zinc-400">Generated by google/flan-t5-base Neural Architecture</p>
                </div>
              </div>
              <button 
                onClick={() => setShowReportModal(false)}
                className="p-2 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 bg-black/40 rounded-2xl border border-zinc-800/80 font-mono text-sm text-zinc-300 space-y-4 whitespace-pre-wrap leading-relaxed">
              {jobStatus.report_text || jobStatus.summary}
            </div>

            <div className="flex justify-between items-center pt-2">
              <div className="flex gap-3">
                <button
                  onClick={() => handleExportMarkdown(jobStatus)}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-xl transition-colors"
                >
                  <Download className="w-4 h-4" /> Download Markdown (.md)
                </button>
                <button
                  onClick={() => handleExportJSON(jobStatus)}
                  className="flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm rounded-xl transition-colors"
                >
                  <Download className="w-4 h-4" /> Export Telemetry (.json)
                </button>
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                className="px-5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-sm rounded-xl transition-colors"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
};

export default SecureSandboxPortal;
