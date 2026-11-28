'use client';
import { useState, useEffect } from 'react';

interface MaintenanceProps {
  featureName: string;
  selectedLang?: string;
}

export default function SystemMaintenanceNotice({ featureName, selectedLang = 'en' }: MaintenanceProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [customMessage, setCustomMessage] = useState<string | null>(null);

  const dismissStorageKey = `ai_campus_os_maint_dismissed_${encodeURIComponent(featureName.toLowerCase())}`;

  // Multi-language maintenance messages
  const messages: Record<string, string> = {
    hi: `⚠️ Kripya dhyan dein: '${featureName}' module par abhi maintenance aur system upgrade chal raha hai. Yeh jald hi live hoga!`,
    en: `⚠️ Universal MCP Notice: '${featureName}' is currently undergoing scheduled maintenance and high-tier synchronization. It will be back online shortly!`,
    mr: `⚠️ Thambva: '${featureName}' vibhagavar sadhya maintenance chaloo ahe. Lavarch he punha chalu hoil!`
  };

  useEffect(() => {
    let activeMount = true;

    try {
      if (typeof window !== 'undefined' && window.sessionStorage.getItem(dismissStorageKey) === '1') {
        setIsOpen(false);
        return;
      }
    } catch {
      // Ignore storage read errors
    }

    const syncMaintenanceState = async () => {
      try {
        const res = await fetch(`/api/maintenance?feature=${encodeURIComponent(featureName)}`, {
          method: 'GET',
          cache: 'no-store'
        }).catch(() => null);

        if (res && res.ok) {
          const data = await res.json();
          if (!activeMount) return;

          if (data && (data.active === false || data.isMaintenance === false)) {
            setIsOpen(false);
            return;
          }
          if (data && typeof data.message === 'string' && data.message.trim()) {
            setCustomMessage(data.message.trim());
            return;
          }
        }

        const mcpRes = await fetch('/api/mcp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contextType: 'system_alerts',
            payload: { action: 'check_feature_maintenance', feature: featureName }
          })
        }).catch(() => null);

        if (mcpRes && mcpRes.ok) {
          const mcpData = await mcpRes.json();
          if (!activeMount) return;

          if (mcpData?.maintenance && mcpData.maintenance.active === false) {
            setIsOpen(false);
          } else if (mcpData?.maintenance && typeof mcpData.maintenance.message === 'string' && mcpData.maintenance.message.trim()) {
            setCustomMessage(mcpData.maintenance.message.trim());
          }
        }
      } catch {
        // Keep default notice if sync endpoint is unavailable
      }
    };

    syncMaintenanceState();

    return () => {
      activeMount = false;
    };
  }, [featureName, dismissStorageKey]);

  if (!isOpen) return null;

  const textMessage = customMessage || messages[selectedLang] || messages['en'];

  const handleDismiss = async () => {
    setIsOpen(false);
    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(dismissStorageKey, '1');
      }
    } catch {
      // Ignore storage write errors
    }

    try {
      await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'system_alerts',
          payload: { action: 'dismiss_maintenance_notice', feature: featureName }
        })
      });
    } catch (e) {}
  };

  return (
    <div className="w-full bg-amber-500/15 border border-amber-500/40 rounded-2xl p-4 my-3 text-amber-300 font-mono text-xs flex justify-between items-center shadow-[0_0_20px_rgba(251,191,36,0.2)]">
      <div className="flex items-center gap-3">
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping"></span>
        <p>{textMessage}</p>
      </div>
      <button 
        onClick={handleDismiss}
        className="text-amber-400 hover:text-white px-2 py-1 bg-amber-500/20 rounded-lg cursor-pointer text-[10px]"
      >
        DISMISS
      </button>
    </div>
  );
}