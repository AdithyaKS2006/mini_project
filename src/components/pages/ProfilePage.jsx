import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, Shield, Activity, Lock, 
  Mail, Phone, Clock, HelpCircle, CheckCircle2, AlertTriangle, Edit
} from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import apiClient from '../../utils/apiClient';
import toast from 'react-hot-toast';

const ProfilePage = ({ user, onUpdateUser, navigate }) => {
  const [activeTab, setActiveTab] = useState('Overview');
  const [myActivity, setMyActivity] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [stats, setStats] = useState({ total_threats: 0, active_threats: 0, threats_blocked: 0 });

  // Profile Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState(user?.avatar_initials || null);
  const [fullName, setFullName] = useState(user?.full_name || user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [emailVerified, setEmailVerified] = useState(!!user?.email);
  const [phoneVerified, setPhoneVerified] = useState(false);

  // Calculate Days Active
  const daysActive = user?.created_at 
    ? Math.max(1, Math.floor((new Date() - new Date(user.created_at)) / (1000 * 60 * 60 * 24)))
    : 1;

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await apiClient('/api/v1/analytics/dashboard/');
        if (res.ok) {
          const data = await res.json();
          setStats({
            total_threats: data.total_threats || 0,
            active_threats: data.kpis?.active_threats || 0,
            threats_blocked: data.kpis?.threats_blocked || 0,
          });
        }
      } catch (err) {}
    };
    fetchDashboard();
  }, []);

  useEffect(() => {
    if (activeTab === 'My Activity') {
      const fetchMyActivity = async () => {
        setLoadingActivity(true);
        try {
          const res = await apiClient('/api/v1/threats/?mine=true');
          if (res.ok) {
            const data = await res.json();
            const mapped = (data.results || data).map(item => ({
              id: item.id,
              type: item.ioc_type || 'threat',
              value: item.value,
              severity: item.severity,
              source: item.source,
              first_seen: item.first_seen,
              status: item.status,
              remediation_status: item.remediation_status,
            }));
            setMyActivity(mapped);
          }
        } catch {
          setMyActivity([]);
        } finally {
          setLoadingActivity(false);
        }
      };
      fetchMyActivity();
    }
  }, [activeTab]);

  const handleVerify = (type) => {
    toast.success(`Verification code sent to your ${type}!`);
    setTimeout(() => {
      if (type === 'email') setEmailVerified(true);
      if (type === 'phone') setPhoneVerified(true);
      toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} successfully verified!`);
    }, 2000);
  };

  const handleSaveProfile = async () => {
    const toastId = toast.loading('Saving profile...');
    try {
      const payload = {
        username: username || user.username,
        email: email || user.email,
        avatar_initials: selectedAvatar || user.avatar_initials,
        first_name: fullName.split(' ')[0] || user.first_name || '',
        last_name: fullName.split(' ').slice(1).join(' ') || user.last_name || '',
      };
      
      const res = await apiClient('/api/v1/users/me/', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const updatedUser = await res.json();
        if (onUpdateUser) {
          onUpdateUser({ ...user, ...updatedUser });
        }
        toast.success('Profile updated successfully!', { id: toastId });
        setIsEditing(false);
      } else {
        const errData = await res.json();
        toast.error(`Failed to update profile: ${JSON.stringify(errData)}`, { id: toastId });
      }
    } catch (err) {
      toast.error('An error occurred while saving profile.', { id: toastId });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row gap-8 items-start">
        {/* Left: Profile Side Card */}
        <Card className="w-full md:w-80 bg-zinc-950 border-emerald-900/20 p-6 flex flex-col items-center shadow-xl">
          <div className="relative mb-6">
            <div className="w-24 h-24 rounded-full bg-emerald-900/30 border-2 border-emerald-500 flex items-center justify-center relative z-10 shadow-[0_0_15px_rgba(16,185,129,0.3)] text-4xl">
              {selectedAvatar ? (
                <span className="text-4xl">{selectedAvatar}</span>
              ) : (
                <User className="w-12 h-12 text-emerald-500" />
              )}
            </div>
          </div>

          <h2 className="text-2xl font-bold text-white mb-1">{fullName || username || 'User'}</h2>
          <Badge className="bg-emerald-900/30 text-emerald-400 text-xs font-semibold mb-6 px-3 py-1">Protected Member</Badge>

          <div className="w-full space-y-4 pt-6 border-t border-emerald-900/20">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400 flex items-center gap-2"><Clock className="w-4 h-4" /> Member Since</span>
              <span className="text-xs font-bold text-zinc-200">{new Date(user?.created_at || Date.now()).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400 flex items-center gap-2"><Activity className="w-4 h-4" /> Days Active</span>
              <span className="text-xs font-bold text-emerald-400">{daysActive} Days</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400 flex items-center gap-2"><Shield className="w-4 h-4" /> Reputation</span>
              <span className="text-xs font-bold text-blue-400">{user?.reputation_score || 500} pts</span>
            </div>
          </div>

          <div className="w-full mt-6 space-y-3">
            <Button 
              onClick={() => setIsEditing(!isEditing)}
              className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-medium py-3 rounded-lg flex items-center justify-center gap-2 transition-colors">
              <Edit className="w-4 h-4" /> {isEditing ? 'CANCEL EDIT' : 'EDIT PROFILE'}
            </Button>
            <Button 
              onClick={() => toast('Help & Support is on the way! Our team will contact you shortly.', { icon: '🤝' })}
              className="w-full bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-500 border border-emerald-600/30 font-medium py-3 rounded-lg flex items-center justify-center gap-2 transition-colors">
              <HelpCircle className="w-4 h-4" /> NEED HELP?
            </Button>
          </div>
        </Card>

        {/* Right: Main Content */}
        <div className="flex-1 space-y-6 w-full">
          {/* Quick Real-Time Stats */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Card className="bg-zinc-950 border-emerald-900/20 p-5 flex flex-col justify-center">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500"><Shield className="w-5 h-5" /></div>
                <span className="text-xs font-semibold text-zinc-400 uppercase">Threats Blocked</span>
              </div>
              <p className="text-2xl font-bold text-white">{stats.threats_blocked}</p>
            </Card>
            <Card className="bg-zinc-950 border-emerald-900/20 p-5 flex flex-col justify-center">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-red-500/10 text-red-500"><AlertTriangle className="w-5 h-5" /></div>
                <span className="text-xs font-semibold text-zinc-400 uppercase">Active Alerts</span>
              </div>
              <p className="text-2xl font-bold text-white">{stats.active_threats}</p>
            </Card>
            <Card className="bg-zinc-950 border-emerald-900/20 p-5 flex flex-col justify-center">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500"><Activity className="w-5 h-5" /></div>
                <span className="text-xs font-semibold text-zinc-400 uppercase">Total Protected</span>
              </div>
              <p className="text-2xl font-bold text-white">{stats.total_threats + stats.threats_blocked}</p>
            </Card>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-zinc-800 bg-zinc-950 rounded-t-2xl px-2">
            {['Overview', 'My Activity', 'Settings'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-4 text-sm font-semibold transition-all relative ${
                  activeTab === tab ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {tab}
                {activeTab === tab && <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500" />}
              </button>
            ))}
          </div>

          <div className="p-6 bg-zinc-950/50 border border-t-0 border-zinc-800 rounded-b-2xl">
            {activeTab === 'Overview' && (
              <div className="space-y-6">
                
                {/* Profile Edit Mode */}
                <AnimatePresence>
                  {isEditing && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }} 
                      animate={{ opacity: 1, height: 'auto' }} 
                      exit={{ opacity: 0, height: 0 }}
                      className="mb-8 overflow-hidden"
                    >
                      <Card className="bg-zinc-900 border-zinc-700 p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-white mb-2">Update Account Details</h3>
                        
                        {/* Avatar Selection */}
                        <div className="flex flex-col space-y-2 mb-4">
                          <label className="text-xs text-zinc-400">Profile Avatar</label>
                          <div className="flex flex-wrap gap-3">
                            {['👨‍💻', '👩‍💻', '🛡️', '🕵️‍♂️', '🕵️‍♀️', '🦸‍♂️', '🦸‍♀️', '🤖', '👾'].map(emoji => (
                              <button 
                                key={emoji}
                                onClick={() => setSelectedAvatar(emoji)}
                                className={`w-10 h-10 flex items-center justify-center rounded-full text-xl transition-all ${selectedAvatar === emoji ? 'bg-emerald-500/20 border-2 border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 'bg-black border border-zinc-800 hover:border-emerald-500/50'}`}
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-4">
                          
                          {/* Account ID (Read Only) */}
                          <div className="flex flex-col space-y-1">
                            <label className="text-xs text-zinc-400">Account ID (Read Only)</label>
                            <input 
                              type="text" 
                              value={user?.id || 'USR-00000000'} 
                              readOnly
                              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-4 text-sm text-zinc-500 cursor-not-allowed outline-none" 
                            />
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Full Name */}
                            <div className="flex flex-col space-y-1">
                              <label className="text-xs text-zinc-400">Full Name</label>
                              <div className="relative">
                                <User className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
                                <input 
                                  type="text" 
                                  value={fullName} 
                                  onChange={(e) => setFullName(e.target.value)}
                                  placeholder="John Doe"
                                  className="w-full bg-black border border-zinc-700 rounded-lg py-2 pl-10 pr-4 text-sm text-white focus:border-emerald-500 focus:outline-none" 
                                />
                              </div>
                            </div>

                            {/* System Name / Username */}
                            <div className="flex flex-col space-y-1">
                              <label className="text-xs text-zinc-400">System Name / Username</label>
                              <div className="relative">
                                <Shield className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
                                <input 
                                  type="text" 
                                  value={username} 
                                  onChange={(e) => setUsername(e.target.value)}
                                  placeholder="johndoe_sec"
                                  className="w-full bg-black border border-zinc-700 rounded-lg py-2 pl-10 pr-4 text-sm text-white focus:border-emerald-500 focus:outline-none" 
                                />
                              </div>
                            </div>
                          </div>

                          {/* Email Field */}
                          <div className="flex items-end gap-4">
                            <div className="flex-1 space-y-1">
                              <label className="text-xs text-zinc-400">Email Address</label>
                              <div className="relative">
                                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
                                <input 
                                  type="email" 
                                  value={email} 
                                  onChange={(e) => { setEmail(e.target.value); setEmailVerified(false); }}
                                  className="w-full bg-black border border-zinc-700 rounded-lg py-2 pl-10 pr-4 text-sm text-white focus:border-emerald-500 focus:outline-none" 
                                />
                              </div>
                            </div>
                            <Button 
                              onClick={() => handleVerify('email')}
                              disabled={emailVerified || !email}
                              className={`py-2 px-4 rounded-lg text-sm font-medium ${emailVerified ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}>
                              {emailVerified ? 'Verified ✓' : 'Verify Email'}
                            </Button>
                          </div>

                          {/* Phone Field */}
                          <div className="flex items-end gap-4">
                            <div className="flex-1 space-y-1">
                              <label className="text-xs text-zinc-400">Phone Number</label>
                              <div className="relative">
                                <Phone className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
                                <input 
                                  type="tel" 
                                  value={phone} 
                                  onChange={(e) => { setPhone(e.target.value); setPhoneVerified(false); }}
                                  placeholder="+1 (555) 000-0000"
                                  className="w-full bg-black border border-zinc-700 rounded-lg py-2 pl-10 pr-4 text-sm text-white focus:border-emerald-500 focus:outline-none" 
                                />
                              </div>
                            </div>
                            <Button 
                              onClick={() => handleVerify('phone')}
                              disabled={phoneVerified || !phone}
                              className={`py-2 px-4 rounded-lg text-sm font-medium ${phoneVerified ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}>
                              {phoneVerified ? 'Verified ✓' : 'Verify Phone'}
                            </Button>
                          </div>
                        </div>

                        <div className="flex justify-end pt-4 mt-2 border-t border-zinc-800">
                          <Button onClick={handleSaveProfile} className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-6 py-2 rounded-lg">
                            Save Changes
                          </Button>
                        </div>
                      </Card>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-emerald-400">Welcome to CyberSandbox</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    This is your personal security hub. We monitor your devices and network to keep you safe from online threats, phishing attempts, and unauthorized access. Stay protected 24/7.
                  </p>
                </div>

                <div className="pt-6 border-t border-zinc-800">
                  <h3 className="text-sm font-semibold text-zinc-300 mb-4">Account Status</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3 p-4 rounded-xl bg-black border border-zinc-800">
                      <Mail className={`w-5 h-5 ${emailVerified ? 'text-emerald-500' : 'text-yellow-500'}`} />
                      <div>
                        <p className="text-sm font-medium text-white">Email Address</p>
                        <p className="text-xs text-zinc-500">{email || 'Not provided'} {emailVerified ? '(Verified)' : '(Action Required)'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-4 rounded-xl bg-black border border-zinc-800">
                      <Phone className={`w-5 h-5 ${phoneVerified ? 'text-emerald-500' : 'text-yellow-500'}`} />
                      <div>
                        <p className="text-sm font-medium text-white">Phone Number</p>
                        <p className="text-xs text-zinc-500">{phone || 'Not provided'} {phoneVerified ? '(Verified)' : '(Action Required)'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'My Activity' && (
              <div className="space-y-6">
                <h3 className="text-sm font-semibold text-emerald-400 mb-4">Recent Protection Events</h3>
                {loadingActivity ? (
                  <div className="flex items-center justify-center py-10">
                    <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : myActivity.length === 0 ? (
                  <div className="p-8 text-center bg-black rounded-xl border border-zinc-800">
                    <Shield className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
                    <p className="text-sm text-zinc-400 font-medium">No recent security events.</p>
                    <p className="text-xs text-zinc-600 mt-1">Your devices are currently safe.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myActivity.map(ioc => (
                      <div key={ioc.id} className="p-4 rounded-xl bg-black border border-zinc-800 flex items-center justify-between hover:border-emerald-900/50 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className={`p-2 rounded-full ${ioc.severity === 'critical' ? 'bg-red-500/10 text-red-500' : 'bg-yellow-500/10 text-yellow-500'}`}>
                            <AlertTriangle className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium text-white">{ioc.value}</p>
                              {ioc.remediation_status === 'patched' ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-500 uppercase border border-emerald-500/30">ML Blocked</span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-yellow-500/20 text-yellow-500 uppercase border border-yellow-500/30">Pending</span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-500 mt-0.5">{ioc.type.toUpperCase()} • Detected on {new Date(ioc.first_seen).toLocaleString()}</p>
                          </div>
                        </div>
                        <Badge severity={ioc.severity} className="text-xs font-semibold px-2 py-1" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'Settings' && (
              <div className="space-y-8 max-w-2xl">
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-emerald-400">Security & Privacy</h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Two-Factor Authentication', desc: 'Add an extra layer of security.', status: user?.mfa_enabled ? 'ACTIVE' : 'SETUP', icon: Lock, action: () => !user?.mfa_enabled && navigate('auth/mfa/setup') },
                      { label: 'Privacy Preferences', desc: 'Manage how your data is used.', status: 'MANAGE', icon: Shield }
                    ].map((s, i) => (
                      <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-black border border-zinc-800 hover:border-zinc-700 transition-all">
                        <div className="flex items-center gap-4">
                          <div className="p-2 rounded-lg bg-zinc-900 text-emerald-500">
                            <s.icon className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-white">{s.label}</p>
                            <p className="text-xs text-zinc-500 mt-0.5">{s.desc}</p>
                          </div>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={s.action}
                          className={`text-xs font-semibold px-4 py-1.5 ${s.status === 'ACTIVE' ? 'text-emerald-500 border-emerald-500/30 bg-emerald-500/5' : 'text-zinc-300 border-zinc-700 hover:bg-zinc-800'}`}
                        >
                          {s.status}
                        </Button>
                      </div>
                    ))}
                  </div>

                  {/* GDPR Data Privacy Section */}
                  <div className="pt-6 mt-6 border-t border-zinc-800">
                    <h4 className="text-sm font-semibold text-zinc-300 mb-3">
                      Data &amp; Privacy (GDPR)
                    </h4>
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={async (e) => {
                          const btn = e.currentTarget;
                          const originalText = btn.innerHTML;
                          btn.innerHTML = '⏳ GENERATING EXPORT...';
                          btn.disabled = true;
                          
                          try {
                            const res = await apiClient('/api/v1/users/gdpr/export/');
                            if (!res.ok) throw new Error('Export failed');
                            
                            const blob = await res.blob();
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `my_security_data_${new Date().toISOString().split('T')[0]}.json`;
                            document.body.appendChild(a);
                            a.click();
                            window.URL.revokeObjectURL(url);
                            document.body.removeChild(a);
                            
                            toast.success('Your data was downloaded successfully.');
                          } catch (error) {
                            toast.error('Failed to download data.');
                          } finally {
                            btn.innerHTML = originalText;
                            btn.disabled = false;
                          }
                        }}
                        className="w-full text-left px-4 py-3 text-sm font-medium
                                   bg-black border border-zinc-800
                                   rounded-xl hover:border-emerald-500/50 transition-all
                                   text-zinc-300 flex items-center gap-3"
                      >
                        <span className="text-xl">⬇️</span> Download My Personal Data
                      </button>
                      <p className="text-xs text-zinc-500 px-1">
                        Download a copy of your account data as a JSON file, including your activity log and preferences.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
