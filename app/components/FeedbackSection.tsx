'use client';
import { useState } from 'react';

interface FeedbackSectionProps {
  onClose: () => void;
  userRole: string;
  userEmail: string;
  onStoreFeedback: (feedback: { role: string; email: string; text: string; date: string }) => void;
}

export default function FeedbackSection({ onClose, userRole, userEmail, onStoreFeedback }: FeedbackSectionProps) {
  const [feedbackText, setFeedbackText] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // Dummy Feedback History & Approved Scoreboard for this month
  const [history, setHistory] = useState([
    { text: 'Add real-time collaborative coding rooms.', date: '28 Oct 2026', status: 'Approved (+3 Days)' },
    { text: 'Optimize RAG search latency.', date: '15 Oct 2026', status: 'Pending Review' }
  ]);

  const approvedScoreboard = [
    { name: 'Aarav Mehta', role: 'Student', reward: '+3 Days Extended', date: 'Oct 2026' },
    { name: 'Dr. Principal Officer', role: 'Principal', reward: '+3 Days Extended', date: 'Oct 2026' },
    { name: 'Neha Sharma', role: 'Student', reward: '+3 Days Extended', date: 'Oct 2026' }
  ];

  // NEW: MCP AI Feedback Analysis State Added Safely
  const [mcpAnalysis, setMcpAnalysis] = useState<string | null>(null);
  const [mcpLoading, setMcpLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;

    const newEntry = {
      role: userRole || 'Student',
      email: userEmail || 'user@campus.edu',
      text: feedbackText,
      date: new Date().toLocaleDateString()
    };

    onStoreFeedback(newEntry);
    setHistory([{ text: feedbackText, date: 'Just now', status: 'Pending Review' }, ...history]);
    setSubmitted(true);
    
    // NEW: Call Universal MCP Engine to analyze feedback automatically
    setMcpLoading(true);
    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'skill_eval',
          payload: { feedback: feedbackText, role: userRole }
        })
      });
      const data = await res.json();
      if (data.success) {
        setMcpAnalysis(data.data);
      }
    } catch (err) {
      console.error('MCP feedback evaluation failed');
    } finally {
      setMcpLoading(false);
    }

    setTimeout(() => {
      setSubmitted(false);
      setFeedbackText('');
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-2xl p-4 animate-fadeIn">
      
      {/* Modern Split-Screen Luxury Modal */}
      <div className="w-full max-w-5xl bg-slate-900/95 border-2 border-amber-500/50 rounded-[2.5rem] p-6 sm:p-8 relative space-y-6 text-white shadow-[0_0_100px_rgba(251,191,36,0.25)] max-h-[92vh] overflow-y-auto font-mono">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-amber-500/30 pb-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] uppercase font-bold tracking-widest shadow-[0_0_15px_rgba(251,191,36,0.4)]">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
              GOLDEN REWARD PORTAL // FEEDBACK & REPUTATION HUB
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500 uppercase mt-2 tracking-wider">
              ✨ Executive Feedback & Rewards Terminal
            </h3>
          </div>
          <button 
            onClick={onClose} 
            className="w-10 h-10 rounded-full bg-slate-800 border border-amber-500/40 text-amber-400 hover:text-white flex items-center justify-center text-sm cursor-pointer transition-all hover:scale-110"
          >
            ✕
          </button>
        </div>

        {/* Grid Layout: Left side Form, Right side History */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Left Side: Submission Form */}
          <div className="space-y-4 bg-slate-950/80 p-5 rounded-3xl border border-amber-500/20">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-widest">
              📝 Submit New Enhancement Ticket
            </h4>
            <p className="text-xs text-slate-300 font-sans leading-relaxed">
              Contribute constructive suggestions. Approved tickets automatically grant <strong>+3 Days Bonus</strong> to your institutional subscription limit (1 claim per month).
            </p>

            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
              <div className="space-y-1">
                <label className="text-[10px] uppercase text-amber-300 block tracking-wider">
                  Active Clearance Role: <span className="text-white font-bold uppercase">[{userRole}]</span>
                </label>
                <textarea 
                  rows={4}
                  required
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Type your feature requests, bug reports, or system upgrades here..."
                  className="w-full p-4 bg-slate-900 border border-amber-500/40 rounded-2xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 focus:shadow-[0_0_20px_rgba(251,191,36,0.3)] resize-none"
                ></textarea>
              </div>

              <button 
                type="submit" 
                className="w-full py-3.5 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 font-black text-xs uppercase tracking-widest rounded-2xl shadow-[0_0_30px_rgba(251,191,36,0.4)] hover:scale-[1.02] transition-all cursor-pointer"
              >
                🚀 Transmit Feedback & Claim Reward
              </button>

              {submitted && (
                <p className="text-center text-xs text-emerald-400 font-bold animate-pulse">
                  ✨ Transmitted successfully! Queued for Admin review & MCP evaluation.
                </p>
              )}
            </form>

            {/* MCP Live Evaluation Result Box */}
            {(mcpLoading || mcpAnalysis) && (
              <div className="p-3 bg-slate-900 border border-amber-500/30 rounded-2xl text-[11px] font-mono space-y-1">
                <span className="text-amber-400 font-bold">🤖 MCP Feedback Intelligence Analysis:</span>
                <p className="text-slate-300">{mcpLoading ? 'Analyzing feasibility via Universal MCP...' : mcpAnalysis}</p>
              </div>
            )}
          </div>

          {/* Right Side: User Feedback History */}
          <div className="space-y-4 bg-slate-950/80 p-5 rounded-3xl border border-amber-500/20 flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-3">
                📜 Your Feedback History & Status
              </h4>
              <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                {history.map((item, idx) => (
                  <div key={idx} className="p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
                    <p className="text-xs text-slate-200 font-sans">{item.text}</p>
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-slate-400">{item.date}</span>
                      <span className={item.status.includes('Approved') ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 text-[10px] text-slate-400 font-mono text-center">
              🔒 End-to-End Encrypted Admin Telemetry Channel
            </div>
          </div>

        </div>

        {/* Bottom Section: Monthly Scoreboard of Approved Requests */}
        <div className="p-5 bg-slate-950 border border-amber-500/30 rounded-3xl space-y-3">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-widest flex items-center gap-2">
              🏆 Monthly Approved Rewards Scoreboard (October 2026)
            </h4>
            <span className="text-[10px] text-slate-400 font-mono">Only Verified Approvals Displayed</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {approvedScoreboard.map((user, idx) => (
              <div key={idx} className="p-3.5 bg-slate-900 border border-amber-500/20 rounded-2xl flex items-center justify-between">
                <div>
                  <h5 className="text-xs font-black text-amber-300">{user.name}</h5>
                  <p className="text-[10px] text-slate-400 uppercase">Role: {user.role}</p>
                </div>
                <div className="text-right">
                  <span className="px-2 py-1 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold rounded-lg">
                    {user.reward}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}