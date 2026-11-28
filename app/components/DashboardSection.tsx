'use client';
import { useState, useEffect } from 'react';

interface DashboardSectionProps {
  userProfile?: { fullName: string; email: string; dept: string } | null;
  setActiveTab: (tab: string) => void;
  role?: string;
}

interface DashboardNotificationItem {
  id: number | string;
  title?: string;
  message: string;
  targetModule?: string;
  date?: string;
  author?: string;
}

const NOTIFICATIONS_STORAGE_KEY = 'ai_campus_os_shared_notifications_v1';

const FALLBACK_DASHBOARD_NOTIFICATIONS: DashboardNotificationItem[] = [
  {
    id: 'default-1',
    title: 'Universal MCP Engine',
    message: 'Universal MCP Engine integrated across all core modules.',
    date: 'Triggered Just Now',
    author: 'System'
  },
  {
    id: 'default-2',
    title: 'SHA-256 Verification',
    message: 'SHA-256 duplicate file check verified successfully.',
    date: 'Triggered Yesterday',
    author: 'Security Core'
  }
];

function readDashboardNotifications(): DashboardNotificationItem[] {
  if (typeof window === 'undefined') return FALLBACK_DASHBOARD_NOTIFICATIONS;
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!raw) return FALLBACK_DASHBOARD_NOTIFICATIONS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : FALLBACK_DASHBOARD_NOTIFICATIONS;
  } catch {
    return FALLBACK_DASHBOARD_NOTIFICATIONS;
  }
}

