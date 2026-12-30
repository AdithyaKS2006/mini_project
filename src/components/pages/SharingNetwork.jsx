import React, { useState, useEffect } from 'react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import { LoadingScreen } from '../ui/Common';
import { Network, Users, ShieldAlert, CheckCircle, XCircle } from 'lucide-react';
import apiClient from '../../utils/apiClient';
import toast from 'react-hot-toast';

const SharingNetwork = () => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      const response = await apiClient.get('/sharing/groups/');
      setGroups(response.data);
    } catch (error) {
      toast.error('Failed to load sharing networks');
    } finally {
      setLoading(false);
    }
  };

  const toggleMembership = async (group) => {
    try {
      if (group.is_member) {
        await apiClient.post(`/sharing/groups/${group.id}/leave/`);
        toast.success(`Left ${group.name}`);
      } else {
        await apiClient.post(`/sharing/groups/${group.id}/join/`);
        toast.success(`Joined ${group.name}`);
      }
      fetchGroups();
    } catch (error) {
      toast.error('Failed to update membership status');
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-black text-emerald-500 uppercase tracking-tight flex items-center gap-3">
            <Network className="w-8 h-8" />
            Cross-Organization Sharing
          </h1>
          <p className="text-zinc-400 mt-2">Join trusted networks to share and receive threat intelligence automatically.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {groups.map(group => (
          <Card key={group.id} className="border-emerald-900/30 bg-black/40 backdrop-blur-md">
            <div className="border-b border-emerald-900/30 flex justify-between items-start p-4">
              <div>
                <h3 className="text-xl text-emerald-400 font-bold">{group.name}</h3>
                <div className="text-xs text-zinc-500 mt-1 flex items-center gap-2">
                  <Users className="w-3 h-3" /> {group.members_count} member organizations
                </div>
              </div>
              <Badge variant={group.is_member ? "success" : "neutral"}>
                {group.is_member ? 'Joined' : 'Available'}
              </Badge>
            </div>
            <div className="pt-4 p-4">
              <p className="text-sm text-zinc-300 mb-6">{group.description || 'No description provided.'}</p>
              
              <div className="flex justify-end mt-4">
                <button
                  onClick={() => toggleMembership(group)}
                  className={`px-4 py-2 text-sm font-bold uppercase rounded-lg border transition-all ${
                    group.is_member 
                      ? 'border-red-900/50 text-red-500 hover:bg-red-900/20' 
                      : 'border-emerald-500 text-emerald-500 hover:bg-emerald-900/20'
                  }`}
                >
                  {group.is_member ? 'Leave Network' : 'Join Network'}
                </button>
              </div>
            </div>
          </Card>
        ))}
        {groups.length === 0 && (
          <div className="col-span-full p-12 text-center text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
            No sharing networks available at this time.
          </div>
        )}
      </div>
    </div>
  );
};

export default SharingNetwork;
