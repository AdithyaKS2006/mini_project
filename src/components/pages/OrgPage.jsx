import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2, Users, Copy, CheckCircle2, Shield, Plus, UserPlus,
  RefreshCw, Crown, LogIn, AlertTriangle, Wifi
} from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../../utils/apiClient';

// ── helpers ────────────────────────────────────────────────────────────────────
const ROLE_COLOR = { administrator: 'emerald', validator: 'blue', analyst: 'zinc' };
const INDUSTRY_ICON = {
  Finance: '🏦', Healthcare: '🏥', Government: '🏛️', Technology: '💻',
  Energy: '⚡', Retail: '🏪', Education: '🎓', Manufacturing: '🏭', Other: '🏢'
};

// ── sub-components ──────────────────────────────────────────────────────────────
const StatCard = ({ icon: Icon, label, value, color = 'emerald' }) => (
  <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 flex items-center gap-4">
    <div className={`w-10 h-10 rounded-lg bg-${color}-500/10 flex items-center justify-center flex-shrink-0`}>
      <Icon className={`w-5 h-5 text-${color}-400`} />
    </div>
    <div>
      <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">{label}</p>
      <p className={`text-lg font-black text-${color}-400`}>{value}</p>
    </div>
  </div>
);

const MemberRow = ({ member, isCurrentUser }) => {
  const rc = ROLE_COLOR[member.role] || 'zinc';
  const lastSeen = member.last_seen
    ? new Date(member.last_seen).toLocaleDateString()
    : 'Never';
  return (
    <motion.div layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
      className={`flex items-center gap-4 p-4 rounded-xl border transition-all
        ${isCurrentUser ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-zinc-800/50 bg-zinc-900/30 hover:border-zinc-700'}`}>
      <div className={`w-9 h-9 rounded-xl bg-${rc}-500/20 flex items-center justify-center font-black text-sm text-${rc}-400 flex-shrink-0`}>
        {member.avatar || member.username.slice(0, 2).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-black text-white truncate">{member.full_name}</p>
          {member.is_org_admin && <Crown className="w-3 h-3 text-yellow-400 flex-shrink-0" />}
          {isCurrentUser && (
            <span className="text-[8px] font-black text-emerald-500 border border-emerald-500/30 rounded px-1.5 py-0.5 uppercase">You</span>
          )}
        </div>
        <p className="text-[10px] text-zinc-500 font-mono">@{member.username}</p>
      </div>
      <div className="text-right hidden sm:block">
        <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-lg bg-${rc}-500/10 text-${rc}-400`}>
          {member.role}
        </span>
        <p className="text-[8px] text-zinc-700 mt-1">Last seen: {lastSeen}</p>
      </div>
      <div className="text-right hidden md:block">
        <p className="text-[10px] font-black text-emerald-400">{member.xp_points.toLocaleString()} XP</p>
        <p className="text-[8px] text-zinc-600">{member.rank}</p>
      </div>
    </motion.div>
  );
};

// ── Join/Create forms ───────────────────────────────────────────────────────────
const CreateOrgForm = ({ onCreated }) => {
  const [name, setName]       = useState('');
  const [industry, setIndustry] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) { toast.error('Company name is required'); return; }
    setLoading(true);
    try {
      const res  = await apiClient('/api/v1/org/', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), industry }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`🏢 "${name}" created! Invite Code: ${data.invite_code}`);
        onCreated();
      } else {
        toast.error(data.error || 'Failed to create organization');
      }
    } catch {
      toast.error('Server error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleCreate} className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-[9px] font-black text-emerald-900 uppercase">Company Name</label>
        <input value={name} onChange={e => setName(e.target.value)}
          className="w-full bg-black border border-emerald-900/20 rounded-lg p-3 text-sm text-emerald-400 outline-none focus:border-emerald-500 transition-all font-mono"
          placeholder="Acme Corp" required />
      </div>
      <div className="space-y-1.5">
        <label className="text-[9px] font-black text-emerald-900 uppercase">Industry</label>
        <select value={industry} onChange={e => setIndustry(e.target.value)}
          className="w-full bg-black border border-emerald-900/20 rounded-lg p-3 text-sm text-emerald-400 outline-none focus:border-emerald-500 transition-all font-mono">
          <option value="">Select industry...</option>
          {['Finance','Healthcare','Government','Technology','Energy','Retail','Education','Manufacturing','Other'].map(i => (
            <option key={i} value={i}>{i}</option>
          ))}
        </select>
      </div>
      <button type="submit" disabled={loading}
        className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-sm uppercase tracking-wider transition-all disabled:opacity-50">
        {loading ? 'Creating...' : '🏢 Create Organization'}
      </button>
    </form>
  );
};

const JoinOrgForm = ({ onJoined }) => {
  const [code, setCode]     = useState('');
  const [loading, setLoading] = useState(false);

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!code.trim()) { toast.error('Enter the invite code'); return; }
    setLoading(true);
    try {
      const res  = await apiClient('/api/v1/org/join/', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invite_code: code.trim().toUpperCase() }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`✅ Joined "${data.organization}"!`);
        onJoined();
      } else {
        toast.error(data.error || 'Invalid invite code');
      }
    } catch {
      toast.error('Server error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleJoin} className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-[9px] font-black text-blue-900 uppercase">Invite Code</label>
        <input value={code} onChange={e => setCode(e.target.value.toUpperCase())}
          maxLength={8}
          className="w-full bg-black border border-blue-900/20 rounded-lg p-3 text-xl text-blue-400 outline-none focus:border-blue-500 transition-all font-mono text-center tracking-[0.5em]"
          placeholder="XXX-XXXX" required />
        <p className="text-[8px] text-zinc-600 text-center uppercase font-bold">
          Ask your company admin for this code
        </p>
      </div>
      <button type="submit" disabled={loading}
        className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm uppercase tracking-wider transition-all disabled:opacity-50">
        {loading ? 'Joining...' : '🔑 Join Organization'}
      </button>
    </form>
  );
};

// ── Main Page ───────────────────────────────────────────────────────────────────
const OrgPage = ({ user }) => {
  const [org,     setOrg]     = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied,  setCopied]  = useState(false);
  const [panel,   setPanel]   = useState(null); // 'create' | 'join' | null
  const [memberSearch, setMemberSearch] = useState('');

  const fetchOrg = useCallback(async () => {
    try {
      const res  = await apiClient('/api/v1/org/', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        if (data.detail) {
          setOrg(null);
          return;
        }
        setOrg(data);
        // Fetch members
        const mres  = await apiClient('/api/v1/org/members/', { credentials: 'include' });
        if (mres.ok) {
          const md = await mres.json();
          setMembers(md.members || []);
        }
      } else {
        setOrg(null);
      }
    } catch {
      setOrg(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchOrg(); }, [fetchOrg]);

  const copyCode = () => {
    if (!org?.invite_code) return;
    navigator.clipboard.writeText(org.invite_code).then(() => {
      setCopied(true);
      toast.success(`Copied: ${org.invite_code}`);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const filteredMembers = members.filter(m =>
    m.full_name.toLowerCase().includes(memberSearch.toLowerCase()) ||
    m.username.toLowerCase().includes(memberSearch.toLowerCase()) ||
    m.role.toLowerCase().includes(memberSearch.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-6 h-6 text-emerald-500 animate-spin" />
      </div>
    );
  }

  // ── No Organization ──
  if (!org) {
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <div className="text-center py-8">
          <Building2 className="w-16 h-16 text-zinc-700 mx-auto mb-4" />
          <h2 className="text-2xl font-black text-white uppercase tracking-tighter">No Workspace Yet</h2>
          <p className="text-zinc-500 text-sm mt-2">
            Create a company workspace for your team, or join an existing one.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button onClick={() => setPanel(panel === 'create' ? null : 'create')}
            className={`p-5 rounded-2xl border flex flex-col items-center gap-3 transition-all
              ${panel === 'create' ? 'border-emerald-500 bg-emerald-500/5' : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-600'}`}>
            <Plus className={`w-8 h-8 ${panel === 'create' ? 'text-emerald-400' : 'text-zinc-500'}`} />
            <div className="text-center">
              <p className={`text-sm font-black uppercase ${panel === 'create' ? 'text-emerald-400' : 'text-zinc-400'}`}>
                Create Company
              </p>
              <p className="text-[9px] text-zinc-600 uppercase mt-1">You become admin</p>
            </div>
          </button>
          <button onClick={() => setPanel(panel === 'join' ? null : 'join')}
            className={`p-5 rounded-2xl border flex flex-col items-center gap-3 transition-all
              ${panel === 'join' ? 'border-blue-500 bg-blue-500/5' : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-600'}`}>
            <LogIn className={`w-8 h-8 ${panel === 'join' ? 'text-blue-400' : 'text-zinc-500'}`} />
            <div className="text-center">
              <p className={`text-sm font-black uppercase ${panel === 'join' ? 'text-blue-400' : 'text-zinc-400'}`}>
                Join Company
              </p>
              <p className="text-[9px] text-zinc-600 uppercase mt-1">Use invite code</p>
            </div>
          </button>
        </div>

        <AnimatePresence mode="wait">
          {panel === 'create' && (
            <motion.div key="create" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="bg-zinc-900/60 border border-emerald-500/20 rounded-2xl p-6">
              <h3 className="text-sm font-black text-emerald-400 uppercase mb-4">Create New Organization</h3>
              <CreateOrgForm onCreated={() => { fetchOrg(); setPanel(null); }} />
            </motion.div>
          )}
          {panel === 'join' && (
            <motion.div key="join" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="bg-zinc-900/60 border border-blue-500/20 rounded-2xl p-6">
              <h3 className="text-sm font-black text-blue-400 uppercase mb-4">Join Existing Organization</h3>
              <JoinOrgForm onJoined={() => { fetchOrg(); setPanel(null); }} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // ── Has Organization ──
  const industryIcon = INDUSTRY_ICON[org.industry] || '🏢';

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-3xl">{industryIcon}</span>
            <div>
              <h1 className="text-2xl font-black text-white uppercase tracking-tighter">{org.name}</h1>
              <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">
                {org.industry || 'Organization'} · {org.plan?.toUpperCase()} Plan
              </p>
            </div>
            {user?.is_org_admin && (
              <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-[9px] font-black uppercase">
                <Crown className="w-3 h-3" /> Admin
              </span>
            )}
          </div>
        </div>
        <button onClick={fetchOrg}
          className="self-start p-2 rounded-lg border border-zinc-800 text-zinc-500 hover:text-emerald-400 transition-colors">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Users}    label="Team Members"  value={`${org.member_count} / ${org.max_users}`} color="emerald" />
        <StatCard icon={Shield}   label="Plan"          value={org.plan?.toUpperCase()}                   color="blue"    />
        <StatCard icon={Wifi}     label="Max Agents"    value={org.max_agents}                             color="purple"  />
        <StatCard icon={Building2} label="Industry"     value={org.industry || 'General'}                 color="zinc"    />
      </div>

      {/* Invite Code — shown only to admin */}
      {org.is_admin && (
        <div className="bg-gradient-to-r from-emerald-500/10 to-blue-500/5 border border-emerald-500/30 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-1">
                🔑 Team Invite Code — share this with your employees
              </p>
              <div className="flex items-center gap-3">
                <span className="text-3xl font-black text-emerald-400 font-mono tracking-[0.3em]">
                  {org.invite_code}
                </span>
                <button onClick={copyCode}
                  className="p-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 transition-all">
                  {copied
                    ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    : <Copy className="w-4 h-4 text-emerald-400" />}
                </button>
              </div>
            </div>
            <div className="p-3 bg-black/30 rounded-xl text-[9px] text-zinc-500 font-mono space-y-1 border border-zinc-800">
              <p className="text-zinc-400 font-black uppercase text-[8px] mb-1">Employee signup flow:</p>
              <p>1. Go to CyberSandbox → Register</p>
              <p>2. Step 2 → "Join Company"</p>
              <p className="text-emerald-400">3. Enter code: {org.invite_code}</p>
              <p>4. They join your workspace instantly</p>
            </div>
          </div>
        </div>
      )}

      {/* Members */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h2 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-500" />
            Team Members
            <span className="text-[10px] text-zinc-600 font-bold">({filteredMembers.length})</span>
          </h2>
          <input
            value={memberSearch}
            onChange={e => setMemberSearch(e.target.value)}
            placeholder="Search members..."
            className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-300 outline-none focus:border-emerald-500 transition-all w-48"
          />
        </div>

        {filteredMembers.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-zinc-600">
            <UserPlus className="w-8 h-8 mb-2" />
            <p className="text-sm font-black uppercase">No members found</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredMembers.map(m => (
              <MemberRow key={m.id} member={m} isCurrentUser={m.username === user?.username} />
            ))}
          </div>
        )}
      </div>

      {/* Info box for non-admins */}
      {!org.is_admin && (
        <div className="flex items-start gap-3 p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl">
          <AlertTriangle className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />
          <p className="text-[10px] text-zinc-500 uppercase font-bold leading-relaxed">
            Only the organization admin can see the invite code and invite new members.
            Ask <span className="text-white">{members.find(m => m.is_org_admin)?.full_name || 'your admin'}</span> to share it.
          </p>
        </div>
      )}
    </div>
  );
};

export default OrgPage;
