'use client';

interface LandingHeroProps {
  onOpenLogin: () => void;
  onOpenRegister: () => void;
}

export default function LandingHero({ onOpenLogin, onOpenRegister }: LandingHeroProps) {
  return (
    <div className="w-full max-w-6xl mx-auto space-y-12 py-6 px-4">
      
      {/* Hero Banner Section Inspired by College Banner Slider */}
      <div className="relative w-full rounded-[2.5rem] overflow-hidden border border-cyan-500/30 bg-slate-900/60 backdrop-blur-2xl p-6 sm:p-12 shadow-[0_0_60px_rgba(0,0,0,0.8)]">
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          
          {/* Left Text & CTA */}
          <div className="space-y-6 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
                Welcome To Next-Gen Higher Education Portal
              </div>
              <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-[10px] font-mono">
                ⚡ Powered by Universal MCP Engine
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-slate-100 leading-tight tracking-wide">
              Welcome To <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500">Best Institute</span> For Higher Education
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 font-mono tracking-wider border-l-2 border-cyan-400 pl-3">
              ★ ★ ★ ★ ★ "We Build Only Champions"
            </p>

            <p className="text-xs text-slate-400 leading-relaxed">
              Empowering 100,000+ students and faculty members with AI-driven academic tools, instant question paper generation, RAG document search, and secure role-based clearance.
            </p>

            <div className="flex flex-wrap gap-4 pt-2">
              <button 
                onClick={onOpenLogin}
                className="px-6 py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black text-xs uppercase tracking-wider rounded-2xl shadow-[0_0_20px_rgba(34,211,238,0.4)] hover:opacity-95 transition-all cursor-pointer"
              >
                🔑 Student / Staff Login
              </button>

              <button 
                onClick={onOpenRegister}
                className="px-6 py-3.5 bg-slate-900 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 font-bold text-xs uppercase tracking-wider rounded-2xl transition-all cursor-pointer"
              >
                ✨ New Registration
              </button>
            </div>
          </div>

          {/* Right Collage Banner Representation */}
          <div className="relative flex justify-center items-center">
            <div className="relative w-full h-64 sm:h-80 rounded-3xl bg-gradient-to-br from-cyan-950/40 to-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden p-4">
              {/* Sci-Fi Decorative Grid Collage */}
              <div className="grid grid-cols-3 gap-3 w-full h-full opacity-80">
                <div className="bg-slate-900 border border-cyan-500/20 rounded-2xl flex items-center justify-center text-2xl">🎓</div>
                <div className="bg-slate-900 border border-blue-500/20 rounded-2xl flex items-center justify-center text-2xl">🏆</div>
                <div className="bg-slate-900 border border-cyan-500/20 rounded-2xl flex items-center justify-center text-2xl">💻</div>
                <div className="bg-slate-900 border border-sky-500/20 rounded-2xl flex items-center justify-center text-2xl">📚</div>
                <div className="bg-slate-900 border border-cyan-400/30 rounded-2xl flex items-center justify-center text-3xl font-black text-cyan-400">MCP</div>
                <div className="bg-slate-900 border border-emerald-500/20 rounded-2xl flex items-center justify-center text-2xl">🧪</div>
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent"></div>
              <span className="absolute bottom-4 font-mono text-[10px] text-cyan-400/80 tracking-widest uppercase">
                // INSTITUTIONAL CAMPUS AI NETWORK
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* Feature Overview Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-6 text-left space-y-2 backdrop-blur-md">
          <div className="text-xl">🎓</div>
          <h3 className="text-sm font-bold text-slate-200">Student Portal</h3>
          <p className="text-xs text-slate-400 leading-relaxed">AI career guidance, daily improvement tasks, RAG book question solver, and skill penalty tracking.</p>
        </div>

        <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-6 text-left space-y-2 backdrop-blur-md">
          <div className="text-xl">📑</div>
          <h3 className="text-sm font-bold text-slate-200">Teacher & HOD Hub</h3>
          <p className="text-xs text-slate-400 leading-relaxed">Automated exam paper generation with custom marks, weightage, formats, and book references.</p>
        </div>

        <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-6 text-left space-y-2 backdrop-blur-md">
          <div className="text-xl">🛡️</div>
          <h3 className="text-sm font-bold text-slate-200">Principal Clearance</h3>
          <p className="text-xs text-slate-400 leading-relaxed">Teacher registration approval workflow, system audit logs, subscription tracking, and campus analytics.</p>
        </div>
      </div>

    </div>
  );
}