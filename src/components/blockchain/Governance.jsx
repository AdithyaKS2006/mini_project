import React, { useState } from 'react';
import { Users, MessageSquare, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import toast from 'react-hot-toast';

const Governance = () => {
  const [proposals, setProposals] = useState([
    { id: 'GP-1', title: 'Increase Validator Rewards by 15%', status: 'Active', votesFor: 45200, votesAgainst: 1200, ends: '2d 4h', author: '0x1234...abcd', desc: 'Adjusting incentives for higher network participation.' },
    { id: 'GP-2', title: 'Add ZK-STARK Support to EvidenceVault', status: 'Passed', votesFor: 89000, votesAgainst: 4500, ends: 'Ended', author: '0x5678...efgh' },
    { id: 'GP-3', title: 'Blacklist Malicious Actor 0xdead...beef', status: 'Active', votesFor: 12000, votesAgainst: 15000, ends: '1d 12h', author: '0x9abc...def0' },
  ]);
  const [showNew, setShowNew] = useState(false);
  const [newProp, setNewProp] = useState({ title: '', desc: '' });

  const handleVote = (id, side) => {
    setProposals(prev => prev.map(p => {
      if (p.id === id) {
        toast.success(`Vote cast for ${side === 'for' ? 'Yes' : 'No'}`);
        return { ...p, [side === 'for' ? 'votesFor' : 'votesAgainst']: p[side === 'for' ? 'votesFor' : 'votesAgainst'] + 1000 };
      }
      return p;
    }));
  };

  const submitProposal = () => {
    const p = {
      id: `GP-${proposals.length + 1}`,
      title: newProp.title,
      status: 'Active',
      votesFor: 0,
      votesAgainst: 0,
      ends: '7d 0h',
      author: '0xCurrentUser',
      desc: newProp.desc
    };
    setProposals([p, ...proposals]);
    setShowNew(false);
    setNewProp({ title: '', desc: '' });
    toast.success("Proposal submitted to DAO");
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black text-white uppercase tracking-tighter">DAO Governance</h1>
          <p className="text-emerald-500 font-bold uppercase tracking-[0.4em] text-[10px] mt-1">Decentralized Protocol Management</p>
        </div>
        <Button onClick={() => setShowNew(true)} className="gap-2">
          <Plus className="w-4 h-4" /> Create Proposal
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {proposals.map(p => (
          <Card key={p.id} title={p.title} subtitle={`Proposed by ${p.author} • Ends in ${p.ends}`}>
            <div className="space-y-6">
              <p className="text-xs text-zinc-400 leading-relaxed font-bold uppercase tracking-wide">{p.desc || 'No detailed description provided for this protocol improvement proposal.'}</p>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-zinc-600">
                    <span>Voting Progress</span>
                    <span className="text-white">{((p.votesFor / (p.votesFor + p.votesAgainst || 1)) * 100).toFixed(1)}% Approval</span>
                  </div>
                  <div className="h-4 w-full bg-zinc-950 rounded-full overflow-hidden flex p-1">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${(p.votesFor / (p.votesFor + p.votesAgainst || 1)) * 100}%` }} className="h-full bg-emerald-500 rounded-full" />
                  </div>
                  <div className="flex justify-between text-[8px] font-black uppercase tracking-tighter text-zinc-700">
                    <span>FOR: {p.votesFor.toLocaleString()}</span>
                    <span>AGAINST: {p.votesAgainst.toLocaleString()}</span>
                  </div>
                </div>

                {p.status === 'Active' && (
                  <div className="flex gap-4">
                    <button onClick={() => handleVote(p.id, 'for')} className="flex-1 py-3 px-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-500 text-xs font-black uppercase hover:bg-emerald-500 hover:text-black transition-all">Vote Yes</button>
                    <button onClick={() => handleVote(p.id, 'against')} className="flex-1 py-3 px-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 text-xs font-black uppercase hover:bg-red-500 hover:text-black transition-all">Vote No</button>
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal isOpen={showNew} onClose={() => setShowNew(false)} title="Create DAO Proposal">
        <div className="space-y-6">
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Proposal Title</label>
            <input 
              value={newProp.title}
              onChange={(e) => setNewProp({...newProp, title: e.target.value})}
              placeholder="e.g., Update Threat Scoring Algorithm" 
              className="w-full bg-black border border-emerald-900/20 rounded-lg py-3 px-4 text-xs font-bold text-white outline-none focus:border-emerald-500/50"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Detailed Description</label>
            <textarea 
              value={newProp.desc}
              onChange={(e) => setNewProp({...newProp, desc: e.target.value})}
              placeholder="Explain the rationale behind this change..."
              className="w-full bg-black border border-emerald-900/20 rounded-lg py-3 px-4 text-xs font-bold text-zinc-400 outline-none focus:border-emerald-500/50 min-h-[120px]"
            />
          </div>
          <div className="p-4 bg-emerald-950/10 border border-emerald-500/20 rounded-xl flex gap-4">
             <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
               <Users className="w-5 h-5 text-emerald-500" />
             </div>
             <div>
               <p className="text-[10px] font-black text-emerald-500 uppercase">Governance Requirement</p>
               <p className="text-[9px] text-zinc-500 uppercase tracking-widest leading-relaxed">Minimum 10,000 $CYBER staked to submit proposals. Approval threshold: 66% Consensus.</p>
             </div>
          </div>
          <Button onClick={submitProposal} disabled={!newProp.title} className="w-full">Initialize Voting Period</Button>
        </div>
      </Modal>
    </div>
  );
};

export default Governance;
