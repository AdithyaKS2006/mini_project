import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Briefcase, Search, Filter, ChevronRight, X, FileDown, 
  History, CheckCircle2, Circle, Clock, User, ArrowRight,
  ShieldAlert, Zap, Fish, Share2, Info
} from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import apiClient from '../../utils/apiClient';
import toast from 'react-hot-toast';

const CATEGORIES = ['All', 'Ransomware', 'DDoS', 'Phishing', 'Supply Chain', 'Insider Threat', 'Exploit'];

const categoryIcons = {
  'Ransomware': '🔐',
  'DDoS': '🌊',
  'Phishing': '🎣',
  'Supply Chain': '📦',
  'Insider Threat': '👤',
  'Exploit': '💥',
  'C2': '📡',
  'Exfiltration': '📤'
};

const PlaybooksPage = () => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedPlaybook, setSelectedPlaybook] = useState(null);
  const [completedSteps, setCompletedSteps] = useState({});

  const [playbooks, setPlaybooks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPlaybooks = async () => {
      try {
        const res = await apiClient('/api/v1/incidents/playbooks/');
        if (res.ok) {
          const data = await res.json();
          const results = data.results || data;
          setPlaybooks(results);
        }
      } catch (e) {
      } finally {
        setLoading(false);
      }
    };
    fetchPlaybooks();
  }, []);

  const filteredPlaybooks = playbooks.filter(pb => {
    const matchesSearch = pb.title.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = activeCategory === 'All' || pb.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const getProgress = (pbId) => {
    const total = playbooks.find(pb => pb.id === pbId)?.steps_count || 0;
    if (total === 0) return 0;
    const completed = completedSteps[pbId] ? Object.keys(completedSteps[pbId]).length : 0;
    return (completed / total) * 100;
  };

  const toggleStep = (pbId, stepIdx) => {
    setCompletedSteps(prev => {
      const pbSteps = prev[pbId] || {};
      if (pbSteps[stepIdx]) {
        const { [stepIdx]: removed, ...rest } = pbSteps;
        return { ...prev, [pbId]: rest };
      }
      return { ...prev, [pbId]: { ...pbSteps, [stepIdx]: true } };
    });
  };

  const handleDeploy = async (playbook) => {
    try {
      const toastId = toast.loading(`Deploying playbook: ${playbook.title}...`);
      const res = await apiClient(`/api/v1/incidents/playbooks/${playbook.id}/execute/`, { method: 'POST' });
      if (res.ok) {
        toast.success(`Playbook executed successfully!`, { id: toastId });
      } else {
        toast.error(`Failed to execute playbook.`, { id: toastId });
      }
    } catch (err) {
      toast.error('Execution error occurred');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white italic tracking-tighter uppercase">Response Playbooks</h1>
          <p className="text-xs text-emerald-900 font-bold uppercase tracking-widest mt-1">Standardized Tactical Procedures & Automation</p>
        </div>
        <div className="flex gap-2">
           <Button variant="outline" className="border-emerald-900/30 text-emerald-900 text-[10px] font-black uppercase">
             <Share2 className="w-3 h-3 mr-2" /> Share Library
           </Button>
           <Button variant="primary" className="bg-emerald-600 hover:bg-emerald-500 text-black border-none text-[10px] font-black uppercase">
             <Plus className="w-3 h-3 mr-2" /> NEW PLAYBOOK
           </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        <div className="md:col-span-1 relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-900 group-focus-within:text-emerald-500 transition-colors" />
          <input 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-black border border-emerald-900/30 rounded-xl py-3 pl-10 pr-4 text-xs text-emerald-500 outline-none focus:border-emerald-500 transition-all"
            placeholder="Search tactical library..."
          />
        </div>
        <div className="md:col-span-3 flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all whitespace-nowrap ${
                activeCategory === cat 
                  ? 'bg-emerald-500/10 border-emerald-500 text-emerald-500' 
                  : 'bg-black border-emerald-900/20 text-emerald-900 hover:border-emerald-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredPlaybooks.map(pb => (
          <motion.div 
            key={pb.id} 
            layout 
            className="group cursor-pointer"
            onClick={() => setSelectedPlaybook(pb)}
          >
            <Card className="h-full bg-black border-emerald-900/10 group-hover:border-emerald-500/30 transition-all duration-300 relative overflow-hidden p-5 flex flex-col">
              <div className="flex justify-between items-start mb-4">
                <span className="text-2xl">{categoryIcons[pb.category] || '🗒️'}</span>
                <Badge variant="outline" className="text-[8px] bg-emerald-950/20 border-emerald-900/30 text-emerald-900 uppercase font-black">
                  {pb.category}
                </Badge>
              </div>

              <h3 className="text-sm font-black text-white uppercase tracking-tight mb-2 group-hover:text-emerald-500 transition-colors line-clamp-1">
                {pb.title}
              </h3>

              <div className="flex items-center gap-4 text-[9px] font-bold text-emerald-900 uppercase mb-6">
                <span className="flex items-center gap-1"><Layers className="w-3 h-3" /> {pb.steps_count} Steps</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {pb.updated_at ? new Date(pb.updated_at).toLocaleDateString() : 'Unknown'}</span>
              </div>

              <div className="mt-auto space-y-2">
                <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-widest text-emerald-900">
                  <span>Tactical Progress</span>
                  <span className="text-emerald-500">{Math.round(getProgress(pb.id))}%</span>
                </div>
                <div className="h-1 w-full bg-emerald-950/50 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${getProgress(pb.id)}%` }}
                    className="h-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" 
                  />
                </div>
              </div>

              <div 
                className="absolute inset-x-0 bottom-0 p-4 translate-y-full group-hover:translate-y-0 bg-gradient-to-t from-emerald-500 to-emerald-400 transition-transform duration-300 flex items-center justify-center cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeploy(pb);
                }}
              >
                 <span className="text-[10px] font-black text-black">DEPLOY PLAYBOOK</span>
                 <Zap className="w-4 h-4 text-black ml-2" />
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Detail Slide-over */}
      <AnimatePresence>
        {selectedPlaybook && (
          <div className="fixed inset-0 z-[1100] flex justify-end">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedPlaybook(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-lg bg-zinc-950 border-l border-emerald-500/30 flex flex-col h-full shadow-[0_0_50px_rgba(0,0,0,0.5)]"
            >
              <div className="p-6 border-b border-emerald-900/10 bg-black">
                <div className="flex justify-between items-start mb-4">
                  <Badge className="bg-emerald-500/10 border-emerald-500/20 text-emerald-500 text-[10px] font-black uppercase">
                    {selectedPlaybook.category}
                  </Badge>
                  <button onClick={() => setSelectedPlaybook(null)} className="p-2 text-zinc-500 hover:text-white transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter mb-6">{selectedPlaybook.title}</h2>
                
                <div className="flex items-center gap-4 mb-6">
                  <div className="flex-1 space-y-2">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-emerald-900">
                      <span>Execution Status</span>
                      <span className="text-emerald-500">{Math.round(getProgress(selectedPlaybook.id))}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-emerald-950 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{ width: `${getProgress(selectedPlaybook.id)}%` }} />
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="h-10 border-emerald-500/30 text-emerald-500 font-black text-[10px]">
                    <FileDown className="w-4 h-4 mr-2" /> EXPORT PDF
                  </Button>
                </div>

                <div className="flex gap-4">
                  {['Steps', 'Version History'].map(tab => (
                    <button
                      key={tab}
                      onClick={() => setSelectedPlaybook({...selectedPlaybook, currentTab: tab})}
                      className={`text-[10px] font-black uppercase tracking-widest pb-2 border-b-2 transition-all ${
                        (selectedPlaybook.currentTab || 'Steps') === tab ? 'border-emerald-500 text-emerald-500' : 'border-transparent text-emerald-900'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                {(selectedPlaybook.currentTab || 'Steps') === 'Steps' ? (
                  <div className="space-y-4">
                    {(selectedPlaybook.steps_list?.length > 0 ? selectedPlaybook.steps_list : Array(6).fill({ title: 'Placeholder tactical step', desc: 'Awaiting detailed procedural injection...', initials: 'SA' })).map((step, idx) => {
                      const isDone = completedSteps[selectedPlaybook.id]?.[idx];
                      return (
                        <div 
                          key={idx}
                          onClick={() => toggleStep(selectedPlaybook.id, idx)}
                          className={`flex gap-4 p-4 rounded-2xl border transition-all cursor-pointer group ${
                            isDone ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-black/40 border-emerald-900/10 hover:border-emerald-900/30'
                          }`}
                        >
                          <div className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                            isDone ? 'bg-emerald-500 border-emerald-500' : 'border-emerald-900/30'
                          }`}>
                            {isDone ? <CheckCircle2 className="w-3 h-3 text-black" /> : <div className="w-1.5 h-1.5 rounded-full bg-emerald-950" />}
                          </div>
                          <div className="flex-1 space-y-1">
                            <h4 className={`text-xs font-black uppercase tracking-tight transition-all ${isDone ? 'text-emerald-500 line-through' : 'text-zinc-100'}`}>
                              {idx + 1}. {step.title}
                            </h4>
                            <p className="text-[10px] font-bold text-zinc-500 uppercase leading-relaxed">{step.desc}</p>
                            <div className="flex items-center gap-2 pt-2">
                               <div className="px-1.5 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-[8px] font-black text-zinc-500 uppercase">
                                 {step.initials || 'SA'}
                               </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {[
                      { version: 'v1.2', date: '2024-05-10', author: 'M. Chen', change: 'Added containment step' },
                      { version: 'v1.1', date: '2024-04-22', author: 'A. Patel', change: 'Updated notification contacts' },
                      { version: 'v1.0', date: '2024-03-15', author: 'J. Smith', change: 'Initial version' }
                    ].map((v, i) => (
                      <Card key={i} className="p-4 bg-black border-emerald-900/10">
                        <div className="flex justify-between items-start mb-3">
                           <Badge variant="outline" className="text-[9px] font-black border-emerald-900/20 text-emerald-900">{v.version}</Badge>
                           <span className="text-[9px] font-black text-emerald-950">{v.date}</span>
                        </div>
                        <p className="text-[10px] font-bold text-zinc-300 uppercase mb-3">{v.change}</p>
                        <div className="flex justify-between items-center pt-3 border-t border-emerald-900/5">
                           <div className="flex items-center gap-2">
                              <div className="w-5 h-5 rounded-full bg-emerald-950 border border-emerald-900/30 flex items-center justify-center text-[8px] font-black text-emerald-500">
                                {v.author.split(' ').map(n=>n[0]).join('')}
                              </div>
                              <span className="text-[9px] font-black text-emerald-900">{v.author}</span>
                           </div>
                           <button className="text-[10px] font-black text-emerald-600 hover:text-emerald-400 uppercase tracking-widest transition-colors">Restore</button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="p-6 border-t border-emerald-900/10 bg-black flex gap-3">
                <Button onClick={() => handleDeploy(selectedPlaybook)} className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-black border-none font-black text-[10px]">
                  <Zap className="w-4 h-4 mr-2" /> EXECUTE PLAYBOOK
                </Button>
                <Button variant="outline" className="flex-1 border-emerald-900/30 text-emerald-900 font-black text-[10px]">SAVE DRAFT</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Plus = ({ className, ...props }) => <PlusIcon className={className} {...props} />;
import { Plus as PlusIcon, Layers } from 'lucide-react';

export default PlaybooksPage;
