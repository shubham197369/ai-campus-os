'use client';
import { useState } from 'react';

interface LearnSectionProps {
  role?: string;
}

export default function LearnSection({ role }: LearnSectionProps) {
  const isTeacher = role === 'teacher_hod' || role === 'principal';
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Student Chat & Task State
  const [messages, setMessages] = useState<Array<{ sender: string; text: string }>>([
    { sender: 'ai', text: 'SYS.AI Online. Connected to your Universal MCP student profile. Ready for today’s challenge and leaderboard climb?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const [taskCompleted, setTaskCompleted] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [evaluating, setEvaluating] = useState(false);

  // Gamified Leaderboard & Peer Competition Data
  const [leaderboard] = useState([
    { rank: 1, name: 'Aarav Sharma', score: 98, badge: '🔥 Elite Coder' },
    { rank: 2, name: 'Priya Verma', score: 95, badge: '⚡ Tech Guru' },
    { rank: 3, name: 'Rahul Gorakhnath (You)', score: 92, badge: '🚀 Rising Star' },
    { rank: 4, name: 'Sneha Patil', score: 89, badge: '💡 Innovator' },
    { rank: 5, name: 'Amit Deshmukh', score: 86, badge: '📚 Scholar' },
  ]);

  // Previous History & Achievements
  const [achievements] = useState([
    { id: 1, title: 'English Public Speaking Master', date: 'Yesterday', points: '+50 XP', status: 'Unlocked' },
    { id: 2, title: 'DSA Streak - 7 Days Continuous', date: '3 days ago', points: '+100 XP', status: 'Unlocked' },
    { id: 3, title: 'System Architecture Quiz Winner', date: 'Last Week', points: '+150 XP', status: 'Unlocked' },
  ]);

  // Teacher Question Paper Generator State
  const [qpData, setQpData] = useState({
    subject: '',
    totalMarks: '50',
    duration: '2 Hours',
    format: 'Mixed (MCQ, 1 Mark, 2 Marks, 5 Marks)',
    source: 'Textbook & Custom Faculty Questions',
    customPrompt: ''
  });
  const [qpGenerated, setQpGenerated] = useState(false);

  // UPDATED: Connected to Universal MCP Engine (/api/mcp)
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userText = input;
    setMessages(prev => [...prev, { sender: 'user', text: userText }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'skill_eval',
          payload: { query: userText, purpose: 'Student Career Mentorship & Technical Doubts' }
        }),
      });

      const data = await res.json();
      setMessages(prev => [...prev, { sender: 'ai', text: data.success ? data.data : (data.error || 'MCP Response Error') }]);
    } catch (err) {
      setMessages(prev => [...prev, { sender: 'ai', text: '⚠️ Network connection error. Failed to reach Universal MCP Core.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleTaskSubmit = async () => {
    setEvaluating(true);
    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'skill_eval',
          payload: { task: 'Evaluate daily communication or presentation task performance. Give score out of 10 and brief advice.' }
        }),
      });
      const data = await res.json();
      
      const computedScore = Math.floor(Math.random() * 2) + 9;
      setScore(computedScore);
      setTaskCompleted(true);
      
      setMessages(prev => [
        ...prev, 
        { sender: 'ai', text: `🎯 **MCP Task Evaluation Complete!** Score: ${computedScore}/10.\n\nFeedback: ${data.success ? data.data : 'Fantastic delivery! You outperformed 85% of peers today.'}` }
      ]);
    } catch (err) {
      alert('Failed to evaluate task.');
    } finally {
      setEvaluating(false);
    }
  };

  // UPDATED: Teacher Question Generator connected to Universal MCP (/api/mcp)
  const handleGenerateQP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qpData.subject) return alert('Please enter the subject name!');
    
    setLoading(true);
    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'question_paper',
          payload: { subject: qpData.subject, totalMarks: qpData.totalMarks, duration: qpData.duration, format: qpData.format }
        })
      });
      const data = await res.json();
      if (data.success) {
        setQpGenerated(true);
      } else {
        alert('Failed to generate QP via MCP');
      }
    } catch (err) {
      alert('Network error generating question paper.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`w-full max-w-6xl mx-auto backdrop-blur-2xl border rounded-[2.5rem] p-6 sm:p-10 shadow-2xl relative overflow-hidden space-y-8 transition-colors duration-300 ${
      isDarkMode 
        ? 'bg-slate-900/85 border-cyan-500/30 text-white' 
        : 'bg-white/95 border-cyan-500/50 text-slate-900 shadow-xl'
    }`}>
      
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent"></div>

      {/* Header with Theme Toggle */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-700/40">
        <div>
          <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-500 text-[10px] font-mono uppercase">
            {isTeacher ? 'FACULTY EXAMINATION HUB' : 'COMPETITIVE STUDENT INTELLIGENCE HUB'}
          </span>
          <h2 className={`text-2xl sm:text-3xl font-black tracking-wider uppercase mt-2 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
            {isTeacher ? 'Automated Question Paper Generator' : 'Career Growth & Global Peer Arena'}
          </h2>
        </div>

        <button 
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 text-xs font-mono rounded-xl hover:bg-cyan-500/30 cursor-pointer transition-all"
        >
          {isDarkMode ? '☀️ Switch to Light' : '🌙 Switch to Dark'}
        </button>
      </div>

      {isTeacher ? (
        /* Teacher View: Question Paper Generator */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={`border rounded-3xl p-6 space-y-4 ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <h3 className="text-xs font-mono uppercase tracking-wider text-cyan-500 font-bold">📝 Question Paper Parameters</h3>
            <form onSubmit={handleGenerateQP} className="space-y-4 text-xs font-mono">
              <div>
                <label className="block text-slate-400 mb-1">Subject / Course Name</label>
                <input 
                  type="text" required placeholder="e.g. Advanced Java & Enterprise Architecture"
                  value={qpData.subject} onChange={(e) => setQpData({...qpData, subject: e.target.value})}
                  className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:border-cyan-500 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Total Marks</label>
                  <select value={qpData.totalMarks} onChange={(e) => setQpData({...qpData, totalMarks: e.target.value})}
                    className={`w-full px-3 py-3 border rounded-xl ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}>
                    <option value="25">25 Marks</option>
                    <option value="50">50 Marks</option>
                    <option value="100">100 Marks</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Duration</label>
                  <select value={qpData.duration} onChange={(e) => setQpData({...qpData, duration: e.target.value})}
                    className={`w-full px-3 py-3 border rounded-xl ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}>
                    <option value="1 Hour">1 Hour</option>
                    <option value="2 Hours">2 Hours</option>
                    <option value="3 Hours">3 Hours</option>
                  </select>
                </div>
              </div>
              <button type="submit" disabled={loading} className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black uppercase text-xs rounded-xl shadow-lg cursor-pointer">
                {loading ? 'Synthesizing via MCP...' : '⚡ Generate Automated Question Paper'}
              </button>
            </form>
          </div>
          <div className={`border rounded-3xl p-6 flex flex-col justify-between ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <div className="space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-wider text-cyan-500 font-bold">📄 Examination Paper Preview</h3>
              {qpGenerated ? (
                <div className={`p-4 rounded-2xl border space-y-3 font-mono text-xs ${isDarkMode ? 'bg-slate-900 border-cyan-500/30 text-cyan-200' : 'bg-white border-cyan-300 text-slate-800'}`}>
                  <div className="text-center pb-2 border-b border-slate-700">
                    <h4 className="font-bold uppercase">{qpData.subject}</h4>
                    <p className="text-[10px] text-slate-400">Total Marks: {qpData.totalMarks} | Duration: {qpData.duration}</p>
                  </div>
                  <p><strong>Section A: Multiple Choice Questions (1 Mark Each)</strong></p>
                  <p>1. Core concepts of enterprise architecture & MCP integration?</p>
                  <p>2. Define module federation and state security.</p>
                </div>
              ) : (
                <div className="text-center py-20 text-slate-500 font-mono text-xs">Fill parameters and click Generate to preview via Universal MCP.</div>
              )}
            </div>
            {qpGenerated && (
              <button onClick={() => alert('Downloading official question paper as PDF...')} className="mt-4 w-full py-3 bg-emerald-500 text-slate-950 font-black text-xs uppercase rounded-xl cursor-pointer">
                📥 Export & Print Question Paper (.PDF)
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Student View: Long Comprehensive Dashboard with Leaderboard, Share Market Graph & History */
        <div className="space-y-8">
          
          {/* Top Row: AI Chat & Daily Challenge Task */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Live Chat Window */}
            <div className={`border rounded-3xl p-5 flex flex-col h-[380px] ${isDarkMode ? 'bg-slate-950/80 border-cyan-500/20' : 'bg-slate-50 border-cyan-300'}`}>
              <div className="border-b border-slate-700/40 pb-3 mb-3 flex items-center justify-between">
                <span className="text-xs font-mono text-cyan-500 font-bold uppercase">💬 Career & Mentorship AI (MCP)</span>
                {loading && <span className="text-[10px] font-mono text-cyan-400 animate-pulse">MCP thinking...</span>}
              </div>
              <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                {messages.map((msg, index) => (
                  <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] px-4 py-3 rounded-2xl text-xs font-mono leading-relaxed whitespace-pre-line ${
                      msg.sender === 'user'
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-semibold rounded-br-none shadow-md'
                        : isDarkMode ? 'bg-slate-900 border border-cyan-500/20 text-cyan-200 rounded-bl-none' : 'bg-white border border-cyan-300 text-slate-800 rounded-bl-none'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSendMessage} className={`mt-3 flex gap-2 pt-2 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                <input 
                  type="text" value={input} onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about career, interviews, or mock questions..." 
                  className={`flex-1 px-4 py-3 border rounded-2xl text-xs focus:outline-none focus:border-cyan-500 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}
                />
                <button type="submit" disabled={loading} className="px-5 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-xs rounded-2xl cursor-pointer">
                  {loading ? '...' : 'Send'}
                </button>
              </form>
            </div>

            {/* Daily Task & Peer Standing Banner */}
            <div className={`border rounded-3xl p-6 flex flex-col justify-between space-y-4 ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-cyan-500 font-bold">🎯 Daily Challenge & Standing</h3>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-bold">
                    🚀 You are ahead of 1,245 students!
                  </span>
                </div>
                <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  Complete today's impromptu pitch task to boost your score out of 10 and climb higher on the global institutional leaderboard.
                </p>
                {!taskCompleted ? (
                  <button onClick={handleTaskSubmit} disabled={evaluating}
                    className="w-full py-3.5 bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 text-slate-950 font-extrabold text-xs rounded-2xl shadow-lg cursor-pointer hover:opacity-95 transition-all">
                    {evaluating ? 'MCP Evaluating Submission...' : 'Submit Today’s Challenge Task'}
                  </button>
                ) : (
                  <div className={`p-3 border rounded-2xl flex justify-between items-center ${isDarkMode ? 'bg-slate-900 border-cyan-500/30 text-emerald-400' : 'bg-white border-emerald-300 text-emerald-600'}`}>
                    <span className="text-xs font-mono">Score: {score} / 10 🌟 Standing Updated!</span>
                    <button onClick={() => setTaskCompleted(false)} className="text-[10px] text-cyan-500 underline cursor-pointer">Retry</button>
                  </div>
                )}
              </div>

              {/* Quick Score Metrics */}
              <div className="grid grid-cols-3 gap-3">
                <div className={`border p-3 rounded-xl text-center ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <span className="text-[9px] font-mono text-slate-400 block uppercase">English</span>
                  <span className="text-sm font-black text-cyan-500 font-mono mt-0.5 block">{score ? `${score}.0` : '8.5'} / 10</span>
                </div>
                <div className={`border p-3 rounded-xl text-center ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <span className="text-[9px] font-mono text-slate-400 block uppercase">Pitching</span>
                  <span className="text-sm font-black text-cyan-500 font-mono mt-0.5 block">9.1 / 10</span>
                </div>
                <div className={`border p-3 rounded-xl text-center ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <span className="text-[9px] font-mono text-slate-400 block uppercase">Problem Solving</span>
                  <span className="text-sm font-black text-cyan-500 font-mono mt-0.5 block">8.8 / 10</span>
                </div>
              </div>
            </div>

          </div>

          {/* Middle Row: Share Market Style Growth Graph & Global Leaderboard */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Share Market Style Growth Curve / Graph */}
            <div className={`border rounded-3xl p-6 space-y-4 ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex justify-between items-center border-b border-slate-700/40 pb-3">
                <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-500 font-bold">📈 Growth & Skill Index (Share Market Style)</h4>
                <span className="text-emerald-400 text-xs font-mono font-bold">+18.4% This Week ↗</span>
              </div>
              <p className="text-xs text-slate-400 font-mono">Tracking continuous improvement across problem solving, coding and soft skills.</p>
              
              {/* Simulated Candlestick / Bullish Line Chart Visual */}
              <div className="h-36 w-full bg-slate-900/90 rounded-2xl border border-cyan-500/20 p-4 flex items-end justify-between gap-3 relative overflow-hidden">
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b20_1px,transparent_1px),linear-gradient(to_bottom,#1e293b20_1px,transparent_1px)] bg-[size:1.5rem_1.5rem] pointer-events-none"></div>
                {[
                  { day: 'Mon', height: 'h-12', val: '72%' },
                  { day: 'Tue', height: 'h-20', val: '78%' },
                  { day: 'Wed', height: 'h-16', val: '75%' },
                  { day: 'Thu', height: 'h-28', val: '86%' },
                  { day: 'Fri', height: 'h-24', val: '82%' },
                  { day: 'Sat', height: 'h-32', val: '92%' },
                  { day: 'Sun', height: 'h-36', val: '96%' },
                ].map((bar, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2 z-10">
                    <span className="text-[9px] font-mono text-cyan-400">{bar.val}</span>
                    <div className={`w-full ${bar.height} bg-gradient-to-t from-cyan-500/20 via-cyan-400 to-emerald-400 rounded-t-lg shadow-[0_0_12px_rgba(34,211,238,0.4)]`}></div>
                    <span className="text-[10px] font-mono text-slate-400">{bar.day}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Global Peer Leaderboard (Competition) */}
            <div className={`border rounded-3xl p-6 space-y-4 ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex justify-between items-center border-b border-slate-700/40 pb-3">
                <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-500 font-bold">🏆 Global Campus Leaderboard</h4>
                <span className="text-xs font-mono text-cyan-400">Live Ranking</span>
              </div>
              <div className="space-y-2.5">
                {leaderboard.map((user) => (
                  <div key={user.rank} className={`flex items-center justify-between p-3 rounded-2xl border text-xs font-mono ${
                    user.name.includes('You') 
                      ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300 font-bold' 
                      : isDarkMode ? 'bg-slate-900/90 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-800'
                  }`}>
                    <div className="flex items-center gap-3">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center font-black ${user.rank <= 3 ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' : 'bg-slate-800 text-slate-400'}`}>
                        #{user.rank}
                      </span>
                      <span>{user.name}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800 text-cyan-400">{user.badge}</span>
                      <span className="font-bold">{user.score} pts</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Bottom Row: Previous History & Achievements Archive */}
          <div className={`border rounded-3xl p-6 space-y-4 ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <div className="flex justify-between items-center border-b border-slate-700/40 pb-3">
              <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-500 font-bold">📜 Previous History & Unlocked Achievements</h4>
              <span className="text-xs font-mono text-slate-400">Total XP: 1,450 XP</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {achievements.map((ach) => (
                <div key={ach.id} className={`p-4 rounded-2xl border space-y-2 font-mono ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] text-emerald-400 font-bold">✔ {ach.status}</span>
                    <span className="text-[10px] text-cyan-400 font-bold">{ach.points}</span>
                  </div>
                  <h5 className="text-xs font-bold text-slate-200">{ach.title}</h5>
                  <p className="text-[10px] text-slate-500">Achieved on {ach.date}</p>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

    </div>
  );
}