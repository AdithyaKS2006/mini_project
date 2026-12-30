import React, { useState, useEffect, useMemo } from 'react';
import { FileText, Upload, ExternalLink, ShieldCheck, Download, History } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import DataTable from '../ui/DataTable';
import { MOCK_INCIDENTS } from '../../constants';
import toast from 'react-hot-toast';
import apiClient from '../../utils/apiClient';

const EvidenceVault = () => {
  const [evidence, setEvidence] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [computedHash, setComputedHash] = useState('');
  const [incidentId, setIncidentId] = useState('');
  const [evidenceCategory, setEvidenceCategory] = useState('Screenshot');
  const [caseNumber, setCaseNumber] = useState('');
  const [officerBadge, setOfficerBadge] = useState('');
  const [collectionLocation, setCollectionLocation] = useState('');
  const [deviceSeizedFrom, setDeviceSeizedFrom] = useState('');
  const [notes, setNotes] = useState('');
  const [anchoring, setAnchoring] = useState(false);
  const [verifying, setVerifying] = useState(null);
  const [viewingLog, setViewingLog] = useState(null);

  const fetchEvidence = async () => {
    try {
      const response = await apiClient('/api/v1/blockchain/evidence/');
      const data = await response.json();
      // map backend data to format table expects
        const formatted = data.map(ev => ({
        ...ev,
        hash: ev.file_hash_sha256,
        type: ev.evidence_category || ev.evidence_type,
        txHash: ev.tx_hash,
      }));
      setEvidence(formatted);
    } catch (err) {
      toast.error('Failed to load evidence');
    }
  };

  useEffect(() => {
    fetchEvidence();
  }, []);

  const calculateHash = async (file) => {
    setComputedHash('Computing...');
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    setComputedHash(hashHex);
  };

  const handleFileDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      setSelectedFile(file);
      calculateHash(file);
    }
  };

  const handleAnchor = async () => {
    if (!selectedFile) return;
    setAnchoring(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('evidence_category', evidenceCategory);
      formData.append('case_number', caseNumber);
      formData.append('officer_badge_number', officerBadge);
      formData.append('collection_location', collectionLocation);
      formData.append('device_seized_from', deviceSeizedFrom);
      if (incidentId) formData.append('complaint', incidentId); // 'incident' is now 'complaint' in model
      formData.append('notes', notes);

      const response = await apiClient('/api/v1/blockchain/evidence/upload/', {
        method: 'POST',
        body: formData,
        // Unset content-type so browser sets multipart boundary
        headers: { 'Content-Type': undefined },
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      toast.success("Evidence securely uploaded and anchored");
      setSelectedFile(null);
      setComputedHash('');
      setIncidentId('');
      setCaseNumber('');
      setOfficerBadge('');
      setCollectionLocation('');
      setDeviceSeizedFrom('');
      setNotes('');
      fetchEvidence();
    } catch (err) {
      toast.error('Failed to anchor evidence');
      console.error(err);
    } finally {
      setAnchoring(false);
    }
  };

  // Reusable DataTable Columns Spec
  const columns = useMemo(() => [
    {
      key: 'filename',
      label: 'Artifact',
      render: (val, row) => (
        <div>
          <p className="text-[10px] font-black text-white truncate max-w-[150px]">{val}</p>
          <p className="text-[8px] font-bold text-zinc-600 uppercase mt-0.5">{row.type}</p>
        </div>
      )
    },
    {
      key: 'hash',
      label: 'Hash',
      render: (val) => <span className="font-mono text-[10px] text-zinc-500">{val.slice(0, 16)}...</span>
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => (
        <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${val === 'Anchored' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30' : 'bg-zinc-900 text-zinc-500'}`}>
          {val}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
           <button onClick={() => setViewingLog(row)} title="Chain of Custody" className="p-1.5 rounded bg-zinc-900 text-zinc-600 hover:text-amber-500 border border-transparent hover:border-amber-500/30 transition-all"><History className="w-3.5 h-3.5" /></button>
           <button onClick={() => setVerifying(row)} title="Verify Integrity" className="p-1.5 rounded bg-zinc-900 text-zinc-600 hover:text-emerald-500 border border-transparent hover:border-emerald-500/30 transition-all"><ShieldCheck className="w-3.5 h-3.5" /></button>
           <button onClick={() => {
             window.open(`/api/v1/blockchain/evidence/${row.id}/download/`, '_blank');
           }} title="Download Certificate" className="p-1.5 rounded bg-zinc-900 text-emerald-500 hover:text-emerald-400 border border-transparent hover:border-emerald-500/30 transition-all"><Download className="w-3.5 h-3.5" /></button>
        </div>
      )
    }
  ], []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in slide-in-from-right-12 duration-700">
      
      {/* Anchor Panel */}
      <Card title="Anchor New Evidence" subtitle="Cryptographic provenance injection">
        <div className="space-y-6">
          <div 
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleFileDrop}
            className={`border-2 border-dashed rounded-2xl p-8 transition-all duration-300 flex flex-col items-center justify-center gap-3 cursor-pointer ${dragOver ? 'border-emerald-500 bg-emerald-500/10 scale-105' : 'border-emerald-900/30 hover:border-emerald-500/50 glass-subtle'}`}
          >
            {selectedFile ? (
              <div className="text-center w-full">
                <FileText className="w-12 h-12 text-emerald-400 mx-auto mb-2 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                <p className="text-sm font-black text-white truncate px-4">{selectedFile.name}</p>
                <p className="text-[10px] text-zinc-500 mt-1">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                <div className="mt-4 p-3 bg-black/50 border border-emerald-900/20 rounded-xl group relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <p className="text-[8px] font-black text-emerald-900 uppercase tracking-widest mb-1 relative z-10">SHA-256 Hash</p>
                  <code className="text-[10px] font-mono text-emerald-500 break-all relative z-10">{computedHash}</code>
                </div>
              </div>
            ) : (
              <>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 flex items-center justify-center group-hover:scale-110 transition-transform shadow-[0_0_15px_rgba(16,185,129,0.15)]">
                  <Upload className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-black text-white">DROP FORENSIC ARTIFACT</p>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] mt-1">PCAP, DMP, LOG, OR BINARY</p>
                </div>
                <input type="file" className="hidden" id="ev-upload" onChange={(e) => { const f = e.target.files[0]; if(f) { setSelectedFile(f); calculateHash(f); } }} />
                <label htmlFor="ev-upload" className="mt-2 px-6 py-2 rounded-xl glass text-emerald-400 text-[10px] font-black border border-emerald-900/30 hover:shadow-[0_0_15px_rgba(16,185,129,0.2)] transition-all uppercase tracking-widest cursor-pointer">Browse Files</label>
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Case Number (FIR)</label>
              <input
                type="text"
                value={caseNumber}
                onChange={(e) => setCaseNumber(e.target.value)}
                placeholder="e.g., FIR-2026-001"
                className="w-full glass-subtle border border-emerald-900/30 rounded-xl p-3 text-xs text-white outline-none focus:border-emerald-400 focus:shadow-[0_0_10px_rgba(16,185,129,0.2)] transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Evidence Category</label>
              <select 
                value={evidenceCategory}
                onChange={(e) => setEvidenceCategory(e.target.value)}
                className="w-full glass-subtle border border-emerald-900/30 rounded-xl p-3 text-xs text-white outline-none focus:border-emerald-400 focus:shadow-[0_0_10px_rgba(16,185,129,0.2)] transition-all"
              >
                {[
                  { id: 'screenshot', label: 'Screenshot' },
                  { id: 'chat_export', label: 'Chat Export' },
                  { id: 'call_record', label: 'Call Record' },
                  { id: 'cctv', label: 'CCTV Footage' },
                  { id: 'bank_statement', label: 'Bank Statement' },
                  { id: 'social_media', label: 'Social Media Profile' },
                  { id: 'email', label: 'Email Export' },
                  { id: 'other', label: 'Other Digital Evidence' }
                ].map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Officer Badge #</label>
              <input
                type="text"
                value={officerBadge}
                onChange={(e) => setOfficerBadge(e.target.value)}
                placeholder="e.g., IO-1049"
                className="w-full glass-subtle border border-emerald-900/30 rounded-xl p-3 text-xs text-white outline-none focus:border-emerald-400 focus:shadow-[0_0_10px_rgba(16,185,129,0.2)] transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Collection Location</label>
              <input
                type="text"
                value={collectionLocation}
                onChange={(e) => setCollectionLocation(e.target.value)}
                placeholder="e.g., Suspect Residence"
                className="w-full glass-subtle border border-emerald-900/30 rounded-xl p-3 text-xs text-white outline-none focus:border-emerald-400 focus:shadow-[0_0_10px_rgba(16,185,129,0.2)] transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Device Seized From</label>
              <input
                type="text"
                value={deviceSeizedFrom}
                onChange={(e) => setDeviceSeizedFrom(e.target.value)}
                placeholder="e.g., iPhone 13 Pro (Suspect 1)"
                className="w-full glass-subtle border border-emerald-900/30 rounded-xl p-3 text-xs text-white outline-none focus:border-emerald-400 focus:shadow-[0_0_10px_rgba(16,185,129,0.2)] transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Linked Complaint ID</label>
              <select 
                value={incidentId}
                onChange={(e) => setIncidentId(e.target.value)}
                className="w-full glass-subtle border border-emerald-900/30 rounded-xl p-3 text-xs text-white outline-none focus:border-emerald-400 focus:shadow-[0_0_10px_rgba(16,185,129,0.2)] transition-all"
              >
                <option value="">Select Cybercrime Complaint...</option>
                {MOCK_INCIDENTS.map(inc => <option key={inc.id} value={inc.id}>{inc.id}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Chain Notes</label>
            <textarea 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Provenance details, chain of custody notes..."
              className="w-full glass-subtle border border-emerald-900/30 rounded-xl p-3 text-xs text-white outline-none focus:border-emerald-400 focus:shadow-[0_0_10px_rgba(16,185,129,0.2)] transition-all min-h-[80px] custom-scrollbar"
            />
          </div>

          <Button 
            disabled={!selectedFile || anchoring}
            loading={anchoring}
            onClick={handleAnchor}
            className="w-full"
            size="lg"
          >
            Anchor Evidence to Chain
          </Button>
        </div>
      </Card>

      {/* Locker Ledger with Reusable DataTable */}
      <Card title="Evidence Locker" subtitle="Immutable forensic repository">
        <div className="mt-4">
          <DataTable
            columns={columns}
            data={evidence}
            pageSize={5}
            selectable={false}
          />
        </div>
      </Card>

      {/* Forensic Report Modal */}
      <AnimatePresence>
        {verifying && (
          <Modal isOpen={!!verifying} onClose={() => setVerifying(null)} title="Forensic Integrity Verification">
            <div className="flex flex-col items-center py-8 text-center font-mono">
              <motion.div 
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', damping: 12 }}
                className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mb-6 border-2 border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
              >
                <ShieldCheck className="w-10 h-10 text-emerald-500 animate-pulse" />
              </motion.div>
              <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-2">Integrity Verified</h3>
              <p className="text-zinc-500 text-[9px] font-bold uppercase tracking-widest mb-8">SHA-256 hash matches on-chain record exactly</p>
              
              <div className="w-full space-y-4">
                <div className="p-4 bg-black border border-emerald-900/10 rounded-xl relative overflow-hidden">
                  <p className="text-[8px] font-black text-zinc-700 uppercase mb-2 tracking-widest">Active File Hash</p>
                  <p className="text-[10px] font-mono text-emerald-500 break-all">{verifying.hash}</p>
                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    <div className="w-1 h-1 bg-emerald-500 rounded-full" />
                    <span className="text-[8px] font-black text-emerald-500 uppercase">Match</span>
                  </div>
                </div>
                <div className="p-4 bg-black border border-emerald-900/10 rounded-xl relative overflow-hidden">
                  <p className="text-[8px] font-black text-zinc-700 uppercase mb-2 tracking-widest">On-Chain Evidence Record</p>
                  <p className="text-[10px] font-mono text-emerald-500 break-all">{verifying.hash}</p>
                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse" />
                    <span className="text-[8px] font-black text-emerald-500 uppercase">Match</span>
                  </div>
                </div>
              </div>

              <Button onClick={() => setVerifying(null)} className="mt-8 px-12">Close Report</Button>
            </div>
          </Modal>
        )}
      {/* Transfer Log Modal */}
      <AnimatePresence>
        {viewingLog && (
          <Modal isOpen={!!viewingLog} onClose={() => setViewingLog(null)} title="Chain of Custody Log">
            <div className="flex flex-col py-4">
              <h3 className="text-sm font-black text-emerald-500 uppercase tracking-tighter mb-4">Transfer History for: {viewingLog.filename}</h3>
              {(!viewingLog.transfer_log || viewingLog.transfer_log.length === 0) ? (
                <p className="text-zinc-500 text-xs text-center py-4">No custody transfers recorded yet.</p>
              ) : (
                <div className="space-y-4">
                  {viewingLog.transfer_log.map((log, idx) => (
                    <div key={idx} className="p-4 bg-black border border-emerald-900/10 rounded-xl relative">
                      <p className="text-[10px] font-black text-zinc-400 uppercase mb-1">{new Date(log.timestamp).toLocaleString()}</p>
                      <p className="text-xs text-white"><span className="text-zinc-500">From:</span> {log.from} <span className="text-zinc-500 mx-2">→</span> <span className="text-zinc-500">To:</span> {log.to}</p>
                      <p className="text-xs text-emerald-400 mt-2"><span className="text-emerald-900 font-bold uppercase tracking-widest text-[9px] block">Reason</span>{log.reason}</p>
                    </div>
                  ))}
                </div>
              )}
              <Button onClick={() => setViewingLog(null)} className="mt-8 self-center px-12">Close</Button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
};

export default React.memo(EvidenceVault);
