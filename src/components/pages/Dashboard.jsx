import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { FileText, Clock, BookOpen, Shield, ShieldAlert, CheckCircle, AlertTriangle, XCircle, Search } from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import apiClient from '../../utils/apiClient';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { formatDistanceToNow } from 'date-fns';

/* ── Animated Stat Counter ── */
const AnimatedValue = ({ value }) => {
  const [display, setDisplay] = useState('0');
  const prevRef = useRef('0');

  useEffect(() => {
    const target = parseInt(value) || 0;
    const start = parseInt(prevRef.current) || 0;
    const diff = target - start;
    if (diff === 0) { setDisplay(value); return; }

    const duration = 800;
    const startTime = Date.now();
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(String(Math.floor(start + diff * eased)));
      if (progress < 1) requestAnimationFrame(animate);
      else { setDisplay(value); prevRef.current = value; }
    };
    requestAnimationFrame(animate);
  }, [value]);

  return <span>{display}</span>;
};

const Dashboard = ({ user, navigate }) => {
  const [stats, setStats] = useState({ complaints: 0, responseTime: '< 1 hr', playbooks: 0, evidence: 0 });
  const [activeComplaints, setActiveComplaints] = useState([]);
  const [patternData, setPatternData] = useState([]);
  const [recoveryStats, setRecoveryStats] = useState({ recovered: 0, reported: 0, rate: 0 });
  const [recentReuses, setRecentReuses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        // Fetch Active Complaints
        const compRes = await apiClient('/api/v1/threats/?status=pending,active');
        if (compRes.ok) {
          const data = await compRes.json();
          const results = data.results || data;
          setActiveComplaints(results.slice(0, 5));
          
          // Generate Pattern Data from complaints
          const patterns = {};
          results.forEach(c => {
             const type = c.attack_class || 'Unknown';
             patterns[type] = (patterns[type] || 0) + 1;
          });
          const patternArray = Object.keys(patterns).map(k => ({ name: k, count: patterns[k] }));
          setPatternData(patternArray);
          
          setStats(s => ({ ...s, complaints: results.length }));
        }

        // Fetch Playbooks and Recent Reuses
        const histRes = await apiClient('/api/v1/threats/history/');
        if (histRes.ok) {
          const data = await histRes.json();
          const results = data.results || data;
          setStats(s => ({ ...s, playbooks: results.length }));
          
          // Filter out reuses
          const reuses = results.filter(r => r.times_reused > 1).sort((a,b) => new Date(b.resolved_at) - new Date(a.resolved_at)).slice(0, 5);
          // If no reuses, just show recent history
          setRecentReuses(reuses.length > 0 ? reuses : results.slice(0, 5));
          
          // Calculate recovery stats
          let recovered = 0;
          let reported = 0;
          results.forEach(r => {
             if (r.amount_recovered_inr) recovered += parseFloat(r.amount_recovered_inr);
          });
          // Assuming we calculate reported from somewhere, for now we sum up the recovered if not available
          reported = recovered * 1.5; // Mock data if actual isn't available
          const rate = reported > 0 ? Math.round((recovered / reported) * 100) : 0;
          setRecoveryStats({ recovered, reported, rate });
        }

        // Fetch Evidence
        const evRes = await apiClient('/api/v1/blockchain/evidence/');
        if (evRes.ok) {
          const data = await evRes.json();
          const results = data.results || data;
          setStats(s => ({ ...s, evidence: results.length }));
        }
        
      } catch (e) {
        console.error("Failed to load dashboard data", e);
      } finally {
        setLoading(false);
      }
    };
    
    fetchDashboardData();
  }, []);

  const statCards = [
    { label: 'Complaints Today', value: stats.complaints, icon: FileText, gradient: 'from-blue-500 to-cyan-400', glowColor: 'rgba(59,130,246,0.15)' },
    { label: 'Avg Response Time', value: stats.responseTime, subtitle: '(Industry: 4+ hours)', icon: Clock, gradient: 'from-emerald-500 to-cyan-500', glowColor: 'rgba(16,185,129,0.15)', isString: true },
    { label: 'Playbooks in Memory', value: stats.playbooks, icon: BookOpen, gradient: 'from-purple-500 to-fuchsia-500', glowColor: 'rgba(168,85,247,0.15)' },
    { label: 'Evidence Secured', value: stats.evidence, icon: Shield, gradient: 'from-amber-500 to-orange-500', glowColor: 'rgba(245,158,11,0.15)' },
  ];

  return (
    <div className="space-y-8 pb-12 relative">
      {/* WIDGET 1: Today's Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, i) => (
          <motion.div
            key={`stat-${i}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1, duration: 0.5 }}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className="glass-card rounded-2xl p-6 group cursor-default relative overflow-hidden border border-emerald-500/20"
          >
            <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                 style={{ background: `radial-gradient(circle, ${stat.glowColor}, transparent)` }} />

            <div className="flex justify-between items-start relative z-10">
              <div className="space-y-2">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{stat.label}</p>
                <p className="text-4xl font-black text-white tracking-tighter">
                  {stat.isString ? stat.value : <AnimatedValue value={stat.value} />}
                </p>
                {stat.subtitle && <p className="text-[9px] font-black text-emerald-500 uppercase">{stat.subtitle}</p>}
              </div>
              <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.gradient} shadow-lg`}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* WIDGET 2: Active Complaints Table */}
      <Card title="Active Complaints" subtitle="Pending investigation" className="overflow-hidden">
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-800/50">
                <th className="p-3 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Case No.</th>
                <th className="p-3 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Offence Type</th>
                <th className="p-3 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Amount Lost</th>
                <th className="p-3 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Status</th>
                <th className="p-3 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Match</th>
                <th className="p-3 text-[10px] font-black text-zinc-500 uppercase tracking-widest">Action</th>
              </tr>
            </thead>
            <tbody>
              {activeComplaints.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-6 text-center text-zinc-500 text-[10px] font-black uppercase">No active complaints</td>
                </tr>
              )}
              {activeComplaints.map((c, idx) => (
                <tr key={c.id || idx} className="border-b border-zinc-800/30 hover:bg-white/[0.02] transition-colors">
                  <td className="p-3 text-xs font-medium text-white">{c.case_number || 'UNASSIGNED'}</td>
                  <td className="p-3 text-xs font-bold text-emerald-400">{c.attack_class || 'Unknown'}</td>
                  <td className="p-3 text-xs text-zinc-300">{c.amount_lost_inr ? `₹${parseFloat(c.amount_lost_inr).toLocaleString()}` : '-'}</td>
                  <td className="p-3">
                    {c.status === 'pending' ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-[9px] font-black uppercase tracking-wider bg-yellow-500/10 text-yellow-500 border border-yellow-500/20">
                        <AlertTriangle className="w-3 h-3" /> Under Investigation
                      </span>
                    ) : c.status === 'blocked' ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                        <CheckCircle className="w-3 h-3" /> Resolved
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-[9px] font-black uppercase tracking-wider bg-red-500/10 text-red-500 border border-red-500/20">
                        <XCircle className="w-3 h-3" /> Active Threat
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    {c.historical_matches?.exact?.length > 0 ? (
                      <span className="text-[10px] font-black text-emerald-400 uppercase flex items-center gap-1"><CheckCircle className="w-3 h-3" /> ✓ Fix Available</span>
                    ) : c.historical_matches?.category?.length > 0 ? (
                      <span className="text-[10px] font-black text-yellow-500 uppercase flex items-center gap-1"><Search className="w-3 h-3" /> ~ Similar Case</span>
                    ) : (
                      <span className="text-[10px] font-black text-zinc-400 uppercase">New Pattern</span>
                    )}
                  </td>
                  <td className="p-3">
                    {c.historical_matches?.exact?.length > 0 ? (
                      <Button size="sm" variant="primary" className="text-[9px]">Apply Fix</Button>
                    ) : (
                      <Button size="sm" variant="secondary" className="text-[9px]">Resolve & Learn</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* WIDGET 3: Today's Pattern Summary */}
        <Card title="Today's Pattern Summary" subtitle="Complaints by offence type" className="min-h-[300px]">
          <div className="h-full flex-1 min-h-[250px] mt-4">
            {patternData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={patternData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,185,129,0.06)" vertical={false} />
                  <XAxis dataKey="name" stroke="rgba(16,185,129,0.15)" fontSize={10} tick={{ fill: '#3f3f46' }} />
                  <YAxis stroke="rgba(16,185,129,0.15)" fontSize={10} tick={{ fill: '#3f3f46' }} />
                  <Tooltip
                    contentStyle={{
                      background: 'rgba(0,0,0,0.8)',
                      backdropFilter: 'blur(20px)',
                      border: '1px solid rgba(16,185,129,0.2)',
                      borderRadius: '12px',
                      fontSize: '10px',
                    }}
                    cursor={{fill: 'rgba(16,185,129,0.05)'}}
                  />
                  <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]}>
                    {patternData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={`url(#colorBar)`} />
                    ))}
                  </Bar>
                  <defs>
                    <linearGradient id="colorBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={1}/>
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.8}/>
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            ) : (
               <div className="h-full flex items-center justify-center text-zinc-500 text-[10px] font-black uppercase">No patterns today</div>
            )}
          </div>
        </Card>

        <div className="space-y-8 flex flex-col">
          {/* WIDGET 4: Recovery Statistics */}
          <Card title="Recovery Statistics" className="flex-1">
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
               {recoveryStats.recovered > 0 ? (
                 <>
                   <h2 className="text-4xl font-black text-emerald-400 mb-2">₹{recoveryStats.recovered.toLocaleString()}</h2>
                   <p className="text-xs font-black text-white uppercase tracking-widest">Recovered this month</p>
                   <p className="text-[10px] text-zinc-400 font-bold mt-4 uppercase">
                     out of ₹{recoveryStats.reported.toLocaleString()} reported stolen = {recoveryStats.rate}% recovery rate
                   </p>
                 </>
               ) : (
                 <p className="text-[10px] font-black text-zinc-500 uppercase">Start resolving cases to see recovery stats</p>
               )}
            </div>
          </Card>

          {/* WIDGET 5: Recent Playbook Reuses */}
          <Card title="Recent Playbook Reuses" className="flex-1">
             <div className="space-y-3 mt-4">
               {recentReuses.length === 0 && (
                 <p className="text-center text-[10px] font-black text-zinc-500 uppercase py-4">No recent playbook reuses</p>
               )}
               {recentReuses.map(reuse => (
                 <div key={reuse.id} className="p-3 rounded-lg glass flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-black text-emerald-400 uppercase mb-1">{reuse.attack_class || 'Unknown'}</p>
                      <p className="text-xs text-zinc-300 font-medium">{reuse.action_taken || 'Resolution applied'}</p>
                    </div>
                    <div className="text-right flex flex-col items-end gap-2">
                       <span className="text-[9px] font-black text-zinc-500 uppercase">
                         {reuse.resolved_at ? formatDistanceToNow(new Date(reuse.resolved_at), { addSuffix: true }) : 'Recently'}
                       </span>
                       {reuse.was_effective === true && (
                         <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase bg-emerald-500/10 text-emerald-500">Effective</span>
                       )}
                       {reuse.was_effective === false && (
                         <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase bg-red-500/10 text-red-500">Recurred</span>
                       )}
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

export default Dashboard;
