import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Zap, Clock, Shield, AlertTriangle, CheckCircle, Server, Download, History, Activity } from 'lucide-react';
import apiClient from '../../utils/apiClient';
import toast from 'react-hot-toast';

const ARIDashboard = ({ user }) => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [activeThreats, setActiveThreats] = useState([]);
  const [memoryStats, setMemoryStats] = useState(null);
  const [historyTimeline, setHistoryTimeline] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [meshStatus, setMeshStatus] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Response Time Stats
      const statsRes = await apiClient('/api/v1/analytics/response-time/');
      if (statsRes.ok) setStats(await statsRes.json());

      // 2. Active Threats
      const threatsRes = await apiClient('/api/v1/threats/?status=pending,active');
      if (threatsRes.ok) {
        const data = await threatsRes.json();
        const threats = data.results || data;
        
        // Batch fetch historical matches
        const threatsWithMatches = await Promise.all(
          threats.map(async (t) => {
            try {
              const mRes = await apiClient(`/api/v1/threats/${t.id}/historical_matches/`);
              if (mRes.ok) {
                const matchData = await mRes.json();
                return { ...t, matchData };
              }
            } catch (e) {
              // Ignore
            }
            return { ...t, matchData: { exact_match: null, category_matches: [] } };
          })
        );
        setActiveThreats(threatsWithMatches);
      }

      // 3. Institutional Memory
      const historyRes = await apiClient('/api/v1/threats/history/');
      if (historyRes.ok) {
        const historyData = await historyRes.json();
        const results = historyData.results || historyData;
        
        // Process into memory grid
        const classes = {};
        let timeline = [];
        results.forEach(record => {
          const ac = record.attack_class || 'Unknown';
          if (!classes[ac]) classes[ac] = { count: 0, reused: 0 };
          classes[ac].count += 1;
          classes[ac].reused += record.times_reused || 0;
          
          if (timeline.length < 10) {
            timeline.push({
              time: new Date(record.resolved_at).toLocaleString(),
              attackClass: ac,
              action: record.action_taken,
              analyst: record.resolved_by?.name || 'System'
            });
          }
        });
        setMemoryStats(classes);
        setHistoryTimeline(timeline);

        // Process into chart data (last 30 days)
        const dailyStats = {};
        results.forEach(record => {
          if (!record.time_to_remediate_hours) return;
          const date = new Date(record.resolved_at).toLocaleDateString();
          if (!dailyStats[date]) dailyStats[date] = { sum: 0, count: 0 };
          dailyStats[date].sum += record.time_to_remediate_hours * 60; // to minutes
          dailyStats[date].count += 1;
        });

        const cData = [];
        const today = new Date();
        for (let i = 29; i >= 0; i--) {
          const d = new Date(today);
          d.setDate(d.getDate() - i);
          const dateStr = d.toLocaleDateString();
          if (dailyStats[dateStr]) {
            cData.push({
              date: dateStr.split('/')[0] + '/' + dateStr.split('/')[1],
              mttr: Math.round(dailyStats[dateStr].sum / dailyStats[dateStr].count)
            });
          } else {
            cData.push({
              date: dateStr.split('/')[0] + '/' + dateStr.split('/')[1],
              mttr: cData.length > 0 ? cData[cData.length - 1].mttr : 280
            });
          }
        }
        setChartData(cData);
      }

      // 5. Offline Mesh
      try {
        const meshRes = await apiClient('/api/v1/agents/status/');
        if (meshRes.ok) {
          setMeshStatus(await meshRes.json());
        } else {
          setMeshStatus(null);
        }
      } catch (e) {
        setMeshStatus(null);
      }

    } catch (err) {
      console.error('Failed to load ARI dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  const applyPastSolution = async (threatId) => {
    try {
      const res = await apiClient(`/api/v1/threats/${threatId}/apply-past-solution/`, {
        method: 'POST'
      });
      if (res.ok) {
        toast.success('Solution applied successfully!');
        fetchDashboardData();
      } else {
        toast.error('Failed to apply solution');
      }
    } catch (e) {
      toast.error('Error applying solution');
    }
  };

  if (loading) {
    return <div className="p-8 text-emerald-500 font-mono animate-pulse">Initializing Response Intelligence...</div>;
  }

  // Section 1 logic
  const resolvedCount = stats?.total_resolved || 0;
  const avgSeconds = stats?.avg_response_seconds || 0;
  const avgDisplay = stats?.avg_response_display || 'N/A';
  const isFast = avgSeconds < 120;
  const isSlow = avgSeconds > 300;
  const counterColor = isFast ? 'text-emerald-500' : (isSlow ? 'text-amber-500' : 'text-zinc-300');

  // Chart calc
  const myAvgMinutes = stats?.avg_response_seconds ? Math.round(stats.avg_response_seconds / 60) : 0;
  const speedMultiplier = myAvgMinutes > 0 ? Math.round(280 / myAvgMinutes) : 0;

  return (
    <div className="bg-black min-h-screen text-white font-mono p-6 space-y-8">
      
      {/* SECTION 1: LIVE THREAT RESPONSE COUNTER */}
      <section className="bg-zinc-950 border border-emerald-500/20 p-8 rounded relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
        <div className="relative z-10 flex flex-col items-center justify-center text-center space-y-4">
          <h1 className={`text-6xl md:text-8xl font-bold tracking-tighter ${counterColor} animate-[pulse_3s_ease-in-out_infinite]`}>
            {resolvedCount}
          </h1>
          <h2 className="text-xl text-zinc-300 uppercase tracking-widest">Threats Resolved by Your Organization</h2>
          <div className="text-zinc-500 flex items-center space-x-2">
            <Clock size={16} />
            <span>Average resolution time: <span className={counterColor}>{avgDisplay}</span></span>
            <span className="text-xs ml-2 opacity-50">(Industry avg: 280 min)</span>
          </div>
        </div>
      </section>

      {/* SECTION 2: ACTIVE THREATS WITH MATCH STATUS */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-emerald-500 border-b border-emerald-500/20 pb-2">Active Threats — Response Status</h2>
        <div className="bg-zinc-950 border border-emerald-500/10 rounded overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-zinc-900/50 text-zinc-400">
              <tr>
                <th className="p-4 font-normal">Threat</th>
                <th className="p-4 font-normal">Type</th>
                <th className="p-4 font-normal">Attack Class</th>
                <th className="p-4 font-normal">ML Confidence</th>
                <th className="p-4 font-normal">Match Status</th>
                <th className="p-4 font-normal text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-500/10">
              {activeThreats.length === 0 && (
                <tr><td colSpan="6" className="p-8 text-center text-zinc-500">No active threats right now.</td></tr>
              )}
              {activeThreats.map((threat) => {
                const exact = threat.matchData?.exact_match;
                const category = threat.matchData?.category_matches?.length > 0;
                
                let badge = <span className="bg-zinc-800 text-zinc-400 px-2 py-1 rounded text-xs flex items-center w-fit"><History size={12} className="mr-1"/> No History Yet</span>;
                let btn = <button className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1 rounded transition-colors text-xs">📝 Resolve & Learn</button>;
                
                if (exact) {
                  badge = <span className="bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded text-xs flex items-center w-fit"><CheckCircle size={12} className="mr-1"/> Exact Fix Available</span>;
                  btn = <button onClick={() => applyPastSolution(threat.id)} className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 rounded flex items-center ml-auto transition-colors text-xs"><Zap size={12} className="mr-1"/> Apply Fix</button>;
                } else if (category) {
                  badge = <span className="bg-amber-500/20 text-amber-400 px-2 py-1 rounded text-xs flex items-center w-fit"><AlertTriangle size={12} className="mr-1"/> Similar Fix Available</span>;
                  btn = <button onClick={() => applyPastSolution(threat.id)} className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 rounded flex items-center ml-auto transition-colors text-xs"><Zap size={12} className="mr-1"/> Apply Fix</button>;
                }

                return (
                  <tr key={threat.id} className="hover:bg-zinc-900/30">
                    <td className="p-4 font-medium">{threat.value}</td>
                    <td className="p-4 text-zinc-400">{threat.ioc_type}</td>
                    <td className="p-4 text-zinc-400">{threat.attack_class || 'Unknown'}</td>
                    <td className="p-4 text-zinc-400">{(threat.ml_confidence * 100).toFixed(1)}%</td>
                    <td className="p-4">{badge}</td>
                    <td className="p-4 text-right">{btn}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* SECTION 3: INSTITUTIONAL MEMORY VISUALIZATION */}
        <section className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-emerald-500">Your Organization's Threat Memory</h2>
            <p className="text-zinc-500 text-sm">Every resolved threat makes your team smarter</p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {memoryStats && Object.entries(memoryStats).map(([className, data]) => (
              <div key={className} className="bg-zinc-950 border border-emerald-500/10 p-4 rounded flex flex-col">
                <span className="text-3xl font-bold text-white">{data.count}</span>
                <span className="text-xs text-zinc-400 uppercase tracking-wider mb-2">{className} learned</span>
                <span className="text-xs text-emerald-500/70">{data.reused} times auto-applied</span>
                <div className="mt-auto pt-2 w-full bg-zinc-900 h-1 rounded overflow-hidden">
                  <div className="bg-emerald-500 h-full" style={{ width: `${Math.min(100, data.reused * 10)}%` }}></div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-zinc-950 border border-emerald-500/10 rounded p-4">
            <h3 className="text-sm text-zinc-400 uppercase tracking-widest mb-4">Recent Resolutions</h3>
            <div className="space-y-3">
              {historyTimeline.map((item, idx) => (
                <div key={idx} className="flex items-center text-xs text-zinc-500">
                  <span className="w-32 truncate">{item.time}</span>
                  <span className="text-emerald-500 w-24 truncate">{item.attackClass}</span>
                  <span className="flex-1 truncate">{item.action}</span>
                  <span className="w-24 text-right truncate">by {item.analyst}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: RESPONSE TIME TREND */}
        <section className="space-y-4 flex flex-col">
          <div>
            <h2 className="text-2xl font-bold text-emerald-500">Response Time Getting Faster</h2>
            <p className="text-zinc-500 text-sm">Each resolution teaches the system. Watch your MTTR drop.</p>
          </div>
          
          <div className="bg-zinc-950 border border-emerald-500/10 p-4 rounded flex-1 flex flex-col">
            <div className="flex-1 min-h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorMttr" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#52525b" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#52525b" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#10b98133', color: '#fff' }}
                    itemStyle={{ color: '#10b981' }}
                  />
                  <ReferenceLine y={280} stroke="#52525b" strokeDasharray="3 3" label={{ position: 'top', value: 'Industry Avg (280m)', fill: '#52525b', fontSize: 10 }} />
                  <Area type="monotone" dataKey="mttr" name="Your MTTR (min)" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorMttr)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            
            <div className="mt-4 pt-4 border-t border-emerald-500/10 text-center">
              {speedMultiplier > 1 ? (
                <div className="text-emerald-400 font-medium">🏆 Your team resolves threats {speedMultiplier}x faster than the industry average</div>
              ) : (
                <div className="text-zinc-400 font-medium">Keep resolving threats to improve your MTTR!</div>
              )}
            </div>
          </div>
        </section>

      </div>

      {/* SECTION 5: OFFLINE MESH STATUS */}
      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-emerald-500">Offline Resilience — Bluetooth Mesh</h2>
          <p className="text-zinc-500 text-sm">Your team stays coordinated even when attackers cut the internet</p>
        </div>

        {meshStatus ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div className="bg-zinc-950 border border-emerald-500/10 p-4 rounded text-center">
              <div className="text-xs text-zinc-500 uppercase">Mesh Status</div>
              <div className="text-emerald-500 font-bold mt-1 flex items-center justify-center"><Activity size={16} className="mr-2"/> ACTIVE</div>
            </div>
            <div className="bg-zinc-950 border border-emerald-500/10 p-4 rounded text-center">
              <div className="text-xs text-zinc-500 uppercase">Devices in Mesh</div>
              <div className="text-xl font-bold mt-1 text-white">{meshStatus.device_count || 0}</div>
            </div>
            <div className="bg-zinc-950 border border-emerald-500/10 p-4 rounded text-center">
              <div className="text-xs text-zinc-500 uppercase">Queued Offline Packets</div>
              <div className="text-xl font-bold mt-1 text-white">{meshStatus.queued_packets || 0}</div>
            </div>
            <div className="bg-zinc-950 border border-emerald-500/10 p-4 rounded text-center">
              <div className="text-xs text-zinc-500 uppercase">Last Sync</div>
              <div className="text-sm font-bold mt-1 text-zinc-300">{meshStatus.last_sync ? new Date(meshStatus.last_sync).toLocaleTimeString() : 'N/A'}</div>
            </div>
          </div>
        ) : (
          <div className="bg-zinc-950 border border-emerald-500/10 border-dashed p-8 rounded flex flex-col items-center justify-center text-center space-y-4">
            <div className="p-4 bg-zinc-900 rounded-full text-zinc-500"><Server size={32} /></div>
            <div>
              <h3 className="text-lg font-medium text-white">No agents connected yet</h3>
              <p className="text-zinc-500 text-sm max-w-md mx-auto mt-2">Download the mobile agent to add devices to the mesh. Secure offline capabilities will activate automatically.</p>
            </div>
            <a href="/api/v1/agents/download/" className="inline-flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded transition-colors text-sm">
              <Download size={16} className="mr-2" /> Download Agent APK
            </a>
          </div>
        )}

      </section>

    </div>
  );
};

export default ARIDashboard;
