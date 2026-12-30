import React, { useState, useEffect } from 'react';
import { Search, Share2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from '../ui/Card';
import Modal from '../ui/Modal';
import { MOCK_BLOCKCHAIN_TXS } from '../../constants';
import toast from 'react-hot-toast';

const BlockchainExplorer = () => {
  const [txs, setTxs] = useState(MOCK_BLOCKCHAIN_TXS);
  const [search, setSearch] = useState('');
  const [selectedTx, setSelectedTx] = useState(null);

  useEffect(() => {
    const interval = setInterval(() => {
      const actions = ['validateThreat', 'anchorEvidence', 'updateReputation', 'grantRole'];
      const newTx = {
        id: Date.now().toString(),
        hash: `0x${Math.random().toString(16).slice(2, 10)}...${Math.random().toString(16).slice(2, 6)}`,
        fullHash: `0x${Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`,
        block: 18420000 + Math.floor(Math.random() * 1000),
        action: actions[Math.floor(Math.random() * actions.length)],
        from: `0x${Math.random().toString(16).slice(2, 10)}`,
        timestamp: new Date().toISOString(),
        status: 'Confirmed',
        gas: Math.floor(Math.random() * 80000) + 21000,
      };
      setTxs(prev => [newTx, ...prev.slice(0, 24)]);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const filteredTxs = txs.filter(tx => !search || tx.fullHash.toLowerCase().includes(search.toLowerCase()) || tx.action.toLowerCase().includes(search.toLowerCase()));

  const getActionColor = (action) => {
    switch (action) {
      case 'validateThreat': return 'bg-emerald-900/20 text-emerald-500 border-emerald-500/30';
      case 'anchorEvidence': return 'bg-blue-900/20 text-blue-500 border-blue-500/30';
      case 'updateReputation': return 'bg-orange-900/20 text-orange-500 border-orange-500/30';
      case 'grantRole': return 'bg-purple-900/20 text-purple-500 border-purple-500/30';
      default: return 'bg-zinc-900/40 text-zinc-500 border-zinc-500/30';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="flex flex-wrap gap-4 items-center justify-between bg-black/40 p-4 rounded-xl border border-emerald-900/20">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse" />
            <div className="absolute inset-0 bg-emerald-500 rounded-full animate-ping opacity-20" />
          </div>
          <span className="text-xs font-black text-emerald-500 uppercase tracking-widest">Connected to Polygon Testnet</span>
        </div>
        <div className="flex gap-6">
          {[
            { label: 'Total TXs', value: '1.2M' },
            { label: 'Verified IoCs', value: '847K' },
            { label: 'Contributors', value: '234' },
            { label: 'Gas', value: '23 gwei' }
          ].map(s => (
            <div key={s.label}>
              <p className="text-[8px] font-black text-zinc-600 uppercase tracking-tighter">{s.label}</p>
              <p className="text-xs font-bold text-white uppercase">{s.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="relative group max-w-xl">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-900 group-hover:text-emerald-500 transition-colors" />
        <input 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by TX hash or IoC hash..." 
          className="w-full bg-zinc-950 border border-emerald-900/20 rounded-xl py-4 pl-12 pr-4 text-xs font-bold text-emerald-500 focus:outline-none focus:border-emerald-500/50 transition-all uppercase tracking-widest"
        />
      </div>

      <Card title="Live Chain Transactions" subtitle="Real-time consensus feed">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-separate border-spacing-y-2 px-1">
            <thead>
              <tr className="text-[9px] font-black text-zinc-700 uppercase tracking-widest">
                <th className="px-4 py-2">TX Hash</th>
                <th className="px-4 py-2">Block</th>
                <th className="px-4 py-2">Action</th>
                <th className="px-4 py-2">From</th>
                <th className="px-4 py-2">Time</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence mode="popLayout">
                {filteredTxs.map((tx) => (
                  <motion.tr 
                    layout
                    key={tx.id}
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    onClick={() => setSelectedTx(tx)}
                    className="bg-emerald-950/10 hover:bg-emerald-950/20 border border-emerald-900/10 transition-all cursor-pointer group"
                  >
                    <td className="px-4 py-3 text-[10px] font-mono text-emerald-400 font-bold" title={tx.fullHash}>{tx.hash}</td>
                    <td className="px-4 py-3 text-[10px] font-bold text-zinc-400">#{tx.block}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-black border uppercase tracking-tighter ${getActionColor(tx.action)}`}>
                        {tx.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[10px] font-mono text-zinc-500 uppercase">{tx.from}</td>
                    <td className="px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-tighter">
                      {Math.max(1, Math.floor((Date.now() - new Date(tx.timestamp)) / 1000))}s ago
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${tx.status === 'Confirmed' ? 'bg-emerald-500' : 'bg-orange-500 animate-pulse'}`} />
                        <span className={`text-[9px] font-black uppercase ${tx.status === 'Confirmed' ? 'text-emerald-500' : 'text-orange-500'}`}>{tx.status}</span>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </Card>

      <Modal isOpen={!!selectedTx} onClose={() => setSelectedTx(null)} title="Transaction Details">
        {selectedTx && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label: 'Full Hash', value: selectedTx.fullHash, mono: true, copy: true },
                { label: 'Block Number', value: `#${selectedTx.block}` },
                { label: 'Timestamp', value: new Date(selectedTx.timestamp).toLocaleString() },
                { label: 'Sender (From)', value: selectedTx.from, mono: true },
                { label: 'Recipient (To)', value: 'ThreatRegistry.sol', mono: true },
                { label: 'Gas Used', value: selectedTx.gas.toLocaleString() },
                { label: 'Function', value: selectedTx.action, mono: true },
                { label: 'Status', value: selectedTx.status }
              ].map(f => (
                <div key={f.label} className="p-3 bg-black border border-emerald-900/10 rounded-lg">
                  <p className="text-[8px] font-black text-zinc-700 uppercase mb-1 tracking-widest">{f.label}</p>
                  <div className="flex items-center justify-between gap-2">
                    <p className={`text-xs font-bold ${f.mono ? 'font-mono text-emerald-500' : 'text-white'} break-all`}>{f.value}</p>
                    {f.copy && <button onClick={() => { navigator.clipboard.writeText(f.value); toast.success('Hash copied'); }} className="text-zinc-600 hover:text-white"><Share2 className="w-3 h-3"/></button>}
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Decoded Event Logs</p>
              <div className="p-4 bg-zinc-900 border border-emerald-900/20 rounded-xl font-mono text-[10px] text-zinc-400 leading-relaxed overflow-x-auto">
                <pre>{JSON.stringify({
                  event: "ThreatValidated",
                  threatHash: `0x${selectedTx.fullHash.slice(2, 10)}...`,
                  validator: `0x${selectedTx.from.slice(2, 6)}...`,
                  validationCount: 3,
                  timestamp: selectedTx.timestamp
                }, null, 2)}</pre>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default BlockchainExplorer;
