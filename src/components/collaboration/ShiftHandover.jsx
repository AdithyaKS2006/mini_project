import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Clock, User, CheckCircle2, AlertTriangle, MessageSquare, 
  ArrowRight, FileText, History, Fingerprint, Save, 
  ShieldAlert, Activity, ClipboardList, PenTool 
} from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { MOCK_INCIDENTS } from '../../constants';
import apiClient from '../../utils/apiClient';
import toast from 'react-hot-toast';

const ShiftHandover = ({ user }) => {
  const [step, setStep] = useState(1);
  const [signing, setSigning] = useState(false);
  const [signed, setSigned] = useState(false);
  const [usersList, setUsersList] = useState([]);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await apiClient('/api/v1/users/');
        if (res.ok) {
          const data = await res.json();
          const results = data.results || data;
          setUsersList(results.map(u => ({ id: u.id, name: u.username })));
        }
      } catch (e) {
      }
    };
    fetchUsers();
  }, []);
  
  const [handoverData, setHandoverData] = useState({
    outboundAnalyst: user?.name || 'Shift Lead',
    inboundAnalyst: '',
    status: 'Stable',
    summary: '',
    tasks: [
      { id: 1, text: 'Review P1 Incident INC-2024-001 evidence', done: false },
      { id: 2, text: 'Validate Reputation Ledger updates', done: false },
      { id: 3, text: 'Monitor C2 beaconing in Subnet 4', done: true },
    ]
  });

  const [pastHandovers] = useState([
    { id: 'HO-982', date: '2024-05-21', from: 'A. Patel', to: 'J. Smith', status: 'Stable' },
    { id: 'HO-981', date: '2024-05-21', from: 'M. Chen', to: 'A. Patel', status: 'Alert' },
  ]);

  const toggleTask = (id) => {
    setHandoverData(prev => ({
      ...prev,
      tasks: prev.tasks.map(t => t.id === id ? { ...t, done: !t.done } : t)
    }));
  };

  const handleSign = () => {
    setSigning(true);
    setTimeout(() => {
      setSigning(false);
      setSigned(true);
      toast.success("Shift Handover Authenticated & Archived");
    }, 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white italic tracking-tighter uppercase">Shift Handover</h1>
          <p className="text-xs text-emerald-900 font-bold uppercase tracking-widest mt-1">Operational Continuity & Protocol Transfer</p>
        </div>
        <div className="flex gap-2">
           <Badge variant="outline" className="bg-emerald-950/20 border-emerald-900/30 text-emerald-900 text-[10px] font-black uppercase py-1.5 px-4 h-9">
              STATION: ALPHA-6
           </Badge>
           <Badge variant="outline" className="bg-emerald-950/20 border-emerald-900/30 text-emerald-900 text-[10px] font-black uppercase py-1.5 px-4 h-9">
              TZ: UTC+5:30
           </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Handover Form */}
        <div className="lg:col-span-2 space-y-6">
           <Card className="bg-black border-emerald-900/10 overflow-hidden">
              <div className="flex border-b border-emerald-900/10">
                 {[1, 2, 3].map(s => (
                   <div key={s} className={`flex-1 p-4 flex items-center justify-center gap-2 transition-colors ${
                     s === step ? 'bg-emerald-500/10' : 'bg-transparent'
                   }`}>
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                        s <= step ? 'bg-emerald-500 text-black' : 'border border-emerald-900 text-emerald-900'
                      }`}>
                         {s}
                      </div>
                      <span className={`text-[9px] font-black uppercase tracking-widest hidden sm:block ${
                        s === step ? 'text-emerald-500' : 'text-emerald-900'
                      }`}>
                         {s === 1 ? 'Context' : s === 2 ? 'Tasks' : 'Sign-Off'}
                      </span>
                   </div>
                 ))}
              </div>

              <div className="p-6">
                 {step === 1 && (
                   <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                      <div className="grid grid-cols-2 gap-6">
                         <div className="space-y-2">
                            <label className="text-[10px] font-black text-emerald-900 uppercase">Incoming Analyst</label>
                            <select 
                              value={handoverData.inboundAnalyst}
                              onChange={e => setHandoverData({...handoverData, inboundAnalyst: e.target.value})}
                              className="w-full bg-black border border-emerald-900/30 rounded-xl p-3 text-xs text-emerald-500 outline-none focus:border-emerald-500 appearance-none font-black"
                            >
                               <option value="">SELECT RELIEF</option>
                               {usersList.map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
                            </select>
                         </div>
                         <div className="space-y-2">
                            <label className="text-[10px] font-black text-emerald-900 uppercase">Shift Status</label>
                            <div className="flex gap-2">
                               {['Stable', 'Alert', 'Critical'].map(s => (
                                 <button
                                   key={s}
                                   onClick={() => setHandoverData({...handoverData, status: s})}
                                   className={`flex-1 py-3 rounded-xl border text-[10px] font-black uppercase transition-all ${
                                     handoverData.status === s 
                                       ? 'bg-emerald-500/10 border-emerald-500 text-emerald-500' 
                                       : 'bg-black border-emerald-900/10 text-emerald-900 hover:border-emerald-700'
                                   }`}
                                 >
                                   {s}
                                 </button>
                               ))}
                            </div>
                         </div>
                      </div>

                      <div className="space-y-2">
                         <label className="text-[10px] font-black text-emerald-900 uppercase">Executive Summary</label>
                         <textarea 
                           className="w-full bg-black border border-emerald-900/30 rounded-xl p-4 text-xs text-emerald-500 outline-none focus:border-emerald-500 font-bold resize-none"
                           rows={4}
                           placeholder="Summarize key events and pending escalations..."
                           value={handoverData.summary}
                           onChange={e => setHandoverData({...handoverData, summary: e.target.value})}
                         />
                      </div>

                      <div className="pt-4 flex justify-end">
                         <Button onClick={() => setStep(2)} className="bg-emerald-600 hover:bg-emerald-500 text-black border-none font-black text-[10px] px-8 py-6 uppercase">
                            CONTINUE TO TASKS <ArrowRight className="w-4 h-4 ml-2" />
                         </Button>
                      </div>
                   </motion.div>
                 )}

                 {step === 2 && (
                   <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                      <div className="space-y-3">
                         <h3 className="text-xs font-black text-emerald-500 uppercase tracking-widest">Active Handoff Items</h3>
                         <div className="space-y-2">
                            {handoverData.tasks.map(task => (
                              <div 
                                key={task.id}
                                onClick={() => toggleTask(task.id)}
                                className={`flex items-center gap-3 p-4 rounded-xl border transition-all cursor-pointer ${
                                  task.done ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-black border-emerald-900/10 hover:border-emerald-700'
                                }`}
                              >
                                 <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                                   task.done ? 'bg-emerald-500 border-emerald-500' : 'border-emerald-900/30'
                                 }`}>
                                    {task.done && <CheckCircle2 className="w-3.5 h-3.5 text-black" />}
                                 </div>
                                 <p className={`text-[11px] font-black uppercase tracking-tight ${task.done ? 'text-zinc-500 line-through' : 'text-zinc-300'}`}>
                                    {task.text}
                                 </p>
                              </div>
                            ))}
                         </div>
                      </div>

                      <div className="flex justify-between items-center pt-6">
                         <Button onClick={() => setStep(1)} variant="outline" className="border-emerald-900/30 text-emerald-900 font-black text-[10px] uppercase">
                            BACK
                         </Button>
                         <Button onClick={() => setStep(3)} className="bg-emerald-600 hover:bg-emerald-500 text-black border-none font-black text-[10px] px-8 py-6 uppercase">
                            CONTINUE TO SIGN-OFF <ArrowRight className="w-4 h-4 ml-2" />
                         </Button>
                      </div>
                   </motion.div>
                 )}

                 {step === 3 && (
                   <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-8 flex flex-col items-center py-8">
                      <div className="text-center space-y-2">
                         <h3 className="text-xl font-black text-white italic tracking-tighter uppercase">PROTOCOL AUTHENTICATION</h3>
                         <p className="text-[10px] font-bold text-emerald-900 uppercase tracking-widest">Verify and digitally sign the shift transition</p>
                      </div>

                      <div className="w-64 h-64 rounded-3xl bg-black border-2 border-dashed border-emerald-900/30 flex flex-col items-center justify-center relative overflow-hidden group">
                         <AnimatePresence mode="wait">
                           {signing ? (
                             <motion.div key="signing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-4">
                                <Fingerprint className="w-16 h-16 text-emerald-500 animate-pulse" />
                                <div className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">PROCESSING BIOMETRICS...</div>
                             </motion.div>
                           ) : signed ? (
                             <motion.div key="signed" initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex flex-col items-center gap-4">
                                <CheckCircle2 className="w-16 h-16 text-emerald-500" />
                                <div className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">SIGNATURE VERIFIED</div>
                             </motion.div>
                           ) : (
                             <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-4">
                                <PenTool className="w-12 h-12 text-emerald-900 opacity-50 group-hover:scale-110 transition-transform" />
                                <Button onClick={handleSign} className="bg-emerald-950/20 border border-emerald-900/30 text-emerald-500 font-black text-[10px] uppercase">
                                   CLICK TO SIGN
                                </Button>
                             </motion.div>
                           )}
                         </AnimatePresence>
                         
                         {signing && (
                           <motion.div 
                             initial={{ y: '100%' }} animate={{ y: '-100%' }} 
                             transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                             className="absolute inset-x-0 h-0.5 bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,1)] z-10" 
                           />
                         )}
                      </div>

                      <div className="w-full grid grid-cols-2 gap-4">
                         <div className="p-4 rounded-2xl bg-zinc-950 border border-emerald-900/10">
                            <p className="text-[8px] font-black text-emerald-950 uppercase mb-1">Outgoing Lead</p>
                            <p className="text-xs font-black text-emerald-500 uppercase">{handoverData.outboundAnalyst}</p>
                         </div>
                         <div className="p-4 rounded-2xl bg-zinc-950 border border-emerald-900/10 text-right">
                            <p className="text-[8px] font-black text-emerald-950 uppercase mb-1">Incoming Relief</p>
                            <p className="text-xs font-black text-emerald-500 uppercase">{handoverData.inboundAnalyst || 'AWAITING SELECTION'}</p>
                         </div>
                      </div>

                      <div className="w-full flex justify-between items-center pt-6">
                         <Button onClick={() => setStep(2)} variant="outline" className="border-emerald-900/30 text-emerald-900 font-black text-[10px] uppercase invisible">
                            BACK
                         </Button>
                         <Button 
                           disabled={!signed}
                           onClick={() => window.location.reload()} // Just reset the view for demo
                           className={`bg-emerald-600 hover:bg-emerald-500 text-black border-none font-black text-[10px] px-8 py-6 uppercase ${!signed && 'opacity-50 cursor-not-allowed'}`}
                         >
                            COMPLETE HANDOVER <History className="w-4 h-4 ml-2" />
                         </Button>
                      </div>
                   </motion.div>
                 )}
              </div>
           </Card>
        </div>

        {/* Right: History & Briefing */}
        <div className="space-y-6">
           <Card className="bg-black border-emerald-900/10 p-5 space-y-4">
              <h3 className="text-xs font-black text-emerald-500 uppercase tracking-widest border-b border-emerald-900/5 pb-2">Shift Briefing</h3>
              <div className="space-y-4">
                 <div className="flex gap-4 p-3 rounded-xl bg-orange-500/5 border border-orange-500/20">
                    <AlertTriangle className="w-4 h-4 text-orange-500 flex-shrink-0" />
                    <div>
                       <p className="text-[10px] font-black text-orange-500 uppercase">Attention Required</p>
                       <p className="text-[9px] font-bold text-zinc-400 uppercase leading-snug">Incident INC-2024-001 is nearing SLA limit. Priority handoff required.</p>
                    </div>
                 </div>
                 <div className="flex gap-4 p-3 rounded-xl bg-blue-500/5 border border-blue-500/20">
                    <Info className="w-4 h-4 text-blue-500 flex-shrink-0" />
                    <div>
                       <p className="text-[10px] font-black text-blue-500 uppercase">System Maintenance</p>
                       <p className="text-[9px] font-bold text-zinc-400 uppercase leading-snug">Packet Analyzer node 04 rebooting at 23:00 UTC.</p>
                    </div>
                 </div>
              </div>
           </Card>

           <Card className="bg-black border-emerald-900/10 p-5 space-y-4 flex-1">
              <div className="flex items-center justify-between mb-2">
                 <h3 className="text-xs font-black text-emerald-950 uppercase tracking-widest">Handover History</h3>
                 <History className="w-3 h-3 text-emerald-950" />
              </div>
              <div className="space-y-3">
                 {pastHandovers.map(ho => (
                   <div key={ho.id} className="p-3 rounded-xl bg-zinc-950 border border-emerald-900/10 group hover:border-emerald-500/20 transition-all cursor-pointer">
                      <div className="flex justify-between items-center mb-2">
                         <span className="text-[8px] font-black text-emerald-900 uppercase">{ho.id}</span>
                         <Badge variant="outline" className={`text-[7px] font-black px-1.5 h-3.5 ${ho.status === 'Stable' ? 'text-emerald-500 border-emerald-900' : 'text-orange-500 border-orange-900'}`}>
                           {ho.status}
                         </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-black text-white uppercase tracking-tighter">
                         <span>{ho.from}</span>
                         <ArrowRight className="w-2.5 h-2.5 text-emerald-950" />
                         <span>{ho.to}</span>
                      </div>
                      <p className="text-[8px] font-black text-emerald-950 uppercase mt-1">{ho.date}</p>
                   </div>
                 ))}
                 <Button variant="outline" size="sm" className="w-full mt-2 border-emerald-900/10 text-emerald-950 font-black text-[9px] h-8">
                   VIEW ALL ARCHIVES
                 </Button>
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
};

const Info = ({ className, ...props }) => <InfoIcon className={className} {...props} />;
import { Info as InfoIcon } from 'lucide-react';

export default ShiftHandover;
