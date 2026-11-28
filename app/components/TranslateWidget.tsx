'use client';
import { useEffect } from 'react';

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: any;
  }
}

export default function TranslateWidget() {
  useEffect(() => {
    if (document.getElementById('google-translate-script')) return;

    window.googleTranslateElementInit = () => {
      new window.google.translate.TranslateElement(
        {
          pageLanguage: 'en',
          includedLanguages: 'en,hi,mr,gu,ta,te,bn',
          layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE,
          autoDisplay: false,
        },
        'google_translate_element'
      );
    };

    const script = document.createElement('script');
    script.id = 'google-translate-script';
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.body.appendChild(script);

    // Sync initialization via Universal MCP
    try {
      fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contextType: 'skill_eval', payload: { action: 'initialize_translate_widget', languages: 'en,hi,mr,gu,ta,te,bn' } })
      });
    } catch (e) {}
  }, []);

  return (
    <div className="flex items-center gap-2 bg-slate-900/80 border border-cyan-500/30 px-3 py-1.5 rounded-2xl shadow-inner relative overflow-hidden font-mono">
      <style jsx global>{`
        /* Hide Google Translate top banner bar */
        body { top: 0px !important; }
        .goog-te-banner-frame { display: none !important; }
        .goog-tooltip { display: none !important; }
        .goog-text-highlight { background-color: transparent !important; box-shadow: none !important; }
        #goog-gt-tt { display: none !important; }
        .goog-te-gadget { font-size: 0px !important; color: transparent !important; }
        .goog-te-gadget span { display: none !important; }
        .goog-te-combo {
          background-color: #020617 !important;
          color: #22d3ee !important;
          border: 1px solid #1e293b !important;
          border-radius: 0.75rem !important;
          padding: 4px 8px !important;
          font-size: 12px !important;
          outline: none !important;
        }
      `}</style>
      <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider hidden sm:inline">🌐 MCP Lang:</span>
      <div id="google_translate_element" className="text-xs text-slate-300"></div>
    </div>
  );
}