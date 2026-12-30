import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileSearch, Search, Plus, X, Globe, ShieldAlert, 
  Terminal, Save, Download, Database, Filter, 
  ArrowRight, Activity, Trash2, HelpCircle 
} from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { MITRE_TECHNIQUES, MOCK_IOCS_FULL } from '../../constants';
import toast from 'react-hot-toast';

const HuntWorkbench = () => {
  const [hypothesis, setHypothesis] = useState('');
  const [selectedTechnique, setSelectedTechnique] = useState(null);
  const [techniqueSearch, setTechniqueSearch] = useState('');
  const [showTechDropdown, setShowTechDropdown] = useState(false);
  
  const [filters, setFilters] = useState([
    { id: 'f1', field: 'severity', operator: 'equals', value: 'CRITICAL', logic: 'AND' },
    { id: 'f2', field: 'type', operator: 'equals', value: 'IP', logic: 'AND' },
  ]);

  const [journalEntries, setJournalEntries] = useState([]);
  const [currentJournal, setCurrentJournal] = useState('');
  
  const [evidence, setEvidence] = useState([
    { id: 'ev-1', value: '185.220.101.45', type: 'IP', severity: 'CRITICAL' },
  ]);

  const addFilter = () => {
    setFilters([...filters, { id: `f-${Date.now()}`, field: 'severity', operator: 'equals', value: '', logic: 'AND' }]);
  };

  const removeFilter = (id) => {
    setFilters(filters.filter(f => f.id !== id));
  };

  const updateFilter = (id, key, val) => {
    setFilters(filters.map(f => f.id === id ? { ...f, [key]: val } : f));
  };

  const saveJournalEntry = () => {
    if (!currentJournal.trim()) return;
    setJournalEntries([{ 
      text: currentJournal, 
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
    }, ...journalEntries]);
    setCurrentJournal('');
    toast.success("Journal commitment successful");
  };

  const filteredTechniques = MITRE_TECHNIQUES.filter(t => 
    t.name.toLowerCase().includes(techniqueSearch.toLowerCase()) || 
    t.id.toLowerCase().includes(techniqueSearch.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white italic tracking-tighter uppercase">Threat Hunt Workbench</h1>
          <p className="text-xs text-emerald-900 font-bold uppercase tracking-widest mt-1">Reactive Hypothesis Generation & Evidence Aggregation</p>
        </div>
        <Button variant="primary" className="bg-emerald-600 hover:bg-emerald-500 text-black border-none text-[10px] font-black uppercase">
          <Download className="w-3 h-3 mr-2" /> GENERATE HUNT REPORT
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* TOP-LEFT: Hypothesis */}
        <Card className="bg-black border-emerald-900/10 p-6 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-emerald-500 uppercase tracking-widest">Hunt Hypothesis</h3>
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
          </div>
          
          <textarea 
            value={hypothesis}
            onChange={e => setHypothesis(e.target.value)}
            className="w-full bg-zinc-950 border border-emerald-900/10 rounded-xl p-4 text-xs text-emerald-500 outline-none focus:border-emerald-500/30 transition-all resize-none font-bold placeholder:text-emerald-950" 
            rows={5}
            placeholder="State your threat hunting hypothesis. (e.g., 'We suspect an APT is targeting our backup servers using PowerShell exfiltration...')"
          />

          <div className="space-y-3 relative">
            <label className="text-[10px] font-black text-emerald-900 uppercase tracking-widest">MITRE ATT&CK Technique</label>
            {!selectedTechnique ? (
              <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-900" />
                <input 
                  value={techniqueSearch}
                  onChange={e => { setTechniqueSearch(e.target.value); setShowTechDropdown(true); }}
                  onFocus={() => setShowTechDropdown(true)}
                  className="w-full bg-black border border-emerald-900/20 rounded-xl py-3 pl-10 pr-4 text-[10px] text-emerald-500 outline-none focus:border-emerald-500 transition-all uppercase font-black"
                  placeholder="SEARCH TECHNIQUES (e.g., T1059)"
                />
                <AnimatePresence>
                  {showTechDropdown && techniqueSearch && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                      className="absolute z-50 left-0 right-0 top-full mt-2 bg-zinc-950 border border-emerald-900/30 rounded-xl overflow-hidden shadow-2xl max-h-60 overflow-y-auto custom-scrollbar"
                    >
                      {filteredTechniques.map(t => (
                        <button 
                          key={t.id}
                          onClick={() => { setSelectedTechnique(t); setTechniqueSearch(''); setShowTechDropdown(false); }}
                          className="w-full text-left px-4 py-3 hover:bg-emerald-500/10 transition-colors flex items-center justify-between group"
                        >
                          <div className="space-y-0.5">
                            <p className="text-[10px] font-black text-emerald-500 group-hover:text-white transition-colors">{t.id} · {t.name}</p>
                            <p className="text-[8px] font-bold text-emerald-900 uppercase">Tactic: {t.tactic}</p>
                          </div>
                          <ChevronRight className="w-3 h-3 text-emerald-900 group-hover:text-emerald-500 transition-all" />
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-950/10 border border-emerald-500/20 animate-in zoom-in-95">
                <Badge className="bg-emerald-500 text-black text-[8px] font-black">{selectedTechnique.id}</Badge>
                <div className="flex-1">
                  <p className="text-[10px] font-black text-emerald-500 uppercase">{selectedTechnique.name}</p>
                  <p className="text-[8px] font-bold text-emerald-900 uppercase">Tactic: {selectedTechnique.tactic}</p>
                </div>
                <button onClick={() => setSelectedTechnique(null)} className="p-1.5 text-emerald-900 hover:text-red-500 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </Card>

        {/* TOP-RIGHT: Query Builder */}
        <Card className="bg-black border-emerald-900/10 p-6 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-emerald-500 uppercase tracking-widest">Query Builder</h3>
            <Terminal className="w-4 h-4 text-emerald-900" />
          </div>

          <div className="space-y-4 flex-1">
            {filters.map((f, idx) => (
              <React.Fragment key={f.id}>
                {idx > 0 && (
                   <div className="flex justify-center -my-2 relative z-10">
                      <button 
                        onClick={() => updateFilter(f.id, 'logic', f.logic === 'AND' ? 'OR' : 'AND')}
                        className="px-2 py-0.5 rounded bg-zinc-900 border border-emerald-900/20 text-[8px] font-black text-emerald-500 uppercase tracking-widest hover:border-emerald-500 transition-all"
                      >
                        {f.logic}
                      </button>
                   </div>
                )}
                <div className="flex gap-2 items-center group">
                  <select 
                    value={f.field} 
                    onChange={e => updateFilter(f.id, 'field', e.target.value)}
                    className="flex-shrink-0 bg-transparent border border-emerald-900/20 rounded-lg px-2 py-2 text-[10px] font-black text-emerald-900 outline-none focus:border-emerald-500/50"
                  >
                    <option value="severity">SEVERITY</option>
                    <option value="type">TYPE</option>
                    <option value="source">SOURCE</option>
                    <option value="timestamp">TIME</option>
                    <option value="value">VALUE</option>
                  </select>
                  <select 
                    value={f.operator}
                    onChange={e => updateFilter(f.id, 'operator', e.target.value)}
                    className="flex-shrink-0 bg-transparent border border-emerald-900/20 rounded-lg px-2 py-2 text-[10px] font-black text-emerald-900 outline-none focus:border-emerald-500/50"
                  >
                    <option value="equals">EQUALS</option>
                    <option value="contains">CONTAINS</option>
                    <option value="not_equals">NOT EQUALS</option>
                    <option value="greater_than">G.T.</option>
                  </select>
                  <input 
                    value={f.value}
                    onChange={e => updateFilter(f.id, 'value', e.target.value)}
                    className="flex-1 bg-black border border-emerald-900/30 rounded-lg px-4 py-2 text-[10px] text-emerald-500 outline-none focus:border-emerald-500 uppercase font-black"
                  />
                  <button onClick={() => removeFilter(f.id)} className="p-2 text-emerald-950 hover:text-red-500 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </React.Fragment>
            ))}
            <button 
              onClick={addFilter}
              className="w-full py-2 border-2 border-dashed border-emerald-900/5 rounded-xl text-[10px] font-black text-emerald-950 uppercase tracking-widest hover:border-emerald-500/20 hover:text-emerald-900 transition-all"
            >
              + ADD FILTER PARAMETER
            </button>
          </div>

          <div className="pt-4 border-t border-emerald-900/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="w-3 h-3 text-emerald-900" />
              <span className="text-[9px] font-black text-emerald-900 uppercase tracking-widest">Query matches 12 indicators in telemetry</span>
            </div>
            <Button variant="outline" size="sm" className="h-9 border-emerald-900/30 text-emerald-500 font-black text-[10px]">
               PREVIEW RESULTS
            </Button>
          </div>
        </Card>

        {/* BOTTOM-LEFT: Hunt Journal */}
        <Card className="bg-black border-emerald-900/10 p-6 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-emerald-500 uppercase tracking-widest">Hunt Journal</h3>
            <Button onClick={saveJournalEntry} variant="outline" size="sm" className="h-8 border-emerald-900/30 text-emerald-900 font-black text-[9px]">
               SAVE ENTRY
            </Button>
          </div>

          <textarea 
            value={currentJournal}
            onChange={e => setCurrentJournal(e.target.value)}
            className="w-full bg-zinc-950 border border-emerald-900/10 rounded-xl p-4 text-xs text-emerald-500 outline-none focus:border-emerald-500/30 transition-all resize-none font-bold placeholder:text-emerald-950" 
            rows={4}
            placeholder="Log findings, anomalies, and observations here..."
          />

          <div className="flex-1 overflow-y-auto max-h-40 custom-scrollbar space-y-3">
            {journalEntries.map((j, i) => (
              <div key={i} className="flex gap-4 p-3 rounded-xl bg-emerald-950/5 border border-emerald-900/10">
                <span className="text-[9px] font-black text-emerald-950 whitespace-nowrap">{j.time}</span>
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tight leading-relaxed">{j.text}</p>
              </div>
            ))}
            {journalEntries.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-20">
                <Activity className="w-8 h-8 text-emerald-900 mb-2" />
                <p className="text-[10px] font-black text-emerald-900 uppercase">No journal commitments found</p>
              </div>
            )}
          </div>
        </Card>

        {/* BOTTOM-RIGHT: Evidence */}
        <Card className="bg-black border-emerald-900/10 p-6 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h1 className="text-xs font-black text-emerald-500 uppercase tracking-widest">Evidence Collected</h1>
            <Badge className="bg-emerald-950 text-emerald-500 text-[8px] font-black">{evidence.length} ITEMS</Badge>
          </div>

          <div className="flex-1 flex flex-col gap-4">
             <div className="border-2 border-dashed border-emerald-900/10 rounded-2xl flex flex-col items-center justify-center p-8 bg-emerald-950/5 group hover:border-emerald-500/20 transition-all cursor-pointer">
                <ShieldAlert className="w-8 h-8 text-emerald-950 mb-3 group-hover:text-emerald-500 transition-colors" />
                <p className="text-[10px] font-black text-emerald-950 uppercase tracking-widest group-hover:text-emerald-900 transition-colors">Drag Indicators from Feed here</p>
             </div>

             <div className="space-y-2 overflow-y-auto max-h-48 custom-scrollbar">
               {evidence.map(ev => (
                 <div key={ev.id} className="flex items-center gap-3 p-3 rounded-xl bg-black border border-emerald-900/10 group hover:border-emerald-500/30 transition-all">
                    <Badge variant="outline" className="bg-emerald-950/20 border-emerald-900/20 text-emerald-500 text-[8px] font-black">{ev.type}</Badge>
                    <span className="flex-1 text-[10px] font-black text-zinc-400 uppercase tracking-tighter truncate">{ev.value}</span>
                    <Badge className="bg-red-950 text-red-500 text-[8px] font-black">{ev.severity}</Badge>
                    <button onClick={() => setEvidence(prev => prev.filter(e => e.id !== ev.id))} className="text-emerald-950 hover:text-red-500 transition-colors">
                      <X className="w-3.5 h-3.5" />
                    </button>
                 </div>
               ))}
             </div>
          </div>
        </Card>
      </div>

      <div className="flex justify-center pt-6 pb-12">
        <div className="flex items-center gap-3 text-emerald-950">
           <HelpCircle className="w-4 h-4" />
           <p className="text-[10px] font-black uppercase tracking-[0.3em]">Neural Hunt Protocol v4.2 — Contextual Analysis Active</p>
        </div>
      </div>
    </div>
  );
};

export default HuntWorkbench;
