import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, Shield, Calendar, Bell, ChevronDown, ChevronUp, Copy, Check, Download, 
  Trash2, Sliders, AlertTriangle, AlertCircle, RefreshCw, Send, CheckSquare, Square
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

const AutoHunt = () => {
  const [activeTab, setActiveTab] = useState('briefing');
  const [triggering, setTriggering] = useState(false);
  const [expandedFinding, setExpandedFinding] = useState(null);
  const [showConfirmRun, setShowConfirmRun] = useState(false);

  // AutoHunt Config states
  const [autoHuntOn, setAutoHuntOn] = useState(true);
  const [runTime, setRunTime] = useState('03:00');
  const [sendNotification, setSendNotification] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState('analyst@cyber.io');
  
  const [tactics, setTactics] = useState({
    'Initial Access': true,
    'Execution': true,
    'Persistence': true,
    'Privilege Escalation': true,
    'Defense Evasion': true,
    'Credential Access': true,
    'Discovery': true,
    'Lateral Movement': true,
    'Collection': false,
    'Command and Control': true,
    'Exfiltration': true
  });

  const [findings, setFindings] = useState([
    {
      id: 'f1',
      hypothesis: 'Suspected DNS tunneling used for C2 data exfiltration',
      technique: 'T1071.004 — DNS',
      findings: 8,
      severity: 'CRITICAL',
      confidence: 91,
      summary: 'Detected 8 IoCs with anomalous DNS query patterns consistent with Cobalt Strike beaconing. Queries exhibit high entropy and periodic 300s intervals.',
      iocs: ['185.220.101.45', 'a3f8c21d.query.dns.c2'], 
    },
    {
      id: 'f2',
      hypothesis: 'Lateral movement via SMB exploitation post-compromise',
      technique: 'T1021.002 — SMB/Windows Admin Shares',
      findings: 5,
      severity: 'HIGH',
      confidence: 84,
      summary: 'Identified 5 internal IP addresses showing SMB enumeration patterns consistent with EternalBlue exploitation attempts.',
      iocs: ['10.0.0.42', '10.0.0.87'],
    },
    {
      id: 'f3',
      hypothesis: 'Supply chain compromise via malicious npm package',
      technique: 'T1195.002 — Compromise Software Supply Chain',
      findings: 3,
      severity: 'HIGH',
      confidence: 76,
      summary: 'Three outbound connections to suspicious registry endpoints detected. Package checksums do not match published hashes.',
      iocs: ['npmregistr.io', 'cdn-proxy.ru'],
    },
    {
      id: 'f4',
      hypothesis: 'Credential harvesting via LDAP enumeration',
      technique: 'T1087.002 — Domain Account',
      findings: 2,
      severity: 'MEDIUM',
      confidence: 68,
      summary: 'Unusual LDAP query volumes from a single workstation. Queries targeting privileged group memberships.',
      iocs: ['10.0.0.123'],
    },
  ]);

  const MOCK_HUNT_LIBRARY = [
    { id: 'h1', date: '2024-05-18', hypothesis: 'Exfiltration over alternative protocol', technique: 'T1048 — Exfil', findings: 0, status: 'Success' },
    { id: 'h2', date: '2024-05-17', hypothesis: 'Indicator removal on host system', technique: 'T1070 — Defense Evasion', findings: 2, status: 'Success' },
    { id: 'h3', date: '2024-05-16', hypothesis: 'Web shell upload on Ingress Nodes', technique: 'T1505.003 — Web Shell', findings: 1, status: 'Success' },
    { id: 'h4', date: '2024-05-15', hypothesis: 'Credentials in registry keys', technique: 'T1552 — Credential', findings: 0, status: 'Success' },
    { id: 'h5', date: '2024-05-14', hypothesis: 'Shared Web Credential Harvesting', technique: 'T1555 — Credential', findings: 4, status: 'Success' },
    { id: 'h6', date: '2024-05-13', hypothesis: 'System network connections discovery', technique: 'T1049 — Discovery', findings: 0, status: 'Success' },
    { id: 'h7', date: '2024-05-12', hypothesis: 'Local email harvesting on client endpoint', technique: 'T1114 — Collection', findings: 0, status: 'Success' },
    { id: 'h8', date: '2024-05-11', hypothesis: 'DLL side-loading system exploit path', technique: 'T1574.002 — Hijacking', findings: 3, status: 'Success' },
  ];

  // Calendar setup: 35 grids.
  // Today is index 18 (e.g. May 19).
  const generateCalendar = () => {
    const days = [];
    for (let i = 1; i <= 35; i++) {
      let type = 'zinc';
      if (i === 19) type = 'today';
      else if (i < 19) {
        // past day status: 70% success, 30% no findings
        type = (i % 3 === 0) ? 'zinc' : 'green';
      } else {
        type = 'future';
      }
      days.push({ day: i, type });
    }
    return days;
  };

  const handleCreateCampaign = (id) => {
    toast.success(`Campaign CAMP-003 created from threat finding ${id}.`);
  };

  const handleExportStix = (id) => {
    toast.success(`STIX 2.1 bundle bundle--f89c2... exported for finding ${id}`);
  };

  const handleDismissFinding = (id) => {
    setFindings(prev => prev.filter(f => f.id !== id));
    toast.error("Threat hypothesis finding dismissed from ledger.");
  };

  const handleTriggerManualHunt = () => {
    setShowConfirmRun(false);
    setTriggering(true);
    setTimeout(() => {
      setTriggering(false);
      toast.success("AutoHunt triggered successfully. Results in ~20 minutes.");
    }, 3000);
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    toast.success("AutoHunt daily cron configuration updated.");
  };

  const getSeverityBadgeClass = (sev) => {
    switch (sev) {
      case 'CRITICAL': return 'text-red-400 bg-red-950/20 border-red-500/20';
      case 'HIGH': return 'text-orange-400 bg-orange-950/20 border-orange-500/20';
      case 'MEDIUM': return 'text-amber-400 bg-amber-950/20 border-amber-500/20';
      default: return 'text-zinc-500 bg-zinc-950 border-zinc-900';
    }
  };

  return (
    <div className="space-y-8 pb-12 relative">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-white uppercase tracking-tighter">AutoHunt</h1>
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">AI-driven autonomous threat hunting campaigns</p>
        </div>
      </div>

      {/* Main Layout Grid */}
      <div className="flex flex-col lg:flex-row gap-6 items-stretch">
        
        {/* Left Sidebar Calendar (200px width fixed) */}
        <div className="w-full lg:w-[220px] flex-shrink-0">
          <Card title="Hunt Schedule" subtitle="Daily execution timeline">
            <div className="space-y-4 mt-3 font-mono text-[9px] uppercase">
              
              {/* Mini Calendar Grid */}
              <div className="grid grid-cols-7 gap-1 border border-emerald-900/10 p-2 rounded-xl bg-black/40">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wd, i) => (
                  <span key={i} className="text-center font-black text-zinc-600 text-[8px]">{wd}</span>
                ))}
                {generateCalendar().map((c, idx) => (
                  <div 
                    key={idx} 
                    className={`h-5 flex items-center justify-center rounded text-[8px] font-bold border transition-colors
                      ${c.type === 'today' ? 'bg-emerald-600/10 border-emerald-500 text-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.2)]' : ''}
                      ${c.type === 'green' ? 'bg-zinc-950 border-emerald-950/20 text-emerald-500/60 hover:text-emerald-500' : ''}
                      ${c.type === 'zinc' ? 'bg-zinc-950 border-zinc-900/10 text-zinc-600' : ''}
                      ${c.type === 'future' ? 'bg-transparent border-transparent text-zinc-800' : ''}`}
                  >
                    <span>{c.day}</span>
                  </div>
                ))}
              </div>

              {/* Legends */}
              <div className="space-y-1.5 text-[8px] text-zinc-500 font-bold">
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Today - Operational Hunt</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-700" />
                  <span>Successful - Surfaced Findings</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
                  <span>Completed - No Anomalies</span>
                </div>
              </div>

              <p className="text-[7.5px] text-zinc-600 leading-normal uppercase border-t border-emerald-900/5 pt-2">
                AutoHunt cron triggers globally at 03:00 UTC. Custom tactics can be customized in configuration options.
              </p>
            </div>
          </Card>
        </div>

        {/* Main Content Pane */}
        <div className="flex-1 space-y-6">
          
          {/* Custom Tabs */}
          <div className="flex gap-2 border-b border-emerald-900/10 pb-2 font-mono">
            {[
              { id: 'briefing', label: 'Morning Briefing' },
              { id: 'library', label: 'Hunt Library' },
              { id: 'configure', label: 'Configure Settings' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 text-xs font-black uppercase tracking-wider relative transition-all
                  ${activeTab === tab.id ? 'text-emerald-500 border-b-2 border-emerald-500' : 'text-zinc-500 hover:text-emerald-400'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab 1: Morning Briefing */}
          {activeTab === 'briefing' && (
            <div className="space-y-6">
              
              {/* Report Header stats */}
              <div className="flex justify-between items-center font-mono">
                <h3 className="text-xs font-black text-white uppercase">Today's AutoHunt Report — 2024-05-19</h3>
                <span className="text-[9px] bg-red-950/20 border border-red-500/20 text-red-500 px-2 py-0.5 rounded font-black">
                  {findings.length} FINDINGS DETECTED
                </span>
              </div>

              {/* Stat Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
                {[
                  { label: 'Hypotheses Tested', val: 12 },
                  { label: 'Findings Logged', val: findings.length },
                  { label: 'IoCs Surfaced', val: 18 },
                  { label: 'New Campaigns', val: 1 }
                ].map((st, idx) => (
                  <div key={idx} className="bg-zinc-950 border border-emerald-900/10 p-3 rounded-xl">
                    <span className="text-[7.5px] text-zinc-500 block uppercase font-bold">{st.label}</span>
                    <span className="text-xl font-black text-white block mt-1">{st.val}</span>
                  </div>
                ))}
              </div>

              {/* Findings Stack */}
              <div className="space-y-4">
                {findings.map((f) => {
                  const isExpanded = expandedFinding === f.id;
                  return (
                    <div 
                      key={f.id}
                      className={`p-5 rounded-2xl bg-zinc-950/80 border transition-all font-mono
                        ${isExpanded ? 'border-emerald-500/20' : 'border-zinc-900 hover:border-emerald-950'}`}
                    >
                      {/* Card Header summary */}
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-[8px] border px-2 py-0.5 rounded font-black uppercase ${getSeverityBadgeClass(f.severity)}`}>
                            {f.severity}
                          </span>
                          <span className="text-[8px] bg-zinc-900 border border-emerald-950 text-emerald-500 px-1.5 py-0.5 rounded font-black uppercase">
                            CONFIDENCE: {f.confidence}%
                          </span>
                          <span className="text-[8px] border border-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded font-bold uppercase truncate max-w-[200px]">
                            {f.technique}
                          </span>
                        </div>
                        <span className="text-[8px] text-zinc-600 font-bold uppercase">Surfaced: {f.findings} anomalies</span>
                      </div>

                      {/* Hypothesis text */}
                      <h4 className="text-xs font-black text-white uppercase mt-3 leading-snug">{f.hypothesis}</h4>
                      <p className="text-[10px] text-zinc-500 mt-1.5 leading-relaxed uppercase">{f.summary}</p>

                      {/* Expanding panels */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden mt-4 pt-4 border-t border-emerald-900/5 space-y-4"
                          >
                            {/* Surfaced Indicators */}
                            <div className="space-y-1.5">
                              <span className="text-[8px] font-bold text-zinc-500 block uppercase">Surfaced Threat Indicators</span>
                              <div className="flex flex-wrap gap-2">
                                {f.iocs.map((iocVal, idx) => (
                                  <div key={idx} className="bg-black/60 border border-emerald-950 rounded-lg py-1.5 px-3 flex items-center gap-3 text-[10px]">
                                    <code className="text-emerald-400 font-bold uppercase font-mono">{iocVal}</code>
                                    <button 
                                      onClick={() => { navigator.clipboard.writeText(iocVal); toast.success("IoC copied!"); }}
                                      className="text-zinc-600 hover:text-white"
                                      title="Copy Indicator"
                                    >
                                      <Copy className="w-3 h-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Detailed diagnostics block */}
                            <div className="p-3.5 bg-black/40 border border-emerald-950/20 rounded-xl space-y-2 text-[9px] text-zinc-400 leading-relaxed uppercase">
                              <span className="font-black text-white flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5 text-emerald-500" /> Hunt Diagnostics Detail</span>
                              <p>The AutoHunt cluster daemon completed automated validation testing checks. Binary data blocks anchored to smart contracts confirm correlation heuristics with active external C2 servers at 94% fidelity bounds. Action required to mitigate packet exfiltration issues.</p>
                            </div>

                            {/* Actions block */}
                            <div className="flex flex-wrap items-center gap-3 pt-2">
                              <button
                                onClick={() => handleCreateCampaign(f.id)}
                                className="px-3.5 py-2 text-[9.5px] rounded-lg bg-emerald-600 text-black font-black uppercase hover:bg-emerald-500 transition-colors"
                              >
                                CREATE FORMAL CAMPAIGN
                              </button>
                              <button
                                onClick={() => handleExportStix(f.id)}
                                className="px-3.5 py-2 text-[9.5px] rounded-lg bg-zinc-900 border border-emerald-900/10 text-emerald-500 hover:bg-emerald-500 hover:text-black transition-colors flex items-center gap-1.5 font-bold uppercase"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>EXPORT AS STIX 2.1</span>
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Footer Actions */}
                      <div className="flex justify-between items-center mt-4 pt-3.5 border-t border-emerald-900/5">
                        <button
                          onClick={() => setExpandedFinding(isExpanded ? null : f.id)}
                          className="text-[9px] font-black text-zinc-500 hover:text-white uppercase flex items-center gap-1"
                        >
                          {isExpanded ? (
                            <>
                              <span>Collapse Summary</span>
                              <ChevronUp className="w-3.5 h-3.5" />
                            </>
                          ) : (
                            <>
                              <span>View Complete Details</span>
                              <ChevronDown className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleDismissFinding(f.id)}
                          className="p-1.5 rounded bg-zinc-900 border border-red-950/20 text-red-500/60 hover:text-red-500 transition-colors"
                          title="Dismiss Hypothesis"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {findings.length === 0 && (
                  <div className="py-12 border border-zinc-900 rounded-2xl flex flex-col items-center justify-center text-center font-mono">
                    <CheckSquare className="w-8 h-8 text-emerald-500 animate-pulse mb-3" />
                    <p className="text-xs font-black text-white uppercase">Ledger Clear of Surfaced Threats</p>
                    <p className="text-[9px] text-zinc-500 uppercase mt-1">Morning briefing lists are empty. All diagnostic checks returned successful operational signals.</p>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* Tab 2: Hunt Library */}
          {activeTab === 'library' && (
            <Card title="Past Campaigns Ledger" subtitle="Historical record of autonomous threat hunting runs">
              <div className="overflow-x-auto w-full mt-4 custom-scrollbar">
                <table className="w-full border-collapse text-left font-mono">
                  <thead>
                    <tr className="border-b border-emerald-900/10 text-[9px] font-black text-zinc-500 uppercase">
                      <th className="pb-3 pl-2">Campaign Date</th>
                      <th className="pb-3">Threat Hypothesis Target</th>
                      <th className="pb-3">MITRE Technique</th>
                      <th className="pb-3 text-center">Findings</th>
                      <th className="pb-3 text-center">Status</th>
                      <th className="pb-3 text-center pr-2">Re-run</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-900/5 text-xs">
                    {MOCK_HUNT_LIBRARY.map((item) => (
                      <tr key={item.id} className="hover:bg-zinc-950/20 transition-all font-mono">
                        <td className="py-3.5 pl-2 text-zinc-500 font-bold">{item.date}</td>
                        <td className="py-3.5 font-bold text-white uppercase">{item.hypothesis}</td>
                        <td className="py-3.5 text-zinc-400 font-bold uppercase">{item.technique}</td>
                        <td className="py-3.5 text-center text-white font-black">{item.findings}</td>
                        <td className="py-3.5 text-center">
                          <span className="text-[8px] border border-emerald-500/20 bg-emerald-950/20 text-emerald-400 px-1.5 py-0.5 rounded font-black uppercase">
                            {item.status}
                          </span>
                        </td>
                        <td className="py-3.5 text-center pr-2">
                          <button
                            onClick={() => toast.success("Hunt queued. Results will compile in morning briefing.")}
                            className="p-1 rounded bg-zinc-900 border border-emerald-900/10 text-emerald-500 hover:bg-emerald-500 hover:text-black transition-colors"
                            title="Queue Hunt Run"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Tab 3: Configure settings */}
          {activeTab === 'configure' && (
            <div className="space-y-6 font-mono text-xs uppercase">
              
              <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                
                {/* Configuration parameters */}
                <Card title="AutoHunt Configuration" subtitle="Define execution triggers and communications">
                  <div className="space-y-6 mt-4">
                    
                    {/* AutoHunt toggle */}
                    <div className="flex items-center justify-between p-3.5 bg-black/40 border border-emerald-950/20 rounded-xl">
                      <div>
                        <span className="text-[9.5px] font-black text-white block uppercase">AutoHunt Active</span>
                        <span className="text-[7.5px] text-zinc-500 block uppercase font-bold mt-1">Trigger cron nightly at 03:00 UTC</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAutoHuntOn(!autoHuntOn)}
                        className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center
                          ${autoHuntOn ? 'bg-emerald-600 justify-end' : 'bg-zinc-800 justify-start'}`}
                      >
                        <div className="w-4 h-4 rounded-full bg-white shadow" />
                      </button>
                    </div>

                    {/* Time Input */}
                    <div className="space-y-2">
                      <label className="text-[8px] font-bold text-zinc-500 block">Scheduled Target Time</label>
                      <input
                        type="text"
                        value={runTime}
                        onChange={(e) => setRunTime(e.target.value)}
                        placeholder="03:00"
                        className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 outline-none focus:border-emerald-500 font-mono text-xs"
                      />
                    </div>

                    {/* Email notification */}
                    <div className="space-y-4 border-t border-emerald-900/5 pt-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[9.5px] font-black text-white block uppercase">Morning Briefing Dispatch</span>
                          <span className="text-[7.5px] text-zinc-500 block uppercase font-bold mt-0.5">Send alerts upon cron completion</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSendNotification(!sendNotification)}
                          className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center
                            ${sendNotification ? 'bg-emerald-600 justify-end' : 'bg-zinc-800 justify-start'}`}
                        >
                          <div className="w-4 h-4 rounded-full bg-white shadow" />
                        </button>
                      </div>

                      {sendNotification && (
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold text-zinc-500 block">Operator Terminal Email</label>
                          <input
                            type="email"
                            value={notifyEmail}
                            onChange={(e) => setNotifyEmail(e.target.value)}
                            placeholder="analyst@cyber.io"
                            className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 outline-none focus:border-emerald-500 font-mono text-xs"
                          />
                        </div>
                      )}
                    </div>

                    <Button type="submit" className="w-full py-4 mt-6">SAVE CRON SETTINGS</Button>
                  </div>
                </Card>

                {/* MITRE tactics check list */}
                <Card title="MITRE Tactic Coverages" subtitle="Select attack stages included in analysis sweeps">
                  <div className="space-y-3.5 mt-3 overflow-y-auto max-h-[360px] pr-1 custom-scrollbar">
                    {Object.keys(tactics).map((tacName) => (
                      <label 
                        key={tacName} 
                        className={`p-3.5 border rounded-xl flex items-center justify-between cursor-pointer transition-all uppercase text-[9.5px] font-bold
                          ${tactics[tacName] ? 'border-emerald-500/20 bg-emerald-950/5 text-emerald-400' : 'border-zinc-900 bg-black text-zinc-500'}`}
                      >
                        <span>{tacName}</span>
                        <input
                          type="checkbox"
                          checked={tactics[tacName]}
                          onChange={() => setTactics({
                            ...tactics,
                            [tacName]: !tactics[tacName]
                          })}
                          className="accent-emerald-500 rounded"
                        />
                      </label>
                    ))}
                  </div>
                </Card>

              </form>

              {/* Manual Run button card */}
              <Card title="Manual Campaign Triggers" subtitle="Run instantaneous ad-hoc threat hunt queries">
                <div className="flex flex-col md:flex-row gap-6 items-center mt-3">
                  <div className="flex-1 text-[9px] text-zinc-500 leading-normal uppercase">
                    <span className="font-black text-red-500 block mb-1">CRITICAL SYSTEM OVERRIDE WARNING</span>
                    Manual hunting sweeps utilize intensive neural cluster pipelines. Executing ad-hoc queries will increase resource usage spikes for approximately 20 minutes. Keep runs structured to emergency triage situations.
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowConfirmRun(true)}
                    disabled={triggering}
                    className="w-full md:w-auto px-6 py-4 rounded-xl border border-red-950 text-red-500 hover:bg-red-600 hover:text-white transition-colors font-black flex items-center justify-center gap-2"
                  >
                    {triggering ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>HUNT RUNNING...</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        <span>MANUALLY TRIGGER AUTOHUNT</span>
                      </>
                    )}
                  </button>
                </div>
              </Card>

            </div>
          )}

        </div>

      </div>

      {/* MANUAL HUNT CONFIRMATION MODAL */}
      <AnimatePresence>
        {showConfirmRun && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowConfirmRun(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md bg-zinc-950 border border-red-500/20 rounded-2xl p-6 space-y-6 shadow-2xl font-mono text-xs uppercase"
            >
              <div className="flex items-center gap-2.5 text-red-500 border-b border-red-950 pb-4">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 animate-pulse" />
                <h3 className="text-sm font-black uppercase tracking-wider">Confirm System Override</h3>
              </div>

              <p className="text-[10px] text-zinc-400 leading-relaxed">
                Confirm execution of manual threat hunting sweep. Cluster workloads will temporarily scale resource weights. Findings will compile dynamically within the Morning Briefing panel.
              </p>

              <div className="grid grid-cols-2 gap-3 mt-6">
                <button
                  onClick={() => setShowConfirmRun(false)}
                  className="py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white font-black"
                >
                  ABORT SEQUENCE
                </button>
                <button
                  onClick={handleTriggerManualHunt}
                  className="py-3 rounded-xl bg-red-600 text-white font-black hover:bg-red-500 transition-colors"
                >
                  INITIALIZE SWEEP
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AutoHunt;
