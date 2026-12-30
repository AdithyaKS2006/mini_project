import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, Plus, Check, Copy, Share2, Shield, AlertTriangle, ToggleLeft, ToggleRight, 
  Trash2, Search, Inbox, Sliders, RefreshCw, X, Circle
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

const NetworkPage = () => {
  const [selectedPeer, setSelectedPeer] = useState(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  
  // TLP filter
  const [tlpFilter, setTlpFilter] = useState('ALL');

  const [peers, setPeers] = useState([
    { id: 'p1', name: 'Partner-A', iocs: 847, tlp: 'GREEN', autoImport: true, blocked: false, lastSync: '2 min ago' },
    { id: 'p2', name: 'Partner-B', iocs: 234, tlp: 'AMBER', autoImport: false, blocked: false, lastSync: '1h ago' },
    { id: 'p3', name: 'Partner-C', iocs: 1203, tlp: 'WHITE', autoImport: true, blocked: false, lastSync: '30 min ago' },
    { id: 'p4', name: 'Partner-D', iocs: 89, tlp: 'GREEN', autoImport: false, blocked: true, lastSync: '3d ago' },
  ]);

  // 15 high-fidelity mock incoming indicators
  const [inbox, setInbox] = useState([
    { id: 'ib1', source: 'Partner-A', type: 'IP', value: '185.220.101.99', tlp: 'GREEN', receivedAt: '2 min ago', imported: false },
    { id: 'ib2', source: 'Partner-C', type: 'Domain', value: 'malicious-domain.cn', tlp: 'WHITE', receivedAt: '12 min ago', imported: false },
    { id: 'ib3', source: 'Partner-B', type: 'Hash', value: 'e3b0c442...a2f8', tlp: 'AMBER', receivedAt: '30 min ago', imported: false },
    { id: 'ib4', source: 'Partner-A', type: 'IP', value: '192.168.100.4', tlp: 'GREEN', receivedAt: '45 min ago', imported: false },
    { id: 'ib5', source: 'Partner-C', type: 'IP', value: '10.0.4.150', tlp: 'WHITE', receivedAt: '1h ago', imported: true },
    { id: 'ib6', source: 'Partner-B', type: 'Domain', value: 'phishing-ingress.ru', tlp: 'AMBER', receivedAt: '2h ago', imported: false },
    { id: 'ib7', source: 'Partner-A', type: 'Hash', value: '0b4f8c21...84bf', tlp: 'GREEN', receivedAt: '4h ago', imported: false },
    { id: 'ib8', source: 'Partner-C', type: 'IP', value: '185.220.101.42', tlp: 'WHITE', receivedAt: '5h ago', imported: false },
    { id: 'ib9', source: 'Partner-A', type: 'Domain', value: 'exfil-bucket.s3.aws', tlp: 'GREEN', receivedAt: '8h ago', imported: true },
    { id: 'ib10', source: 'Partner-B', type: 'IP', value: '172.16.89.5', tlp: 'AMBER', receivedAt: '12h ago', imported: false },
    { id: 'ib11', source: 'Partner-C', type: 'Hash', value: 'd3b073a5...76cd', tlp: 'WHITE', receivedAt: '1d ago', imported: false },
    { id: 'ib12', source: 'Partner-A', type: 'IP', value: '192.168.4.12', tlp: 'GREEN', receivedAt: '1d ago', imported: false },
    { id: 'ib13', source: 'Partner-B', type: 'Domain', value: 'command-botnet.biz', tlp: 'AMBER', receivedAt: '2d ago', imported: false },
    { id: 'ib14', source: 'Partner-C', type: 'IP', value: '10.0.0.98', tlp: 'WHITE', receivedAt: '3d ago', imported: true },
    { id: 'ib15', source: 'Partner-A', type: 'Hash', value: 'a3f8c21d...0001', tlp: 'GREEN', receivedAt: '3d ago', imported: false },
  ]);

  const getTlpColor = (tlp) => {
    switch (tlp) {
      case 'WHITE': return '#a1a1aa'; // zinc
      case 'GREEN': return '#10b981'; // emerald
      case 'AMBER': return '#f59e0b'; // amber/yellow
      case 'RED': return '#ef4444'; // red
      default: return '#71717a';
    }
  };

  const getTlpBadgeClass = (tlp) => {
    switch (tlp) {
      case 'WHITE': return 'text-zinc-400 bg-zinc-950/20 border-zinc-500/20';
      case 'GREEN': return 'text-emerald-400 bg-emerald-950/20 border-emerald-500/20';
      case 'AMBER': return 'text-amber-400 bg-amber-950/20 border-amber-500/20';
      case 'RED': return 'text-red-400 bg-red-950/20 border-red-500/20';
      default: return 'text-zinc-400 bg-zinc-900 border-zinc-800';
    }
  };

  const handleImport = (id, val) => {
    setInbox(prev => prev.map(item => item.id === id ? { ...item, imported: true } : item));
    toast.success(`Indicator "${val}" imported to global sandbox threats pool.`);
  };

  const handleSavePolicy = () => {
    if (selectedPeer) {
      setPeers(prev => prev.map(p => p.id === selectedPeer.id ? { ...selectedPeer } : p));
      toast.success(`Sharing policy updated for "${selectedPeer.name}".`);
    }
  };

  const handleGenerateJoinCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    setJoinCode(`CSB-${code}`);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(joinCode);
    toast.success("Join code copied to clipboard!");
  };

  // Inbox filtering
  const filteredInbox = inbox.filter(item => {
    const peerObj = peers.find(p => p.name === item.source);
    // filter out blocked peers
    if (peerObj && peerObj.blocked) return false;
    
    if (tlpFilter === 'ALL') return true;
    return item.tlp === tlpFilter;
  });

  const unreadCount = inbox.filter(i => !i.imported).length;

  return (
    <div className="space-y-8 pb-12 relative">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-white uppercase tracking-tighter">Sharing Network</h1>
        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Cross-organizational threat intelligence nodes</p>
      </div>

      {/* Main 3 Panels Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        
        {/* PANEL 1: Network Graph SVG Visualizer */}
        <Card title="Sharing Network Nodes" subtitle="Verifiable trust connections topology map">
          <div className="flex flex-col h-full justify-between mt-4">
            
            {/* SVG Visualizer */}
            <div className="border border-emerald-900/10 rounded-2xl bg-black/40 p-4 flex items-center justify-center min-h-[220px] relative overflow-hidden">
              
              <svg viewBox="0 0 200 200" className="w-full max-w-[190px] h-auto">
                {/* Connection lines */}
                {peers.map((p, idx) => {
                  let x = 100, y = 100;
                  if (idx === 0) { x = 100; y = 35; }
                  else if (idx === 1) { x = 165; y = 100; }
                  else if (idx === 2) { x = 100; y = 165; }
                  else if (idx === 3) { x = 35; y = 100; }

                  const strokeW = Math.max(1, Math.min(6, p.iocs / 250));
                  return (
                    <line 
                      key={p.id} 
                      x1={100} y1={100} x2={x} y2={y} 
                      stroke={p.blocked ? '#ef4444' : '#10b981'} 
                      strokeOpacity={selectedPeer?.id === p.id ? 0.8 : 0.25}
                      strokeWidth={strokeW}
                      strokeDasharray={p.blocked ? '3 3' : 'none'}
                    />
                  );
                })}

                {/* Center Node (Your Org) */}
                <circle cx={100} cy={100} r={18} fill="#090d14" stroke="#10b981" strokeWidth={2} className="shadow-[0_0_8px_#10b981]" />
                <text x={100} y={103} fill="#10b981" fontSize={6} fontWeight="black" fontFamily="monospace" textAnchor="middle" className="uppercase select-none">SOC</text>

                {/* Peer Nodes */}
                {peers.map((p, idx) => {
                  let x = 100, y = 100;
                  if (idx === 0) { x = 100; y = 35; }
                  else if (idx === 1) { x = 165; y = 100; }
                  else if (idx === 2) { x = 100; y = 165; }
                  else if (idx === 3) { x = 35; y = 100; }

                  const isSelected = selectedPeer?.id === p.id;
                  const nodeColor = getTlpColor(p.tlp);

                  return (
                    <g 
                      key={p.id} 
                      className="cursor-pointer group" 
                      onClick={() => setSelectedPeer(p)}
                    >
                      <circle 
                        cx={x} cy={y} r={12} 
                        fill="#090d14" 
                        stroke={p.blocked ? '#ef4444' : nodeColor} 
                        strokeWidth={isSelected ? 2.5 : 1}
                      />
                      {/* Inner dot */}
                      <circle cx={x} cy={y} r={4} fill={p.blocked ? '#ef4444' : nodeColor} className="group-hover:animate-ping" />
                      {/* Name Label */}
                      <text 
                        x={x} y={y + 20} 
                        fill={isSelected ? '#ffffff' : '#52525b'} 
                        fontSize={5} 
                        fontWeight="black" 
                        fontFamily="monospace" 
                        textAnchor="middle"
                        className="uppercase select-none"
                      >
                        {p.name}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="absolute bottom-2 left-2 text-[7px] font-mono uppercase text-zinc-500 font-black">
                * NODE STROKE WEIGHT PROPORTIONAL TO IOC VOLUMES
              </div>
            </div>

            {/* Invite button */}
            <Button onClick={() => setInviteOpen(true)} className="w-full py-3.5 mt-4 flex items-center justify-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>ESTABLISH PEER TRUST TRUST</span>
            </Button>
          </div>
        </Card>

        {/* PANEL 2: Sharing Inbox Incoming Threat Intelligence */}
        <Card 
          title="Incoming Intelligence" 
          subtitle="Realtime shared IoC feeds from peer networks"
          headerAction={
            <span className="text-[9px] bg-emerald-950/20 border border-emerald-500/20 text-emerald-500 px-2 py-0.5 rounded font-black font-mono">
              {unreadCount} NEW IOCS
            </span>
          }
        >
          <div className="flex flex-col h-full mt-4 font-mono text-xs uppercase">
            
            {/* TLP Pills Filters */}
            <div className="flex gap-1.5 overflow-x-auto pb-3 border-b border-emerald-900/5 custom-scrollbar mb-4">
              {['ALL', 'WHITE', 'GREEN', 'AMBER'].map(tlp => (
                <button
                  key={tlp}
                  onClick={() => setTlpFilter(tlp)}
                  className={`px-2.5 py-1 rounded text-[8px] font-black uppercase transition-all flex-shrink-0
                    ${tlpFilter === tlp 
                      ? 'bg-zinc-800 text-white border border-zinc-700 shadow' 
                      : 'bg-zinc-950/40 border border-emerald-900/10 text-zinc-500 hover:text-emerald-500'}`}
                >
                  {tlp}
                </button>
              ))}
            </div>

            {/* Scrollable list */}
            <div className="flex-1 overflow-y-auto max-h-[260px] space-y-3 pr-1 custom-scrollbar">
              {filteredInbox.map((item) => (
                <div 
                  key={item.id}
                  className="p-3 bg-zinc-950/80 border border-emerald-900/5 rounded-xl flex items-center justify-between gap-4 group"
                >
                  <div className="space-y-1 truncate">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[8px] font-black text-white">{item.source}</span>
                      <span className={`text-[7px] border px-1 py-0.2 rounded font-black uppercase ${getTlpBadgeClass(item.tlp)}`}>
                        {item.tlp}
                      </span>
                    </div>
                    <code className="text-emerald-400 font-bold block text-[10px] truncate max-w-[140px]" title={item.value}>
                      {item.value}
                    </code>
                    <span className="text-[7px] text-zinc-500 block font-bold">FEEDED: {item.receivedAt}</span>
                  </div>

                  <button
                    onClick={() => handleImport(item.id, item.value)}
                    disabled={item.imported}
                    className={`px-2.5 py-1.5 rounded-lg text-[8px] font-black uppercase transition-all flex-shrink-0
                      ${item.imported 
                        ? 'bg-zinc-900 border border-emerald-950 text-zinc-500 cursor-default' 
                        : 'bg-emerald-600 text-black hover:bg-emerald-500'}`}
                  >
                    {item.imported ? 'Imported ✓' : 'Import'}
                  </button>
                </div>
              ))}

              {filteredInbox.length === 0 && (
                <div className="py-12 text-center text-zinc-600 uppercase font-mono italic text-[10px]">
                  No sharing feeds match current TLP filters.
                </div>
              )}
            </div>

          </div>
        </Card>

        {/* PANEL 3: Peer Configuration Policy Locks */}
        <Card title="Peer Policies" subtitle="Access configurations for selected nodes">
          <div className="h-full mt-4 font-mono text-xs uppercase">
            
            {!selectedPeer ? (
              <div className="h-full min-h-[220px] border border-dashed border-zinc-900 rounded-2xl flex flex-col items-center justify-center text-center p-6">
                <Sliders className="w-8 h-8 text-zinc-700 animate-pulse mb-3" />
                <span className="text-[10px] font-black text-zinc-500 uppercase">Select a Sharing Node</span>
                <p className="text-[8px] text-zinc-600 uppercase mt-1 leading-normal max-w-[160px]">
                  CLICK ANY PEER NODE INSIDE NETWORK TOPOLOGY GRAPH TO ACCESS CONFIG CONTROLS.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                
                <div>
                  <h4 className="text-xs font-black text-white uppercase">{selectedPeer.name} Configuration</h4>
                  <div className="flex items-center gap-1.5 text-[8px] text-zinc-500 font-bold uppercase mt-1">
                    <div className={`w-1.5 h-1.5 rounded-full ${selectedPeer.blocked ? 'bg-red-500' : 'bg-emerald-500 animate-pulse'}`} />
                    <span>STATUS: {selectedPeer.blocked ? 'BLOCKED' : 'SYNCHRONIZED'}</span>
                  </div>
                </div>

                {/* 1. Sharing TLP selection */}
                <div className="space-y-2">
                  <label className="text-[8px] font-bold text-zinc-500 block">Outbound Sharing Policy Limit</label>
                  <select
                    value={selectedPeer.tlp}
                    onChange={(e) => setSelectedPeer({ ...selectedPeer, tlp: e.target.value })}
                    className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 outline-none focus:border-emerald-500 font-bold"
                  >
                    <option value="WHITE">TLP: WHITE (UNRESTRICTED)</option>
                    <option value="GREEN">TLP: GREEN (RESTRICTED SYSTEM)</option>
                    <option value="AMBER">TLP: AMBER (SECTOR EXPORT)</option>
                    <option value="RED">TLP: RED (HIGH CONFINEMENT)</option>
                  </select>
                </div>

                {/* 2. Auto-import toggle */}
                <div className="flex items-center justify-between p-3.5 bg-black/40 border border-emerald-950/20 rounded-xl">
                  <div>
                    <span className="text-[9.5px] font-black text-white block uppercase">Auto-Import Feed</span>
                    <span className="text-[7.5px] text-zinc-500 block uppercase font-bold mt-1">Automatically import qualifying IoCs</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPeer({ ...selectedPeer, autoImport: !selectedPeer.autoImport })}
                    className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center
                      ${selectedPeer.autoImport ? 'bg-emerald-600 justify-end' : 'bg-zinc-800 justify-start'}`}
                  >
                    <div className="w-4 h-4 rounded-full bg-white shadow" />
                  </button>
                </div>

                {/* 3. Block toggle */}
                <div className="flex items-center justify-between p-3.5 bg-black/40 border border-emerald-950/20 rounded-xl">
                  <div>
                    <span className="text-[9.5px] font-black text-red-500 block uppercase">Block Connection Node</span>
                    <span className="text-[7.5px] text-zinc-700 block uppercase font-bold mt-1">Sever all incoming data links</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPeer({ ...selectedPeer, blocked: !selectedPeer.blocked })}
                    className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center
                      ${selectedPeer.blocked ? 'bg-red-600 justify-end' : 'bg-zinc-800 justify-start'}`}
                  >
                    <div className="w-4 h-4 rounded-full bg-white shadow" />
                  </button>
                </div>

                <div className="border-t border-emerald-900/5 pt-4 space-y-1.5 text-[8px] text-zinc-500 font-bold uppercase leading-normal">
                  <div>Last Synced Feed: <span className="text-white font-bold">{selectedPeer.lastSync}</span></div>
                  <div>Total Shared Logs: <span className="text-white font-bold">{selectedPeer.iocs} IoCs</span></div>
                </div>

                <Button onClick={handleSavePolicy} className="w-full py-4 mt-6">SAVE NODE POLICIES</Button>

              </div>
            )}

          </div>
        </Card>

      </div>

      {/* ESTABLISH PEER TRUST INVITE MODAL */}
      <AnimatePresence>
        {inviteOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setInviteOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md bg-zinc-950 border border-emerald-500/20 rounded-2xl p-6 space-y-6 shadow-2xl font-mono text-xs uppercase"
            >
              <div className="flex justify-between items-center border-b border-emerald-900/10 pb-4">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-500" />
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">Establish Trust Handshake</h3>
                </div>
                <button onClick={() => setInviteOpen(false)} className="text-zinc-500 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <p className="text-[10px] text-zinc-400 leading-relaxed">
                  Generate an encrypted connection code to secure peer-to-peer threat intelligence exchanges. Share this code with authorized external network compliance daemons.
                </p>

                {!joinCode ? (
                  <button
                    type="button"
                    onClick={handleGenerateJoinCode}
                    className="w-full py-4 rounded-xl border border-emerald-500/20 text-emerald-500 bg-emerald-950/5 font-black hover:bg-emerald-500 hover:text-black transition-colors"
                  >
                    GENERATE HANDSHAKE CODE
                  </button>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <span className="text-[8px] font-bold text-zinc-500 block">Trust Code Token</span>
                      <div className="bg-black/60 border border-emerald-950 rounded-xl p-4 flex items-center justify-between gap-4">
                        <code className="text-emerald-400 font-bold text-[11px] select-all uppercase">
                          {joinCode}
                        </code>
                        <button
                          onClick={handleCopyCode}
                          className="p-2 rounded bg-zinc-900 border border-emerald-900/10 text-emerald-500 hover:bg-emerald-500 hover:text-black transition-colors"
                          title="Copy Code"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="p-3 bg-red-950/15 border border-red-500/20 rounded-xl text-red-400 text-[8.5px] leading-normal flex gap-2">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0 animate-pulse text-red-500" />
                      <span>WARNING: Code token remains valid for 24 hours. Limit sharing to authenticated personnel.</span>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NetworkPage;
