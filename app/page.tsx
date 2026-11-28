'use client';
import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Navbar from './components/Navbar';
import TranslateWidget from './components/TranslateWidget';
import SidebarDrawer from './components/SidebarDrawer';

const LearnSection = dynamic(() => import('./components/LearnSection'));
const TeacherQuestionHub = dynamic(() => import('./components/TeacherQuestionHub'));
const DashboardSection = dynamic(() => import('./components/DashboardSection'));
const SkillsSection = dynamic(() => import('./components/SkillsSection'));
const SettingsSection = dynamic(() => import('./components/SettingsSection'));
const PyqSection = dynamic(() => import('./components/PyqSection'));
const BooksSection = dynamic(() => import('./components/BooksSection'));
const PrincipalAdminSection = dynamic(() => import('./components/PrincipalAdminSection'));
const PaymentSection = dynamic(() => import('./components/PaymentSection'), { ssr: false });
const AboutSection = dynamic(() => import('./components/AboutSection'));
const FeedbackSection = dynamic(() => import('./components/FeedbackSection'));
const HowItWorksSection = dynamic(() => import('./components/HowItWorksSection'));
const RewardsHubSection = dynamic(() => import('./components/RewardsHubSection'), { ssr: false });
const NotificationsSection = dynamic(() => import('./components/NotificationsSection'));
const VoiceMCPController = dynamic(() => import('./components/VoiceMCPController'), { ssr: false });

