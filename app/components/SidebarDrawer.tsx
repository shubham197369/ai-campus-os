'use client';

interface SidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: { fullName: string; email: string; dept: string } | null;
  role: string;
  onLogout: () => void;
  onOpenSection: (section: 'payment' | 'about' | 'feedback' | 'howitworks' | 'rewards' | 'notifications' | 'settings') => void;
}

export default function SidebarDrawer({ isOpen, onClose, userProfile, role, onLogout, onOpenSection }: SidebarDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-sm h-dvh max-h-dvh overflow-y-auto bg-slate-900 border-l border-cyan-500/40 p-5 flex flex-col justify-between gap-4 shadow-2xl relative text-white font-mono">
        
        {/* Header & Close */}
        <div className="space-y-3">
          <div className="flex justify-between items-center pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest font-bold">★ Campus OS Hub</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[8px]">
                ⚡ MCP Active
              </span>
            </div>
            <button 
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 text-slate-400 hover:text-white flex items-center justify-center text-xs font-mono cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>

          {/* Active User Info */}
          <div className="p-3 bg-slate-950/80 border border-cyan-500/30 rounded-2xl space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
              <span className="text-[10px] font-mono text-cyan-300 uppercase font-bold">Session: {role}</span>
            </div>
            <h3 className="text-sm font-black text-slate-100 truncate">{userProfile?.fullName || 'Active User'}</h3>
            <p className="text-[10px] font-mono text-slate-400 truncate">{userProfile?.email || 'user@campus.edu'}</p>
          </div>

          {/* Navigation Links (Rewards, Payment, About, Feedback, How It Works, Notifications, Settings) */}
          <div className="space-y-1.5 font-mono text-xs">
            <button 
              type="button"
              onClick={() => { onOpenSection('rewards'); onClose(); }}
              className="w-full px-3 py-2.5 bg-slate-950/80 border border-amber-500/40 hover:border-amber-400 rounded-xl text-left text-amber-300 hover:bg-amber-500/10 flex items-center justify-between cursor-pointer transition-all shadow-[0_0_15px_rgba(251,191,36,0.15)]"
            >
              <div className="flex items-center gap-2">
                <span>⭐</span>
                <span>Rewards & PhonePe Hub</span>
              </div>
              <span className="text-[10px] bg-amber-500/20 px-2 py-0.5 rounded text-amber-300 font-bold">Withdraw</span>
            </button>

            <button 
              type="button"
              onClick={() => { onOpenSection('notifications'); onClose(); }}
              className="w-full px-3 py-2.5 bg-slate-950/60 border border-slate-800 hover:border-cyan-500/50 rounded-xl text-left text-cyan-300 hover:bg-cyan-500/10 flex items-center justify-between cursor-pointer transition-all shadow-[0_0_15px_rgba(34,211,238,0.1)]"
            >
              <span>🔔 System Maintenance & Notices</span>
              <span className="text-[10px] bg-cyan-500/20 px-2 py-0.5 rounded text-cyan-300 font-bold">Live</span>
            </button>

            <button 
              type="button"
              onClick={() => { onOpenSection('payment'); onClose(); }}
              className="w-full px-3 py-2.5 bg-slate-950/60 border border-slate-800 hover:border-amber-500/50 rounded-xl text-left text-amber-400 hover:bg-amber-500/10 flex items-center justify-between cursor-pointer transition-all"
            >
              <span>💳 Gateway & Subscription</span>
              <span className="text-[10px] bg-amber-500/20 px-2 py-0.5 rounded text-amber-300">Self Pay</span>
            </button>

            <button 
              type="button"
              onClick={() => { onOpenSection('about'); onClose(); }}
              className="w-full px-3 py-2.5 bg-slate-950/60 border border-slate-800 hover:border-cyan-500/50 rounded-xl text-left text-cyan-400 hover:bg-cyan-500/10 flex items-center justify-between cursor-pointer transition-all"
            >
              <span>ℹ️ About Platform & Developer</span>
              <span>→</span>
            </button>

            <button 
              type="button"
              onClick={() => { onOpenSection('feedback'); onClose(); }}
              className="w-full px-3 py-2.5 bg-slate-950/60 border border-slate-800 hover:border-emerald-500/50 rounded-xl text-left text-emerald-400 hover:bg-emerald-500/10 flex items-center justify-between cursor-pointer transition-all"
            >
              <span>💬 Feedback (+3 Days Extension)</span>
              <span>★</span>
            </button>

            <button 
              type="button"
              onClick={() => { onOpenSection('howitworks'); onClose(); }}
              className="w-full px-3 py-2.5 bg-slate-950/60 border border-slate-800 hover:border-sky-500/50 rounded-xl text-left text-sky-400 hover:bg-sky-500/10 flex items-center justify-between cursor-pointer transition-all"
            >
              <span>❓ How It Works Guide</span>
              <span>→</span>
            </button>

            <button 
              type="button"
              onClick={() => { onOpenSection('settings'); onClose(); }}
              className="w-full px-3 py-2.5 bg-slate-950/60 border border-slate-800 hover:border-cyan-500/50 rounded-xl text-left text-cyan-300 hover:bg-cyan-500/10 flex items-center justify-between cursor-pointer transition-all"
            >
              <span>⚙️ Settings </span>
              <span>→</span>
            </button>
          </div>
        </div>

        {/* Access Removal & Logout */}
        <div className="space-y-2 pt-3 border-t border-slate-800 shrink-0">
          <button 
            type="button"
            onClick={() => {
              alert('🔒 Access rights revoked! Removing user handle from network.');
              onLogout();
            }}
            className="w-full py-2 bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 text-[11px] font-mono rounded-xl cursor-pointer font-bold"
          >
            ⚠️ Remove from Access Rights
          </button>

          <button 
            type="button"
            onClick={onLogout}
            className="w-full py-2.5 bg-rose-600 text-white font-black uppercase text-xs rounded-xl shadow-lg cursor-pointer hover:bg-rose-500"
          >
            🚪 Terminate Session // Logout
          </button>
        </div>

      </div>
    </div>
  );
}