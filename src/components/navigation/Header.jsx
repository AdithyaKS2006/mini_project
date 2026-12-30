import React from 'react';
import { Menu, Terminal, Sun, Moon, Bell, LogOut } from 'lucide-react';

const Header = ({
  user, onLogout, navigate, onOpenMobileNav,
  notifications, onOpenNotifications,
  theme, onToggleTheme
}) => {
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="h-16 flex items-center justify-between px-4 md:px-8 relative z-10"
            style={{
              background: 'rgba(0,0,0,0.5)',
              backdropFilter: 'blur(20px) saturate(1.3)',
              WebkitBackdropFilter: 'blur(20px) saturate(1.3)',
              borderBottom: '1px solid rgba(16,185,129,0.08)',
            }}>
      <div className="flex items-center gap-4">
        <button
          onClick={onOpenMobileNav}
          className="md:hidden p-2 text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-3 hidden sm:flex">
           <Terminal className="w-4 h-4 text-emerald-900" />
           <span className="text-[11px] font-black uppercase tracking-widest gradient-text">SYS_KERNEL_v2.5_STABLE</span>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-6 overflow-x-auto max-w-full custom-scrollbar">
        <button
          onClick={onToggleTheme}
          className="p-2 text-zinc-500 hover:text-emerald-400 transition-all hover:drop-shadow-[0_0_6px_rgba(16,185,129,0.4)]"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        <div className="relative cursor-pointer group" onClick={onOpenNotifications}>
          <Bell className="w-5 h-5 text-zinc-500 group-hover:text-emerald-400 transition-all group-hover:drop-shadow-[0_0_6px_rgba(16,185,129,0.4)]" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[7px] font-black text-white animate-pulse"
                  style={{ background: 'linear-gradient(135deg, #ef4444, #f97316)' }}>
              {unreadCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 pl-4 md:pl-6"
             style={{ borderLeft: '1px solid rgba(16,185,129,0.1)' }}>
          <div className="text-right cursor-pointer hidden sm:block" onClick={() => navigate('profile')}>
             <p className="text-[11px] font-black gradient-text-accent uppercase tracking-wider">
               {user?.name || user?.full_name || `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || user?.username || 'Operator'}
             </p>
             <p className="text-[9px] text-zinc-700 uppercase font-bold">
               {user?.role || 'ANALYST'}
               {user?.current_device && <span className="ml-2 px-1.5 py-0.5 bg-emerald-900/30 text-emerald-500 rounded border border-emerald-900/50">{user.current_device}</span>}
             </p>
          </div>
          <div
            onClick={() => navigate('profile')}
            className="w-9 h-9 rounded-xl text-black font-black flex items-center justify-center cursor-pointer hover:scale-110 transition-all hover:shadow-[0_0_15px_rgba(16,185,129,0.3)]"
            style={{ background: 'linear-gradient(135deg, #10b981, #06b6d4)' }}
          >
             {user?.avatar_initials ||
             (user?.name || user?.username || 'OP').slice(0,2).toUpperCase()}
          </div>
          <button onClick={onLogout} className="p-2 text-zinc-700 hover:text-red-400 transition-all hover:drop-shadow-[0_0_6px_rgba(239,68,68,0.4)]">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
