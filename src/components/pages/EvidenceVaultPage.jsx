import React, { useState, useEffect } from 'react';
import { Shield, Upload, FileText, Database, CheckCircle, Search, Hash, MapPin, UserCheck, Calendar } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import apiClient from '../../utils/apiClient';
import toast from 'react-hot-toast';

const EvidenceVaultPage = () => {
  const [evidenceList, setEvidenceList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [file, setFile] = useState(null);
  const [formData, setFormData] = useState({
    case_number: '',
    evidence_category: 'screenshot',
    officer_badge_number: '',
    collection_location: '',
  });

  useEffect(() => {
    fetchEvidence();
  }, []);

  const fetchEvidence = async () => {
    setLoading(true);
    try {
      const res = await apiClient('/api/v1/blockchain/evidence/');
      if (res.ok) {
        const data = await res.json();
        setEvidenceList(data.results || data);
      }
    } catch (error) {
      console.error("Failed to load evidence", error);
      toast.error("Failed to load Evidence Vault");
    } finally {
      setLoading(false);
    }
  };

  const computeHash = async (fileBlob) => {
    const arrayBuffer = await fileBlob.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please select a file to anchor");
      return;
    }
    if (!formData.case_number || !formData.officer_badge_number || !formData.collection_location) {
      toast.error("Please fill in all case details");
      return;
    }

    setSubmitting(true);
    const loadToast = toast.loading("Computing SHA-256 Hash locally...");

    try {
      const fileHash = await computeHash(file);
      toast.loading("Anchoring to blockchain...", { id: loadToast });

      const payload = {
        ...formData,
        file_hash: fileHash,
        file_name: file.name,
        file_size: file.size,
      };

      const res = await apiClient('/api/v1/blockchain/evidence/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast.success("Evidence successfully secured in Vault!", { id: loadToast });
        setFile(null);
        setFormData({
          case_number: '',
          evidence_category: 'screenshot',
          officer_badge_number: '',
          collection_location: '',
        });
        fetchEvidence();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to anchor evidence", { id: loadToast });
      }
    } catch (error) {
      toast.error("An error occurred during submission", { id: loadToast });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end mb-6">
         <div>
           <h1 className="text-xl font-black text-emerald-500 uppercase tracking-tighter flex items-center gap-2">
             <Shield className="w-6 h-6" /> Evidence Vault
           </h1>
           <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mt-1">Section 65B Compliant Cryptographic Ledger</p>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Column */}
        <div className="lg:col-span-1 space-y-6">
          <Card title="Secure New Evidence" subtitle="Client-side hashing enabled">
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div>
                <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Case / FIR Number</label>
                <input
                  type="text"
                  value={formData.case_number}
                  onChange={(e) => setFormData({ ...formData, case_number: e.target.value })}
                  placeholder="e.g. FIR-2026-042"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-emerald-900/20 text-white text-xs font-mono focus:outline-none focus:border-emerald-500 placeholder-zinc-600"
                />
              </div>

              <div>
                <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Evidence Category</label>
                <select
                  value={formData.evidence_category}
                  onChange={(e) => setFormData({ ...formData, evidence_category: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-emerald-900/20 text-white text-xs focus:outline-none focus:border-emerald-500"
                >
                  <option value="screenshot">Screenshot</option>
                  <option value="chat_export">Chat Export</option>
                  <option value="call_record">Call Record</option>
                  <option value="cctv">CCTV Footage</option>
                  <option value="bank_statement">Bank Statement</option>
                  <option value="social_media">Social Media Profile</option>
                  <option value="email">Email</option>
                </select>
              </div>

              <div>
                <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Officer Badge Number</label>
                <input
                  type="text"
                  value={formData.officer_badge_number}
                  onChange={(e) => setFormData({ ...formData, officer_badge_number: e.target.value })}
                  placeholder="e.g. IND-192-X"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-emerald-900/20 text-white text-xs font-mono focus:outline-none focus:border-emerald-500 placeholder-zinc-600"
                />
              </div>

              <div>
                <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Collection Location</label>
                <input
                  type="text"
                  value={formData.collection_location}
                  onChange={(e) => setFormData({ ...formData, collection_location: e.target.value })}
                  placeholder="e.g. Cyber Cell Lab, Delhi"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-emerald-900/20 text-white text-xs focus:outline-none focus:border-emerald-500 placeholder-zinc-600"
                />
              </div>

              <div className="pt-2">
                <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Evidence File</label>
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-emerald-900/30 rounded-xl cursor-pointer hover:bg-emerald-950/20 transition-colors">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Upload className="w-6 h-6 text-emerald-500 mb-2" />
                    <p className="mb-1 text-xs font-bold text-white uppercase">{file ? file.name : 'Click to select file'}</p>
                    <p className="text-[9px] text-zinc-500 uppercase font-black">{file ? `${(file.size / 1024).toFixed(1)} KB` : 'All files hashed securely in-browser'}</p>
                  </div>
                  <input type="file" className="hidden" onChange={(e) => setFile(e.target.files[0])} />
                </label>
              </div>

              <div className="pt-4">
                <Button type="submit" variant="primary" className="w-full uppercase text-xs tracking-widest font-black flex justify-center items-center gap-2" disabled={submitting}>
                  {submitting ? 'Anchoring...' : <><Database className="w-4 h-4" /> Anchor to Vault</>}
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Ledger Column */}
        <div className="lg:col-span-2 space-y-6">
          <Card title="Secured Evidence Ledger" subtitle="Immutable blockchain records">
            <div className="mt-4 space-y-3 max-h-[600px] overflow-y-auto custom-scrollbar pr-2">
              {loading && <div className="text-center p-6 text-zinc-500 text-xs uppercase font-black">Loading ledger...</div>}
              {!loading && evidenceList.length === 0 && (
                <div className="text-center p-12 border border-dashed border-emerald-900/30 rounded-xl bg-zinc-950/20">
                   <Shield className="w-12 h-12 text-emerald-900/50 mx-auto mb-4" />
                   <p className="text-zinc-500 text-xs uppercase font-black tracking-widest">No evidence anchored yet</p>
                </div>
              )}
              {evidenceList.map((evidence, idx) => (
                <div key={idx} className="p-4 rounded-xl glass-card border border-emerald-900/20 space-y-3 hover:bg-emerald-950/10 transition-colors">
                  <div className="flex justify-between items-start">
                     <div>
                       <h3 className="text-emerald-400 font-black uppercase text-sm flex items-center gap-2">
                         <FileText className="w-4 h-4" /> {evidence.case_number || 'N/A'}
                       </h3>
                       <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mt-1">
                         Category: <span className="text-zinc-300">{evidence.evidence_category?.replace('_', ' ')}</span>
                       </p>
                     </div>
                     <span className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-500 text-[9px] font-black uppercase tracking-wider flex items-center gap-1 border border-emerald-500/20">
                       <CheckCircle className="w-3 h-3" /> Anchored
                     </span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-emerald-900/20">
                     <div>
                       <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest flex items-center gap-1 mb-1">
                         <Hash className="w-3 h-3" /> SHA-256 Hash
                       </p>
                       <p className="text-[10px] text-zinc-300 font-mono truncate" title={evidence.file_hash}>
                         {evidence.file_hash || 'Pending computation...'}
                       </p>
                     </div>
                     <div>
                       <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest flex items-center gap-1 mb-1">
                         <Database className="w-3 h-3" /> Tx Hash
                       </p>
                       <p className="text-[10px] text-emerald-500/80 font-mono truncate">
                         {evidence.tx_hash || 'Pending confirmation...'}
                       </p>
                     </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-2">
                     <span className="text-[9px] font-black text-zinc-500 uppercase flex items-center gap-1">
                       <UserCheck className="w-3 h-3" /> Officer: {evidence.officer_badge_number}
                     </span>
                     <span className="text-[9px] font-black text-zinc-500 uppercase flex items-center gap-1">
                       <MapPin className="w-3 h-3" /> {evidence.collection_location}
                     </span>
                     <span className="text-[9px] font-black text-zinc-500 uppercase flex items-center gap-1">
                       <Calendar className="w-3 h-3" /> {new Date(evidence.timestamp).toLocaleString()}
                     </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default EvidenceVaultPage;