async function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit, timeoutMs = 3000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export default function Home() {
  const [role, setRole] = useState('student');
  const [activeTab, setActiveTab] = useState('home');
  const [authType, setAuthType] = useState<'none' | 'login' | 'register'>('none');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [userProfile, setUserProfile] = useState<{ fullName: string; email: string; dept: string } | null>(null);

  const [regMessage, setRegMessage] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  // Live Maintenance & Notice states synced via MCP / API across all screens
  const [liveMaintenance, setLiveMaintenance] = useState<{
    active: boolean;
    title: string;
    message: string;
    windowText?: string;
  } | null>(null);
  const [liveNotice, setLiveNotice] = useState<{
    id: string;
    title: string;
    message: string;
  } | null>(null);

  // Forgot Password 3-Stage Flow States (Username required first; Registered Gmail auto-fetched from DB)
  const [isForgotPasswordMode, setIsForgotPasswordMode] = useState(false);
  const [forgotStep, setForgotStep] = useState<'request' | 'verify' | 'reset' | 'done'>('request');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotUsername, setForgotUsername] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newForgotPassword, setNewForgotPassword] = useState('');
  const [confirmNewForgotPassword, setConfirmNewForgotPassword] = useState('');
  const [forgotSecondsLeft, setForgotSecondsLeft] = useState(0);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotStatus, setForgotStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  // Modal Management State for Drawer Options
  const [activeModal, setActiveModal] = useState<string | null>(null);

  // Admin Feedbacks State for Role-wise Admin Panel Tracking
  const [adminFeedbacks, setAdminFeedbacks] = useState<Array<{ role: string; email: string; text: string; date: string }>>([]);

  // Detailed Registration & Login Form State
  const [regData, setRegData] = useState({
    fullName: '',
    email: '',
    mobile: '',
    department: '',
    branch: '',
    yearClass: '',
    password: '',
    confirmPassword: ''
  });

  // Login Form States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    let isMounted = true;

    fetchWithTimeout('/api/auth/me', {
      method: 'GET',
      cache: 'no-store'
    }, 3000)
      .then(async (res) => {
        if (!res || !res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (!isMounted) return;
        if (data && data.authenticated && data.user) {
          const resolvedRole = data.user.role || 'student';
          setRole(resolvedRole);
          setUserProfile({
            fullName: data.user.name || 'Authorized User',
            email: data.user.email || 'user@campus.edu',
            dept: resolvedRole === 'admin' ? 'System Administration' : 'MCA / Computer Science'
          });
          setIsLoggedIn(true);
          setAuthType('none');

          const savedTab =
            typeof window !== 'undefined'
              ? window.sessionStorage.getItem('campus_active_tab')
              : null;

          setActiveTab((prev) => {
            if (savedTab && savedTab !== 'home') {
              return savedTab;
            }
            return prev === 'home' ? 'dashboard' : prev;
          });
        }
      })
      .catch(() => {
        // Keep unauthenticated state if session check fails
      })
      .finally(() => {
        if (isMounted) {
          setSessionChecked(true);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && isLoggedIn && activeTab) {
      try {
        window.sessionStorage.setItem('campus_active_tab', activeTab);
      } catch {}
    }
  }, [isLoggedIn, activeTab]);

  // Sync live maintenance window & notice via MCP so every screen stays aware without 404 console spam
  useEffect(() => {
    let activeMount = true;

    const loadSystemAlerts = async () => {
      try {
        const mcpRes = await fetchWithTimeout('/api/mcp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contextType: 'system_alerts',
            payload: { action: 'get_active_maintenance_and_notices' },
          }),
        }, 3000).catch(() => null);

        if (mcpRes && mcpRes.ok) {
          const mcpData = await mcpRes.json().catch(() => null);
          if (activeMount && mcpData) {
            if (mcpData?.maintenance?.active) {
              setLiveMaintenance({
                active: true,
                title: mcpData.maintenance.title || 'System Maintenance Window Active',
                message: mcpData.maintenance.message || 'Maintenance window is currently active.',
                windowText: mcpData.maintenance.windowText,
              });
            } else {
              setLiveMaintenance(null);
            }

            if (mcpData?.notice?.message) {
              setLiveNotice({
                id: String(mcpData.notice.id ?? 'mcp-notice'),
                title: mcpData.notice.title || 'Live Campus Notice',
                message: mcpData.notice.message,
              });
            }
          }
        }
      } catch {
        // Non-blocking alert sync
      }
    };

    const initialTimer = setTimeout(loadSystemAlerts, 200);
    const poll = setInterval(loadSystemAlerts, 30000);

    return () => {
      activeMount = false;
      clearTimeout(initialTimer);
      clearInterval(poll);
    };
  }, []);

  // 2-minute countdown timer during OTP verification step
  useEffect(() => {
    if (!isForgotPasswordMode || forgotStep !== 'verify' || forgotSecondsLeft <= 0) return;

    const interval = setInterval(() => {
      setForgotSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [isForgotPasswordMode, forgotStep, forgotSecondsLeft]);

  const resetForgotPasswordState = (prefillEmail = '') => {
    setIsForgotPasswordMode(false);
    setForgotStep('request');
    setForgotEmail(prefillEmail);
    setForgotUsername('');
    setForgotCode('');
    setChallengeToken('');
    setResetToken('');
    setNewForgotPassword('');
    setConfirmNewForgotPassword('');
    setForgotSecondsLeft(0);
    setForgotLoading(false);
    setForgotStatus(null);
  };

  const openForgotPasswordFlow = () => {
    const trimmedInput = loginEmail.trim();
    if (!trimmedInput) {
      setLoginError('Pehle Username / Email ID daalein, tabhi Forgot Password chalega.');
      return;
    }

    const looksLikeEmail = trimmedInput.includes('@');
    setLoginError('');
    setIsForgotPasswordMode(true);
    setForgotStep('request');
    setForgotUsername(looksLikeEmail ? '' : trimmedInput);
    setForgotEmail(looksLikeEmail ? trimmedInput : (regData.email || '').trim());
    setForgotCode('');
    setChallengeToken('');
    setResetToken('');
    setNewForgotPassword('');
    setConfirmNewForgotPassword('');
    setForgotSecondsLeft(0);
    setForgotStatus(null);
  };

  const formatCountdown = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleRequestForgotCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setForgotStatus(null);

    const targetUsername = forgotUsername.trim();
    const targetEmail = forgotEmail.trim();

    if (!targetUsername && !targetEmail) {
      setForgotStatus({ type: 'error', text: 'Registered username daalein taaki Gmail auto-fetch ho sake.' });
      return;
    }

    setForgotLoading(true);
    try {
      const res = await fetchWithTimeout('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stage: 'request_code',
          username: targetUsername || undefined,
          email: !targetUsername ? targetEmail : undefined,
        }),
      }, 4000);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setForgotStatus({
          type: 'error',
          text: data.message || 'Username match nahi hua ya code send nahi ho saka.',
        });
        return;
      }

      if (typeof data.email === 'string' && data.email) {
        setForgotEmail(data.email);
      }

      if (data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setForgotCode('');
        setResetToken('');
        setForgotSecondsLeft(typeof data.expiresInSeconds === 'number' ? data.expiresInSeconds : 120);
        setForgotStep('verify');
      }

      setForgotStatus({
        type: 'success',
        text: data.message || '2-minute verification code sent to registered Gmail.',
      });
    } catch {
      setForgotStatus({ type: 'error', text: 'Network error while requesting verification code.' });
    } finally {
      setForgotLoading(false);
    }
  };

  const handleVerifyForgotCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotStatus(null);

    if (forgotSecondsLeft <= 0) {
      setForgotStatus({
        type: 'error',
        text: '2-minute verification window expired. Please request a new code.',
      });
      return;
    }

    const cleanCode = forgotCode.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setForgotStatus({ type: 'error', text: 'Enter the 6-digit code sent to your Gmail.' });
      return;
    }

    setForgotLoading(true);
    try {
      const res = await fetchWithTimeout('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stage: 'verify_code',
          challengeToken,
          code: cleanCode,
        }),
      }, 4000);
      const data = await res.json();

      if (!res.ok || !data.success || !data.resetToken) {
        setForgotStatus({
          type: 'error',
          text: data.message || 'Code verification failed.',
        });
        return;
      }

      setResetToken(data.resetToken);
      setForgotStep('reset');
      setForgotStatus({
        type: 'success',
        text: data.message || 'Identity confirmed! You can now enter your new password.',
      });
    } catch {
      setForgotStatus({ type: 'error', text: 'Network error while verifying code.' });
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotStatus(null);

    if (!resetToken) {
      setForgotStatus({
        type: 'error',
        text: 'Please verify your Gmail code first before setting a new password.',
      });
      setForgotStep('verify');
      return;
    }

    if (newForgotPassword.length < 6) {
      setForgotStatus({
        type: 'error',
        text: 'New password must be at least 6 characters long.',
      });
      return;
    }

    if (newForgotPassword !== confirmNewForgotPassword) {
      setForgotStatus({
        type: 'error',
        text: 'New password and confirm password do not match.',
      });
      return;
    }

    setForgotLoading(true);
    try {
      const res = await fetchWithTimeout('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stage: 'reset_password',
          resetToken,
          newPassword: newForgotPassword,
        }),
      }, 4000);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setForgotStatus({
          type: 'error',
          text: data.message || 'Could not reset password.',
        });
        return;
      }

      setForgotStep('done');
      setNewForgotPassword('');
      setConfirmNewForgotPassword('');
      setResetToken('');
      setChallengeToken('');
      setForgotStatus({
        type: 'success',
        text: data.message || 'Password updated securely! Please login with your new password.',
      });
    } catch {
      setForgotStatus({ type: 'error', text: 'Network error while updating password.' });
    } finally {
      setForgotLoading(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingAuth) return;
    setLoginError('');
    setRegMessage('');

    if (authType === 'register') {
      if (regData.password !== regData.confirmPassword) {
        alert('Passwords do not match!');
        return;
      }
      
      setIsSubmittingAuth(true);
      try {
        const res = await fetchWithTimeout('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: regData.fullName,
            email: regData.email,
            password: regData.password,
            role: role
          })
        }, 4000);
        const data = await res.json();

        if (!data.success) {
          alert(data.message || 'Registration failed');
          return;
        }

        // If staff/teacher/hod, show pending approval message. DO NOT login.
        if (role !== 'student') {
          setRegMessage(data.message || 'Registration successful! Your account is pending admin approval.');
          return;
        }

        // For student, direct login
        setUserProfile({
          fullName: regData.fullName || 'User Candidate',
          email: regData.email || 'user@campus.edu',
          dept: regData.department || 'Computer Applications'
        });
        setIsLoggedIn(true);
        setAuthType('none');
        setActiveTab('dashboard');

        // Sync via Universal MCP in background (non-blocking)
        fetchWithTimeout('/api/mcp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contextType: 'skill_eval', payload: { action: 'register_user', email: regData.email, role: role } })
        }, 2500).catch(() => {});

      } catch (err) {
        alert('Server connection error during registration.');
      } finally {
        setIsSubmittingAuth(false);
      }

    } else {
      // Login Flow connected with Database API
      setIsSubmittingAuth(true);
      try {
        const res = await fetchWithTimeout('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: loginEmail,
            password: loginPassword
          })
        }, 4000);
        const data = await res.json();

        if (!data.success) {
          setLoginError(data.message || 'Invalid email or password');
          return;
        }

        // Successfully logged in from DB
        setUserProfile({
          fullName: data.user.name || 'Authorized User',
          email: data.user.email,
          dept: data.user.role === 'admin' ? 'System Administration' : 'MCA / Computer Science'
        });
        setRole(data.user.role);
        setIsLoggedIn(true);
        setAuthType('none');
        setActiveTab('dashboard');

        // Sync login via Universal MCP in background (non-blocking)
        fetchWithTimeout('/api/mcp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contextType: 'skill_eval', payload: { action: 'login_user', email: loginEmail, role: data.user.role } })
        }, 2500).catch(() => {});

      } catch (err) {
        setLoginError('Server connection error during login.');
      } finally {
        setIsSubmittingAuth(false);
      }
    }
  };

  const handleLogout = async () => {
    try {
      await fetchWithTimeout('/api/auth/logout', {
        method: 'POST'
      }, 2500);
    } catch (e) {}

    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem('campus_active_tab');
      } catch {}
    }

    setIsLoggedIn(false);
    setUserProfile(null);
    setIsDrawerOpen(false);
    setActiveModal(null);
    setActiveTab('home');
  };

  return (
    <div className="min-h-screen text-white flex flex-col justify-between pb-28 relative overflow-x-clip bg-slate-950 font-mono">
      
      {/* Full Screen Background College Website Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center z-0 opacity-50 pointer-events-none"
        style={{ backgroundImage: `url('https://blog.directdevelopment.com/hubfs/best%20college%20websites.jpg')` }}
      ></div>

      {/* Dark Overlay for Readability */}
      <div className="absolute inset-0 bg-slate-950/65 z-0 pointer-events-none"></div>

      {/* Sci-Fi Grid Background Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:3rem_3rem] pointer-events-none z-0"></div>

      {/* Top Header / Branding with Status Badge, 3-Lines Drawer & Translate Widget */}
      <header className="pt-6 pb-4 px-6 border-b border-slate-800/80 bg-slate-950/90 relative z-20 flex flex-col sm:flex-row items-center justify-between gap-4">
        
        <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[11px] font-mono mb-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
            {isLoggedIn ? `Active Session: ${role.toUpperCase()}` : 'AI Autonomous Network Online (Universal MCP)'}
          </div>
          
          <h1 className="text-2xl sm:text-3xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500 font-sans">
            AI CAMPUS OS
          </h1>
          <p className="text-[11px] font-mono text-cyan-400/70 tracking-wider mt-1 uppercase">
            Next-Gen Enterprise Academic & Universal MCP Intelligence Hub
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Admin Panel Button visible ONLY for Principal or Admin */}
          {isLoggedIn && (role === 'principal' || role === 'admin') && (
            <button 
              onClick={() => setActiveTab('admin')}
              className="px-4 py-2 bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 text-xs font-mono rounded-xl transition-all cursor-pointer font-bold"
            >
              🛡️ Admin Panel
            </button>
          )}

          {/* 3-Lines Hamburger Menu Drawer Button */}
          {isLoggedIn && (
            <button 
              onClick={() => setIsDrawerOpen(true)}
              className="p-2.5 bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/30 rounded-xl flex items-center justify-center cursor-pointer transition-all"
              title="Open Navigation Menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16M4 18h16"></path>
              </svg>
            </button>
          )}

          <TranslateWidget />
        </div>
        </header>

      {/* Global Live Maintenance & Notice Bar (Visible across screens without opening Notifications tab) */}
      {(liveMaintenance?.active || liveNotice?.message) && (
        <div className="relative z-20 px-4 sm:px-6 pt-2 space-y-2">
          {liveMaintenance?.active && (
            <div className="max-w-6xl mx-auto rounded-xl border border-amber-500/50 bg-amber-950/85 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-amber-200">
                <span className="font-black uppercase tracking-wider text-amber-300">
                  ⚠️ {liveMaintenance.title}
                </span>
                <span>— {liveMaintenance.message}</span>
                {liveMaintenance.windowText && (
                  <span className="text-[11px] text-amber-300/90 font-mono">
                    [{liveMaintenance.windowText}]
                  </span>
                )}
              </div>
              {isLoggedIn && (
                <button
                  type="button"
                  onClick={() => setActiveModal('notifications')}
                  className="text-[11px] underline text-amber-200 hover:text-white cursor-pointer"
                >
                  Details
                </button>
              )}
            </div>
          )}

          {liveNotice?.message && (
            <div className="max-w-6xl mx-auto rounded-xl border border-cyan-500/40 bg-cyan-950/80 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-cyan-100">
                <span className="font-bold uppercase tracking-wider text-cyan-300">
                  📢 {liveNotice.title}:
                </span>
                <span>{liveNotice.message}</span>
              </div>
              <div className="flex items-center gap-3">
                {isLoggedIn && (
                  <button
                    type="button"
                    onClick={() => setActiveModal('notifications')}
                    className="text-[11px] underline text-cyan-300 hover:text-white cursor-pointer"
                  >
                    All Notices
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLiveNotice(null)}
                  className="text-[11px] text-slate-300 hover:text-white cursor-pointer"
                  title="Dismiss notice"
                >
                  ✕
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 relative z-20 w-full">
        
        {/* Index Page Landing Content (Only when NOT Logged In) */}
        {sessionChecked && !isLoggedIn && activeTab === 'home' && authType === 'none' && (
          <div className="w-full max-w-4xl mx-auto space-y-6 text-center">
            
            <div className="bg-slate-900/90 border border-cyan-500/30 rounded-[2.5rem] p-8 sm:p-12 shadow-[0_0_50px_rgba(0,0,0,0.75)] relative">
              <span className="px-3.5 py-1 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-xs font-mono uppercase tracking-wider">
                ★ Official Institutional Portal // Universal MCP
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-white mt-4 mb-4 tracking-wide font-sans">
                Welcome To Best Institute For <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">Higher Education</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto mb-8 font-mono">
                Enterprise Cyberpunk AI Academic Hub (100,000+ Active Users). Secure authentication for Students and Staff with Universal MCP Engine.
              </p>
              
              <div className="flex flex-wrap justify-center gap-4">
                <button 
                  onClick={() => {
                    resetForgotPasswordState();
                    setAuthType('login');
                  }}
                  className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black text-xs uppercase tracking-wider rounded-2xl shadow-[0_0_25px_rgba(34,211,238,0.5)] hover:scale-105 transition-all cursor-pointer"
                >
                  🔑 Portal Login
                </button>
                <button 
                  onClick={() => setAuthType('register')}
                  className="px-8 py-4 bg-slate-950/90 border border-cyan-500/40 text-cyan-300 font-bold text-xs uppercase tracking-wider rounded-2xl hover:bg-cyan-500/10 transition-all cursor-pointer"
                >
                  ✨ New Registration
                </button>
              </div>
            </div>

            {/* Feature Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left font-mono">
              <div className="bg-slate-900/90 border border-cyan-500/20 rounded-2xl p-4">
                <h4 className="text-xs font-bold text-cyan-400 uppercase mb-1">Student Portal</h4>
                <p className="text-[11px] text-slate-300 font-sans">AI career mentoring, daily tasks, and RAG book answer retrieval.</p>
              </div>
              <div className="bg-slate-900/90 border border-cyan-500/20 rounded-2xl p-4">
                <h4 className="text-xs font-bold text-cyan-400 uppercase mb-1">Teacher & HOD Hub</h4>
                <p className="text-[11px] text-slate-300 font-sans">Parameter-based automated question paper generator for faculty.</p>
              </div>
              <div className="bg-slate-900/90 border border-cyan-500/20 rounded-2xl p-4">
                <h4 className="text-xs font-bold text-cyan-400 uppercase mb-1">Principal Clearance</h4>
                <p className="text-[11px] text-slate-300 font-sans">Staff registration approvals, system logs, and security oversight.</p>
              </div>
            </div>

          </div>
        )}

       {/* POST-LOGIN COMPREHENSIVE DASHBOARD VIEW */}
        {isLoggedIn && activeTab === 'dashboard' && authType === 'none' && (
          <DashboardSection userProfile={userProfile} setActiveTab={setActiveTab} role={role} />
        )}

        {/* Circular Login Modal + Verified Forgot Password Flow */}
        {authType === 'login' && !isLoggedIn && (
          <div className="w-full max-w-lg aspect-square bg-slate-900/95 border-2 border-cyan-400/40 rounded-full p-8 sm:p-12 shadow-[0_0_70px_rgba(34,211,238,0.25)] relative flex flex-col items-center justify-center text-center my-auto z-30 font-mono">
            <button 
              onClick={() => {
                setAuthType('none');
                setLoginError('');
                resetForgotPasswordState();
              }}
              className="absolute top-12 right-14 w-8 h-8 rounded-full bg-slate-800 border border-slate-700 text-slate-400 hover:text-white flex items-center justify-center text-xs font-mono cursor-pointer z-30"
            >
              ✕
            </button>

            <div className="w-full max-w-[285px] space-y-2.5 z-10">
              {!isForgotPasswordMode ? (
                <>
                  <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400 tracking-wider uppercase font-sans">
                    SECURE LOGIN // MCP
                  </h2>

                  <form onSubmit={handleAuthSubmit} className="space-y-2.5 text-left">
                    <div>
                      <label className="text-[9px] uppercase text-cyan-400 block mb-0.5">Role / Access Level</label>
                      <select 
                        value={role} 
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-950/90 border border-slate-800 rounded-xl text-[11px] text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer font-mono"
                      >
                        <option value="student">Student Portal</option>
                        <option value="teacher_hod">Teacher & HOD (Staff)</option>
                        <option value="principal">Principal Portal</option>
                        <option value="admin">System Admin</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[9px] uppercase text-cyan-400 block mb-0.5">Username / Email ID</label>
                      <input 
                        type="text" 
                        required
                        value={loginEmail}
                        onChange={(e) => {
                          setLoginEmail(e.target.value);
                          if (loginError) setLoginError('');
                        }}
                        placeholder="Enter username or email" 
                        className="w-full px-3 py-1.5 bg-slate-950/90 border border-slate-800 rounded-xl text-[11px] text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-0.5">
                        <label className="text-[9px] uppercase text-cyan-400 block">Password</label>
                        {loginEmail.trim().length > 0 && (
                          <button
                            type="button"
                            onClick={openForgotPasswordFlow}
                            className="text-[9px] text-cyan-300 hover:text-cyan-200 underline cursor-pointer font-mono"
                          >
                            Forgot Password?
                          </button>
                        )}
                      </div>
                      <input 
                        type="password" 
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••" 
                        className="w-full px-3 py-1.5 bg-slate-950/90 border border-slate-800 rounded-xl text-[11px] text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                      />
                    </div>

                    {loginError && (
                      <p className="text-[10px] text-red-400 text-center bg-red-500/10 p-1.5 rounded-lg border border-red-500/30">
                        {loginError}
                      </p>
                    )}

                    <button 
                      type="submit" 
                      disabled={isSubmittingAuth}
                      className="w-full mt-1.5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black uppercase text-[11px] rounded-xl shadow-[0_0_15px_rgba(34,211,238,0.5)] hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isSubmittingAuth ? 'VERIFYING...' : 'SIGN IN // INITIALIZE'}
                    </button>
                  </form>
                </>
              ) : (
                <div className="space-y-2 text-left">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-black text-cyan-300 tracking-wider uppercase font-sans">
                      VERIFY & RESET PASS
                    </h2>
                    <button
                      type="button"
                      onClick={() => resetForgotPasswordState(forgotEmail)}
                      className="text-[9px] text-slate-300 hover:text-white underline cursor-pointer"
                    >
                      Back to Login
                    </button>
                  </div>

                  <p className="text-[9px] text-slate-400 leading-tight">
                    Original password is never shown. Username match & 2-min Gmail verification required first.
                  </p>

                  {forgotStatus && (
                    <p
                      className={`text-[9px] p-1.5 rounded-lg border text-center leading-tight ${
                        forgotStatus.type === 'success'
                          ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30'
                          : 'text-rose-300 bg-rose-500/10 border-rose-500/30'
                      }`}
                    >
                      {forgotStatus.text}
                    </p>
                  )}

                  {forgotStep === 'request' && (
                    <form onSubmit={handleRequestForgotCode} className="space-y-2">
                      <div>
                        <label className="text-[9px] uppercase text-cyan-400 block mb-0.5">
                          Registered Username (Required)
                        </label>
                        <input
                          type="text"
                          required
                          value={forgotUsername}
                          onChange={(e) => setForgotUsername(e.target.value)}
                          placeholder="Enter registered username"
                          className="w-full px-2.5 py-1.5 bg-slate-950/90 border border-slate-800 rounded-xl text-[10px] text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                        />
                      </div>

                      <div className="px-2.5 py-1.5 bg-slate-950/70 border border-slate-800/80 rounded-xl">
                        <span className="text-[8px] uppercase text-slate-400 block">
                          Auto-Fetched Registered Gmail
                        </span>
                        <span className="text-[10px] text-cyan-300 font-mono break-all">
                          {forgotEmail || 'Username confirm hone par auto-fetch hoga'}
                        </span>
                      </div>

                      <button
                        type="submit"
                        disabled={forgotLoading}
                        className="w-full py-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black uppercase text-[10px] rounded-xl hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {forgotLoading ? 'VERIFYING & SENDING...' : 'CONFIRM & SEND 2-MIN CODE'}
                      </button>
                    </form>
                  )}

                  {forgotStep === 'verify' && (
                    <form onSubmit={handleVerifyForgotCode} className="space-y-2">
                      <div className="flex items-center justify-between text-[9px] px-2 py-1 rounded-lg bg-slate-950/90 border border-slate-800">
                        <span className="text-cyan-300 truncate max-w-[145px]">{forgotEmail}</span>
                        <span className={forgotSecondsLeft > 0 ? 'text-amber-300 font-bold' : 'text-rose-400 font-bold'}>
                          {forgotSecondsLeft > 0 ? formatCountdown(forgotSecondsLeft) : 'EXPIRED'}
                        </span>
                      </div>

                      <div>
                        <label className="text-[9px] uppercase text-cyan-400 block mb-0.5">
                          6-Digit Code From Gmail
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          required
                          value={forgotCode}
                          onChange={(e) => setForgotCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="123456"
                          className="w-full px-2.5 py-1.5 bg-slate-950/90 border border-slate-800 rounded-xl text-center tracking-[0.25em] text-[11px] text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="submit"
                          disabled={forgotLoading || forgotSecondsLeft <= 0}
                          className="flex-1 py-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black uppercase text-[10px] rounded-xl hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
                        >
                          {forgotLoading ? 'CHECKING...' : 'VERIFY IDENTITY'}
                        </button>
                        <button
                          type="button"
                          disabled={forgotLoading}
                          onClick={() => handleRequestForgotCode()}
                          className="px-2.5 py-1.5 bg-slate-800 border border-slate-700 text-slate-200 text-[9px] uppercase rounded-xl hover:bg-slate-700 cursor-pointer disabled:opacity-50"
                        >
                          RESEND
                        </button>
                      </div>
                    </form>
                  )}

                  {forgotStep === 'reset' && resetToken && (
                    <form onSubmit={handleResetForgotPassword} className="space-y-1.5">
                      <div>
                        <label className="text-[9px] uppercase text-emerald-400 block mb-0.5">
                          New Password (Verified)
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={newForgotPassword}
                          onChange={(e) => setNewForgotPassword(e.target.value)}
                          placeholder="New password (min 6)"
                          className="w-full px-2.5 py-1.5 bg-slate-950/90 border border-slate-800 rounded-xl text-[10px] text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                        />
                      </div>

                      <div>
                        <label className="text-[9px] uppercase text-emerald-400 block mb-0.5">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={confirmNewForgotPassword}
                          onChange={(e) => setConfirmNewForgotPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full px-2.5 py-1.5 bg-slate-950/90 border border-slate-800 rounded-xl text-[10px] text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={forgotLoading}
                        className="w-full py-1.5 bg-emerald-500 text-slate-950 font-black uppercase text-[10px] rounded-xl hover:bg-emerald-400 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {forgotLoading ? 'SAVING...' : 'SET NEW PASSWORD'}
                      </button>
                    </form>
                  )}

                  {forgotStep === 'done' && (
                    <button
                      type="button"
                      onClick={() => {
                        setLoginEmail(forgotUsername || forgotEmail);
                        resetForgotPasswordState(forgotEmail);
                      }}
                      className="w-full py-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black uppercase text-[10px] rounded-xl cursor-pointer"
                    >
                      PROCEED TO LOGIN
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Detailed Comprehensive Registration Modal */}
        {authType === 'register' && !isLoggedIn && (
          <div className="w-full max-w-2xl bg-slate-900/95 border border-cyan-500/40 rounded-[2.5rem] p-6 sm:p-10 shadow-[0_0_70px_rgba(0,0,0,0.85)] relative z-30 my-auto font-mono">
            <button 
              onClick={() => {
                setAuthType('none');
                setRegMessage('');
              }}
              className="absolute top-6 right-6 w-8 h-8 rounded-full bg-slate-800 border border-slate-700 text-slate-400 hover:text-white flex items-center justify-center text-xs font-mono cursor-pointer"
            >
              ✕
            </button>

            <div className="text-center mb-6">
              <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[10px] uppercase tracking-wider">
                System Clearance Onboarding // Universal MCP
              </span>
              <h2 className="text-2xl font-black text-slate-100 tracking-wide mt-2 font-sans">
                CAMPUS USER REGISTRATION
              </h2>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase text-cyan-400 block mb-1">Clearance Role</label>
                  <select 
                    value={role} 
                    onChange={(e) => {
                      setRole(e.target.value);
                      setRegMessage('');
                    }}
                    className="w-full px-3.5 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    <option value="student">Student Account</option>
                    <option value="teacher_hod">Teacher & HOD (Faculty Request)</option>
                    <option value="principal">Principal Account</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] uppercase text-cyan-400 block mb-1">Full Legal Name</label>
                  <input 
                    type="text" 
                    required
                    value={regData.fullName}
                    onChange={(e) => setRegData({...regData, fullName: e.target.value})}
                    placeholder="e.g. Rahul Sharma" 
                    className="w-full px-3.5 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase text-cyan-400 block mb-1">Email / Institutional ID</label>
                  <input 
                    type="email" 
                    required
                    value={regData.email}
                    onChange={(e) => setRegData({...regData, email: e.target.value})}
                    placeholder="student@campus.edu" 
                    className="w-full px-3.5 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase text-cyan-400 block mb-1">Department</label>
                  <input 
                    type="text" 
                    required
                    value={regData.department}
                    onChange={(e) => setRegData({...regData, department: e.target.value})}
                    placeholder="e.g. Computer Applications" 
                    className="w-full px-3.5 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase text-cyan-400 block mb-1">Password (30-Day Policy)</label>
                  <input 
                    type="password" 
                    required
                    value={regData.password}
                    onChange={(e) => setRegData({...regData, password: e.target.value})}
                    placeholder="••••••••" 
                    className="w-full px-3.5 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase text-cyan-400 block mb-1">Confirm Password</label>
                  <input 
                    type="password" 
                    required
                    value={regData.confirmPassword}
                    onChange={(e) => setRegData({...regData, confirmPassword: e.target.value})}
                    placeholder="Re-enter password" 
                    className="w-full px-3.5 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
              </div>

              {regMessage && (
                <div className="space-y-2">
                  <p className="text-xs text-amber-400 bg-amber-500/10 p-3 rounded-xl border border-amber-500/30 text-center">
                    {regMessage}
                  </p>
                </div>
              )}

              <button 
                type="submit" 
                disabled={isSubmittingAuth}
                className="w-full py-3.5 bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_0_20px_rgba(34,211,238,0.4)] hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
              >
                {isSubmittingAuth ? 'SUBMITTING...' : 'SUBMIT REGISTRATION // INITIALIZE'}
              </button>
            </form>
          </div>
        )}

        {/* Dynamic Screen: PYQ Tab */}
        {activeTab === 'pyq' && authType === 'none' && (
          <PyqSection role={role} />
        )}

        {/* Dynamic Screen: Books Tab */}
        {activeTab === 'books' && authType === 'none' && (
          <BooksSection role={role} />
        )}

        {/* Dynamic Screen: Admin / Principal Section Tab (Strictly Admin & Principal Only) */}
        {activeTab === 'admin' && authType === 'none' && (role === 'principal' || role === 'admin') && (
          <PrincipalAdminSection role={role} feedbacks={adminFeedbacks} />
        )}

        {/* Dynamic Screen: Learn Section Tab */}
        {activeTab === 'learn' && authType === 'none' && (
          role === 'student' ? <LearnSection /> : <TeacherQuestionHub />
        )}

        {/* Dynamic Screen: Skills Section Tab */}
        {activeTab === 'skills' && authType === 'none' && (
          <SkillsSection userProfile={userProfile} role={role} />
        )}

        {/* Dynamic Screen: Settings Section Tab */}
        {activeTab === 'settings' && authType === 'none' && (
          <SettingsSection userProfile={userProfile} role={role} />
        )}

        {activeModal === 'about' && (
          <AboutSection onClose={() => setActiveModal(null)} />
        )}

      </main>

      {/* Sidebar Drawer Component Connection */}
      <SidebarDrawer 
        isOpen={isDrawerOpen} 
        onClose={() => setIsDrawerOpen(false)} 
        userProfile={userProfile} 
        role={role} 
        onLogout={handleLogout} 
        onOpenSection={(section) => {
          if (section === 'settings') {
            setAuthType('none');
            setActiveTab('settings');
          } else {
            setActiveModal(section);
          }
        }}
      />

      {/* Conditional Active Modals */}
      {activeModal === 'payment' && (
        <PaymentSection onClose={() => setActiveModal(null)} />
      )}

      {activeModal === 'feedback' && (
        <FeedbackSection 
          onClose={() => setActiveModal(null)} 
          userRole={role} 
          userEmail={userProfile?.email || 'user@campus.edu'}
          onStoreFeedback={(newFeedback) => {
            setAdminFeedbacks([newFeedback, ...adminFeedbacks]);
          }}
        />
      )}

      {activeModal === 'howitworks' && (
        <HowItWorksSection onClose={() => setActiveModal(null)} />
      )}

      {activeModal === 'rewards' && (
        <RewardsHubSection 
          onClose={() => setActiveModal(null)} 
          userEmail={userProfile?.email || 'user@campus.edu'}
          onNavigateTab={(tab) => setActiveTab(tab)}
        />
      )}

      {activeModal === 'notifications' && (
        <NotificationsSection onClose={() => setActiveModal(null)} userRole={role} />
      )}

      {/* Voice MCP Controller Integration — Active ONLY after login */}
      {isLoggedIn && (
        <VoiceMCPController 
          onExecuteCommand={(action, target) => {
            if (!isLoggedIn) return;
            if (action === 'navigate' && typeof target === 'string' && target) {
              setActiveTab(target);
            }
          }} 
        />
      )}

      {/* Modular Bottom Floating Navbar Component with Dynamic State */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} isLoggedIn={isLoggedIn} />

    </div>
  );
}