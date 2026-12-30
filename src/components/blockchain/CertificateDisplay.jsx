import React, { useState, useEffect } from 'react';
import { Award, Hexagon, Shield, CheckCircle2, ArrowRight, Loader2 } from 'lucide-react';
import Button from '../ui/Button';
import apiClient from '../../utils/apiClient';
import toast from 'react-hot-toast';

const CertificateDisplay = ({ user }) => {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCertificates();
  }, []);

  const fetchCertificates = async () => {
    try {
      const response = await apiClient('/api/v1/blockchain/certificate/mine/');
      if (response.ok) {
        const data = await response.json();
        setCertificates(data);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to fetch NFT certificates');
    } finally {
      setLoading(false);
    }
  };

  const verifyCertificate = async (tokenId) => {
    try {
      const response = await apiClient(`/api/v1/blockchain/certificate/verify/${tokenId}/`);
      if (response.ok) {
        toast.success('Certificate verified on blockchain!');
      } else {
        toast.error('Verification failed');
      }
    } catch (err) {
      toast.error('Network error during verification');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  if (certificates.length === 0) {
    return (
      <div className="bg-zinc-950 border border-emerald-900/30 p-8 rounded-xl text-center">
        <Hexagon className="w-12 h-12 text-emerald-500/20 mx-auto mb-4" />
        <h3 className="text-white font-bold tracking-wider mb-2">No Certificates Found</h3>
        <p className="text-sm text-zinc-500">Complete advanced investigations or modules to earn NFT certificates.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-black text-white uppercase tracking-widest flex items-center gap-3">
        <Award className="w-6 h-6 text-emerald-500" />
        My NFT Certificates
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {certificates.map((cert) => (
          <div key={cert.id} className="relative group perspective">
            <div className="bg-gradient-to-br from-zinc-900 to-black border border-emerald-900/50 rounded-2xl p-6 transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_0_30px_rgba(16,185,129,0.15)] overflow-hidden">
              
              {/* Background Accent */}
              <div className="absolute -right-12 -top-12 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl group-hover:bg-emerald-500/20 transition-colors"></div>

              <div className="relative z-10">
                <div className="flex justify-between items-start mb-6">
                  <div className="bg-black/50 p-3 rounded-xl border border-emerald-900/30">
                    <Shield className="w-8 h-8 text-emerald-400" />
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1">Score</div>
                    <div className="text-xl font-bold text-white">{cert.score}%</div>
                  </div>
                </div>

                <h3 className="text-xl font-bold text-white mb-1">{cert.certificate_type}</h3>
                <p className="text-xs text-emerald-400/70 uppercase tracking-widest mb-6">
                  Issued: {new Date(cert.created_at).toLocaleDateString()}
                </p>

                <div className="space-y-3 mb-6">
                  <div className="bg-black/40 border border-emerald-900/20 rounded p-2 px-3 flex justify-between items-center text-xs">
                    <span className="text-zinc-500 uppercase">Token ID</span>
                    <span className="text-white font-mono">{cert.token_id}</span>
                  </div>
                  <div className="bg-black/40 border border-emerald-900/20 rounded p-2 px-3 flex justify-between items-center text-xs">
                    <span className="text-zinc-500 uppercase">Network</span>
                    <span className="text-emerald-400 font-bold">Polygon (Amoy)</span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button 
                    onClick={() => verifyCertificate(cert.token_id)}
                    className="flex-1 gap-2 text-xs" 
                    size="sm"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Verify
                  </Button>
                  <Button 
                    variant="outline"
                    className="flex-1 gap-2 text-xs border-emerald-900/50 hover:border-emerald-500" 
                    size="sm"
                    onClick={() => window.open(`https://amoy.polygonscan.com/tx/${cert.tx_hash}`, '_blank')}
                    disabled={!cert.tx_hash}
                  >
                    View TX <ArrowRight className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CertificateDisplay;
