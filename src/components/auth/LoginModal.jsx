import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, X, HelpCircle } from 'lucide-react';
import Button from '../ui/Button';
import apiClient from '../../utils/apiClient';
import toast from 'react-hot-toast';

const LoginModal = ({ isOpen, onClose, onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const performLogin = async (loginEmail, loginPassword, loginTotp = '') => {
    setIsAuthenticating(true);
    try {
      const response = await apiClient('/api/v1/auth/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword, totp_code: loginTotp }),
      });
      const data = await response.json();

      if (response.ok) {
        onLogin(data.user);
        onClose();
        // Reset state on successful close
        setMfaRequired(false);
        setTotpCode('');
        setEmail('');
        setPassword('');
      } else {
        if (data.mfa_required || data.details?.mfa_required) {
          setMfaRequired(true);
        } else {
          const errMsg = data.details?.detail?.[0] || data.details?.totp_code?.[0] || data.totp_code?.[0] || data.detail || data.non_field_errors?.[0] || data.error || "Invalid Credentials";
          toast.error(errMsg);
        }
      }
    } catch (error) {
      toast.error("Authentication server unreachable");
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const checkbox = document.getElementById('devicePermission');
    if (!mfaRequired && checkbox && !checkbox.checked) {
      toast.error('Device profiling consent is required.');
      return;
    }
    performLogin(email, password, totpCode);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
          <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 10 }} className="relative w-full max-w-md bg-zinc-950 border border-emerald-500/20 rounded-2xl overflow-hidden shadow-2xl">
            <div className="p-8 space-y-6">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Shield className="w-8 h-8 text-emerald-500" />
                  <h2 className="text-2xl font-black text-white uppercase tracking-tighter leading-none">Access<br/>Portal</h2>
                </div>
                <button onClick={onClose} className="text-zinc-500 hover:text-white"><X className="w-5 h-5"/></button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {!mfaRequired ? (
                  <>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-emerald-900 uppercase tracking-widest">Protocol ID (Email)</label>
                      <input required type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-black border border-emerald-900/20 rounded-lg p-4 text-xs text-emerald-500 outline-none focus:border-emerald-500 transition-all" placeholder="admin@cyber.io" />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-black text-emerald-900 uppercase tracking-widest">Access Cipher</label>
                        <span className="text-[8px] font-black text-emerald-900 uppercase hover:text-emerald-500 cursor-pointer">Recovery?</span>
                      </div>
                      <input required type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-black border border-emerald-900/20 rounded-lg p-4 text-xs text-emerald-500 outline-none focus:border-emerald-500 transition-all" placeholder="••••••••" />
                    </div>
                  </>
                ) : (
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-emerald-900 uppercase tracking-widest">MFA or Backup Code</label>
                    <input required type="text" maxLength="10" value={totpCode} onChange={e => setTotpCode(e.target.value.trim().toUpperCase())} className="w-full bg-black border border-emerald-900/20 rounded-lg p-4 text-center tracking-[0.5em] text-white font-mono placeholder:text-zinc-700 focus:outline-none focus:border-emerald-500" placeholder="000000" />
                  </div>
                )}
                
                {!mfaRequired && (
                  <div className="flex items-start gap-3 mt-4 mb-2">
                    <input required type="checkbox" id="devicePermission" className="mt-1 w-4 h-4 rounded border-emerald-900/50 text-emerald-500 bg-black focus:ring-emerald-500 focus:ring-offset-black" />
                    <label htmlFor="devicePermission" className="text-[10px] text-zinc-400 font-medium leading-relaxed">
                      Allow CyberNyaya to collect device profiling details (OS, Browser, Device Type) for security auditing and session management.
                    </label>
                  </div>
                )}
                
                <Button disabled={isAuthenticating} type="submit" size="lg" className="w-full py-4 mt-2">
                  {isAuthenticating ? 'Authenticating...' : mfaRequired ? 'Verify MFA' : 'Initiate Link'}
                </Button>
                {mfaRequired && (
                  <button type="button" onClick={() => setMfaRequired(false)} className="w-full text-center text-[10px] font-bold text-zinc-500 uppercase mt-2 hover:text-white transition-colors">
                    Back to Login
                  </button>
                )}
              </form>

              <div className="relative py-4">
                 <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-emerald-900/10"></div></div>
                 <div className="relative flex justify-center text-[8px] font-black text-emerald-900 uppercase px-2 bg-zinc-950">Quick Auth Link</div>
              </div>

               <div className="grid grid-cols-3 gap-2 pt-2">
                 <button type="button" onClick={() => performLogin('analyst@cyber.io', import.meta.env.VITE_DEMO_ANALYST_PASSWORD || 'cyber123')} className="p-3 bg-zinc-900 rounded-lg text-[9px] font-black uppercase text-emerald-500 hover:bg-emerald-600 hover:text-black transition-all">Analyst</button>
                 <button type="button" onClick={() => performLogin('validator@cyber.io', import.meta.env.VITE_DEMO_VALIDATOR_PASSWORD || 'cyber123')} className="p-3 bg-zinc-900 rounded-lg text-[9px] font-black uppercase text-blue-500 hover:bg-blue-600 hover:text-black transition-all">Validator</button>
                 <button type="button" onClick={() => performLogin('admin@cyber.io', import.meta.env.VITE_DEMO_ADMIN_PASSWORD || 'cyber123')} className="p-3 bg-zinc-900 rounded-lg text-[9px] font-black uppercase text-purple-500 hover:bg-purple-600 hover:text-black transition-all">Admin</button>
               </div>
            </div>
            <div className="h-1 bg-emerald-500/20" />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default LoginModal;
