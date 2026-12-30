import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X, Check, Trash2, Info, AlertTriangle, ShieldAlert, Zap } from 'lucide-react';
import { useNotificationWebSocket } from '../../hooks/useWebSocket';

const NotificationCenter = ({ 
  isOpen, onClose, notifications, 
  setNotifications, navigate 
}) => {
  const [unreadCount, setUnreadCount] = useState(0);

  const handleNewNotification = useCallback((notif) => {
    const normalized = {
      id: `ws-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type: notif.type || 'VALIDATION',
      title: notif.title || 'New Alert',
      message: notif.message || 'WebSocket notification received',
      read: false,
      page: notif.page || 'notifications',
      time: notif.time || 'Just now',
    };
    setNotifications(prev => [normalized, ...prev].slice(0, 20));
    setUnreadCount(prev => prev + 1);
  }, [setNotifications]);

  const handleUnreadCount = useCallback((count) => {
    setUnreadCount(count);
  }, []);

  useNotificationWebSocket(handleNewNotification, handleUnreadCount);

  const markRead = (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const deleteNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  const icons = {
    CRITICAL_THREAT: <ShieldAlert className="w-4 h-4 text-red-500" />,
    VALIDATION: <Zap className="w-4 h-4 text-blue-500" />,
    INCIDENT: <AlertTriangle className="w-4 h-4 text-orange-500" />,
    SANDBOX: <Info className="w-4 h-4 text-emerald-500" />,
    REPORT: <Check className="w-4 h-4 text-zinc-500" />,
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[500] flex justify-end pointer-events-none">
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} 
            onClick={onClose} className="absolute inset-0 bg-black/40 backdrop-blur-sm pointer-events-auto" 
          />
          <motion.div 
            initial={{ x: 400 }} animate={{ x: 0 }} exit={{ x: 400 }} 
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-full max-w-sm bg-zinc-950 border-l border-emerald-900/20 shadow-2xl flex flex-col pointer-events-auto h-screen"
          >
            <div className="p-6 border-b border-emerald-900/10 flex justify-between items-center bg-black">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-emerald-500" />
                <h3 className="font-black text-white uppercase tracking-tighter">Notification Center</h3>
              </div>
              <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
              {notifications.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center opacity-30 gap-4">
                  <Bell className="w-12 h-12 text-emerald-900" />
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-900">Quiet on the protocol</p>
                </div>
              ) : (
                notifications.map(n => (
                  <motion.div 
                    layout key={n.id} 
                    className={`p-4 rounded-xl border transition-all cursor-pointer group hover:border-emerald-500/30 ${n.read ? 'bg-black border-emerald-900/10' : 'bg-emerald-950/5 border-emerald-500/20 shadow-lg shadow-emerald-500/5'}`}
                    onClick={() => { markRead(n.id); navigate(n.page); onClose(); }}
                  >
                    <div className="flex justify-between items-start mb-2">
                       <div className="flex items-center gap-2">
                         {icons[n.type] || icons.REPORT}
                         <span className="text-[9px] font-black text-white uppercase">{n.title}</span>
                       </div>
                       <div className="flex items-center gap-2">
                         <span className="text-[8px] font-bold text-zinc-600 uppercase">{n.time}</span>
                         <button 
                           onClick={(e) => { e.stopPropagation(); deleteNotification(n.id); }}
                           className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 transition-all"
                         >
                           <Trash2 className="w-3 h-3" />
                         </button>
                       </div>
                    </div>
                    <p className="text-[10px] font-bold text-zinc-500 leading-relaxed uppercase">{n.message}</p>
                  </motion.div>
                ))
              )}
            </div>

            {notifications.length > 0 && (
              <div className="p-4 border-t border-emerald-900/10 bg-black">
                <button 
                  onClick={clearAll}
                  className="w-full py-2 text-[9px] font-black text-zinc-500 hover:text-emerald-500 uppercase tracking-widest transition-all"
                >
                  Terminate All Broadcasts
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default NotificationCenter;
