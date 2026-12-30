import React, { useState, useEffect } from 'react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import { LoadingScreen } from '../ui/Common';
import { Network, Activity, AlertTriangle, Box, Link } from 'lucide-react';
import apiClient from '../../utils/apiClient';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

const getNodeIcon = (type) => {
  if (type === 'ioc') return <Activity className="w-4 h-4" />;
  if (type === 'incident') return <AlertTriangle className="w-4 h-4" />;
  if (type === 'asset') return <Box className="w-4 h-4" />;
  return <Link className="w-4 h-4" />;
};

const getSeverityColor = (severity) => {
  if (severity === 'critical') return 'text-red-500 bg-red-500/20 border-red-500';
  if (severity === 'high') return 'text-orange-500 bg-orange-500/20 border-orange-500';
  if (severity === 'medium') return 'text-yellow-500 bg-yellow-500/20 border-yellow-500';
  if (severity === 'low') return 'text-blue-500 bg-blue-500/20 border-blue-500';
  return 'text-emerald-500 bg-emerald-500/20 border-emerald-500';
};

const CorrelationGraph = ({ iocId }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!iocId) return;
    
    const fetchGraph = async () => {
      try {
        setLoading(true);
        const res = await apiClient.post('/analytics/correlate/', { ioc_id: iocId });
        
        // Calculate radial positions
        const width = 800;
        const height = 600;
        const centerX = width / 2;
        const centerY = height / 2;
        
        const rootId = res.data.root_ioc;
        const radius = 220;
        
        const positionedNodes = res.data.nodes.map((node, i) => {
          if (node.id === rootId) {
            return { ...node, x: centerX, y: centerY };
          }
          const angle = (i / (res.data.nodes.length - 1)) * 2 * Math.PI;
          return {
            ...node,
            x: centerX + radius * Math.cos(angle),
            y: centerY + radius * Math.sin(angle)
          };
        });

        setData({ ...res.data, nodes: positionedNodes });
      } catch (err) {
        toast.error('Failed to load correlation data');
      } finally {
        setLoading(false);
      }
    };
    
    fetchGraph();
  }, [iocId]);

  if (loading) return <div className="h-96 flex items-center justify-center border border-emerald-900/30 rounded-xl bg-black/40"><LoadingScreen /></div>;
  if (!data || data.nodes.length === 0) return <div className="h-96 flex items-center justify-center text-zinc-500 border border-emerald-900/30 rounded-xl bg-black/40">No correlations found.</div>;

  return (
    <Card className="border-emerald-900/30 bg-black/40 backdrop-blur-md overflow-hidden relative">
      <div className="border-b border-emerald-900/30 p-4">
        <div className="flex justify-between items-center">
          <h3 className="text-xl text-emerald-400 font-bold flex items-center gap-2">
            <Network className="w-5 h-5" /> Cross-Vector Correlation
          </h3>
          <Badge variant="success">Score: {data.correlation_score}</Badge>
        </div>
      </div>
      <div className="p-0 relative overflow-x-auto">
        <div style={{ width: 800, height: 600, minWidth: 800 }} className="relative mx-auto bg-grid-zinc-900/[0.04]">
          {/* Edges */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {data.edges.map((edge, i) => {
              const sourceNode = data.nodes.find(n => n.id === edge.source);
              const targetNode = data.nodes.find(n => n.id === edge.target);
              if (!sourceNode || !targetNode) return null;
              
              return (
                <motion.line
                  key={`edge-${i}`}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 0.3 }}
                  transition={{ duration: 1, delay: 0.5 + (i * 0.1) }}
                  x1={sourceNode.x}
                  y1={sourceNode.y}
                  x2={targetNode.x}
                  y2={targetNode.y}
                  stroke="#10b981"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
              );
            })}
          </svg>
          
          {/* Nodes */}
          {data.nodes.map((node, i) => {
            const isRoot = node.id === data.root_ioc;
            return (
              <motion.div
                key={node.id}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', delay: i * 0.1 }}
                style={{
                  position: 'absolute',
                  left: node.x - 60, // offset by half width
                  top: node.y - 30,  // offset by half height
                  width: 120
                }}
                className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center shadow-lg cursor-pointer hover:scale-110 transition-transform ${getSeverityColor(node.severity)} ${isRoot ? 'ring-2 ring-white ring-offset-2 ring-offset-black z-10' : ''}`}
                title={`${node.type}: ${node.label}`}
              >
                <div className="mb-1">{getNodeIcon(node.type)}</div>
                <div className="text-[10px] font-bold leading-tight truncate w-full uppercase">
                  {node.label}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </Card>
  );
};

export default CorrelationGraph;
