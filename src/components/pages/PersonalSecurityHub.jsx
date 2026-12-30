import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, ShieldAlert, Activity, Smartphone, Laptop, CheckCircle, Search, Microscope, AlertTriangle } from 'lucide-react';
import apiClient from '../../utils/apiClient';
import { LoadingScreen } from '../ui/Common';
import toast from 'react-hot-toast';

const PersonalSecurityHub = ({ navigate }) => {
  const [stats, setStats] = useState({
    threats_blocked: 0,
    devices_online: 0,
    health_score: 100,
    active_alerts: 0
  });
  const [loading, setLoading] = useState(true);
  const [recentEvents, setRecentEvents] = useState([]);

  useEffect(() => {
    const fetchRealData = async () => {
      try {
        const [agentsRes, dashboardRes, threatsRes] = await Promise.all([
          apiClient('/api/v1/agents/'),
          apiClient('/api/v1/analytics/dashboard/'),
          apiClient('/api/v1/threats/')
        ]);

        const agentsData = await agentsRes.json();
        const dashboardData = await dashboardRes.json();
        const threatsData = await threatsRes.json();
        
        let devicesOnline = 0;
        if (agentsData && agentsData.results) {
          devicesOnline = agentsData.results.filter(a => a.status === 'online').length;
        }

        setStats({
          threats_blocked: dashboardData.kpis?.threats_blocked || 0,
          devices_online: devicesOnline,
          health_score: dashboardData.total_threats > 0 ? Math.max(0, 100 - (dashboardData.kpis?.active_threats || 0) * 2) : 100,
          active_alerts: dashboardData.kpis?.active_threats || 0
        });

        if (threatsData && threatsData.results) {
          const formattedEvents = threatsData.results.slice(0, 5).map(threat => ({
            id: threat.id,
            title: threat.ioc_type ? `${threat.ioc_type.toUpperCase()} Detected` : 'Threat Detected',
            desc: `Suspicious activity detected: ${threat.value}`,
            device: 'CyberGuardian Endpoint',
            time: new Date(threat.first_seen).toLocaleString(),
            type: threat.severity === 'critical' ? 'block' : threat.severity === 'high' ? 'alert' : 'info'
          }));
          setRecentEvents(formattedEvents.length ? formattedEvents : [
            { id: 0, title: 'System Secure', desc: 'No recent threats detected on your endpoints.', device: 'All Systems', time: 'Just now', type: 'info' }
          ]);
        }

      } catch (e) {
        console.error("Failed to fetch dashboard data", e);
      } finally {
        setLoading(false);
      }
    };
    fetchRealData();
    const interval = setInterval(fetchRealData, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <LoadingScreen />;

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400 mb-2 tracking-tight">
            Personal Security Hub
          </h1>
          <p className="text-zinc-400 font-medium tracking-wide">
            Your devices are currently being protected by CyberGuardian.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl glass-card flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-sm font-bold text-emerald-400">System Online</span>
          </div>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Health Score */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-6 rounded-2xl glass-card relative overflow-hidden group"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Activity className="w-6 h-6" />
            </div>
            <span className="text-emerald-400 text-sm font-bold bg-emerald-500/10 px-2 py-1 rounded">Secure</span>
          </div>
          <h3 className="text-4xl font-black text-zinc-100 mb-1">{stats.health_score}%</h3>
          <p className="text-sm text-zinc-400 font-medium">Device Health Score</p>
        </motion.div>

        {/* Threats Blocked */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-6 rounded-2xl glass-card relative overflow-hidden group"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400">
              <Shield className="w-6 h-6" />
            </div>
          </div>
          <h3 className="text-4xl font-black text-zinc-100 mb-1">{stats.threats_blocked}</h3>
          <p className="text-sm text-zinc-400 font-medium">Threats Blocked</p>
        </motion.div>

        {/* Devices Protected */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="p-6 rounded-2xl glass-card relative overflow-hidden group cursor-pointer"
          onClick={() => navigate('device-management')}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 flex -space-x-2">
              <Smartphone className="w-6 h-6 relative z-10" />
              <Laptop className="w-6 h-6 opacity-70" />
            </div>
          </div>
          <h3 className="text-4xl font-black text-zinc-100 mb-1">{stats.devices_online}</h3>
          <p className="text-sm text-zinc-400 font-medium">Devices Protected</p>
        </motion.div>

        {/* Active Alerts */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="p-6 rounded-2xl glass-card relative overflow-hidden group"
          style={stats.active_alerts > 0 ? { borderColor: 'rgba(239,68,68,0.3)', boxShadow: '0 0 20px rgba(239,68,68,0.1)' } : {}}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 rounded-xl bg-red-500/10 text-red-400">
              <ShieldAlert className="w-6 h-6" />
            </div>
          </div>
          <h3 className="text-4xl font-black text-zinc-100 mb-1">{stats.active_alerts}</h3>
          <p className="text-sm text-zinc-400 font-medium">Active Alerts</p>
        </motion.div>
      </div>

      {/* Quick Actions & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Quick Actions */}
        <div className="lg:col-span-1 space-y-4">
          <h2 className="text-xl font-bold text-zinc-100 mb-4 tracking-wide flex items-center gap-2">
            <Search className="w-5 h-5 text-emerald-400" /> Quick Actions
          </h2>
          
          <button 
            onClick={() => navigate('analyzer/sandbox')}
            className="w-full text-left p-5 rounded-2xl glass-card hover:bg-zinc-800/50 transition-all group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex items-center gap-4 relative z-10">
              <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
                <Microscope className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-zinc-100 group-hover:text-emerald-400 transition-colors">Detonate File</h4>
                <p className="text-xs text-zinc-400 mt-1">Safely scan a suspicious app or file.</p>
              </div>
            </div>
          </button>

          <button 
            onClick={() => navigate('device-management')}
            className="w-full text-left p-5 rounded-2xl glass-card hover:bg-zinc-800/50 transition-all group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex items-center gap-4 relative z-10">
              <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-zinc-100 group-hover:text-purple-400 transition-colors">Manage Devices</h4>
                <p className="text-xs text-zinc-400 mt-1">View connected phones and computers.</p>
              </div>
            </div>
          </button>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-bold text-zinc-100 mb-4 tracking-wide flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-400" /> Recent Protection Events
          </h2>
          
          <div className="glass-card rounded-2xl p-2">
            {recentEvents.map((event, idx) => (
              <div key={event.id} className={`p-4 rounded-xl flex gap-4 ${idx !== recentEvents.length - 1 ? 'border-b border-zinc-800/50' : ''}`}>
                <div className="flex-shrink-0 mt-1">
                  {event.type === 'block' && <ShieldAlert className="w-5 h-5 text-red-400" />}
                  {event.type === 'info' && <CheckCircle className="w-5 h-5 text-emerald-400" />}
                  {event.type === 'alert' && <AlertTriangle className="w-5 h-5 text-amber-400" />}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <h4 className="font-bold text-zinc-200">{event.title}</h4>
                    <span className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">{event.time}</span>
                  </div>
                  <p className="text-sm text-zinc-400 mt-1">{event.desc}</p>
                  <p className="text-xs font-semibold text-zinc-500 mt-2 bg-zinc-900/50 inline-block px-2 py-1 rounded">
                    {event.device}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};

export default PersonalSecurityHub;
