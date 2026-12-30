import React, { useState, useMemo } from 'react';
import { Trophy } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip 
} from 'recharts';
import Card from '../ui/Card';

const ReputationLedger = () => {
  const [selected, setSelected] = useState(null);

  const leaderboard = Array.from({ length: 15 }, (_, i) => ({
    rank: i + 1,
    address: `0x${i}234...${i}abc`,
    score: 1000 - i * 40 + Math.floor(Math.random() * 41) - 20,
    submissions: 200 - i * 10,
    falsePositives: i * 2,
    badge: i === 0 ? 'Elite Validator' : i < 3 ? 'Expert Auditor' : i < 7 ? 'Contributor' : 'New Member',
    accuracy: (100 - (i * 2 / (200 - i * 10)) * 100).toFixed(1)
  }));

  const chartData = useMemo(() => {
    if (!selected) return [];
    let base = selected.score - 50;
    return Array.from({ length: 30 }, (_, i) => {
      base += Math.random() * 8 - 3;
      return { day: i + 1, score: Math.floor(base) };
    });
  }, [selected]);

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-700">
      <motion.div 
        initial={{ scale: 0.98, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="p-8 rounded-2xl bg-gradient-to-br from-emerald-950/40 to-black border-2 border-yellow-500/20 relative overflow-hidden group shadow-2xl shadow-yellow-500/5"
      >
        <div className="absolute top-0 right-0 p-4">
          <Trophy className="w-16 h-16 text-yellow-500/10 group-hover:text-yellow-500/20 transition-all duration-700 rotate-12" />
        </div>
        <div className="relative flex flex-col md:flex-row items-center gap-8">
          <div className="flex flex-col items-center">
            <span className="text-4xl mb-2">🥇</span>
            <span className="text-[10px] font-black text-yellow-500 uppercase tracking-widest">Rank #1 Contributor</span>
          </div>
          <div className="flex-1 text-center md:text-left">
            <h2 className="text-3xl font-black text-white mb-1 uppercase tracking-tighter">{leaderboard[0].address}</h2>
            <p className="text-emerald-500 font-bold text-sm uppercase tracking-[0.3em]">Status: {leaderboard[0].badge}</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { label: 'Score', value: leaderboard[0].score, color: 'text-yellow-500' },
              { label: 'Accuracy', value: `${leaderboard[0].accuracy}%`, color: 'text-emerald-500' },
              { label: 'Submissions', value: leaderboard[0].submissions, color: 'text-white' },
              { label: 'F. Positives', value: leaderboard[0].falsePositives, color: 'text-zinc-500' }
            ].map(s => (
              <div key={s.label}>
                <p className="text-[8px] font-black text-zinc-600 uppercase mb-1">{s.label}</p>
                <p className={`text-xl font-black ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      <Card title="Network Leaderboard" subtitle="Live reputation hierarchy">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-separate border-spacing-y-1">
            <thead className="text-[9px] font-black text-zinc-700 uppercase tracking-widest px-4">
              <tr>
                <th className="px-6 py-4">Rank</th>
                <th className="px-4 py-4">Wallet Address</th>
                <th className="px-4 py-4">Score</th>
                <th className="px-4 py-4">Submissions</th>
                <th className="px-4 py-4">False Positives</th>
                <th className="px-4 py-4">Accuracy</th>
                <th className="px-4 py-4">Badge</th>
              </tr>
            </thead>
            <tbody className="px-4">
              {leaderboard.map((u) => (
                <tr 
                  key={u.rank}
                  onClick={() => setSelected(selected?.rank === u.rank ? null : u)}
                  className={`cursor-pointer transition-all border border-transparent ${selected?.rank === u.rank ? 'bg-emerald-950/20 border-emerald-500/30' : 'hover:bg-emerald-950/5'}`}
                >
                  <td className="px-6 py-4">
                    {u.rank <= 3 ? (
                      <span className="text-xl">{['🥇', '🥈', '🥉'][u.rank-1]}</span>
                    ) : (
                      <span className="text-xs font-black text-zinc-700">#{u.rank}</span>
                    )}
                  </td>
                  <td className="px-4 py-4 font-mono text-xs text-emerald-500/80 font-bold">{u.address}</td>
                  <td className="px-4 py-4 font-black text-white">{u.score}</td>
                  <td className="px-4 py-4 font-bold text-zinc-400">{u.submissions}</td>
                  <td className="px-4 py-4 font-bold text-zinc-600">{u.falsePositives}</td>
                  <td className="px-4 py-4 font-black text-emerald-600">{u.accuracy}%</td>
                  <td className="px-4 py-4 text-right">
                    <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter border ${u.rank === 1 ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30' : 'bg-emerald-900/10 text-emerald-500 border-emerald-500/20'}`}>
                      {u.badge}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <AnimatePresence>
        {selected && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <Card title={`Score History — ${selected.address}`} subtitle="30-day reputation trajectory">
              <div className="h-72 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#064e3b" vertical={false} opacity={0.1} />
                    <XAxis dataKey="day" stroke="#064e3b" fontSize={10} axisLine={false} tickLine={false} />
                    <YAxis stroke="#064e3b" fontSize={10} axisLine={false} tickLine={false} domain={['dataMin - 10', 'dataMax + 10']} />
                    <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #064e3b', borderRadius: '8px', fontSize: '10px' }} />
                    <Area type="monotone" dataKey="score" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#scoreGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ReputationLedger;
