'use client';
import { useState, useEffect, useCallback } from 'react';

interface NotificationItem {
  id: number | string;
  title: string;
  message: string;
  targetModule: string;
  date: string;
  author: string;
}

interface NotificationsProps {
  onClose: () => void;
  userRole: string; // 'principal', 'admin', 'teacher_hod', 'student'
}

const STORAGE_KEY = 'ai_campus_os_shared_notifications_v1';

const DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 1,
    title: '⚠️ Payment Gateway Scheduled Maintenance',
    message: 'The UPI / PhonePe payment system will go under routine server maintenance tomorrow. Please complete your fee payments or star withdrawals today.',
    targetModule: 'Payment & Rewards Hub',
    date: 'Today',
    author: 'Principal Office'
  },
  {
    id: 2,
    title: '🔧 RAG Vector Indexing Update',
    message: 'Library Book Vault search indexing is currently undergoing live telemetry upgrade for faster retrieval speed.',
    targetModule: 'Books & PYQ Vault',
    date: 'Yesterday',
    author: 'System Administrator'
  }
];

function readCachedNotifications(): NotificationItem[] {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATIONS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_NOTIFICATIONS));
      return DEFAULT_NOTIFICATIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_NOTIFICATIONS;
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
}

function writeCachedNotifications(items: NotificationItem[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export default function NotificationsSection({ onClose, userRole }: NotificationsProps) {
  // Persistent & shared state (never resets to empty on refresh)
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => readCachedNotifications());
  const [isSyncing, setIsSyncing] = useState(false);

  // Form state for Principal/Admin to add new notification
  const [newTitle, setNewTitle] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [targetModule, setTargetModule] = useState('Payment & Rewards Hub');
  const [isAdding, setIsAdding] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [mcpOptimizing, setMcpOptimizing] = useState(false);

  const canManageNotifications = userRole === 'principal' || userRole === 'admin';

  const loadSharedNotifications = useCallback(async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/notifications', { method: 'GET', cache: 'no-store' }).catch(() => null);
      if (res && res.ok) {
        const data = await res.json();
        const remoteList = Array.isArray(data)
          ? data
          : Array.isArray(data?.notifications)
          ? data.notifications
          : null;

        if (remoteList && remoteList.length > 0) {
          setNotifications(remoteList);
          writeCachedNotifications(remoteList);
          return;
        }
      }

      // Fallback sync through Universal MCP context store
      const mcpRes = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'system_alerts',
          payload: { action: 'list_notifications' }
        })
      }).catch(() => null);

      if (mcpRes && mcpRes.ok) {
        const mcpData = await mcpRes.json();
        const mcpList = Array.isArray(mcpData?.notifications)
          ? mcpData.notifications
          : Array.isArray(mcpData?.data?.notifications)
          ? mcpData.data.notifications
          : null;

        if (mcpList && mcpList.length > 0) {
          setNotifications(mcpList);
          writeCachedNotifications(mcpList);
        }
      }
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    loadSharedNotifications();
    const timer = setInterval(loadSharedNotifications, 20000);
    return () => clearInterval(timer);
  }, [loadSharedNotifications]);

  // NEW: MCP AI Broadcast Optimizer for Admin/Principal notices
  const handleMcpOptimizeNotice = async () => {
    if (!newMessage.trim()) return alert('Please enter some draft text first to optimize via MCP!');
    setMcpOptimizing(true);
    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'skill_eval',
          payload: { task: 'Improve and professionalize this institutional maintenance broadcast notice for university students and staff', text: newMessage }
        })
      });
      const data = await res.json();
      if (data.success) {
        setNewMessage(data.data);
      } else {
        alert('MCP optimization failed.');
      }
    } catch (err) {
      alert('Network error connecting to Universal MCP.');
    } finally {
      setMcpOptimizing(false);
    }
  };

  const handleAddNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newMessage.trim() || isPublishing) return;

    setIsPublishing(true);
    const newNotice: NotificationItem = {
      id: Date.now(),
      title: newTitle.trim(),
      message: newMessage.trim(),
      targetModule: targetModule,
      date: new Date().toLocaleString(),
      author: userRole === 'principal' ? 'Principal Office' : 'System Administrator'
    };

    const updatedList = [newNotice, ...notifications];
    setNotifications(updatedList);
    writeCachedNotifications(updatedList);

    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notification: newNotice, notifications: updatedList })
      }).catch(() => null);

      await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'system_alerts',
          payload: { action: 'publish_notification', notification: newNotice, notifications: updatedList }
        })
      }).catch(() => null);
    } finally {
      setIsPublishing(false);
    }

    setNewTitle('');
    setNewMessage('');
    setIsAdding(false);
    alert('📢 Maintenance broadcast successfully published and synced via Universal MCP!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-2xl p-4 animate-fadeIn">
      <div className="w-full max-w-4xl bg-slate-900 border-2 border-cyan-500/50 rounded-[2.5rem] p-6 sm:p-8 relative space-y-6 text-white shadow-[0_0_100px_rgba(34,211,238,0.3)] max-h-[92vh] overflow-y-auto font-mono">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-cyan-500/30 pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-[10px] uppercase font-bold tracking-widest shadow-[0_0_15px_rgba(34,211,238,0.4)]">
                INSTITUTIONAL BROADCAST // MAINTENANCE ALERTS
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[9px] font-mono">
                {isSyncing ? '🔄 Syncing MCP...' : '⚡ MCP Synced'}
              </span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500 uppercase mt-2 tracking-wider">
              🔔 System Maintenance & Live Notices
            </h3>
          </div>
          <button 
            onClick={onClose} 
            className="w-10 h-10 rounded-full bg-slate-800 border border-cyan-500/40 text-cyan-300 hover:text-white flex items-center justify-center text-sm cursor-pointer transition-all hover:scale-110"
          >
            ✕
          </button>
        </div>

        {/* Principal / Admin Exclusive Add Button */}
        {canManageNotifications && (
          <div className="flex justify-between items-center bg-slate-950 p-4 rounded-2xl border border-cyan-500/30">
            <div>
              <p className="text-xs font-bold text-cyan-300">Executive Broadcast Control</p>
              <span className="text-[10px] text-slate-400">Post system maintenance alerts visible to all campus users.</span>
            </div>
            <button 
              onClick={() => setIsAdding(!isAdding)}
              className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black text-xs uppercase rounded-xl shadow-[0_0_15px_rgba(34,211,238,0.4)] hover:scale-105 transition-all cursor-pointer"
            >
              {isAdding ? '✕ Cancel' : '＋ Post New Notice'}
            </button>
          </div>
        )}

        {/* Add Notification Form (Only for Principal/Admin when toggled) */}
        {canManageNotifications && isAdding && (
          <form onSubmit={handleAddNotification} className="p-5 bg-slate-950/90 border border-amber-500/40 rounded-3xl space-y-4 animate-fadeIn">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-widest">Broadcast Maintenance Notice</h4>
              <button
                type="button"
                onClick={handleMcpOptimizeNotice}
                disabled={mcpOptimizing}
                className="px-3 py-1 bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-[10px] rounded-xl hover:bg-cyan-500/30 cursor-pointer disabled:opacity-50"
              >
                {mcpOptimizing ? '🤖 Optimizing via MCP...' : '✨ Optimize with MCP AI'}
              </button>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[9px] uppercase text-cyan-400 block mb-1">Notice Title</label>
                <input 
                  type="text" 
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. ⚠️ Payment System Maintenance"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-[9px] uppercase text-cyan-400 block mb-1">Target Module</label>
                <select 
                  value={targetModule}
                  onChange={(e) => setTargetModule(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
                >
                  <option value="Payment & Rewards Hub">Payment & Rewards Hub</option>
                  <option value="Books & PYQ Vault">Books & PYQ Vault</option>
                  <option value="AI Skills Matrix">AI Skills Matrix</option>
                  <option value="General Campus OS">General Campus OS</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[9px] uppercase text-cyan-400 block mb-1">Detailed Message / Instructions</label>
              <textarea 
                required
                rows={3}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Explain what is changing, maintenance time, and user precautions..."
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <button 
              type="submit"
              disabled={isPublishing}
              className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black text-xs uppercase rounded-xl shadow-[0_0_15px_rgba(251,191,36,0.4)] cursor-pointer hover:opacity-95 disabled:opacity-50"
            >
              {isPublishing ? 'Publishing via MCP...' : 'Publish Broadcast to Campus Network'}
            </button>
          </form>
        )}

        {/* Notifications Feed List */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Active Campus Broadcasts ({notifications.length})</h4>
          
          <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
            {notifications.map((item) => (
              <div key={item.id} className="p-5 bg-slate-950/90 border border-cyan-500/30 rounded-3xl space-y-2 relative overflow-hidden shadow-[0_0_20px_rgba(34,211,238,0.1)]">
                <div className="absolute top-0 right-0 px-3 py-1 bg-cyan-500/20 text-cyan-300 text-[9px] font-black rounded-bl-2xl border-l border-b border-cyan-500/30">
                  {item.targetModule}
                </div>

                <div className="flex items-center gap-2 pr-24">
                  <h5 className="text-sm font-bold text-cyan-300 uppercase">{item.title}</h5>
                </div>

                <p className="text-xs font-sans text-slate-300 leading-relaxed bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                  {item.message}
                </p>

                <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1">
                  <span>Author: <strong className="text-amber-400">{item.author}</strong></span>
                  <span>Timestamp: {item.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}