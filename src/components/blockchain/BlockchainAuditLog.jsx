import React, { useState, useMemo } from 'react';
import { History } from 'lucide-react';
import Card from '../ui/Card';
import DataTable from '../ui/DataTable';
import { MOCK_BLOCKCHAIN_TXS } from '../../constants';

const BlockchainAuditLog = () => {
  const [filter, setFilter] = useState('All');

  // Basic action type filtration
  const filteredLogs = useMemo(() => {
    return MOCK_BLOCKCHAIN_TXS.filter(tx => {
      return filter === 'All' || tx.action.toLowerCase().includes(filter.toLowerCase());
    });
  }, [filter]);

  // Unified DataTable Columns Spec
  const columns = useMemo(() => [
    {
      key: 'id',
      label: 'Event ID',
      render: (val) => <span className="text-[10px] font-bold text-zinc-400">#{val}</span>
    },
    {
      key: 'hash',
      label: 'TX Hash',
      render: (val) => <span className="font-mono text-[10px] text-emerald-500 font-bold">{val}</span>
    },
    {
      key: 'action',
      label: 'Action Type',
      render: (val) => (
        <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase bg-zinc-900 text-zinc-400 border border-zinc-800 tracking-tighter">
          {val}
        </span>
      )
    },
    {
      key: 'timestamp',
      label: 'Timestamp',
      render: (val) => <span className="text-[10px] font-bold text-zinc-500">{new Date(val).toLocaleString()}</span>
    },
    {
      key: 'sequencer',
      label: 'Sequencer',
      render: () => <span className="text-[10px] font-mono text-zinc-600 uppercase">Sequencer Node-012</span>
    },
    {
      key: 'actions',
      label: 'Details',
      render: () => (
        <button 
          onClick={(e) => {
            e.stopPropagation();
            alert("Cryptographic integrity trace verified for selected ledger block.");
          }}
          className="text-[9px] font-black text-emerald-500 uppercase tracking-widest hover:text-white transition-colors"
        >
          View Trace
        </button>
      )
    }
  ], []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-black/40 p-6 rounded-2xl border border-emerald-900/20">
        <div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tighter flex items-center gap-3">
            <History className="w-6 h-6 text-emerald-500" />
            Immutable Audit Trail
          </h2>
          <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mt-1">Full protocol history and event sequencing</p>
        </div>
      </div>

      {/* Action Filters Bar */}
      <div className="flex flex-wrap gap-2">
        {['All', 'validateThreat', 'anchorEvidence', 'updateReputation', 'grantRole'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest border transition-all 
              ${filter === f 
                ? 'bg-emerald-500 text-black border-emerald-500' 
                : 'bg-zinc-950 text-zinc-500 border-zinc-900 hover:border-emerald-900'}`}
          >
            {f === 'All' ? 'All Activity' : f}
          </button>
        ))}
      </div>

      {/* Main Ledger Event Log */}
      <Card title="System-Wide Event Log" subtitle="Filtered protocol activity feed">
        <div className="mt-4">
          <DataTable
            columns={columns}
            data={filteredLogs}
            pageSize={10}
            selectable={false}
          />
        </div>
      </Card>
    </div>
  );
};

export default React.memo(BlockchainAuditLog);
