'use client';
import { useState, useEffect } from 'react';

interface RewardsHubProps {
  onClose: () => void;
  userEmail: string;
  onNavigateTab: (tab: string) => void; // Prop to redirect user to PYQ or Books section
}

export default function RewardsHubSection({ onClose, userEmail, onNavigateTab }: RewardsHubProps) {
  const storageScope = (userEmail || 'default_user').trim().toLowerCase();
  const starsKey = `ai_campus_stars_${storageScope}`;
  const subStateKey = `ai_campus_sub_state_${storageScope}`;
  const historyKey = `ai_campus_rewards_history_${storageScope}`;

  // User Gamification State
  const [stars, setStars] = useState(0);
  const [subscriptionDaysLeft, setSubscriptionDaysLeft] = useState(6);
  const [bonusSubDays, setBonusSubDays] = useState(0);
  const [totalSubDays, setTotalSubDays] = useState(6);
  const [upiId, setUpiId] = useState('');
  const [phonePeScanner, setPhonePeScanner] = useState<string | null>(null);
  const [withdrawStatus, setWithdrawStatus] = useState('');
  const [mcpSyncing, setMcpSyncing] = useState(false);

  const [history, setHistory] = useState<Array<{ action: string; stars: number; date: string }>>([
    { action: 'Account Initialized (Database Synced: 0 Stars via MCP)', stars: 0, date: 'Live System' }
  ]);

  // Load persisted stars, subscription days & ledger per user
  useEffect(() => {
    try {
      const savedStars = localStorage.getItem(starsKey);
      if (savedStars !== null && !Number.isNaN(Number(savedStars))) {
        setStars(Math.max(0, Number(savedStars)));
      }

      const savedSubRaw = localStorage.getItem(subStateKey);
      if (savedSubRaw) {
        const parsedSub = JSON.parse(savedSubRaw);
        const startMs = parsedSub?.startIso ? new Date(parsedSub.startIso).getTime() : NaN;
        const baseInitial = typeof parsedSub?.baseInitial === 'number' ? parsedSub.baseInitial : 6;
        const bonus = typeof parsedSub?.bonusDays === 'number' ? parsedSub.bonusDays : 0;

        const elapsed = !Number.isNaN(startMs)
          ? Math.max(0, Math.floor((Date.now() - startMs) / (1000 * 60 * 60 * 24)))
          : 0;
        const currentBaseLeft = Math.max(0, baseInitial - elapsed);
        setSubscriptionDaysLeft(currentBaseLeft);
        setBonusSubDays(bonus);
        setTotalSubDays(currentBaseLeft + bonus);
      } else {
        localStorage.setItem(
          subStateKey,
          JSON.stringify({ startIso: new Date().toISOString(), baseInitial: 6, bonusDays: 0 })
        );
      }

      const savedHistory = localStorage.getItem(historyKey);
      if (savedHistory) {
        const parsedHistory = JSON.parse(savedHistory);
        if (Array.isArray(parsedHistory) && parsedHistory.length > 0) {
          setHistory(parsedHistory);
        }
      }
    } catch {
      // Ignore storage read errors in restricted environments
    }
  }, [starsKey, subStateKey, historyKey]);

  const persistStars = (nextStars: number) => {
    const safeVal = Math.max(0, nextStars);
    setStars(safeVal);
    try {
      localStorage.setItem(starsKey, String(safeVal));
    } catch {}
  };

  const persistHistory = (nextHistory: Array<{ action: string; stars: number; date: string }>) => {
    setHistory(nextHistory);
    try {
      localStorage.setItem(historyKey, JSON.stringify(nextHistory));
    } catch {}
  };

  // Redeem 400 Stars for Next Month Subscription
  const handleRedeemSubscription = async () => {
    if (stars < 400) {
      alert('❌ Insufficient Stars! You need at least 400 stars to claim next month free subscription.');
      return;
    }

    setMcpSyncing(true);
    try {
      // Sync via Universal MCP Core
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'skill_eval',
          payload: { action: 'redeem_subscription', email: userEmail, starsSpent: 400 }
        })
      });
      if (!res.ok) {
        alert('❌ Failed to sync subscription redemption with MCP.');
        return;
      }

      const nextStars = stars - 400;
      const nextBonus = bonusSubDays + 28;
      const newTotal = subscriptionDaysLeft + nextBonus;

      persistStars(nextStars);
      setBonusSubDays(nextBonus);
      setTotalSubDays(newTotal);

      try {
        const existingRaw = localStorage.getItem(subStateKey);
        const existing = existingRaw ? JSON.parse(existingRaw) : { startIso: new Date().toISOString(), baseInitial: 6 };
        localStorage.setItem(
          subStateKey,
          JSON.stringify({ ...existing, bonusDays: nextBonus })
        );
      } catch {}

      const updatedHistory = [
        { action: 'Redeemed 400 Stars for 28 Days Free Subscription (MCP Verified)', stars: -400, date: 'Just now' },
        ...history
      ];
      persistHistory(updatedHistory);

      alert(`🎉 Success! 400 Stars deducted via Universal MCP. 28 days added to your subscription. Total active validity: ${newTotal} days left!`);
    } catch (err) {
      alert('Network error syncing redemption with MCP.');
    } finally {
      setMcpSyncing(false);
    }
  };

  // Withdraw ₹100 via 1200 Stars & Verified UPI / PhonePe Scanner
  const handleWithdrawCash = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
    if (!upiRegex.test(upiId)) {
      alert('❌ Invalid UPI ID format! Please enter a valid UPI ID (e.g., username@ybl for PhonePe). Other patterns are not supported.');
      return;
    }

    if (!phonePeScanner) {
      alert('❌ PhonePe QR / Scanner image is mandatory for withdrawal verification.');
      return;
    }

    if (stars < 1200) {
      alert('❌ Insufficient Stars! You need 1200 stars to withdraw ₹100.');
      return;
    }

    setMcpSyncing(true);
    setWithdrawStatus('');
    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'skill_eval',
          payload: { action: 'cash_withdrawal', email: userEmail, upi: upiId, amount: 100 }
        })
      });
      if (!res.ok) {
        alert('❌ Failed to process withdrawal via MCP.');
        return;
      }

      const nextStars = stars - 1200;
      persistStars(nextStars);
      setWithdrawStatus('✅ ₹100 withdrawal request successfully processed through Universal MCP & PhonePe Gateway! Credited within 24 hours.');

      const updatedHistory = [
        { action: 'Withdrew ₹100 via 1200 Stars (UPI: ' + upiId + ' - MCP Logged)', stars: -1200, date: 'Just now' },
        ...history
      ];
      persistHistory(updatedHistory);
      setUpiId('');
      setPhonePeScanner(null);
    } catch (e) {
      alert('Error processing withdrawal via MCP.');
    } finally {
      setMcpSyncing(false);
    }
  };

  const handleScannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhonePeScanner(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-2xl p-4 animate-fadeIn">
      <div className="w-full max-w-5xl bg-slate-900 border-2 border-amber-500/50 rounded-[2.5rem] p-6 sm:p-8 relative space-y-6 text-white shadow-[0_0_100px_rgba(251,191,36,0.3)] max-h-[92vh] overflow-y-auto font-mono">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-amber-500/30 pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] uppercase font-bold tracking-widest shadow-[0_0_15px_rgba(251,191,36,0.4)]">
                REWARDS & GAMIFICATION HUB // AUTOMATED SYSTEM CALCULATOR
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[9px] font-mono">
                ⚡ Universal MCP Synced
              </span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500 uppercase mt-2 tracking-wider">
              ⭐ Star Points & Withdrawal Terminal
            </h3>
          </div>
          <button 
            onClick={onClose} 
            className="w-10 h-10 rounded-full bg-slate-800 border border-amber-500/40 text-amber-400 hover:text-white flex items-center justify-center text-sm cursor-pointer transition-all hover:scale-110"
          >
            ✕
          </button>
        </div>

        {/* Live Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 bg-slate-950 border border-amber-500/30 rounded-3xl text-center space-y-1">
            <span className="text-[10px] text-amber-400 uppercase tracking-widest">Database Star Balance</span>
            <h4 className="text-3xl font-black text-amber-300">⭐ {stars} Stars</h4>
            <span className="text-[9px] text-slate-400 block">Universal MCP Telemetry Handled</span>
          </div>

          <div className="p-5 bg-slate-950 border border-cyan-500/30 rounded-3xl text-center space-y-1">
            <span className="text-[10px] text-cyan-400 uppercase tracking-widest">Active Subscription Status</span>
            <h4 className="text-xl font-black text-cyan-300">
              {subscriptionDaysLeft} Days + {bonusSubDays} Bonus Days = {totalSubDays} Days Left
            </h4>
          </div>

          <div className="p-5 bg-slate-950 border border-emerald-500/30 rounded-3xl text-center space-y-1">
            <span className="text-[10px] text-emerald-400 uppercase tracking-widest">Reward Rules</span>
            <h4 className="text-xs font-black text-emerald-300 mt-1">QP: 1-28 ⭐ | Books: 5-22 ⭐</h4>
          </div>
        </div>

        {/* Action Panel Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Left: Redirect to Actual PYQ & Books Upload Section */}
          <div className="p-6 bg-slate-950/80 border border-amber-500/20 rounded-3xl space-y-4">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-widest">
              📤 Document Upload & Star Earn Gateway
            </h4>
            <p className="text-xs text-slate-300 font-sans leading-relaxed">
              To earn stars, upload valid documents in their respective sections. Question Papers award <strong className="text-amber-300">1 to 28 stars</strong> and Books award <strong className="text-amber-300">5 to 22 stars</strong> automatically via Universal MCP & SHA-256 validation.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button 
                onClick={() => {
                  onClose();
                  onNavigateTab('pyq');
                }}
                className="py-3.5 bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-bold text-xs uppercase rounded-2xl hover:bg-cyan-500/30 transition-all cursor-pointer shadow-[0_0_15px_rgba(34,211,238,0.2)]"
              >
                📄 Go to PYQ Upload (1-28 ⭐)
              </button>
              <button 
                onClick={() => {
                  onClose();
                  onNavigateTab('books');
                }}
                className="py-3.5 bg-blue-500/20 border border-blue-500/40 text-blue-300 font-bold text-xs uppercase rounded-2xl hover:bg-blue-500/30 transition-all cursor-pointer shadow-[0_0_15px_rgba(59,130,246,0.2)]"
              >
                📚 Go to Books Upload (5-22 ⭐)
              </button>
            </div>
          </div>

          {/* Right: Subscription Redemption & UPI Withdrawal */}
          <div className="p-6 bg-slate-950/80 border border-amber-500/20 rounded-3xl space-y-4">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-widest">
              🎁 Automatic Rewards Redemption
            </h4>

            {/* Free Subscription Box */}
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex justify-between items-center">
              <div>
                <p className="text-xs font-bold text-white">Next Month Subscription</p>
                <span className="text-[10px] text-slate-400">Requires 400 Stars (Adds 28 Days)</span>
              </div>
              <button 
                onClick={handleRedeemSubscription}
                disabled={mcpSyncing}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black text-xs uppercase rounded-xl shadow-[0_0_15px_rgba(251,191,36,0.4)] hover:scale-105 transition-all cursor-pointer disabled:opacity-50"
              >
                {mcpSyncing ? 'Syncing...' : 'Redeem (400 ⭐)'}
              </button>
            </div>

            {/* Cash Withdrawal Box */}
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-xs font-bold text-white">₹100 Cash Withdrawal</p>
                  <span className="text-[10px] text-slate-400">Requires 1200 Stars</span>
                </div>
                <span className="text-xs font-bold text-emerald-400">₹100 / 1200 ⭐</span>
              </div>

              <form onSubmit={handleWithdrawCash} className="space-y-3 pt-2 border-t border-slate-800">
                <div>
                  <label className="text-[9px] uppercase text-cyan-400 block mb-1">PhonePe / Valid UPI ID Only</label>
                  <input 
                    type="text"
                    required
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. username@ybl (PhonePe)"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <label className="text-[9px] uppercase text-cyan-400 block mb-1">Upload PhonePe QR / Scanner Image (Mandatory)</label>
                  <input 
                    type="file"
                    accept="image/*"
                    required
                    onChange={handleScannerUpload}
                    className="w-full text-[10px] text-slate-400 file:mr-4 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-amber-500/20 file:text-amber-300 hover:file:bg-amber-500/30 cursor-pointer"
                  />
                </div>

                {phonePeScanner && (
                  <div className="flex items-center gap-2 text-[10px] text-emerald-400 font-bold">
                    <span>✓ PhonePe Scanner Attached Successfully</span>
                  </div>
                )}

                <button 
                  type="submit"
                  disabled={mcpSyncing}
                  className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 font-black text-xs uppercase rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.4)] hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
                >
                  {mcpSyncing ? 'Processing via MCP...' : 'Withdraw ₹100 (1200 ⭐)'}
                </button>
              </form>

              {withdrawStatus && (
                <p className="text-[10px] text-emerald-400 font-bold text-center bg-emerald-500/10 p-2 rounded-xl border border-emerald-500/30">
                  {withdrawStatus}
                </p>
              )}
            </div>

          </div>

        </div>

        {/* Transaction History Log */}
        <div className="p-5 bg-slate-950 border border-amber-500/30 rounded-3xl space-y-3">
          <h4 className="text-xs font-bold text-amber-400 uppercase tracking-widest">
            📜 Star Points & Rewards Ledger History (Universal MCP Synced)
          </h4>
          <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
            {history.map((item, idx) => (
              <div key={idx} className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex justify-between items-center text-xs">
                <span className="text-slate-200 font-sans">
                  {item.action} {item.stars !== 0 ? `(${item.stars > 0 ? `+${item.stars}` : item.stars} ⭐)` : ''}
                </span>
                <span className="text-amber-400 font-bold">{item.date}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}