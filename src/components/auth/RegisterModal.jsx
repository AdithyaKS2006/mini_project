import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, X, CheckCircle2, Building2, Users, UserPlus } from 'lucide-react';
import Button from '../ui/Button';
import toast from 'react-hot-toast';
import apiClient from '../../utils/apiClient';

const RegisterModal = ({ isOpen, onClose, onLogin }) => {
  const [step, setStep]       = useState(1); // 1=identity, 2=org
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', confirm: '', role: 'Analyst', tos: false,
    orgMode: 'none',   // 'create' | 'join' | 'none'
    orgName: '', industry: '', inviteCode: '',
  });
  const [strength, setStrength] = useState(0);
  const [loading,  setLoading]  = useState(false);

  useEffect(() => {
    let s = 0;
    if (formData.password.length > 8) s += 25;
    if (/[A-Z]/.test(formData.password))    s += 25;
    if (/[0-9]/.test(formData.password))    s += 25;
    if (/[^A-Za-z0-9]/.test(formData.password)) s += 25;
    setStrength(s);
  }, [formData.password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirm) { toast.error('Ciphers do not match'); return; }
    if (!formData.tos) { toast.error('Terms of Service agreement required'); return; }
    if (!formData.deviceConsent) { toast.error('Device profiling consent is required for security.'); return; }

    const [firstName = '', lastName = ''] = formData.name.trim().split(/ (.+)/);
    const username = formData.email.split('@')[0];

    const body = {
      username, email: formData.email,
      first_name: firstName, last_name: lastName,
      password: formData.password, confirm_password: formData.confirm,
      role: formData.role.toLowerCase(),
    };
    if (formData.orgMode === 'create' && formData.orgName.trim()) {
      body.org_name  = formData.orgName.trim();
      body.industry  = formData.industry.trim();
    } else if (formData.orgMode === 'join' && formData.inviteCode.trim()) {
      body.invite_code = formData.inviteCode.trim().toUpperCase();
    }

    setLoading(true);
    try {
      const response = await apiClient('/api/v1/auth/register/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (response.ok) {
        const org = data.user?.organization;
        if (org) {
          toast.success(`Joined "${org}" ✅`);
        } else {
          toast.success('Identity Provisioned on Chain');
        }
        const userWithName = {
          ...data.user,
          name: data.user.full_name ||
                `${data.user.first_name || ''} ${data.user.last_name || ''}`.trim() ||
                data.user.username || 'Operator',
        };
        onLogin(userWithName);
        onClose();
      } else {
        toast.error(data.error || data.detail || 'Registration failed');
      }
    } catch {
      toast.error('Provisioning server unreachable');
    } finally {
      setLoading(false);
    }
  };

  const ORG_MODES = [
    { id: 'create', icon: Building2, label: 'Create Company',  sub: 'Start new org',       color: 'emerald' },
    { id: 'join',   icon: Users,     label: 'Join Company',    sub: 'Use invite code',      color: 'blue'    },
    { id: 'none',   icon: UserPlus,  label: 'Solo / Personal', sub: 'No org for now',       color: 'zinc'    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose} className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative w-full max-w-2xl bg-zinc-950 border border-emerald-500/20 rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="flex">
              {/* Left panel */}
              <div className="hidden md:flex w-[30%] bg-emerald-600 p-8 flex-col justify-between">
                <div>
                  <Shield className="w-12 h-12 text-black mb-6" />
                  <h3 className="text-2xl font-black text-black uppercase leading-none tracking-tighter">
                    {step === 1 ? <>Join the<br/>Protocol</> : <>Link Your<br/>Company</>}
                  </h3>
                  <div className="mt-8 space-y-3">
                    {['Identity', 'Organization'].map((s, i) => (
                      <div key={s} className={`flex items-center gap-2 ${step === i+1 ? 'opacity-100' : 'opacity-40'}`}>
                        <div className={`w-5 h-5 rounded-full border-2 border-black flex items-center justify-center text-[9px] font-black
                          ${step > i+1 ? 'bg-black text-emerald-400' : step === i+1 ? 'bg-black text-emerald-400' : 'bg-transparent text-black'}`}>
                          {step > i+1 ? '✓' : i+1}
                        </div>
                        <span className="text-[10px] font-black text-black uppercase tracking-wider">{s}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-[10px] font-black text-black/60 uppercase leading-relaxed tracking-wider">
                  SECURE IDENTITY PROVISIONING SYSTEM V2.4
                </p>
              </div>

              {/* Right panel */}
              <div className="flex-1 p-8">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-xl font-black text-white uppercase tracking-tighter">
                      {step === 1 ? 'Provision Identity' : 'Workspace Setup'}
                    </h2>
                    <p className="text-[9px] text-zinc-600 uppercase font-bold tracking-widest mt-1">
                      Step {step} of 2
                    </p>
                  </div>
                  <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
                    <X className="w-5 h-5"/>
                  </button>
                </div>

                <form onSubmit={step === 1 ? (e) => { e.preventDefault(); setStep(2); } : handleSubmit}
                  className="space-y-4">

                  {/* ── STEP 1: Identity ── */}
                  {step === 1 && (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-emerald-900 uppercase">Full Name</label>
                          <input required value={formData.name}
                            onChange={e => setFormData({...formData, name: e.target.value})}
                            className="w-full bg-black border border-emerald-900/20 rounded-lg p-3 text-xs text-emerald-500 outline-none focus:border-emerald-500 transition-all font-mono"
                            placeholder="John Doe" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-emerald-900 uppercase">Work Email</label>
                          <input type="email" required value={formData.email}
                            onChange={e => setFormData({...formData, email: e.target.value})}
                            className="w-full bg-black border border-emerald-900/20 rounded-lg p-3 text-xs text-emerald-500 outline-none focus:border-emerald-500 transition-all font-mono"
                            placeholder="john@company.com" />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-emerald-900 uppercase">Password</label>
                        <input type="password" required value={formData.password}
                          onChange={e => setFormData({...formData, password: e.target.value})}
                          className="w-full bg-black border border-emerald-900/20 rounded-lg p-3 text-xs text-emerald-500 outline-none focus:border-emerald-500 transition-all font-mono"
                          placeholder="••••••••" />
                        <div className="h-1 flex gap-1 mt-1">
                          {[25,50,75,100].map(s => (
                            <div key={s} className={`flex-1 rounded-full transition-all duration-500 ${strength >= s ? 'bg-emerald-500 shadow-[0_0_5px_#10b981]' : 'bg-zinc-900'}`} />
                          ))}
                        </div>
                        <p className="text-[8px] font-black text-zinc-700 uppercase tracking-widest">Entropy: {strength}%</p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-emerald-900 uppercase">Confirm Password</label>
                        <input type="password" required value={formData.confirm}
                          onChange={e => setFormData({...formData, confirm: e.target.value})}
                          className="w-full bg-black border border-emerald-900/20 rounded-lg p-3 text-xs text-emerald-500 outline-none focus:border-emerald-500 transition-all font-mono"
                          placeholder="••••••••" />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[9px] font-black text-emerald-900 uppercase tracking-widest">Operational Role</label>
                        <div className="grid grid-cols-2 gap-3">
                          {[
                            { id: 'Analyst',   sub: 'Threat Hunting', color: 'emerald' },
                            { id: 'Validator', sub: 'Node Audit',      color: 'blue'    }
                          ].map(r => (
                            <button key={r.id} type="button"
                              onClick={() => setFormData({...formData, role: r.id})}
                              className={`p-3 rounded-xl border flex flex-col items-center transition-all
                                ${formData.role === r.id
                                  ? `border-${r.color}-500 bg-${r.color}-500/5`
                                  : 'border-zinc-900 bg-black hover:border-zinc-700'}`}>
                              <span className={`text-[10px] font-black uppercase ${formData.role === r.id ? `text-${r.color}-500` : 'text-zinc-600'}`}>{r.id}</span>
                              <span className="text-[7px] font-bold text-zinc-800 uppercase mt-1">{r.sub}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <Button type="submit" size="lg" className="w-full py-4">
                        Continue → Set Up Workspace
                      </Button>
                    </>
                  )}

                  {/* ── STEP 2: Organization ── */}
                  {step === 2 && (
                    <>
                      <div className="space-y-2">
                        <label className="text-[9px] font-black text-emerald-900 uppercase tracking-widest">
                          Company / Workspace
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {ORG_MODES.map(m => {
                            const Icon = m.icon;
                            return (
                              <button key={m.id} type="button"
                                onClick={() => setFormData({...formData, orgMode: m.id})}
                                className={`p-3 rounded-xl border flex flex-col items-center gap-1 transition-all
                                  ${formData.orgMode === m.id
                                    ? `border-${m.color}-500 bg-${m.color}-500/10`
                                    : 'border-zinc-800 bg-black hover:border-zinc-600'}`}>
                                <Icon className={`w-4 h-4 ${formData.orgMode === m.id ? `text-${m.color}-400` : 'text-zinc-600'}`} />
                                <span className={`text-[9px] font-black uppercase ${formData.orgMode === m.id ? `text-${m.color}-400` : 'text-zinc-600'}`}>
                                  {m.label}
                                </span>
                                <span className="text-[7px] text-zinc-700 uppercase">{m.sub}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <AnimatePresence mode="wait">
                        {formData.orgMode === 'create' && (
                          <motion.div key="create" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }} className="space-y-3">
                            <div className="p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                              <p className="text-[9px] text-emerald-400 font-bold uppercase">
                                💡 You'll become the Admin. An invite code is generated — share it with your team.
                              </p>
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[9px] font-black text-emerald-900 uppercase">Company Name</label>
                              <input value={formData.orgName}
                                onChange={e => setFormData({...formData, orgName: e.target.value})}
                                className="w-full bg-black border border-emerald-900/20 rounded-lg p-3 text-xs text-emerald-500 outline-none focus:border-emerald-500 transition-all font-mono"
                                placeholder="Acme Corp" />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[9px] font-black text-emerald-900 uppercase">Industry</label>
                              <select value={formData.industry}
                                onChange={e => setFormData({...formData, industry: e.target.value})}
                                className="w-full bg-black border border-emerald-900/20 rounded-lg p-3 text-xs text-emerald-500 outline-none focus:border-emerald-500 transition-all font-mono">
                                <option value="">Select industry...</option>
                                {['Finance','Healthcare','Government','Retail','Technology','Energy','Education','Manufacturing','Other'].map(i => (
                                  <option key={i} value={i}>{i}</option>
                                ))}
                              </select>
                            </div>
                          </motion.div>
                        )}

                        {formData.orgMode === 'join' && (
                          <motion.div key="join" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }} className="space-y-3">
                            <div className="p-3 bg-blue-500/5 border border-blue-500/20 rounded-xl">
                              <p className="text-[9px] text-blue-400 font-bold uppercase">
                                🔑 Ask your company admin for the invite code (e.g. XK7-PQR2).
                              </p>
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[9px] font-black text-emerald-900 uppercase">Invite Code</label>
                              <input value={formData.inviteCode}
                                onChange={e => setFormData({...formData, inviteCode: e.target.value.toUpperCase()})}
                                className="w-full bg-black border border-blue-900/30 rounded-lg p-3 text-sm text-blue-400 outline-none focus:border-blue-500 transition-all font-mono text-center tracking-[0.4em]"
                                placeholder="XXX-XXXX" maxLength={8} />
                            </div>
                          </motion.div>
                        )}

                        {formData.orgMode === 'none' && (
                          <motion.div key="none" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            className="p-3 bg-zinc-900/50 border border-zinc-800 rounded-xl">
                            <p className="text-[9px] text-zinc-500 font-bold uppercase">
                              You can join or create a company later from the Organization page.
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div className="flex items-center gap-3 py-2 cursor-pointer"
                        onClick={() => setFormData({...formData, tos: !formData.tos})}>
                        <div className={`w-4 h-4 rounded border transition-all flex items-center justify-center flex-shrink-0
                          ${formData.tos ? 'bg-emerald-500 border-emerald-500' : 'bg-black border-zinc-800'}`}>
                          {formData.tos && <CheckCircle2 className="w-3 h-3 text-black" />}
                        </div>
                        <p className="text-[8px] font-bold text-zinc-500 uppercase leading-none">
                          I agree to the <span className="text-emerald-500 underline">Protocol Rules of Engagement</span> and data handling laws.
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-3 py-2 cursor-pointer"
                        onClick={() => setFormData({...formData, deviceConsent: !formData.deviceConsent})}>
                        <div className={`w-4 h-4 rounded border transition-all flex items-center justify-center flex-shrink-0
                          ${formData.deviceConsent ? 'bg-emerald-500 border-emerald-500' : 'bg-black border-zinc-800'}`}>
                          {formData.deviceConsent && <CheckCircle2 className="w-3 h-3 text-black" />}
                        </div>
                        <p className="text-[8px] font-bold text-zinc-500 uppercase leading-relaxed">
                          Allow CyberNyaya to collect device profiling details (OS, Browser, Device Type) for security auditing.
                        </p>
                      </div>

                      <div className="flex gap-3">
                        <button type="button" onClick={() => setStep(1)}
                          className="px-4 py-3 rounded-xl border border-zinc-800 text-zinc-500 hover:text-white hover:border-zinc-600 transition-all text-[10px] font-black uppercase">
                          ← Back
                        </button>
                        <Button type="submit" size="lg" className="flex-1 py-4" disabled={loading}>
                          {loading ? 'Provisioning...' : 'Initialize Protocol'}
                        </Button>
                      </div>
                    </>
                  )}
                </form>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default RegisterModal;
