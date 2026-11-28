'use client';
import { useState } from 'react';

interface HowItWorksProps {
  onClose: () => void;
}

export default function HowItWorksSection({ onClose }: HowItWorksProps) {
  const [searchQuery, setSearchQuery] = useState('');

  // Complete Detailed Documentation for Every Component & Module in the OS
  const modules = [
    {
      id: 'mcp-engine',
      title: '0. Universal MCP Master Engine (Neural Core)',
      tag: 'mcpMasterEngine.ts & /api/mcp',
      icon: '🧠',
      description: 'The centralized AI coordination bridge of AI Campus OS. Standardizes context and tool operations across modules including question_paper, skill_eval, approval_sync, payment_verify, voice_command, rag_library_query, and system_alerts.',
      stepByStep: [
        'Step 1: Frontend components dispatch contextType and payload packages to /api/mcp.',
        'Step 2: /api/mcp validates contextType and session/role permissions before invoking executeUniversalMCPOperation.',
        'Step 3: Structured responses and optional audit logs are returned cleanly to the requesting module.'
      ],
      technicalDetails: 'Next.js Route Handlers, Universal MCP Master Engine, role-aware guards, and audit logging.'
    },
    {
      id: 'auth-hero',
      title: '1. Landing Hero, Session Auth & Forgot Password',
      tag: 'page.tsx & /api/auth/*',
      icon: '🛡️',
      description: 'Manages public landing entry, session verification (/api/auth/me), role-based login/registration, and the multi-stage Gmail-verified forgot password flow without exposing passwords.',
      stepByStep: [
        'Step 1: Open Portal Login or New Registration from the landing screen.',
        'Step 2: Authenticate with credentials; staff registrations await approval while active sessions hydrate the dashboard.',
        'Step 3: Use Forgot Password to verify username/email, confirm the time-bound Gmail code, and set a new password.'
      ],
      technicalDetails: 'Session cookie verification, role-based routing, and multi-stage password reset flow.'
    },
    {
      id: 'dashboard',
      title: '2. Command Center, Analytics & Live Sync HUD',
      tag: 'DashboardSection.tsx',
      icon: '📊',
      description: 'The primary post-login workspace displaying user/role context, MCP status, dynamic insights, priority notices, learning/node metrics, weekly activity, and shared notifications.',
      stepByStep: [
        'Step 1: Land on Dashboard after signing in to view your role terminal and profile metadata.',
        'Step 2: Monitor MCP health status, priority notices, metrics bars, and weekly activity.',
        'Step 3: Open quick actions or read live system notifications synced from storage and alerts endpoints.'
      ],
      technicalDetails: 'React state & effects, interval/storage event synchronization, and role-adaptive views.'
    },
    {
      id: 'skills',
      title: '3. AI Skills Matrix & Career Mentorship Copilot',
      tag: 'SkillsSection.tsx',
      icon: '⚡',
      description: 'Evaluates skills, builds learning paths, supports practice/challenges, and assists with resume/career workflows across AI evaluation and development domains.',
      stepByStep: [
        'Step 1: Navigate to the Skills section from the bottom dock or navigation controls.',
        'Step 2: Choose your target skills, learning path, or career/resume workflow.',
        'Step 3: Review generated guidance, track progress, and iterate on your readiness.'
      ],
      technicalDetails: 'Interactive skill workflows, MCP/LLM integration, and modular client state.'
    },
    {
      id: 'pyq',
      title: '4. Past Year Question (PYQ) Vault & Academic Index',
      tag: 'PyqSection.tsx',
      icon: '📝',
      description: 'Centralized academic archive for browsing, filtering, and accessing past examination question papers by subject, semester, or department.',
      stepByStep: [
        'Step 1: Click on the PYQ tab in the navigation bar.',
        'Step 2: Filter papers by department, semester, or subject.',
        'Step 3: View or open question papers for exam preparation.'
      ],
      technicalDetails: 'Structured academic datasets, client-side filtering, and responsive paper viewers.'
    },
    {
      id: 'books',
      title: '5. Institutional Book Vault & RAG Knowledge Retrieval',
      tag: 'BooksSection.tsx',
      icon: '📚',
      description: 'Library repository integrated with retrieval-augmented querying (rag_library_query) so users can search books and query document/book context.',
      stepByStep: [
        'Step 1: Open the Books section from the navigation bar.',
        'Step 2: Search or select textbooks and reference materials.',
        'Step 3: Query the RAG assistant with topic questions to retrieve grounded answers.'
      ],
      technicalDetails: 'RAG library query pipeline, document/book context payloads, and search filtering.'
    },
    {
      id: 'learn-student',
      title: '6. Student Interactive Learning & Study Hub',
      tag: 'LearnSection.tsx',
      icon: '🎓',
      description: 'Interactive study hub for students featuring structured lessons, concept practice, and self-paced learning progress.',
      stepByStep: [
        'Step 1: Select Learn while logged in as a student.',
        'Step 2: Pick a topic or module to study concepts and practice.',
        'Step 3: Track completion and revisit key points anytime.'
      ],
      technicalDetails: 'Modular learning components, interactive practice states, and responsive study layouts.'
    },
    {
      id: 'learn-teacher',
      title: '7. Faculty Question Paper Generator Hub',
      tag: 'TeacherQuestionHub.tsx',
      icon: '⚙️',
      description: 'Dedicated workspace for faculty/HODs to configure and generate structured question papers using the question_paper MCP context.',
      stepByStep: [
        'Step 1: Sign in with Teacher/HOD clearance and open the Learn/Hub section.',
        'Step 2: Configure subject, marks, difficulty, and question parameters.',
        'Step 3: Generate and review the question paper draft.'
      ],
      technicalDetails: 'Parameterized paper generation, MCP question_paper context routing, and structured output.'
    },
    {
      id: 'admin',
      title: '8. Principal & Admin Command Center & Audit Logs',
      tag: 'PrincipalAdminSection.tsx & audit-log.ts',
      icon: '🛡️',
      description: 'Administrative console restricted to Principal/Admin roles for handling approvals, reviewing user feedback, and inspecting audit logs.',
      stepByStep: [
        'Step 1: Click Admin Panel in the top header (visible for Principal or Admin).',
        'Step 2: Manage pending approvals and review submitted user feedback.',
        'Step 3: Monitor administrative actions and system records.'
      ],
      technicalDetails: 'Role-gated access control, approval workflows, feedback tracking, and audit log records.'
    },
    {
      id: 'feedback',
      title: '9. Feedback & Contribution Hub',
      tag: 'FeedbackSection.tsx',
      icon: '✨',
      description: 'Lets users submit feedback, bug reports, or improvement ideas while surfacing submissions for administrative review.',
      stepByStep: [
        'Step 1: Open the top-right menu drawer and choose Feedback.',
        'Step 2: Enter your feedback or issue details with your role/account context.',
        'Step 3: Submit so it is stored and visible for review.'
      ],
      technicalDetails: 'Controlled feedback forms, role/email tagging, and shared state callbacks.'
    },
    {
      id: 'about',
      title: '10. System Blueprint, Team Roles & Tech Matrix',
      tag: 'AboutSection.tsx',
      icon: '🧠',
      description: 'Presents the AI Campus OS vision, system blueprint, release version, live MCP bridge check, role-wise team ownership (Shubham Ravale, Makrand S Patil, Kaveri M Patil), and filterable technology stack.',
      stepByStep: [
        'Step 1: Open About from the sidebar drawer.',
        'Step 2: Select a team member to inspect their role and focus, or filter technologies by layer.',
        'Step 3: Run Check MCP Status to verify live connectivity with /api/mcp.'
      ],
      technicalDetails: 'Interactive role & technology filters, live MCP status check, and clean blueprint layout.'
    },
    {
      id: 'payment',
      title: '11. Subscription & Plan Licensing Modal',
      tag: 'PaymentSection.tsx',
      icon: '💳',
      description: 'Provides plan/tier selection and subscription/payment workflows accessible from the navigation drawer.',
      stepByStep: [
        'Step 1: Open the drawer menu and select Payment/Subscription.',
        'Step 2: Compare available tiers or plan options.',
        'Step 3: Follow the on-screen steps to manage your selection.'
      ],
      technicalDetails: 'Modal state management, tier selection UI, and payment/verification handlers.'
    },
    {
      id: 'settings',
      title: '12. Account & System Settings Hub',
      tag: 'SettingsSection.tsx',
      icon: '⚙️',
      description: 'Allows authenticated users to view/update profile details, manage account preferences, and configure application settings.',
      stepByStep: [
        'Step 1: Open Settings from the bottom navbar or sidebar drawer.',
        'Step 2: Update profile or preference settings as needed.',
        'Step 3: Save changes and verify updated state.'
      ],
      technicalDetails: 'Profile state binding, preference controls, and role-aware settings view.'
    },
    {
      id: 'navigation',
      title: '13. Floating Dock Navbar & Sidebar Drawer System',
      tag: 'Navbar.tsx & SidebarDrawer.tsx',
      icon: '🧭',
      description: 'Provides primary tab navigation via the floating bottom dock and secondary modal/section access via the slide-out sidebar drawer.',
      stepByStep: [
        'Step 1: Tap bottom navbar items to switch between active sections.',
        'Step 2: Tap the menu button in the header to open the sidebar drawer.',
        'Step 3: Launch modals (About, Feedback, Payment, Rewards, Notifications) or log out.'
      ],
      technicalDetails: 'Active tab state, drawer open/close controls, and session logout handling.'
    },
    {
      id: 'translation',
      title: '14. Multi-Language Translation Widget',
      tag: 'TranslateWidget.tsx',
      icon: '🌐',
      description: 'Offers language selection in the header so users can translate interface content into supported languages.',
      stepByStep: [
        'Step 1: Locate the language widget in the top header.',
        'Step 2: Choose your preferred target language.',
        'Step 3: View translated text across the page.'
      ],
      technicalDetails: 'Header translation widget integration and client-side language switching.'
    },
    {
      id: 'voice-mcp',
      title: '15. Voice MCP Controller (Post-Login Voice Navigation)',
      tag: 'VoiceMCPController.tsx',
      icon: '🎙️',
      description: 'Active after login, enabling voice-driven commands and navigation actions through the MCP voice_command workflow.',
      stepByStep: [
        'Step 1: Sign in to activate the Voice MCP Controller.',
        'Step 2: Trigger voice input and speak a navigation or action command.',
        'Step 3: The controller executes the mapped action (such as switching tabs) safely.'
      ],
      technicalDetails: 'Authenticated voice command execution, MCP voice_command routing, and safe tab navigation.'
    },
    {
      id: 'notifications-rewards',
      title: '16. Live Alerts, Notifications & Rewards Hub',
      tag: 'NotificationsSection.tsx & RewardsHubSection.tsx',
      icon: '🔔',
      description: 'Surfaces live campus notices, maintenance alerts, notifications, and rewards/milestones across modals and global alert banners.',
      stepByStep: [
        'Step 1: View top maintenance/notice banners or open Notifications from the drawer/alerts.',
        'Step 2: Inspect active notices, maintenance windows, or reward details.',
        'Step 3: Navigate directly to related tabs or dismiss notices as needed.'
      ],
      technicalDetails: 'system_alerts MCP context, modal views, and cross-component alert state.'
    }
  ];

  // Filter modules based on search query
  const filteredModules = modules.filter(mod => 
    mod.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    mod.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    mod.tag.toLowerCase().includes(searchQuery.toLowerCase()) ||
    mod.technicalDetails.toLowerCase().includes(searchQuery.toLowerCase()) ||
    mod.stepByStep.some(step => step.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-3xl p-4 animate-fadeIn">
      
      {/* Main Container */}
      <div className="w-full max-w-5xl bg-slate-900/90 border-2 border-cyan-500/50 rounded-[2.5rem] p-6 sm:p-10 relative space-y-6 text-white shadow-[0_0_120px_rgba(34,211,238,0.25)] max-h-[92vh] overflow-y-auto font-mono">
        
        {/* Classic Header */}
        <div className="flex justify-between items-center border-b border-cyan-500/30 pb-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px] uppercase font-bold tracking-widest shadow-[0_0_15px_rgba(34,211,238,0.2)]">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
              COMPLETE SYSTEM ARCHITECTURE & COMPREHENSIVE MANUAL
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500 uppercase mt-2 tracking-wider">
              📖 How It Works // Master Technical Documentation
            </h3>
          </div>
          <button 
            onClick={onClose} 
            className="w-10 h-10 rounded-full bg-slate-800 border border-cyan-500/40 text-cyan-300 hover:text-white flex items-center justify-center text-sm cursor-pointer transition-all hover:scale-110 shadow-[0_0_15px_rgba(34,211,238,0.3)]"
          >
            ✕
          </button>
        </div>

        {/* Search Bar for Quick Module Lookup */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-cyan-400 text-sm">
            🔍
          </span>
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any module, feature, file name, or technical term (e.g., MCP, Voice, Skills, Admin, PYQ, Books)..."
            className="w-full pl-11 pr-4 py-3.5 bg-slate-950 border-2 border-cyan-500/40 rounded-2xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:shadow-[0_0_25px_rgba(34,211,238,0.3)] transition-all"
          />
        </div>

        {/* Modules Counter */}
        <div className="flex justify-between items-center text-[11px] text-slate-400 border-b border-slate-800 pb-2">
          <span>Showing {filteredModules.length} of {modules.length} Core System Modules</span>
          <span className="text-cyan-400 font-bold">1 ke Niche 1 Stacked Classic Guide</span>
        </div>

        {/* Stacked 1 ke Niche 1 Comprehensive Documentation List */}
        <div className="space-y-6 pt-2">
          {filteredModules.length > 0 ? (
            filteredModules.map((mod) => (
              <div 
                key={mod.id} 
                className="p-6 sm:p-8 bg-slate-950/90 border-2 border-cyan-500/30 rounded-[2rem] space-y-4 relative overflow-hidden shadow-[0_0_25px_rgba(34,211,238,0.1)] hover:border-cyan-400 transition-all group"
              >
                {/* File Tag Badge */}
                <div className="absolute top-0 right-0 px-4 py-1.5 bg-cyan-500/20 text-cyan-300 text-[10px] font-bold rounded-bl-2xl border-l border-b border-cyan-500/40 tracking-wider">
                  Code Source: {mod.tag}
                </div>

                {/* Module Title */}
                <div className="flex items-center gap-3 pr-28">
                  <span className="text-3xl p-2 bg-slate-900 border border-cyan-500/30 rounded-2xl">{mod.icon}</span>
                  <div>
                    <h4 className="text-base sm:text-lg font-black text-cyan-300 uppercase tracking-wide">
                      {mod.title}
                    </h4>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">Component ID: {mod.id}</p>
                  </div>
                </div>

                {/* Internal Working & Description */}
                <div className="space-y-3 pt-3 border-t border-slate-800/80 font-sans text-xs sm:text-sm text-slate-300 leading-relaxed">
                  <div>
                    <strong className="text-cyan-400 font-mono uppercase tracking-wider block text-xs mb-1">
                      🧠 Architecture & Functionality:
                    </strong>
                    <p className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800/80 text-slate-300">
                      {mod.description}
                    </p>
                  </div>

                  {/* Step-by-Step Usage Guide */}
                  <div>
                    <strong className="text-amber-400 font-mono uppercase tracking-wider block text-xs mb-1">
                      📋 Step-by-Step Operational Instructions:
                    </strong>
                    <div className="bg-slate-900/90 p-4 rounded-xl border border-amber-500/20 space-y-2">
                      {mod.stepByStep.map((step, idx) => (
                        <p key={idx} className="text-slate-200 text-xs flex items-start gap-2">
                          <span className="text-amber-400 font-bold">•</span>
                          <span>{step}</span>
                        </p>
                      ))}
                    </div>
                  </div>

                  {/* Technical Specifications */}
                  <div className="pt-1">
                    <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20 inline-block">
                      ⚙️ Tech Stack: {mod.technicalDetails}
                    </span>
                  </div>

                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-16 text-slate-500 font-mono text-xs bg-slate-950 rounded-3xl border border-slate-800">
              No matching modules found for "{searchQuery}". Try searching for keywords like "MCP", "Voice", "Skills", "Admin", "PYQ", or "Books".
            </div>
          )}
        </div>

        {/* Footer Note */}
        <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl text-center text-[10px] text-slate-400 font-mono">
          🔒 AI Campus OS // Enterprise Technical Documentation Matrix v1.0.0
        </div>

      </div>
    </div>
  );
}