import React, { useState, useEffect } from 'react';
import { ChevronDown, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from '../ui/Card';
import Button from '../ui/Button';
import { ROLES, MOCK_INCIDENTS } from '../../constants';
import toast from 'react-hot-toast';

const SmartContracts = ({ user }) => {
  const [events, setEvents] = useState([
    { id: 'ev-1', type: 'ThreatValidated', data: 'hash: 0xa3f8c21d...', time: '2m ago' },
    { id: 'ev-2', type: 'ReputationUpdated', data: 'node: 0x4f8c...c7a', time: '5m ago' },
    { id: 'ev-3', type: 'AccessGranted', data: 'role: VALIDATOR_ROLE', time: '12m ago' },
    { id: 'ev-4', type: 'ThreatValidated', data: 'hash: 0x7b2e1a9c...', time: '15m ago' },
    { id: 'ev-5', type: 'ReputationUpdated', data: 'node: 0x8d2a...f4b', time: '18m ago' },
  ]);
  const [pending, setPending] = useState([
    { id: 'p1', value: '185.220.101.45', severity: 'CRITICAL', validated: 2, threshold: 3 },
    { id: 'p2', value: 'c2-server.ru', severity: 'CRITICAL', validated: 1, threshold: 3 },
    { id: 'p3', value: 'a3f8c21d9e4b7a6f2c1d8e5b9f3c7a2d', severity: 'HIGH', validated: 2, threshold: 3 },
    { id: 'p4', value: 'malware-dist.cn', severity: 'HIGH', validated: 0, threshold: 3 },
    { id: 'p5', value: '45.33.32.156', severity: 'MEDIUM', validated: 1, threshold: 3 },
    { id: 'p6', value: '198.199.123.45', severity: 'MEDIUM', validated: 2, threshold: 3 },
    { id: 'p7', value: 'https://phish.xyz/payload.exe', severity: 'LOW', validated: 0, threshold: 3 },
  ]);
  const [hash, setHash] = useState('');
  const [validating, setValidating] = useState(false);
  const [expandedAbi, setExpandedAbi] = useState('validateThreat');

  useEffect(() => {
    const interval = setInterval(() => {
      const types = ['ThreatValidated', 'ReputationUpdated', 'AccessGranted'];
      const newEvent = {
        id: Date.now().toString(),
        type: types[Math.floor(Math.random() * types.length)],
        data: `hash: 0x${Math.random().toString(16).slice(2, 10)}`,
        time: 'just now',
      };
      setEvents(prev => [newEvent, ...prev.slice(0, 9)]);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  const handleManualValidate = () => {
    if (!hash) return;
    setValidating(true);
    setTimeout(() => {
      setValidating(false);
      toast.success("Validated. TX: 0x4f8c...c7a");
      setHash('');
      const newEvent = {
        id: Date.now().toString(),
        type: 'ThreatValidated',
        data: `hash: ${hash.slice(0, 10)}...`,
        time: 'just now',
      };
      setEvents(prev => [newEvent, ...prev.slice(0, 9)]);
    }, 3000);
  };

  const handleProcessValidation = (id) => {
    setPending(prev => prev.map(p => {
      if (p.id === id) {
        const nextVal = p.validated + 1;
        if (nextVal >= p.threshold) toast.success(`Consensus achieved for ${p.value.slice(0,12)}`);
        return { ...p, validated: Math.min(p.threshold, nextVal) };
      }
      return p;
    }).sort((a, b) => (b.validated >= b.threshold ? -1 : 1)));
  };

  const abiMethods = [
    { name: 'validateThreat(bytes32 _hash)', params: '_hash: bytes32 — SHA-256 hash of the IoC', returns: 'void' },
    { name: 'anchorEvidence(bytes32 _hash, string _meta)', params: '_hash: bytes32, _meta: string IPFS CID', returns: 'void' },
    { name: 'updateReputation(address _node, int8 _delta)', params: '_node: address, _delta: int8 (+1 or -1)', returns: 'void' },
    { name: 'grantRole(bytes32 _role, address _acc)', params: '_role: ANALYZER_ROLE or VALIDATOR_ROLE', returns: 'void' },
    { name: 'revokeRole(bytes32 _role, address _acc)', params: '_role: bytes32, _acc: address', returns: 'void' },
    { name: 'getThreats(uint256 _limit)', params: '_limit: uint256 — max results', returns: 'ThreatRecord[]' }
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 animate-in slide-in-from-bottom-6 duration-700">
      <div className="space-y-6">
        <Card title="ThreatRegistry.sol" subtitle="Polygon Deployment: 0x1234...abcd">
          <div className="space-y-2">
            {abiMethods.map(m => (
              <div key={m.name} className="border border-emerald-900/10 rounded-lg overflow-hidden transition-all">
                <button 
                  onClick={() => setExpandedAbi(expandedAbi === m.name ? null : m.name)}
                  className={`w-full text-left px-4 py-3 text-[10px] font-mono flex items-center justify-between hover:bg-emerald-500/5 transition-colors ${expandedAbi === m.name ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-400'}`}
                >
                  {m.name}
                  <ChevronDown className={`w-3 h-3 transition-transform ${expandedAbi === m.name ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {expandedAbi === m.name && (
                    <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden bg-black/40">
                      <div className="p-4 space-y-3">
                        <div>
                          <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-1">Parameters</p>
                          <code className="text-[10px] text-emerald-600 font-mono">{m.params}</code>
                        </div>
                        <div>
                          <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-1">Returns</p>
                          <code className="text-[10px] text-zinc-400 font-mono">{m.returns}</code>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Validate IoC" subtitle="Direct contract interaction">
          <div className="space-y-4">
            <div className="relative group">
              <input 
                value={hash}
                onChange={(e) => setHash(e.target.value)}
                placeholder="0xa3f8c21d9e4b7a6f..." 
                className="w-full bg-black border border-emerald-900/20 rounded-lg py-3 px-4 text-xs font-mono text-emerald-500 placeholder:text-zinc-800 outline-none focus:border-emerald-500/50 transition-all"
              />
            </div>
            <Button 
              onClick={handleManualValidate}
              loading={validating}
              className="w-full"
            >Validate Threat Hash</Button>
          </div>
        </Card>
      </div>

      <div className="xl:col-span-1">
        <Card title="Awaiting Consensus" subtitle="Network validation queue">
          <div className="space-y-3">
            {pending.map(p => (
              <div key={p.id} className={`p-4 rounded-xl border transition-all ${p.validated >= p.threshold ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-black border-emerald-900/10'}`}>
                <div className="flex justify-between items-start mb-3">
                  <div className="max-w-[140px]">
                    <p className={`text-[10px] font-black truncate uppercase tracking-tighter ${p.validated >= p.threshold ? 'text-emerald-400' : 'text-white'}`}>{p.value}</p>
                    <span className="text-[8px] font-black text-zinc-600 uppercase">{p.severity}</span>
                  </div>
                  {p.validated >= p.threshold ? (
                    <span className="bg-emerald-500 text-black px-1.5 py-0.5 rounded text-[8px] font-black uppercase">Verified</span>
                  ) : (
                    <Button size="sm" onClick={() => handleProcessValidation(p.id)} variant="outline" className="h-6">Validate</Button>
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[8px] font-black text-zinc-600 uppercase tracking-widest">
                    <span>Consensus</span>
                    <span>{p.validated}/{p.threshold}</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${(p.validated / p.threshold) * 100}%` }}
                      className={`h-full ${p.validated >= p.threshold ? 'bg-emerald-500' : 'bg-emerald-600'}`}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="space-y-6">
        <Card title="Live Event Stream" subtitle="On-chain state updates">
          <div className="max-h-80 overflow-y-auto custom-scrollbar space-y-2 pr-1">
            <AnimatePresence mode="popLayout">
              {events.map(e => (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  key={e.id} 
                  className="p-3 bg-black border border-emerald-900/10 rounded-lg flex items-start gap-3 group hover:border-emerald-500/20"
                >
                  <div className={`w-1 h-8 rounded-full ${e.type === 'ThreatValidated' ? 'bg-emerald-500' : e.type === 'ReputationUpdated' ? 'bg-blue-500' : 'bg-purple-500'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-1">
                      <span className={`text-[9px] font-black uppercase tracking-widest ${e.type === 'ThreatValidated' ? 'text-emerald-500' : e.type === 'ReputationUpdated' ? 'text-blue-500' : 'text-purple-500'}`}>
                        {e.type}
                      </span>
                      <span className="text-[8px] font-black text-zinc-700">{e.time}</span>
                    </div>
                    <p className="text-[10px] font-mono text-zinc-500 truncate">{e.data}</p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </Card>

        {user?.role === ROLES.ADMIN && (
          <Card title="Access Control" subtitle="Role-based management">
            <div className="space-y-4">
              <table className="w-full text-left">
                <thead className="text-[8px] font-black text-zinc-700 uppercase tracking-widest border-b border-emerald-900/10">
                  <tr>
                    <th className="pb-3">Address</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-900/5">
                  {[
                    { addr: '0x1234...abcd', role: 'VALIDATOR_ROLE' },
                    { addr: '0x5678...efgh', role: 'ANALYZER_ROLE' },
                    { addr: '0x9abc...def0', role: 'VALIDATOR_ROLE' }
                  ].map((r, i) => (
                    <tr key={i} className="group">
                      <td className="py-3 text-[10px] font-mono text-zinc-400 group-hover:text-white transition-colors">{r.addr}</td>
                      <td className="py-3 text-[8px] font-black text-emerald-500 uppercase">{r.role}</td>
                      <td className="py-3 text-right">
                        <button onClick={() => toast.error('Role revocation pending TX...')} className="text-red-500/50 hover:text-red-500 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Button variant="ghost" className="w-full text-[10px] py-1 border border-emerald-900/20">Grant New Access</Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default SmartContracts;
