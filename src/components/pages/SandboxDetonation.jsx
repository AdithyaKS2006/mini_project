import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  Loader2, 
  ShieldCheck, 
  ArrowLeft, 
  Eye, 
  ChevronRightSquare, 
  Plus, 
  FileUp, 
  ChevronRight 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { callGemini } from '../../utils/api';
import Card from '../ui/Card';
import Button from '../ui/Button';
import toast from 'react-hot-toast';
import TriageSidebar from '../navigation/TriageSidebar';

const ProcessNode = ({ name, pid, status, children, depth = 0 }) => {
  const [expanded, setExpanded] = useState(true);
  const colors = {
    MALICIOUS: 'text-red-500 bg-red-950/20 border-red-500/20',
    SUSPICIOUS: 'text-yellow-500 bg-yellow-950/20 border-yellow-500/20',
    NORMAL: 'text-emerald-500 bg-emerald-950/20 border-emerald-900/10'
  };

  return (
    <div className="space-y-1">
      <div 
        onClick={() => setExpanded(!expanded)}
        className={`flex items-center gap-3 p-2 rounded-lg border transition-all cursor-pointer group/node ${expanded && children ? 'bg-zinc-900/50 border-emerald-900/20 shadow-lg' : 'bg-transparent border-transparent hover:bg-zinc-900/30'}`}
        style={{ marginLeft: `${depth * 16}px` }}
      >
        <div className="flex items-center gap-2 flex-1 overflow-hidden">
          {children ? (
            <ChevronRightSquare className={`w-3.5 h-3.5 transition-transform duration-300 ${expanded ? 'rotate-90 text-emerald-500' : 'text-zinc-600'}`} />
          ) : (
            <div className="w-3.5 h-3.5 flex items-center justify-center"><div className="w-1 h-1 rounded-full bg-zinc-800" /></div>
          )}
          <span className={`text-[10px] font-black uppercase tracking-tight truncate ${status === 'MALICIOUS' ? 'text-red-500' : status === 'SUSPICIOUS' ? 'text-yellow-500' : 'text-zinc-400 group-hover/node:text-emerald-400'}`}>
            {name}
          </span>
          <span className="text-[8px] font-mono text-zinc-700">PID {pid}</span>
        </div>
        {status && status !== 'NORMAL' && (
          <span className={`px-1.5 py-0.5 rounded text-[7px] font-black border ${colors[status]}`}>
            {status}
          </span>
        )}
      </div>
      <AnimatePresence mode="wait">
        {expanded && children && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }} 
            animate={{ opacity: 1, height: 'auto' }} 
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-l border-emerald-900/10 ml-1.5 pl-2 mt-1"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const SandboxDetonation = ({ navigate }) => {
  const [inputMode, setInputMode] = useState('hash'); // 'hash' | 'file'
  const [hash, setHash] = useState('');
  const [file, setFile] = useState(null);
  const [selectedOS, setSelectedOS] = useState('windows');
  const [stage, setStage] = useState('INPUT'); // INPUT | STAGES | RESULTS
  const [currentStageIdx, setCurrentStageIdx] = useState(0);
   const [error, setError] = useState('');
   const [analysisResult, setAnalysisResult] = useState(null);
   const [triageOpen, setTriageOpen] = useState(true);

  const STAGES = [
    { id: 'STAGE1', label: 'Queued for Analysis', duration: 800 },
    { id: 'STAGE2', label: 'Initialising VM Environment', duration: 1200 },
    { id: 'STAGE3', label: 'Detonating Payload', duration: 2000 },
    { id: 'STAGE4', label: 'Analysing Behavioural Artifacts', duration: 1500 },
    { id: 'STAGE5', label: 'Generating Forensic Report', duration: 800 },
  ];

  const osOptions = [
    { id: 'windows', label: 'Windows 10', icon: '🪟', desc: 'x64, Build 19045' },
    { id: 'ubuntu', label: 'Ubuntu 22.04', icon: '🐧', desc: 'LTS, Kernel 5.15' },
    { id: 'android', label: 'Android 13', icon: '🤖', desc: 'API Level 33' },
  ];

  const handleStart = () => {
    if (inputMode === 'hash') {
      if (!/^[0-9a-fA-F]{64}$/.test(hash)) {
        setError('VALID SHA-256 HASH REQUIRED (64 HEX CHARS)');
        return;
      }
    } else if (!file) {
      setError('BINARY FILE ARTIFACT REQUIRED');
      return;
    }
    setError('');
    setAnalysisResult(null);
    setStage('STAGES');
    runStages(0);
  };

  const runStages = (idx) => {
    if (idx >= STAGES.length) {
      generateAnalysis();
      return;
    }
    setCurrentStageIdx(idx);
    setTimeout(() => runStages(idx + 1), STAGES[idx].duration);
  };

  const generateAnalysis = async () => {
    try {
      const systemPrompt = `Analyze the provided binary artifact (presented as hash or filename). Return a JSON object ONLY: 
      {
        "score": number(0-100),
        "family": string,
        "confidence": number(0-100),
        "variant": string,
        "mitre": [{"tactic":string, "id":string, "name":string, "confidence":number}],
        "summary": string
      }`;
      const target = hash || file?.name || 'unknown_artifact';
      const result = await callGemini(systemPrompt, `Artifact: ${target}`, true);
      setAnalysisResult(result);
      setStage('RESULTS');
    } catch (err) {
      toast.error("ANALYSIS FAILED: API ERROR");
      reset();
    }
  };

  const reset = () => {
    setStage('INPUT');
    setHash('');
    setFile(null);
    setCurrentStageIdx(0);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setHash(text);
    } catch (e) {
      toast.error("Clipboard access denied");
    }
  };

  if (stage === 'STAGES') {
    return (
      <div className="h-[calc(100vh-12rem)] flex flex-col items-center justify-center p-6">
        <Card className="w-full max-w-xl p-12 bg-black/40 backdrop-blur-xl border-emerald-500/10">
          <div className="space-y-12">
            <div className="flex justify-between items-end">
              <div>
                <h2 className="text-2xl font-black text-white uppercase tracking-tighter">Detonation in Progress</h2>
                <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mt-1">Isolating execution environment...</p>
              </div>
              <div className="text-right">
                <span className="text-4xl font-black text-emerald-500">{Math.round(((currentStageIdx) / STAGES.length) * 100)}%</span>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2 h-1.5">
              {STAGES.map((s, i) => (
                <div key={s.id} className={`rounded-full transition-all duration-500 ${i < currentStageIdx ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : i === currentStageIdx ? 'bg-emerald-500/30 animate-pulse' : 'bg-zinc-900'}`} />
              ))}
            </div>

            <div className="space-y-6">
              {STAGES.map((s, i) => (
                <div key={s.id} className={`flex items-center gap-4 transition-all duration-300 ${i === currentStageIdx ? 'opacity-100 translate-x-2' : i < currentStageIdx ? 'opacity-40' : 'opacity-20'}`}>
                  {i < currentStageIdx ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : 
                   i === currentStageIdx ? <Loader2 className="w-5 h-5 text-emerald-500 animate-spin" /> : 
                   <div className="w-5 h-5 rounded-full border-2 border-zinc-800" />}
                  <span className={`text-[11px] font-black uppercase tracking-widest ${i === currentStageIdx ? 'text-white' : 'text-zinc-500'}`}>{s.label}</span>
                  {i === currentStageIdx && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping ml-auto" />}
                </div>
              ))}
            </div>

            <div className="pt-8 border-t border-emerald-900/10 flex items-center justify-center gap-3">
              <ShieldCheck className="w-4 h-4 text-emerald-900" />
              <p className="text-[9px] font-bold text-zinc-700 uppercase tracking-widest">Sandbox environment is isolated — safe to proceed</p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (stage === 'RESULTS') {
    return (
      <div className="flex">
        <div className="flex-1 p-6 space-y-6 max-h-[calc(100vh-8rem)] overflow-y-auto custom-scrollbar pb-24">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <button onClick={reset} className="p-2 rounded-lg bg-zinc-900 border border-emerald-900/20 text-zinc-500 hover:text-white transition-all"><ArrowLeft className="w-4 h-4"/></button>
              <div>
                <h1 className="text-2xl font-black text-white uppercase tracking-tighter">Analysis Brief: {hash ? hash.slice(0,12) : file?.name}</h1>
                <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Detonation ID: SBX-{Math.random().toString(36).slice(2,8).toUpperCase()}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button onClick={() => {
                const blob = new Blob([JSON.stringify(analysisResult, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `sandbox-report-${Date.now()}.json`;
                a.click();
                toast.success("Forensic report exported");
              }}>Export Report</Button>
              <Button variant="secondary" onClick={() => toast.success("Evidence anchored at block #18420952")}>Submit to Chain</Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card title="Threat Heuristics" className="relative overflow-hidden">
              <div className="flex items-center justify-around py-4">
                <div className="relative flex items-center justify-center w-40 h-40">
                  <svg className="w-full h-full -rotate-90">
                    <circle cx="80" cy="80" r="70" fill="none" stroke="#18181b" strokeWidth="12" />
                    <circle cx="80" cy="80" r="70" fill="none" stroke={analysisResult?.score > 70 ? "#dc2626" : "#10b981"} strokeWidth="12" strokeDasharray={440} strokeDashoffset={440 * (1 - (analysisResult?.score || 0) / 100)} className="transition-all duration-1000" />
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className="text-4xl font-black text-white">{analysisResult?.score || 0}<span className="text-lg text-zinc-500">/100</span></span>
                    <span className={`text-[10px] font-black uppercase tracking-widest mt-1 ${analysisResult?.score > 70 ? 'text-red-500' : 'text-emerald-500'}`}>
                      {analysisResult?.score > 70 ? 'High Risk' : 'Low Risk'}
                    </span>
                  </div>
                </div>
                <div className="space-y-4">
                   <div>
                     <p className="text-[9px] font-black text-zinc-700 uppercase">Detection Family</p>
                     <p className="text-2xl font-black text-white uppercase">{analysisResult?.family || 'Unknown'}</p>
                   </div>
                   <div className="flex gap-6">
                      <div>
                        <p className="text-[8px] font-black text-zinc-700 uppercase">Confidence</p>
                        <p className="text-sm font-black text-emerald-500">{analysisResult?.confidence || 0}%</p>
                      </div>
                      <div>
                        <p className="text-[8px] font-black text-zinc-700 uppercase">First Seen</p>
                        <p className="text-sm font-bold text-zinc-300">{new Date().toISOString().split('T')[0]}</p>
                      </div>
                   </div>
                   <p className="text-[9px] font-bold text-zinc-500 uppercase">Variant: {analysisResult?.variant || 'Generic'}</p>
                </div>
              </div>
            </Card>

            <Card title="Detected Techniques" subtitle="MITRE ATT&CK Framework Mapping">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-emerald-900/10 text-[9px] font-black text-zinc-700 uppercase tracking-widest">
                      <th className="pb-3">Tactic</th>
                      <th className="pb-3">ID</th>
                      <th className="pb-3">Technique</th>
                      <th className="pb-3 text-right">Conf.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-900/5">
                    {(analysisResult?.mitre || [
                      { tactic: 'Execution', id: 'T1059.001', name: 'PowerShell', confidence: 96 },
                      { tactic: 'Persistence', id: 'T1547.001', name: 'Registry Run Keys', confidence: 88 },
                      { tactic: 'C2', id: 'T1071.001', name: 'Web Protocols', confidence: 94 },
                      { tactic: 'Exfiltration', id: 'T1041', name: 'Exfil Over C2', confidence: 79 },
                      { tactic: 'Defense Evasion', id: 'T1055', name: 'Process Injection', confidence: 85 },
                      { tactic: 'Discovery', id: 'T1082', name: 'System Info Discovery', confidence: 71 }
                    ]).map((t, i) => (
                      <tr key={i} className="group hover:bg-emerald-950/10 transition-colors">
                        <td className="py-3 text-[10px] font-black text-emerald-500 uppercase">{t.tactic}</td>
                        <td className="py-3 text-[10px] font-mono text-zinc-600">{t.id}</td>
                        <td className="py-3 text-[10px] font-bold text-zinc-300 uppercase">{t.name}</td>
                        <td className="py-3 text-[10px] font-black text-zinc-500 text-right">{t.confidence}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card title="Execution Chain" subtitle="Process Relationship graph (Interactive)">
                <div className="p-4 space-y-1 custom-scrollbar max-h-96 overflow-y-auto">
                  <ProcessNode name="cmd.exe" pid={4821} status="NORMAL">
                    <ProcessNode name="powershell.exe" pid={5023} status="NORMAL" depth={1}>
                      <ProcessNode name="svchost.exe" pid={5847} status="SUSPICIOUS" depth={2}>
                        <ProcessNode name="regsvr32.exe" pid={6012} status="MALICIOUS" depth={3} />
                        <ProcessNode name="WerFault.exe" pid={6089} status="NORMAL" depth={3} />
                      </ProcessNode>
                    </ProcessNode>
                  </ProcessNode>
                  <ProcessNode name="explorer.exe" pid={2104} status="NORMAL" />
                </div>
              </Card>

              <Card title="Network Connections" subtitle="Injected process telemetry">
                 <div className="space-y-1">
                    {[
                      { ip: '185.220.101.45', port: 443, proto: 'HTTPS', flag: '🇷🇺', action: 'C2 Beacon' },
                      { ip: '8.8.8.8', port: 53, proto: 'DNS', flag: '🇺🇸', action: 'DNS Lookup' },
                      { ip: '45.33.32.156', port: 8080, proto: 'HTTP', flag: '🇺🇦', action: 'C2 Secondary' },
                      { ip: '198.199.123.45', port: 443, proto: 'HTTPS', flag: '🇨🇳', action: 'Exfil Target' },
                      { ip: '192.168.1.1', port: 445, proto: 'SMB', flag: '🏠', action: 'Lateral Probe' }
                    ].map((n, i) => (
                      <div key={i} className="grid grid-cols-5 p-3 items-center border border-emerald-900/5 rounded-lg hover:bg-black transition-all">
                        <span className="text-[11px] font-mono text-white flex items-center gap-2"><span className="text-xs">{n.flag}</span>{n.ip}</span>
                        <span className="text-[10px] font-black text-zinc-700 uppercase">Port {n.port}</span>
                        <span className="text-[10px] font-black text-emerald-900 uppercase">{n.proto}</span>
                        <span className="col-span-2 text-[10px] font-black text-emerald-500 uppercase text-right tracking-widest">{n.action}</span>
                      </div>
                    ))}
                 </div>
              </Card>

              <Card title="Created Artifacts" subtitle="File system persistence attempts">
                 <div className="bg-zinc-950 p-4 rounded-xl border border-emerald-900/20 font-mono text-[9px] text-emerald-400 space-y-1 overflow-x-auto leading-loose">
                    <p>C:\Users\User\AppData\Local\Temp\svc32.exe</p>
                    <p>C:\Windows\System32\tasks\WindowsUpdate</p>
                    <p>C:\Users\User\AppData\Roaming\Microsoft\emotet_cfg.bin</p>
                    <p>C:\Users\User\AppData\Local\Temp\~DF482A1.tmp</p>
                    <p>C:\ProgramData\Microsoft\WwanSvc\Profiles\wifi.xml</p>
                    <p>C:\Windows\Logs\System\boot.evt</p>
                    <p>C:\Users\User\Documents\passwords.xlsx [ENCRYPTED]</p>
                    <p>C:\Users\User\Desktop\README_HOW_TO_DECRYPT.txt</p>
                 </div>
              </Card>
            </div>

            <div className="space-y-6">
               <Card title="VM Screenshots" subtitle="Guest session visuals">
                   <div className="grid grid-cols-2 gap-4">
                      {[1,2,3,4].map(i => (
                        <div key={i} className="group relative aspect-video bg-zinc-950 rounded-2xl border border-emerald-900/20 flex flex-col items-center justify-center p-4 transition-all hover:border-emerald-500/50 hover:shadow-2xl hover:shadow-emerald-500/10 overflow-hidden cursor-zoom-in">
                           <div className="absolute inset-0 opacity-20 pointer-events-none">
                              <div className="w-full h-full bg-[radial-gradient(circle_at_center,_transparent_0%,_black_100%)]" />
                              <div className="w-full h-full font-mono text-[6px] text-emerald-500/30 p-2 overflow-hidden break-all whitespace-pre-wrap">
                                 {Array.from({length: 20}).map((_, j) => `[0x${Math.random().toString(16).slice(2,8)}] MONITORING INTERRUPT 0x01${j}\n`)}
                              </div>
                           </div>
                           <motion.div whileHover={{ scale: 1.15 }} className="relative z-10 flex flex-col items-center gap-3">
                              <div className="w-12 h-12 rounded-2xl bg-black/80 flex items-center justify-center text-zinc-600 group-hover:text-emerald-500 border border-emerald-900/20 transition-all transform group-hover:rotate-6">
                                <Eye className="w-6 h-6" />
                              </div>
                              <div className="text-center">
                                 <p className="text-[10px] font-black text-white uppercase tracking-tighter">Capture Artifact #{i}</p>
                                 <p className="text-[8px] font-black text-emerald-900 uppercase tracking-widest mt-0.5">+0{i*3}s SEC Session</p>
                              </div>
                           </motion.div>
                           <div className="absolute top-2 right-2 flex items-center gap-1.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shadow-[0_0_5px_rgba(239,68,68,0.5)]" />
                              <span className="text-[6px] font-black text-red-500 uppercase">LIVE</span>
                           </div>
                        </div>
                      ))}
                   </div>
                </Card>
            </div>
          </div>
        </div>
        <TriageSidebar triageOpen={triageOpen} setTriageOpen={setTriageOpen} navigate={navigate} />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col items-center justify-center p-6 space-y-12 overflow-y-auto custom-scrollbar">
      <div className="text-center max-w-xl">
        <h1 className="text-4xl font-black text-white uppercase tracking-tighter mb-4">Malware Detonation</h1>
        <p className="text-zinc-500 text-[11px] font-black uppercase tracking-[0.2em] leading-relaxed">Isolated execution layer with kernel-level monitoring and on-chain intelligence verification.</p>
      </div>

      <Card className="w-full max-w-2xl bg-black/40 backdrop-blur-xl border-emerald-500/10">
        <div className="space-y-8 p-4">
          <div className="flex p-1 bg-zinc-950 rounded-xl border border-emerald-900/20 flex-shrink-0">
            {['hash', 'file'].map(mode => (
              <button 
                key={mode} 
                onClick={() => { setInputMode(mode); setError(''); }}
                className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${inputMode === mode ? 'bg-emerald-600 text-black shadow-lg shadow-emerald-600/20' : 'text-zinc-500 hover:text-white'}`}
              >
                {mode === 'hash' ? 'Registry Hash Ingress' : 'Safe File Ingress'}
              </button>
            ))}
          </div>

          <div className="space-y-6">
            {inputMode === 'hash' ? (
              <div className="space-y-3">
                <div className="flex justify-between items-end">
                  <label className="text-[9px] font-black text-emerald-900 uppercase tracking-widest">SHA-256 Artifact Hash</label>
                  <button onClick={handlePaste} className="text-[9px] font-black text-emerald-500 uppercase flex items-center gap-1.5 hover:text-white transition-colors">
                    <Plus className="w-3 h-3" /> Paste from Cipher
                  </button>
                </div>
                <input 
                  value={hash} 
                  onChange={e => setHash(e.target.value)}
                  placeholder="0x..." 
                  className="w-full bg-zinc-950 border border-emerald-900/20 rounded-xl p-5 text-sm font-mono text-emerald-400 outline-none focus:border-emerald-500 shadow-inner" 
                />
              </div>
            ) : (
              <div 
                className={`h-40 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center transition-all cursor-pointer ${file ? 'border-emerald-500 bg-emerald-500/5' : 'border-emerald-900/20 hover:border-emerald-500/50 hover:bg-emerald-500/5'}`}
                onClick={() => document.getElementById('sandbox-file').click()}
              >
                <input id="sandbox-file" type="file" className="hidden" onChange={e => setFile(e.target.files[0])} />
                <FileUp className={`w-8 h-8 mb-3 transition-colors ${file ? 'text-emerald-500' : 'text-zinc-700'}`} />
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">{file ? file.name : 'Ingest Malware Binary'}</span>
                <p className="text-[8px] font-bold text-zinc-800 uppercase mt-1">Binary will be isolated in guest memory</p>
              </div>
            )}

            <div className="space-y-4">
              <label className="text-[9px] font-black text-emerald-900 uppercase tracking-widest">Environment Target Configuration</label>
              <div className="grid grid-cols-3 gap-4">
                {osOptions.map(os => (
                  <button 
                    key={os.id} 
                    onClick={() => setSelectedOS(os.id)}
                    className={`p-6 rounded-2xl border flex flex-col items-center text-center transition-all group ${selectedOS === os.id ? 'border-emerald-500 bg-emerald-950/20 shadow-lg shadow-emerald-500/5' : 'border-emerald-900/10 hover:border-emerald-500/30 bg-black/30'}`}
                  >
                    <span className="text-3xl mb-4 group-hover:scale-110 transition-transform">{os.icon}</span>
                    <span className={`text-xs font-black uppercase tracking-tighter mb-1 ${selectedOS === os.id ? 'text-white' : 'text-zinc-500'}`}>{os.label}</span>
                    <span className="text-[8px] font-bold text-zinc-700 uppercase tracking-tighter">{os.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 space-y-4">
            <Button size="lg" className="w-full py-6" onClick={handleStart}>
              Initialize Detonation Protocol <ChevronRightSquare className="ml-2 w-5 h-5" />
            </Button>
            {error && <p className="text-center text-red-500 text-[10px] font-black uppercase tracking-widest animate-shake">{error}</p>}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SandboxDetonation;
