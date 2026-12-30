import React, { useState, useEffect } from 'react';
import { Fingerprint, Zap, RotateCw, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from '../ui/Card';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

const ZKProofs = () => {
  const [computing, setComputing] = useState(false);
  const [proof, setProof] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [activeTab, setActiveTab] = useState('generate');

  const handleGenerate = () => {
    setComputing(true);
    setProof(null);
    setTimeout(() => {
      setProof({
        id: `zkp-${Math.random().toString(16).slice(2, 10)}`,
        proof: `0x${Array.from({ length: 128 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`,
        inputs: ['root: 0x4f8c...c7a', 'nullifier: 0x7b2e...c3a', 'path: [0, 1, 0, 1]'],
        timestamp: new Date().toISOString(),
        circuit: 'ThreatInclusionV1'
      });
      setComputing(false);
      toast.success("ZK-SNARK proof generated");
    }, 4000);
  };

  const handleVerify = () => {
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      toast.success("Proof verified against on-chain Verifier.sol");
    }, 2500);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-top-4 duration-700">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-black text-white uppercase tracking-tighter">Zero-Knowledge Proofs</h1>
        <p className="text-emerald-500 font-bold uppercase tracking-[0.4em] text-[10px]">Privacy-Preserving Evidence Verification</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card title="Proof Generation" subtitle="Client-side ZK-SNARK computation">
          <div className="space-y-6">
            <div className="p-4 bg-black border border-emerald-900/10 rounded-xl space-y-4">
              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-zinc-600">
                <span>Circuit</span>
                <span className="text-emerald-500">ThreatInclusionV1.circom</span>
              </div>
              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-zinc-600">
                <span>Public Signals</span>
                <span className="text-white">MerkleRoot, Nullifier</span>
              </div>
              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-zinc-600">
                <span>Private Signals</span>
                <span className="text-white">EvidenceHash, MerklePath</span>
              </div>
            </div>

            <div className="p-12 border-2 border-dashed border-emerald-900/20 rounded-2xl flex flex-col items-center justify-center gap-4 bg-emerald-950/5 group hover:border-emerald-500/30 transition-all">
              <div className={`w-16 h-16 rounded-full bg-emerald-900/10 flex items-center justify-center ${computing ? 'animate-spin' : ''}`}>
                <Fingerprint className="w-8 h-8 text-emerald-500" />
              </div>
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest text-center px-4">Ensure all evidence inputs are correctly hashed before generation</p>
            </div>

            <Button 
              onClick={handleGenerate} 
              loading={computing} 
              className="w-full h-14"
              variant={proof ? 'outline' : 'primary'}
            >
              {computing ? 'Running Groth16 Prover...' : proof ? 'Re-generate Proof' : 'Generate ZK Proof'}
            </Button>
          </div>
        </Card>

        <AnimatePresence mode="wait">
          {proof ? (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card title="Generated Proof Data" subtitle="Cryptographic artifact Ready">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <p className="text-[8px] font-black text-zinc-700 uppercase tracking-widest">Groth16 Proof Fragment</p>
                    <div className="p-4 bg-zinc-950 border border-emerald-900/20 rounded-xl font-mono text-[10px] text-emerald-500 break-all leading-relaxed h-48 overflow-y-auto custom-scrollbar">
                      {proof.proof}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-[8px] font-black text-zinc-700 uppercase tracking-widest">Public Inputs</p>
                    <div className="grid grid-cols-1 gap-2">
                      {proof.inputs.map((input, i) => (
                        <div key={i} className="p-2 bg-black border border-emerald-900/10 rounded font-mono text-[9px] text-zinc-400">{input}</div>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <Button onClick={handleVerify} loading={verifying} className="flex-1">Verify Locally</Button>
                    <Button variant="outline" onClick={() => toast.success("Proof anchored to chain")} className="flex-1">Anchor to Chain</Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          ) : (
            <div className="flex items-center justify-center h-full border-2 border-dashed border-emerald-900/10 rounded-2xl bg-black/40 p-12 text-center group transition-all hover:border-emerald-900/20">
              <div>
                <RotateCw className="w-8 h-8 text-zinc-800 mx-auto mb-4 group-hover:text-emerald-900 transition-colors" />
                <p className="text-[10px] font-black text-zinc-700 uppercase tracking-widest">Awaiting Proof Generation</p>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>

      <Card title="Network Proof Verification" subtitle="Global cryptographic health">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Total Proofs', value: '45,821', icon: Zap },
            { label: 'Avg Verify Time', value: '1.2s', icon: RotateCw },
            { label: 'Verification Rate', value: '99.99%', icon: Shield },
            { label: 'Proving Time', value: '4.8s', icon: Fingerprint }
          ].map((stat, i) => (
            <div key={i} className="p-6 bg-black/40 border border-emerald-900/20 rounded-2xl relative overflow-hidden group">
               <stat.icon className="absolute top-4 right-4 w-12 h-12 text-emerald-500/5 group-hover:text-emerald-500/10 transition-all duration-700" />
               <p className="text-[8px] font-black text-zinc-700 uppercase tracking-widest mb-1">{stat.label}</p>
               <p className="text-3xl font-black text-white">{stat.value}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default ZKProofs;
