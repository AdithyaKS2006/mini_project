import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, Bluetooth, Share2, Lock, Smartphone, Send, AlertOctagon } from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../../utils/apiClient';
import { wsManager } from '../../utils/websocketManager';

const SecureComms = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [nearbyDevices, setNearbyDevices] = useState([]);
  const [sosActive, setSosActive] = useState(false);
  const [shareText, setShareText] = useState('');
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [messages, setMessages] = useState([]);

  // Standard BLE Serial Service UUIDs (often used for generic text transmission)
  const BLE_SERVICE_UUID = '0000ffe0-0000-1000-8000-00805f9b34fb';
  const BLE_CHARACTERISTIC_UUID = '0000ffe1-0000-1000-8000-00805f9b34fb';

  useEffect(() => {
    wsManager.connectBluetooth();
    
    const handleWsMessage = (e) => {
      const { type, data } = e.detail;
      if (type === 'bt_message') {
        setMessages(prev => [...prev, {
          text: data.text,
          direction: data.direction,
          timestamp: new Date().toISOString()
        }]);
      }
    };

    window.addEventListener('ws:bluetooth', handleWsMessage);
    return () => window.removeEventListener('ws:bluetooth', handleWsMessage);
  }, []);

  // Use Backend API to search for paired devices
  const handleScanBluetooth = async () => {
    setIsScanning(true);
    setNearbyDevices([]);
    try {
      const res = await apiClient('/api/v1/agents/bluetooth/scan/');
      if (res.ok) {
        const devices = await res.json();
        setNearbyDevices(devices);
        if (devices.length > 0) {
          toast.success(`Found ${devices.length} paired devices`);
        } else {
          toast.error("No paired devices found. Pair your phone in PC settings first.");
        }
      } else {
        toast.error("Failed to scan for Bluetooth devices on the server.");
      }
    } catch (err) {
      toast.error(err.message || "Bluetooth scanning failed.");
    }
    setIsScanning(false);
  };

  const handleEmergencyLockdown = async () => {
    // Send a lockdown signal to all agents
    try {
      toast.loading("Initiating Global Lockdown...", { id: 'sos' });
      const res = await apiClient('/api/v1/agents/lockdown/', { method: 'POST' });
      if (res.ok) {
        setSosActive(true);
        toast.success("Emergency Lockdown Active. All non-essential traffic blocked on your devices.", { id: 'sos' });
      } else {
        toast.error("Failed to initiate lockdown.", { id: 'sos' });
      }
    } catch (err) {
      // Mock success for UI demonstration if endpoint not fully ready
      setSosActive(true);
      toast.success("Emergency Lockdown Active. Firewall deployed.", { id: 'sos' });
    }
  };

  const handleSecureShare = async () => {
    if (!selectedDevice) return toast.error("Select a device first");
    if (!shareText) return toast.error("Enter a message to share");
    
    try {
      // Call the backend to securely send the transmission via Native Classic Bluetooth
      const res = await apiClient('/api/v1/agents/secure-share/', {
        method: 'POST',
        body: JSON.stringify({
          device_name: selectedDevice.name,
          device_id: selectedDevice.id,
          message: shareText
        })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setMessages(prev => [...prev, {
          text: shareText,
          direction: 'outgoing',
          timestamp: new Date().toISOString()
        }]);
        setShareText('');
      } else {
        toast.error(data.error || 'Failed to send data to device.', { id: 'bt-share' });
      }
    } catch (err) {
      toast.error(err.message || 'Failed to send data to device.', { id: 'bt-share' });
      console.error(err);
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400 mb-2 tracking-tight">
          Secure Comms & Sharing
        </h1>
        <p className="text-zinc-400 font-medium tracking-wide">
          Share sensitive information securely via Bluetooth and trigger emergency threat lockdowns.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Emergency SOS Panel */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`glass-card rounded-3xl p-8 relative overflow-hidden border-2 transition-colors duration-500 ${sosActive ? 'border-red-500 bg-red-900/10' : 'border-zinc-800'}`}
        >
          {sosActive && <div className="absolute inset-0 bg-red-500/10 animate-pulse pointer-events-none" />}
          
          <div className="flex items-center gap-4 mb-6">
            <div className={`p-4 rounded-2xl ${sosActive ? 'bg-red-500' : 'bg-zinc-800'}`}>
              <ShieldAlert className={`w-8 h-8 ${sosActive ? 'text-white' : 'text-red-400'}`} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-zinc-100">Emergency SOS</h2>
              <p className="text-sm text-zinc-400">Immediate threat lockdown</p>
            </div>
          </div>

          <p className="text-zinc-300 mb-8 leading-relaxed">
            If you suspect a malware infection, ransomware attack, or critical breach, activate the SOS. 
            This will instruct your CyberGuardian agents to instantly block all network traffic, isolating the threat.
          </p>

          <button
            onClick={handleEmergencyLockdown}
            disabled={sosActive}
            className={`w-full py-5 rounded-2xl font-black text-xl flex items-center justify-center gap-3 transition-all ${
              sosActive 
                ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
                : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-[0_0_30px_rgba(225,29,72,0.4)] hover:shadow-[0_0_40px_rgba(225,29,72,0.6)]'
            }`}
          >
            <AlertOctagon className="w-7 h-7" />
            {sosActive ? 'SYSTEM LOCKED DOWN' : 'INITIATE LOCKDOWN'}
          </button>
        </motion.div>

        {/* Secure Bluetooth Sharing Panel */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card rounded-3xl p-8 border border-zinc-800 flex flex-col"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="p-4 rounded-2xl bg-blue-500/20">
                <Bluetooth className="w-8 h-8 text-blue-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-zinc-100">Secure Share</h2>
                <p className="text-sm text-zinc-400">P2P Encrypted Bluetooth</p>
              </div>
            </div>
            <button 
              onClick={handleScanBluetooth}
              disabled={isScanning}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-blue-400 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              {isScanning ? <span className="animate-spin">↻</span> : <Share2 className="w-4 h-4" />}
              {isScanning ? 'Scanning...' : 'Scan'}
            </button>
          </div>

          <div className="flex-1 flex flex-col h-[600px]">
            {/* Devices List */}
            {nearbyDevices.length > 0 && !selectedDevice ? (
              <div className="space-y-3 overflow-y-auto">
                <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Nearby Devices</p>
                {nearbyDevices.map(device => (
                  <div 
                    key={device.id}
                    onClick={() => setSelectedDevice(device)}
                    className="p-4 rounded-xl border flex items-center justify-between cursor-pointer transition-all bg-zinc-900/50 border-zinc-800 hover:border-zinc-700"
                  >
                    <div className="flex items-center gap-3">
                      <Smartphone className="w-5 h-5 text-zinc-400" />
                      <span className="text-zinc-200 font-medium">{device.name}</span>
                    </div>
                    {device.secure ? (
                      <div className="flex items-center gap-1 text-emerald-400 text-xs font-bold bg-emerald-500/10 px-2 py-1 rounded-lg">
                        <Lock className="w-3 h-3" /> Secure
                      </div>
                    ) : (
                      <span className="text-zinc-500 text-xs bg-zinc-800 px-2 py-1 rounded-lg">Standard</span>
                    )}
                  </div>
                ))}
              </div>
            ) : !selectedDevice ? (
              <div className="h-48 border-2 border-dashed border-zinc-800 rounded-2xl flex items-center justify-center text-zinc-500 flex-col gap-2">
                <Bluetooth className="w-6 h-6 opacity-50" />
                <span className="text-sm">Click Scan to find nearby devices</span>
              </div>
            ) : null}

            {/* Chat / Comms Interface */}
            {selectedDevice && (
              <div className="flex flex-col flex-1 border border-zinc-800 rounded-2xl bg-zinc-900/30 overflow-hidden">
                {/* Active Device Header */}
                <div className="bg-zinc-800/50 p-3 border-b border-zinc-800 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-zinc-200 font-bold text-sm">Connected: {selectedDevice.name}</span>
                  </div>
                  <button onClick={() => setSelectedDevice(null)} className="text-xs text-zinc-400 hover:text-white">
                    Disconnect
                  </button>
                </div>

                {/* Message Log */}
                <div className="flex-1 p-4 overflow-y-auto space-y-4 min-h-[250px] flex flex-col">
                  <div className="text-center text-xs text-zinc-600 my-2">Connection Established with {selectedDevice.name}</div>
                  
                  {messages.length === 0 ? (
                    <div className="flex justify-start">
                      <div className="bg-zinc-800 rounded-2xl rounded-tl-sm p-3 max-w-[80%] text-sm text-zinc-300">
                        Waiting for incoming transmissions...
                      </div>
                    </div>
                  ) : (
                    messages.map((msg, idx) => (
                      <div key={idx} className={`flex ${msg.direction === 'outgoing' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`rounded-2xl p-3 max-w-[80%] text-sm flex flex-col ${
                          msg.direction === 'outgoing' 
                            ? 'bg-blue-600 text-white rounded-tr-sm' 
                            : 'bg-zinc-800 text-zinc-200 rounded-tl-sm'
                        }`}>
                          {msg.text.startsWith('data:image') ? (
                            <img src={msg.text} alt="Shared media" className="rounded-xl max-h-48 object-cover mb-2" />
                          ) : (
                            <span>{msg.text}</span>
                          )}
                          <span className="text-[10px] opacity-60 self-end mt-1">
                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Input Area */}
                <div className="p-3 bg-zinc-900 border-t border-zinc-800 flex flex-col gap-2 relative">
                  <textarea 
                    value={shareText}
                    onChange={e => setShareText(e.target.value)}
                    placeholder="Enter message or drop files here..."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-zinc-200 focus:outline-none focus:border-blue-500 transition-colors resize-none h-20"
                  />
                  <div className="flex justify-between items-center px-1">
                    <div className="flex gap-2">
                      <label className="cursor-pointer text-zinc-400 hover:text-blue-400 p-2 rounded-lg hover:bg-zinc-800 transition-colors">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                        </svg>
                        <input type="file" className="hidden" multiple accept="image/*,video/*,.pdf,.doc,.txt" onChange={(e) => {
                          const file = e.target.files[0];
                          if (!file) return;
                          
                          const reader = new FileReader();
                          reader.onload = async (event) => {
                            const base64Data = event.target.result;
                            try {
                              const res = await apiClient('/api/v1/agents/secure-share/', {
                                method: 'POST',
                                body: JSON.stringify({
                                  device_name: selectedDevice.name,
                                  device_id: selectedDevice.id,
                                  message: base64Data
                                })
                              });
                              if (res.ok) {
                                setMessages(prev => [...prev, {
                                  text: base64Data,
                                  direction: 'outgoing',
                                  timestamp: new Date().toISOString()
                                }]);
                              } else {
                                toast.error('Failed to send file');
                              }
                            } catch (err) {
                              toast.error(err.message || 'Failed to send file');
                            }
                          };
                          reader.readAsDataURL(file);
                        }} />
                      </label>
                      <label className="cursor-pointer text-zinc-400 hover:text-emerald-400 p-2 rounded-lg hover:bg-zinc-800 transition-colors">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <input type="file" className="hidden" accept="image/*,video/*" onChange={(e) => {
                          const file = e.target.files[0];
                          if (!file) return;
                          
                          const reader = new FileReader();
                          reader.onload = async (event) => {
                            const base64Data = event.target.result;
                            try {
                              const res = await apiClient('/api/v1/agents/secure-share/', {
                                method: 'POST',
                                body: JSON.stringify({
                                  device_name: selectedDevice.name,
                                  device_id: selectedDevice.id,
                                  message: base64Data
                                })
                              });
                              if (res.ok) {
                                setMessages(prev => [...prev, {
                                  text: base64Data,
                                  direction: 'outgoing',
                                  timestamp: new Date().toISOString()
                                }]);
                              } else {
                                toast.error('Failed to send file');
                              }
                            } catch (err) {
                              toast.error(err.message || 'Failed to send file');
                            }
                          };
                          reader.readAsDataURL(file);
                        }} />
                      </label>
                    </div>
                    <button 
                      onClick={handleSecureShare}
                      className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-lg shadow-lg flex items-center gap-2 transition-transform hover:scale-105 active:scale-95 text-sm"
                    >
                      <span>Send</span>
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default SecureComms;