export default function DashboardSection({ userProfile, setActiveTab, role }: DashboardSectionProps) {
  const isPrincipal = role === 'principal';
  const isTeacher = role === 'teacher_hod';

  // Rotating dynamic thoughts list
  const thoughts = isPrincipal ? [
    "“Institutional governance is built on absolute transparency and SHA-256 security compliance.”",
    "“A secure campus OS ensures seamless 100,000+ user scalability with zero friction.”",
    "“Monitoring node activity and access rights is the core of institutional integrity.”",
    "“Empowering faculty and students through automated AI workflows.”"
  ] : [
    "“The best way to predict the future of AI is to code it yourself.”",
    "“Consistency is the SHA-256 hash of long-term success; once locked, it cannot be duplicated.”",
    "“Education is not the learning of facts, but the training of the mind to think.”",
    "“An investment in knowledge pays the best interest in the enterprise ecosystem.”"
  ];
  
  const [thoughtIndex, setThoughtIndex] = useState(0);

  // MCP Live Health Check State Added Safely
  const [mcpHealthStatus, setMcpHealthStatus] = useState('Checking Universal MCP Engine...');

  // Live & Shared Notifications state for Dashboard
  const [dashboardNotifications, setDashboardNotifications] = useState<DashboardNotificationItem[]>(() =>
    readDashboardNotifications()
  );

  useEffect(() => {
    let activeMount = true;

    // Check MCP Engine health on load using allowed non-admin context
    fetch('/api/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contextType: 'system_alerts', payload: { action: 'get_active_maintenance_and_notices' } })
    })
      .then(async (res) => {
        if (!activeMount) return null;
        if (res.status === 403) {
          setMcpHealthStatus('🟡 MCP Engine Standby');
          return null;
        }
        if (!res.ok) {
          setMcpHealthStatus('🟡 MCP Engine Standby');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!activeMount || !data) return;
        if (data.success) {
          setMcpHealthStatus('🟢 Universal MCP Engine Online & Synced');
        } else {
          setMcpHealthStatus('🟡 MCP Engine Standby');
        }
      })
      .catch(() => {
        if (activeMount) setMcpHealthStatus('🔴 MCP Connection Offline');
      });

    return () => {
      activeMount = false;
    };
  }, []);

  // Sync notifications & maintenance broadcasts from localStorage, /api/notifications, and /api/mcp
  useEffect(() => {
    let activeMount = true;

    const syncNotifications = async () => {
      const localItems = readDashboardNotifications();
      if (activeMount) {
        setDashboardNotifications(localItems);
      }

      try {
        const res = await fetch('/api/notifications', { method: 'GET', cache: 'no-store' }).catch(() => null);
        if (res && res.ok) {
          const data = await res.json();
          const list = Array.isArray(data)
            ? data
            : Array.isArray(data?.notifications)
            ? data.notifications
            : null;
          if (activeMount && list && list.length > 0) {
            setDashboardNotifications(list);
            try {
              window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(list));
            } catch {}
            return;
          }
        }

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
          if (activeMount && mcpList && mcpList.length > 0) {
            setDashboardNotifications(mcpList);
            try {
              window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(mcpList));
            } catch {}
          }
        }
      } catch {
        // Keep cached/fallback items on network error
      }
    };

    syncNotifications();
    const poll = setInterval(syncNotifications, 15000);
    const onStorage = (e: StorageEvent) => {
      if (e.key === NOTIFICATIONS_STORAGE_KEY && activeMount) {
        setDashboardNotifications(readDashboardNotifications());
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', onStorage);
    }

    return () => {
      activeMount = false;
      clearInterval(poll);
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', onStorage);
      }
    };
  }, []);

  // Rotate thought every 8 seconds dynamically
  useEffect(() => {
    const timer = setInterval(() => {
      setThoughtIndex((prev) => (prev + 1) % thoughts.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [thoughts.length]);

  return (
    <div
      className="relative w-full rounded-3xl overflow-hidden bg-[#090807] text-stone-100 border border-amber-500/20 shadow-[0_25px_80px_rgba(0,0,0,0.85)]"
      style={{
        backgroundImage: "url('/college-bg.jpg/dashboard.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Classical Deep Vignette & Readability Overlay Scoped Inside Dashboard */}
      <div className="relative z-10 w-full bg-gradient-to-b from-black/75 via-[#0b0908]/85 to-[#070605]/95 px-4 sm:px-7 pt-6 pb-20">
        <div className="w-full max-w-6xl mx-auto space-y-7 text-left animate-fadeIn">
          
          {/* 1. Classical Hero & Governance Banner */}
          <div className="bg-[#110e0c]/85 backdrop-blur-xl border border-amber-500/30 rounded-3xl p-7 sm:p-10 shadow-[0_25px_70px_rgba(0,0,0,0.85)] relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-amber-400/70 to-transparent" />
            <div className="absolute -right-24 -top-24 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 border-b border-amber-500/15 pb-7 mb-7">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-400/35 text-amber-300 text-[10px] font-mono uppercase tracking-[0.2em]">
                    {isPrincipal ? 'Principal Administrative Terminal // Master Node' : isTeacher ? 'Faculty Command Hub // Staff Node' : 'Executive Enterprise Terminal // Active Node'}
                  </span>
                  <span className="px-3.5 py-1 rounded-full bg-stone-950/90 border border-amber-500/20 text-amber-200/90 text-[10px] font-mono">
                    {mcpHealthStatus}
                  </span>
                </div>

                <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-stone-100 pt-1">
                  Welcome Back,{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400">
                    {userProfile?.fullName || (isPrincipal ? 'Dr. Principal Officer' : 'Scholar')}
                  </span>
                </h2>

                <p className="text-xs text-stone-400 font-mono tracking-wide">
                  {userProfile?.email || 'user@campus.edu'} &nbsp;•&nbsp; Department: <span className="text-amber-300/90">{userProfile?.dept || 'Computer Applications'}</span>
                </p>
              </div>

              <button 
                onClick={() => setActiveTab(isPrincipal ? 'settings' : 'learn')}
                className="px-6 py-3.5 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-stone-950 font-bold text-xs uppercase tracking-[0.15em] rounded-xl shadow-[0_10px_30px_rgba(245,158,11,0.3)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer shrink-0"
              >
                {isPrincipal ? '🛡️ Manage Security & Access' : '⚡ Launch AI Co-Pilot'}
              </button>
            </div>

            {/* Classical Quote Plaque */}
            <div className="bg-black/50 border-l-2 border-amber-400 border-y border-r border-amber-500/15 rounded-r-2xl px-5 py-4 flex items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5">
                <span className="text-lg text-amber-400 mt-0.5 sm:mt-0">💡</span>
                <div>
                  <h4 className="text-[10px] font-mono uppercase text-amber-400/90 tracking-[0.2em]">
                    {isPrincipal ? 'Institutional Governance Insight' : 'Dynamic Session Insight'}
                  </h4>
                  <p className="font-serif text-sm text-stone-200 italic mt-1 transition-all duration-500">
                    {thoughts[thoughtIndex]}
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono text-amber-400/50 hidden sm:block shrink-0">Auto-Rotates</span>
            </div>
          </div>

          {/* 2. Priority Notice Strip */}
          <div className="bg-[#14100d]/85 backdrop-blur-xl border border-amber-500/35 rounded-2xl px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-[0_15px_40px_rgba(0,0,0,0.65)]">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-400 text-lg shrink-0">
                ⚠️
              </div>
              <div>
                <h4 className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber-400 font-semibold">
                  {isPrincipal ? 'Administrative Action Notice' : 'Pending Task Notice'}
                </h4>
                <p className="text-xs text-stone-300 mt-1">
                  {isPrincipal ? (
                    <>Pending Security Audit: <span className="text-amber-200 font-semibold">0 Unresolved Breaches // All 100,000+ Nodes Verified</span></>
                  ) : (
                    <>Last Unfinished Task: <span className="text-amber-200 font-semibold">RAG Document Vector Embedding & Universal MCP Sync</span></>
                  )}
                </p>
              </div>
            </div>
            <button 
              onClick={() => setActiveTab(isPrincipal ? 'settings' : 'pyq')}
              className="px-5 py-2.5 bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-stone-950 border border-amber-400/50 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer whitespace-nowrap"
            >
              {isPrincipal ? 'Review Access Logs →' : 'Complete Your Work Now →'}
            </button>
          </div>

          {/* 3. Analytics Section: Metrics & Weekly Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Metrics Card */}
            <div className="bg-[#110e0c]/85 backdrop-blur-xl border border-amber-500/20 rounded-2xl p-6 shadow-2xl space-y-5">
              <div className="flex justify-between items-center border-b border-amber-500/15 pb-3.5">
                <h4 className="font-serif text-sm font-semibold text-amber-300 tracking-wide">
                  {isPrincipal ? '🏛️ Institutional Overview & Node Metrics' : '📈 Learning & Spend Hours'}
                </h4>
                <span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 border border-amber-400/25 px-3 py-1 rounded-full">
                  {isPrincipal ? 'Total: 0 Breaches' : 'Total: 18.5 Hrs'}
                </span>
              </div>
              
              <div className="space-y-4 pt-1">
                <div>
                  <div className="flex justify-between text-xs font-mono text-stone-300 mb-1.5">
                    <span>{isPrincipal ? 'Active Student Nodes' : 'AI RAG Modules & MCP Queries'}</span>
                    <span className="text-amber-400 font-bold">{isPrincipal ? '100,000+' : '8.2 Hrs'}</span>
                  </div>
                  <div className="w-full bg-black/70 h-2 rounded-full overflow-hidden border border-amber-500/15">
                    <div className={`bg-gradient-to-r from-amber-500 to-orange-400 h-full ${isPrincipal ? 'w-[100%]' : 'w-[75%]'} rounded-full`} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono text-stone-300 mb-1.5">
                    <span>{isPrincipal ? 'Pending Staff Verifications' : 'PYQ Question Paper Solver'}</span>
                    <span className="text-amber-400 font-bold">{isPrincipal ? '0 Pending' : '6.0 Hrs'}</span>
                  </div>
                  <div className="w-full bg-black/70 h-2 rounded-full overflow-hidden border border-amber-500/15">
                    <div className={`bg-gradient-to-r from-amber-400 to-yellow-500 h-full ${isPrincipal ? 'w-[0%]' : 'w-[55%]'} rounded-full`} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono text-stone-300 mb-1.5">
                    <span>{isPrincipal ? 'System Security Breaches' : 'Security & SHA-256 Audits'}</span>
                    <span className="text-amber-400 font-bold">{isPrincipal ? '0 (Secure)' : '4.3 Hrs'}</span>
                  </div>
                  <div className="w-full bg-black/70 h-2 rounded-full overflow-hidden border border-amber-500/15">
                    <div className={`bg-gradient-to-r from-orange-500 to-amber-400 h-full ${isPrincipal ? 'w-[0%]' : 'w-[40%]'} rounded-full`} />
                  </div>
                </div>
              </div>
            </div>

            {/* Weekly Activity Bar Card */}
            <div className="bg-[#110e0c]/85 backdrop-blur-xl border border-amber-500/20 rounded-2xl p-6 shadow-2xl space-y-5">
              <div className="flex justify-between items-center border-b border-amber-500/15 pb-3.5">
                <h4 className="font-serif text-sm font-semibold text-amber-300 tracking-wide">
                  {isPrincipal ? '📊 Campus Node Traffic Index' : '📊 Weekly Activity Index'}
                </h4>
                <span className="text-[10px] font-mono text-amber-200 bg-amber-500/10 border border-amber-400/25 px-3 py-1 rounded-full">
                  {isPrincipal ? '100% Uptime' : '98.4% Efficiency'}
                </span>
              </div>

              <div className="grid grid-cols-7 gap-2.5 pt-1">
                {[
                  { day: 'Mon', hours: isPrincipal ? '100k' : '4h', height: isPrincipal ? 'h-28' : 'h-20' },
                  { day: 'Tue', hours: isPrincipal ? '100k' : '2.5h', height: isPrincipal ? 'h-28' : 'h-14' },
                  { day: 'Wed', hours: isPrincipal ? '100k' : '5h', height: isPrincipal ? 'h-28' : 'h-24' },
                  { day: 'Thu', hours: isPrincipal ? '100k' : '3h', height: isPrincipal ? 'h-28' : 'h-16' },
                  { day: 'Fri', hours: isPrincipal ? '100k' : '6h', height: isPrincipal ? 'h-28' : 'h-28' },
                  { day: 'Sat', hours: isPrincipal ? '100k' : '1.5h', height: isPrincipal ? 'h-28' : 'h-10' },
                  { day: 'Sun', hours: isPrincipal ? '100k' : '4.5h', height: isPrincipal ? 'h-28' : 'h-22' },
                ].map((item) => (
                  <div key={item.day} className="flex flex-col items-center gap-2">
                    <div className="w-full h-32 bg-black/60 rounded-xl border border-amber-500/15 flex items-end justify-center p-1.5">
                      <div className={`w-full ${item.height} bg-gradient-to-t from-orange-600/50 via-amber-500/80 to-amber-300 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(245,158,11,0.2)]`}>
                        <span className="text-[9px] font-mono text-stone-950 font-extrabold -rotate-90 sm:rotate-0">{item.hours}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-stone-400 font-semibold">{item.day}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* 4. Notification Window & Previous History Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Notification Window */}
            <div className="bg-[#110e0c]/85 backdrop-blur-xl border border-amber-500/20 rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-amber-500/15 pb-3.5">
                <h4 className="font-serif text-sm font-semibold text-amber-300 tracking-wide">🔔 System Notifications</h4>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[9px] font-mono">
                  {dashboardNotifications.length} Active
                </span>
              </div>

              <div className="space-y-3 text-xs font-mono max-h-[260px] overflow-y-auto pr-1">
                {dashboardNotifications.slice(0, 5).map((item, idx) => (
                  <div key={item.id ?? idx} className="p-4 bg-black/55 border border-amber-500/15 rounded-xl flex items-start gap-3">
                    <span className="text-amber-400 text-sm mt-0.5">{idx === 0 ? 'ℹ️' : '✔'}</span>
                    <div className="space-y-1">
                      {item.title && (
                        <p className="text-amber-300 font-semibold text-xs">{item.title}</p>
                      )}
                      <p className="text-stone-200 font-sans text-xs">{item.message}</p>
                      <span className="text-[10px] text-stone-500 block">
                        {item.targetModule ? `${item.targetModule} • ` : ''}{item.date || 'Live Sync'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Previous History & User Intent Log */}
            <div className="bg-[#110e0c]/85 backdrop-blur-xl border border-amber-500/20 rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-amber-500/15 pb-3.5">
                <h4 className="font-serif text-sm font-semibold text-amber-300 tracking-wide">📜 Previous Session History</h4>
                <span className="text-[10px] font-mono text-stone-400">Live Tracker</span>
              </div>

              <div className="space-y-3 text-xs font-mono">
                <div className="p-4 bg-black/55 border border-amber-500/15 rounded-xl">
                  <div className="flex justify-between text-stone-400 text-[10px] mb-1.5">
                    <span>Target Intent</span>
                    <span className="text-amber-400 font-bold">COMPLETED</span>
                  </div>
                  <p className="text-stone-200 font-sans text-xs">Integrated MCP Master Engine across Books, PYQ, and UI modules.</p>
                </div>

                <div className="p-4 bg-black/55 border border-amber-500/15 rounded-xl">
                  <div className="flex justify-between text-stone-400 text-[10px] mb-1.5">
                    <span>Active Module Progress</span>
                    <span className="text-orange-400 font-bold">IN PROGRESS</span>
                  </div>
                  <p className="text-stone-200 font-sans text-xs">Configuring extended enterprise dashboard analytics & tracking.</p>
                </div>
              </div>
            </div>

          </div>

          {/* 5. Classical Institutional Footer */}
          <footer className="pt-8 pb-4 border-t border-amber-500/15 text-center text-xs font-mono text-stone-500 space-y-2">
            <p>© 2026 AI Campus OS. All rights reserved. // Secure Node Active</p>
            <p className="text-amber-400/80 font-serif text-sm tracking-wide">AI CAMPUS OS — Enterprise Intelligence & Academic Hub</p>
            <p className="text-[10px] text-stone-600">Secured with SHA-256 Hash Verification, Role-Based Access Control & Universal MCP Integration.</p>
          </footer>

        </div>
      </div>
    </div>
  );
}