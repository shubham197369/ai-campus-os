'use client';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isLoggedIn?: boolean;
}

export default function Navbar({ activeTab, setActiveTab, isLoggedIn = false }: NavbarProps) {
  const tabs = [
    { id: 'home', label: 'Home', icon: '🏠' },
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'pyq', label: 'PYQ', icon: '📄' },
    { id: 'books', label: 'Books', icon: '📚' },
    { id: 'learn', label: 'Learn', icon: '💡' },
    { id: 'skills', label: 'Skills', icon: '⚡' },
   // { id: 'settings', label: 'Settings', icon: '⚙️' },
  ];

  // Dynamic tab filtering based on login state
  const visibleTabs = tabs.filter((tab) => {
    if (isLoggedIn && tab.id === 'home') return false;
    if (!isLoggedIn && tab.id === 'dashboard') return false;
    return true;
  });

  return (
    <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[92%] max-w-md bg-slate-950/90 backdrop-blur-2xl border border-cyan-500/30 rounded-2xl px-4 py-3 flex justify-between items-center shadow-[0_10px_30px_rgba(0,0,0,0.9)] z-50">
      {visibleTabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`flex flex-col items-center transition-all cursor-pointer relative ${
            activeTab === tab.id 
              ? 'text-cyan-400 scale-110 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]' 
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <span className="text-lg">{tab.icon}</span>
          <span className="text-[10px] font-medium mt-0.5">{tab.label}</span>
          {activeTab === tab.id && (
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
          )}
        </button>
      ))}
    </nav>
  );
}