import React, { useState } from 'react';
import { Globe, Loader2, CircleCheck, CircleX } from 'lucide-react';
import { callGemini } from '../../utils/api';
import Card from '../ui/Card';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

const SafetyScout = () => {
  const [target, setTarget] = useState('');
  const [step, setStep] = useState('INPUT');
  const [logs, setLogs] = useState([]);
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const performScan = async () => {
    if (!target.trim()) return toast.error("Target Required");
    setLoading(true); setStep('SCANNING'); setLogs([]);
    const logInterval = setInterval(() => setLogs(p => [...p, "PROBING INFRASTRUCTURE..."]), 1500);
    try {
      const systemPrompt = `Analyze the provided target for security safety. Return a JSON object ONLY: {"score":number(0-100), "status":"SAFE"|"MALICIOUS", "checks":[{"label":string, "status":"PASS"|"FAIL", "detail":string}]}`;
      const result = await callGemini(systemPrompt, `Target: ${target}`, true);
      setScanResult(result);
      setStep('RESULT');
    } catch (err) {
      toast.error("SCAN FAILED: API CONNECTION ERROR");
      setStep('INPUT');
    } finally {
      setLoading(false);
      clearInterval(logInterval);
    }
  };

  if (step === 'INPUT') return (
    <Card title="Safety Scout" subtitle="Real-time Intelligent Probe">
      <div className="py-20 flex flex-col items-center gap-8 text-center">
        <Globe className="w-12 h-12 text-emerald-500 animate-pulse" />
        <div className="w-full max-w-xl space-y-4">
          <input value={target} onChange={e => setTarget(e.target.value)} placeholder="ENTER IP OR URL..." className="w-full bg-black border border-emerald-900/20 rounded-xl p-4 text-emerald-500 font-bold outline-none placeholder:text-emerald-900 transition-all focus:border-emerald-500/50" />
          <Button onClick={performScan} className="w-full py-4 uppercase tracking-widest">Execute Probe</Button>
        </div>
      </div>
    </Card>
  );

  if (step === 'SCANNING') return (
    <div className="h-96 bg-zinc-950 border border-emerald-900/30 rounded-xl p-8 font-mono space-y-2 overflow-y-auto custom-scrollbar">
      {logs.map((l, i) => <p key={i} className="text-emerald-500 text-xs font-bold">[{new Date().toLocaleTimeString()}] {l}</p>)}
      <div className="flex items-center gap-2 text-emerald-500 animate-pulse mt-2"><Loader2 className="w-4 h-4 animate-spin" /><span className="text-xs font-black uppercase">Scanning Target...</span></div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Card title="Analysis Summary">
        <div className="py-12 flex flex-col items-center">
          <div className="relative">
            <span className="text-6xl font-black text-white tracking-tighter">{scanResult?.score}</span>
            <div className="absolute -inset-4 bg-emerald-500/10 blur-xl rounded-full" />
          </div>
          <div className={`mt-6 px-4 py-1.5 rounded-full border text-[10px] font-black tracking-widest ${scanResult?.status === 'MALICIOUS' ? 'text-red-500 border-red-500/30 bg-red-950/10' : 'text-emerald-500 border-emerald-500/30 bg-emerald-950/20'}`}>{scanResult?.status} TARGET</div>
          <Button className="mt-12 w-full" variant="secondary" onClick={() => setStep('INPUT')}>New Probe</Button>
        </div>
      </Card>
      <div className="lg:col-span-2 space-y-6">
        <Card title="Forensic Checklist" subtitle={`Audit result for ${target}`}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scanResult?.checks?.map((c, i) => (
              <div key={i} className="p-4 bg-black border border-emerald-900/10 rounded-xl flex items-center gap-4 hover:border-emerald-500/30 transition-all group">
                <div className={`p-2 rounded-lg ${c.status === 'PASS' ? 'bg-emerald-950/20 text-emerald-500' : 'bg-red-950/20 text-red-500'}`}>
                  {c.status === 'PASS' ? <CircleCheck className="w-5 h-5" /> : <CircleX className="w-5 h-5" />}
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-zinc-200 tracking-widest">{c.label}</p>
                  <p className="text-[8px] text-zinc-600 uppercase font-bold mt-1 group-hover:text-zinc-400 transition-colors">{c.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default SafetyScout;
