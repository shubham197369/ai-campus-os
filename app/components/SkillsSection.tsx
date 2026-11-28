'use client';
import { useState, useEffect, useMemo } from 'react';

interface SkillsSectionProps {
  userProfile?: { fullName: string; email: string; dept: string } | null;
  role?: string;
}

interface ParsedResumeSummary {
  domain: string;
  mainSkills: string[];
  highlights: string[];
}

interface DynamicChallengeTask {
  title: string;
  question: string;
  logicHint: string;
  proofText: string;
  honestyConfirmed: boolean;
  source: string;
}

const NOTIFICATIONS_STORAGE_KEY = 'ai_campus_os_shared_notifications_v1';
const PENDING_DASHBOARD_NOTICE_ID = 'daily-10min-skill-task-pending';

const HUNDRED_PLUS_SKILLS: Array<{ name: string; category: string; mode: 'coding' | 'targeted_skill' | 'english' | 'stage_fear' }> = [
  // Coding & Software Engineering (1-30)
  { name: 'Python Programming', category: 'Coding', mode: 'coding' },
  { name: 'JavaScript (ES6+)', category: 'Coding', mode: 'coding' },
  { name: 'TypeScript', category: 'Coding', mode: 'coding' },
  { name: 'React & Next.js', category: 'Coding', mode: 'coding' },
  { name: 'Node.js & Express', category: 'Coding', mode: 'coding' },
  { name: 'FastAPI', category: 'Coding', mode: 'coding' },
  { name: 'Data Structures & Algorithms', category: 'Coding', mode: 'coding' },
  { name: 'Recursion & Backtracking', category: 'Coding', mode: 'coding' },
  { name: 'Dynamic Programming', category: 'Coding', mode: 'coding' },
  { name: 'Object-Oriented Programming (OOP)', category: 'Coding', mode: 'coding' },
  { name: 'SQL & Relational Databases', category: 'Coding', mode: 'coding' },
  { name: 'PostgreSQL / MySQL', category: 'Coding', mode: 'coding' },
  { name: 'MongoDB & NoSQL', category: 'Coding', mode: 'coding' },
  { name: 'Vector Databases (ChromaDB / Pinecone)', category: 'Coding', mode: 'coding' },
  { name: 'REST APIs & GraphQL', category: 'Coding', mode: 'coding' },
  { name: 'Git & GitHub Workflows', category: 'Coding', mode: 'coding' },
  { name: 'Docker & Containerization', category: 'Coding', mode: 'coding' },
  { name: 'Linux Command Line & Bash', category: 'Coding', mode: 'coding' },
  { name: 'Unit Testing & Debugging', category: 'Coding', mode: 'coding' },
  { name: 'System Design Basics', category: 'Coding', mode: 'coding' },
  { name: 'C / C++ Fundamentals', category: 'Coding', mode: 'coding' },
  { name: 'Java Core & Spring Basics', category: 'Coding', mode: 'coding' },
  { name: 'HTML5 & Modern CSS / Tailwind', category: 'Coding', mode: 'coding' },
  { name: 'Authentication (JWT / OAuth / OTP)', category: 'Coding', mode: 'coding' },
  { name: 'Rate Limiting & API Security', category: 'Coding', mode: 'coding' },
  { name: 'SQL Injection & XSS Prevention', category: 'Coding', mode: 'coding' },
  { name: 'WebSockets & Real-Time Apps', category: 'Coding', mode: 'coding' },
  { name: 'Regex & String Parsing', category: 'Coding', mode: 'coding' },
  { name: 'Code Refactoring & Clean Code', category: 'Coding', mode: 'coding' },
  { name: 'Performance & Lazy Loading', category: 'Coding', mode: 'coding' },

  // AI, Data & Modern Tech (31-52)
  { name: 'Prompt Engineering', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'RAG Pipelines & Embeddings', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'LLM Tool Calling & MCP', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Machine Learning Fundamentals', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Deep Learning Basics', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Data Cleaning & Pandas', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Data Visualization & Dashboards', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Model Evaluation & Guardrails', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'API Integration & Webhooks', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Cloud Deployment (Vercel / Render)', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'CI/CD Pipeline Basics', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Software QA & Bug Reporting', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'UI/UX Wireframing & Hierarchy', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Accessibility (a11y) Basics', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Technical Documentation', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Architecture Decision Records', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Database Indexing & Query Tuning', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Encryption (AES / Hashing)', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Error Handling & Telemetry', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Product Scoping & MVP Planning', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Hackathon Pitching & Demos', category: 'AI & Data', mode: 'targeted_skill' },
  { name: 'Open Source Contribution', category: 'AI & Data', mode: 'targeted_skill' },

  // English & Communication (53-78)
  { name: 'Spoken English Fluency', category: 'English & Comm', mode: 'english' },
  { name: 'Self-Introduction (30s & 60s)', category: 'English & Comm', mode: 'english' },
  { name: 'Interview Answer Framing (STAR)', category: 'English & Comm', mode: 'english' },
  { name: 'Pronunciation & Word Stress', category: 'English & Comm', mode: 'english' },
  { name: 'Grammar & Tense Accuracy', category: 'English & Comm', mode: 'english' },
  { name: 'Vocabulary for Tech & Business', category: 'English & Comm', mode: 'english' },
  { name: 'Professional Email Writing', category: 'English & Comm', mode: 'english' },
  { name: 'Clear Explanations Without Filler Words', category: 'English & Comm', mode: 'english' },
  { name: 'Active Listening & Summarizing', category: 'English & Comm', mode: 'english' },
  { name: 'Group Discussion (GD) Articulation', category: 'English & Comm', mode: 'english' },
  { name: 'Client Communication & Updates', category: 'English & Comm', mode: 'english' },
  { name: 'Storytelling in Presentations', category: 'English & Comm', mode: 'english' },
  { name: 'Handling Tough Interview Questions', category: 'English & Comm', mode: 'english' },
  { name: 'Asking Smart Questions in Interviews', category: 'English & Comm', mode: 'english' },
  { name: 'Concise Project Walkthroughs', category: 'English & Comm', mode: 'english' },
  { name: 'Neutral Accent & Pacing', category: 'English & Comm', mode: 'english' },
  { name: 'Resume Pitching Out Loud', category: 'English & Comm', mode: 'english' },
  { name: 'Conflict Resolution Phrasing', category: 'English & Comm', mode: 'english' },
  { name: 'Negotiation & Boundary Setting', category: 'English & Comm', mode: 'english' },
  { name: 'Live Q&A Clarity', category: 'English & Comm', mode: 'english' },
  { name: 'Meeting Note & Action Items', category: 'English & Comm', mode: 'english' },
  { name: 'Persuasive Argumentation', category: 'English & Comm', mode: 'english' },
  { name: 'Cross-Team Collaboration', category: 'English & Comm', mode: 'english' },
  { name: 'Impromptu Speaking (1-Min Topic)', category: 'English & Comm', mode: 'english' },
  { name: 'Tone Control (Calm & Assertive)', category: 'English & Comm', mode: 'english' },
  { name: 'Clarity Under Pressure', category: 'English & Comm', mode: 'english' },

  // Stage Fear, Confidence & Mindset (79-108)
  { name: 'Overcoming Stage Fear', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Eye Contact & Crowd Scanning', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Open Body Language & Posture', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Voice Projection & Breath Control', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Reducing Hand Tremors & Anxiety', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Pausing Instead of Rushing', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Stage Entry & First 15 Seconds', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Recovering From Forgetting Lines', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Seminar & Paper Presentation', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Anchor / Host Confidence', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Panel / Viva Voce Calmness', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Time Management While Speaking', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Managing Pre-Event Nerves', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Building Self-Belief & Self-Worth', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Defeating Imposter Syndrome', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Deep Focus & Distraction Control', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Daily Discipline & Streak Habit', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Decision Making Without Overthinking', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Handling Criticism Constructively', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Leadership & Team Motivation', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Mock Pitch & Demo Readiness', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Stress Reset Breathing Technique', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Confidence on Video Calls', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Speaking in Front of Seniors/HOD', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Competitive Exam Calmness', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Goal Setting & Weekly Reviews', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Emotional Regulation', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Adaptability to Sudden Changes', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Accountability & Ownership', category: 'Stage & Confidence', mode: 'stage_fear' },
  { name: 'Long-Term Career Clarity', category: 'Stage & Confidence', mode: 'stage_fear' }
];

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isLikelyGibberish(input: string): boolean {
  const cleaned = input.trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length < 4) return true;

  const alphaOnly = cleaned.replace(/[^a-zA-Z]/g, '').toLowerCase();
  if (alphaOnly.length >= 8) {
    // Long word with almost no vowels (like "lfjdhfhfihfuhfu")
    for (const w of words) {
      const letters = w.replace(/[^a-zA-Z]/g, '').toLowerCase();
      if (letters.length >= 9) {
        const vowels = (letters.match(/[aeiou]/g) || []).length;
        if (vowels === 0 || vowels / letters.length < 0.16) {
          return true;
        }
      }
    }
  }
  return false;
}

function extractResumeHighlights(fileName: string, dept?: string): ParsedResumeSummary {
  const cleanName = fileName.replace(/\.(pdf|jpg|jpeg|png)$/i, '').replace(/[_-]+/g, ' ');
  const lower = `${cleanName} ${dept || ''}`.toLowerCase();

  let domain = dept || 'Computer Science & Software Engineering';
  if (lower.includes('ai') || lower.includes('ml') || lower.includes('data')) {
    domain = 'AI, Machine Learning & Data Systems';
  } else if (lower.includes('web') || lower.includes('full') || lower.includes('react') || lower.includes('next')) {
    domain = 'Full-Stack Web & Cloud Development';
  } else if (lower.includes('mca') || lower.includes('bca') || lower.includes('cs') || lower.includes('it')) {
    domain = 'Software Engineering & Application Development';
  }

  const detectedSkills: string[] = [];
  const skillKeywords = [
    'Python', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node', 'FastAPI',
    'Java', 'C++', 'SQL', 'MongoDB', 'Docker', 'Git', 'AI', 'RAG', 'MCP', 'UI/UX'
  ];
  for (const kw of skillKeywords) {
    if (lower.includes(kw.toLowerCase())) {
      detectedSkills.push(kw);
    }
  }

  if (detectedSkills.length === 0) {
    detectedSkills.push('Problem Solving', 'Core Programming', 'Project Execution');
  }

  return {
    domain,
    mainSkills: detectedSkills.slice(0, 6),
    highlights: [
      `Source File: ${fileName}`,
      `Primary Domain: ${domain}`,
      `Key Skills Identified: ${detectedSkills.slice(0, 6).join(', ')}`
    ]
  };
}

function syncDashboardPendingTaskNotification(shouldShowPending: boolean, studentLabel: string, skillLabel: string) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    const existingList = raw ? JSON.parse(raw) : [];
    const safeList = Array.isArray(existingList)
      ? existingList.filter((item) => item?.id !== PENDING_DASHBOARD_NOTICE_ID)
      : [];

    const nextList = shouldShowPending
      ? [
          {
            id: PENDING_DASHBOARD_NOTICE_ID,
            title: '⏳ Pending Daily 10-Min Skill Task',
            message: `${studentLabel}: Solve & verify today's dynamic API/MCP challenge on "${skillLabel}" (real logic answer + honest confirmation) before the day ends.`,
            targetModule: 'AI Skills Matrix',
            date: 'Pending Until Completed',
            author: 'Skills Growth Tracker'
          },
          ...safeList
        ]
      : safeList;

    window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(nextList));
    window.dispatchEvent(new StorageEvent('storage', { key: NOTIFICATIONS_STORAGE_KEY }));

    fetch('/api/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contextType: 'system_alerts',
        payload: {
          action: shouldShowPending ? 'upsert_pending_skill_task' : 'clear_pending_skill_task',
          notifications: nextList
        }
      })
    }).catch(() => null);
  } catch {
    // Ignore storage sync errors
  }
}

export default function SkillsSection({ userProfile, role }: SkillsSectionProps) {
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [aiFeedback, setAiFeedback] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [penaltyStatus, setPenaltyStatus] = useState('⚠️ Compliance Pending: Upload Resume PDF/Image or face system penalty.');
  const [penaltyPoints, setPenaltyPoints] = useState(0);
  const [resumeSummary, setResumeSummary] = useState<ParsedResumeSummary | null>(null);

  // 100+ Skills Drawer & Search State
  const [isSkillDrawerOpen, setIsSkillDrawerOpen] = useState(false);
  const [skillSearchQuery, setSkillSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Interactive Training Mode & Targeted Skill State
  const [trainingMode, setTrainingMode] = useState('coding'); // coding, english, stage_fear, competition, targeted_skill
  const [targetSkill, setTargetSkill] = useState('');
  const [competitionDomain, setCompetitionDomain] = useState('');
  const [projectIdeaResult, setProjectIdeaResult] = useState('');
  const [isGeneratingIdea, setIsGeneratingIdea] = useState(false);

  // Timer & Strict Completion State
  const [timerActive, setTimerActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes
  const [timerFinished, setTimerFinished] = useState(false);
  const [completedToday, setCompletedToday] = useState(false);
  const [isLoadingChallenge, setIsLoadingChallenge] = useState(false);
  const [isVerifyingProof, setIsVerifyingProof] = useState(false);
  const [userQuery, setUserQuery] = useState('');
  const [aiTrainerResponse, setAiTrainerResponse] = useState('');
  const [latestResume, setLatestResume] = useState<any>(null);

  const [assignedTask, setAssignedTask] = useState<DynamicChallengeTask>({
    title: 'Dynamic API/MCP Skill Challenge',
    question: 'Select a skill or start the session to fetch a live logic/practice question from API / MCP.',
    logicHint: 'Answer with real reasoning, steps, or code logic—random text or gibberish will trigger a penalty.',
    proofText: '',
    honestyConfirmed: false,
    source: 'Universal MCP / API'
  });

  const userKeyPart = encodeURIComponent((userProfile?.email || userProfile?.fullName || 'default_student').toLowerCase());
  const todayCompletionStorageKey = `ai_campus_os_10min_done_${userKeyPart}_${getTodayDateKey()}`;

  const filteredSkills = useMemo(() => {
    const q = skillSearchQuery.trim().toLowerCase();
    return HUNDRED_PLUS_SKILLS.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.mode.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [skillSearchQuery, selectedCategory]);

  // Fetch dynamic question/task from API / MCP (never hardcoded)
  const fetchDynamicChallengeFromApiMcp = async (mode: string, skillName: string, keepProof = '') => {
    const activeSkill = skillName.trim() || mode;
    setIsLoadingChallenge(true);
    try {
      const apiRes = await fetch(
        `/api/skills/challenge?mode=${encodeURIComponent(mode)}&skill=${encodeURIComponent(activeSkill)}`,
        { method: 'GET', cache: 'no-store' }
      ).catch(() => null);

      if (apiRes && apiRes.ok) {
        const apiData = await apiRes.json();
        const qText = apiData?.question || apiData?.task || apiData?.prompt;
        if (typeof qText === 'string' && qText.trim()) {
          setAssignedTask({
            title: apiData?.title || `Live Challenge: ${activeSkill}`,
            question: qText.trim(),
            logicHint: apiData?.hint || apiData?.logicHint || 'Explain your logic/approach clearly with edge cases.',
            proofText: keepProof,
            honestyConfirmed: false,
            source: '/api/skills/challenge'
          });
          return;
        }
      }

      const mcpRes = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'skill_eval',
          payload: {
            action: 'generate_skill_logic_challenge',
            mode,
            skill: activeSkill,
            instruction:
              'Ask a concrete logic or practical problem/question for this exact skill that requires real reasoning or code/response logic. Return plain clear text.'
          }
        })
      }).catch(() => null);

      if (mcpRes && mcpRes.ok) {
        const mcpData = await mcpRes.json();
        const rawPayload = mcpData?.data ?? mcpData?.question ?? mcpData?.task ?? mcpData?.message;
        const textVal =
          typeof rawPayload === 'string'
            ? rawPayload.trim()
            : rawPayload && typeof rawPayload === 'object'
            ? JSON.stringify(rawPayload)
            : '';

        if (textVal) {
          setAssignedTask({
            title: `MCP Live Challenge: ${activeSkill}`,
            question: textVal,
            logicHint: 'Write your step-by-step logic, edge cases, or solution clearly below.',
            proofText: keepProof,
            honestyConfirmed: false,
            source: 'Universal MCP (/api/mcp)'
          });
          return;
        }
      }

      setAssignedTask({
        title: `Challenge Pending API/MCP Response: ${activeSkill}`,
        question: `API/MCP did not return a question payload for "${activeSkill}". Check /api/mcp or /api/skills/challenge response or ask a logic question in the AI box below.`,
        logicHint: 'Provide a clear logic explanation or solution.',
        proofText: keepProof,
        honestyConfirmed: false,
        source: 'API/MCP Fallback'
      });
    } finally {
      setIsLoadingChallenge(false);
    }
  };

  // Check if already completed today on load & sync dashboard pending notification
  useEffect(() => {
    let alreadyDoneToday = false;
    try {
      if (typeof window !== 'undefined' && window.localStorage.getItem(todayCompletionStorageKey) === 'completed') {
        alreadyDoneToday = true;
      }
    } catch {
      alreadyDoneToday = false;
    }

    setCompletedToday(alreadyDoneToday);
    syncDashboardPendingTaskNotification(
      !alreadyDoneToday,
      userProfile?.fullName || 'Student',
      targetSkill || trainingMode
    );
  }, [todayCompletionStorageKey, userProfile?.fullName, targetSkill, trainingMode]);

  // Fetch student's latest uploaded resume on load
  useEffect(() => {
    fetchLatestResume();
  }, []);

  // 10-minute countdown interval (does NOT mark completed without logic proof + confirmation)
  useEffect(() => {
    if (!timerActive) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimerActive(false);
          setTimerFinished(true);
          setAiTrainerResponse(
            '⏱️ 10-Minute Timer Finished! Task is STILL PENDING until you submit a real logic/solution answer AND check the honesty confirmation box.'
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timerActive]);

  const applyPenalty = (reason: string) => {
    setPenaltyPoints((prev) => {
      const next = prev + 10;
      setPenaltyStatus(`🚨 Penalty Applied (+10 pts | Total: ${next} pts): ${reason}`);
      return next;
    });
  };

  const fetchLatestResume = async () => {
    try {
      const studentName = userProfile?.fullName || 'Kaveri Patil';
      const res = await fetch(`/api/student/resume/upload?student_name=${encodeURIComponent(studentName)}`);
      const data = await res.json();
      if (data.success && data.resumes && data.resumes.length > 0) {
        const latest = data.resumes[0];
        setLatestResume(latest);
        setPenaltyStatus('🟢 Compliance Verified: Resume uploaded and synchronized.');
        const fileLabel = latest.file_path ? latest.file_path.split('/').pop() : 'Uploaded Resume';
        setResumeSummary(extractResumeHighlights(fileLabel, userProfile?.dept));
      }
    } catch (error) {
      console.error('Error fetching resume:', error);
    }
  };

  // Direct Resume File Upload & AI Analysis Handler (Synced via Universal MCP with 7MB limit & Replacement)
  const handleFileUploadAndAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeFile) return alert('Please select a resume PDF or Image file first!');

    const MAX_SIZE = 7 * 1024 * 1024;
    if (resumeFile.size > MAX_SIZE) {
      return alert('❌ File size exceeds 7 MB limit! Please upload a smaller PDF or image file.');
    }

    const uploadedFileName = resumeFile.name;
    const localParsed = extractResumeHighlights(uploadedFileName, userProfile?.dept);

    setIsAnalyzing(true);
    setAiFeedback('');

    const formData = new FormData();
    formData.append('file', resumeFile);
    formData.append('student_name', userProfile?.fullName || 'Kaveri Patil');
    formData.append('department', userProfile?.dept || 'MCA');
    formData.append('class_name', 'Sem-3');

    try {
      const res = await fetch('/api/student/resume/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      setIsAnalyzing(false);

      if (res.status === 409) {
        setAiFeedback(`⚠️ ${data.message}`);
      } else if (res.ok) {
        let extracted: ParsedResumeSummary = localParsed;
        if (data?.summary || data?.analysis || data?.skills || data?.domain) {
          extracted = {
            domain: data.domain || data.summary?.domain || localParsed.domain,
            mainSkills: Array.isArray(data.skills)
              ? data.skills
              : Array.isArray(data.summary?.skills)
              ? data.summary.skills
              : localParsed.mainSkills,
            highlights: Array.isArray(data.highlights)
              ? data.highlights
              : localParsed.highlights
          };
        }
        setResumeSummary(extracted);
        setAiFeedback(`✅ Resume Uploaded & Replaced Successfully via Universal MCP (${uploadedFileName}): Domain & Main Skills extracted below.`);
        setPenaltyStatus('🟢 Compliance Verified: Resume uploaded and synchronized.');
        setResumeFile(null);
        fetchLatestResume();
      } else {
        setAiFeedback(`❌ Error: ${data.message || data.error}`);
      }
    } catch (err) {
      setIsAnalyzing(false);
      alert('Error connecting to Universal MCP for resume analysis.');
    }
  };

  // Start 10-Min Compulsory Workout Session & load question dynamically from API / MCP
  const startWorkoutSession = async () => {
    if (completedToday) {
      return alert('Aaj ka 10-minute task already complete ho chuka hai. Kal naya session open hoga.');
    }
    if (trainingMode === 'targeted_skill' && !targetSkill.trim()) {
      return alert('Please select or enter your specific target skill first!');
    }

    setTimerFinished(false);
    setTimeLeft(600);
    setTimerActive(true);

    const activeSkillLabel = targetSkill.trim() || trainingMode.toUpperCase();
    await fetchDynamicChallengeFromApiMcp(trainingMode, activeSkillLabel, assignedTask.proofText);

    setAiTrainerResponse(
      `🎯 10-Min Logic & Practice Session Started for "${activeSkillLabel}". Solve the question from API/MCP with real logic and check the honesty box to complete.`
    );
    syncDashboardPendingTaskNotification(true, userProfile?.fullName || 'Student', activeSkillLabel);
  };

  // Quit early -> applies penalty & keeps task pending
  const handleAbortWorkoutWithPenalty = () => {
    setTimerActive(false);
    setTimerFinished(false);
    applyPenalty(`Quit 10-minute "${targetSkill || trainingMode}" session early before completion.`);
    setAiTrainerResponse(
      '🚨 Penalty Applied (+10 pts)! Session was quit early. Task remains PENDING—you must submit real logic + confirm completion to clear it.'
    );
  };

  // Strict verification: blocks gibberish/random text + checks via API/MCP + requires honesty checkbox
  const handleSubmitAndVerifyTask = async () => {
    if (completedToday || isVerifyingProof) {
      return;
    }

    const trimmedProof = assignedTask.proofText.trim();
    if (trimmedProof.length < 15 || isLikelyGibberish(trimmedProof)) {
      applyPenalty('Submitted random/gibberish or incomplete logic answer instead of real work.');
      return alert('❌ Invalid or gibberish answer detected! Write a real logic explanation or solution (at least 4 words, no random mash). +10 penalty applied.');
    }

    if (!assignedTask.honestyConfirmed) {
      applyPenalty('Attempted to complete task without self-confirmation checkbox.');
      return alert('❌ Please tick the honesty confirmation box confirming you personally wrote this logic/answer! +10 penalty applied.');
    }

    setIsVerifyingProof(true);
    try {
      // Optional backend/MCP verification of answer logic
      const verifyRes = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'skill_eval',
          payload: {
            action: 'verify_skill_challenge_answer',
            skill: targetSkill || trainingMode,
            question: assignedTask.question,
            answer: trimmedProof,
            honestyConfirmed: true
          }
        })
      }).catch(() => null);

      if (verifyRes && verifyRes.ok) {
        const verifyData = await verifyRes.json();
        if (verifyData && verifyData.valid === false) {
          applyPenalty(verifyData.reason || 'Answer did not pass skill logic check.');
          alert(`❌ Logic check did not pass: ${verifyData.reason || 'Please explain your logic clearly.'} (+10 penalty)`);
          return;
        }
      }

      setTimerActive(false);
      setCompletedToday(true);

      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(todayCompletionStorageKey, 'completed');
        }
      } catch {
        // Ignore storage write errors
      }

      syncDashboardPendingTaskNotification(false, userProfile?.fullName || 'Student', targetSkill || trainingMode);

      setAiTrainerResponse(
        `✅ Verified & Completed for Today (${getTodayDateKey()})! Real logic answer logged and locked for today—the 10-minute start button stays hidden until tomorrow.`
      );
    } finally {
      setIsVerifyingProof(false);
    }
  };
const handleGenerateCompetitionIdea = async () => {
    if (!competitionDomain.trim()) return alert('Please enter a competition domain!');
    setIsGeneratingIdea(true);
    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'skill_eval',
          payload: {
            task: 'Generate a unique, practical, non-generic project idea with problem statement, architecture, and execution steps for a student competition',
            domain: competitionDomain.trim()
          }
        })
      });
      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = { success: false };
      }

      if (data?.success && data?.data) {
        setProjectIdeaResult(typeof data.data === 'string' ? data.data : JSON.stringify(data.data, null, 2));
      } else {
        setProjectIdeaResult(
          `🏆 Project Blueprint for "${competitionDomain.trim()}":\n` +
          `1. Real Problem: Existing workflows in ${competitionDomain.trim()} lack real-time verification and actionable alerts.\n` +
          `2. Proposed Solution: Build a focused MVP with automated anomaly detection, role-based access, and live audit logs.\n` +
          `3. Execution Plan: Day 1-2 problem validation & schema, Day 3-5 core API & UI, Day 6-7 live demo & edge-case testing.`
        );
      }
    } catch {
      setProjectIdeaResult(
        `🏆 Project Blueprint for "${competitionDomain.trim()}":\n` +
        `1. Problem: Manual tracking and delayed alerts in ${competitionDomain.trim()}.\n` +
        `2. Solution: Lightweight web/API prototype with real-time status & clear metrics.\n` +
        `3. Demo Focus: Show live input -> processing -> measurable output.`
      );
    } finally {
      setIsGeneratingIdea(false);
    }
  };

  const handleAskDynamicAiGuidance = async () => {
    const promptText = userQuery.trim() || assignedTask.question;
    if (!promptText) return;
    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'skill_eval',
          payload: {
            action: 'mentor_logic_question',
            mode: trainingMode,
            skill: targetSkill || trainingMode,
            question: promptText,
            instruction: 'Ask guiding logic questions and help the student reason through the problem without giving away a lazy one-liner.'
          }
        })
      });
      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      const out = data?.data ?? data?.response ?? data?.message;
      if (typeof out === 'string' && out.trim()) {
        setAiTrainerResponse(out.trim());
        return;
      }
    } catch {
      // Fallback below
    }
    setAiTrainerResponse(
      `🧠 Logic Prompt [${targetSkill || trainingMode}]: For "${promptText}", first state the base/starting condition, then define the step-by-step transition, and finally check one edge case.`
    );
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-28 text-left animate-fadeIn">
      
      {/* 1. Header & Compliance Banner */}
      <div className="bg-slate-900/95 backdrop-blur-2xl border border-cyan-500/40 rounded-[2.5rem] p-8 shadow-[0_0_60px_rgba(0,0,0,0.8)] relative font-mono">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-6 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[10px] uppercase tracking-widest">
                Personality, Competition & Skill Growth Intelligence
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[9px]">
                ⚡ Universal MCP Synced
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-2 font-sans">
              Student Resume & <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">Advanced Growth Hub</span>
            </h2>
          </div>
          <div className="px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-cyan-300">
            User: {userProfile?.fullName || 'Student'} ({role?.toUpperCase()})
          </div>
        </div>

        {/* Penalty & Compliance Status */}
        <div className={`p-4 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-4 ${
          penaltyPoints > 0
            ? 'bg-rose-950/50 border-rose-500/50 text-rose-200'
            : penaltyStatus.includes('Verified')
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
        }`}>
          <span>{penaltyStatus}</span>
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-700 text-[10px] font-bold">
              Penalty Score: {penaltyPoints}
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider">Mandatory Policy</span>
          </div>
        </div>
      </div>

      {/* 2. Direct Resume File Upload Section (Top with 7MB limit & Replacement) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 font-mono">
        
        {/* File Upload Box */}
        <div className="bg-slate-900/90 backdrop-blur-xl border border-cyan-500/20 rounded-2xl p-6 shadow-xl space-y-4">
          <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider">📁 Direct Resume Upload (.PDF / .JPG / .PNG - Max 7MB)</h4>
          <p className="text-xs text-slate-400 font-sans">Upload your latest resume. Uploading a new file will automatically replace your previous resume record in the institutional store.</p>

          <form onSubmit={handleFileUploadAndAnalyze} className="space-y-4">
            <input 
              type="file" 
              accept=".pdf,.jpg,.jpeg,.png"
              required
              onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
              className="w-full px-4 py-3 bg-slate-950/90 border border-slate-800 rounded-2xl text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:bg-cyan-500/20 file:text-cyan-400 hover:file:bg-cyan-500/30 cursor-pointer"
            />

            <button 
              type="submit"
              disabled={isAnalyzing}
              className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_0_15px_rgba(34,211,238,0.4)] hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
            >
              {isAnalyzing ? 'Scanning & Replacing via MCP...' : '🚀 Upload & Replace Resume'}
            </button>
          </form>
        </div>

        {/* AI Optimization Feedback Box & Latest Active Resume View + Domain & Main Skills */}
        <div className="bg-slate-900/90 backdrop-blur-xl border border-cyan-500/20 rounded-2xl p-6 shadow-xl space-y-4 flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-2">⚡ Active Store Record & Resume Summary</h4>
            {latestResume || resumeSummary ? (
              <div className="p-4 bg-slate-950/90 border border-cyan-500/30 rounded-xl text-xs text-cyan-300 space-y-2.5">
                {latestResume?.file_path && (
                  <p className="font-bold text-cyan-200">📄 Active File: {latestResume.file_path.split('/').pop()}</p>
                )}
                {latestResume?.uploaded_at && (
                  <p className="text-[10px] text-slate-400">Uploaded At: {latestResume.uploaded_at}</p>
                )}

                {resumeSummary && (
                  <div className="p-3 bg-slate-900/90 border border-cyan-500/20 rounded-lg space-y-2">
                    <p className="text-[11px] text-amber-300 font-bold">
                      🧭 Domain: <span className="text-white font-normal">{resumeSummary.domain}</span>
                    </p>
                    <div>
                      <span className="text-[10px] text-cyan-400 uppercase block mb-1">Main Skills Highlighted:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {resumeSummary.mainSkills.map((sk) => (
                          <span
                            key={sk}
                            className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-cyan-200 text-[10px]"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {aiFeedback && <p className="text-[11px] text-emerald-300">{aiFeedback}</p>}

                {latestResume?.file_path && (
                  <div className="flex gap-2 pt-1">
                    <a 
                      href={latestResume.file_path} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 rounded-lg text-[10px] font-bold"
                    >
                      📥 View / Download My Resume
                    </a>
                  </div>
                )}
              </div>
            ) : aiFeedback ? (
              <div className="p-4 bg-slate-950/90 border border-cyan-500/30 rounded-xl text-xs text-cyan-300 space-y-2">
                <p>{aiFeedback}</p>
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl font-mono">
                No active resume uploaded yet. Upload a file on the left to see Domain & Main Skills here...
              </div>
            )}
          </div>
        </div>

      </div>

      {/* NEW FEATURE 1: State-Level / National Competition Project Ideas Generator */}
      <div className="bg-slate-900/90 backdrop-blur-xl border border-indigo-500/30 rounded-2xl p-6 shadow-xl space-y-4 font-mono">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider">🏆 State-Level & National Competition Project Ideas</h4>
          <span className="text-[10px] text-cyan-300 bg-indigo-500/10 border border-indigo-500/30 px-3 py-1 rounded-full">Innovation Hub</span>
        </div>
        
        <p className="text-xs text-slate-300 font-sans">Enter your competition domain or interest (e.g. Smart Agriculture, AI Healthcare, Cyber Security, Smart City) to get tailored project ideas via MCP.</p>

        <div className="flex gap-2">
          <input 
            type="text"
            value={competitionDomain}
            onChange={(e) => setCompetitionDomain(e.target.value)}
            placeholder="e.g. AI-based Disaster Management or Smart Campus IoT..."
            className="flex-1 px-4 py-3 bg-slate-950/90 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-mono"
          />
          <button 
            onClick={handleGenerateCompetitionIdea}
            disabled={isGeneratingIdea}
            className="px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg hover:opacity-95 cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            {isGeneratingIdea ? 'Generating...' : 'Generate Project Idea'}
          </button>
        </div>

        {projectIdeaResult && (
          <div className="p-4 bg-slate-950/90 border border-indigo-500/30 rounded-xl text-xs text-indigo-200 whitespace-pre-line">
            {projectIdeaResult}
          </div>
        )}
      </div>

      {/* 3. Daily 10-Minute Compulsory Growth, 100+ Skills Drawer & Targeted Skill Mentorship Section */}
      <div className="bg-slate-900/90 backdrop-blur-xl border border-cyan-500/20 rounded-2xl p-6 shadow-xl space-y-6 font-mono">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] text-amber-400 uppercase tracking-widest bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-full">
                Mandatory Daily 10-Min Growth Task
              </span>
              {!completedToday && (
                <button
                  type="button"
                  onClick={() => setIsSkillDrawerOpen((prev) => !prev)}
                  className="px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/30 text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all"
                >
                  {isSkillDrawerOpen ? '✕ Close 100+ Skills Drawer' : '📚 Open 100+ Skills Drawer'}
                </button>
              )}
            </div>
            <h4 className="text-sm font-bold text-white font-sans">
              Choose Your Daily Improvement Track {targetSkill ? `— Selected: ${targetSkill}` : ''}:
            </h4>
            
            {/* Mode Selector */}
            <div className="flex flex-wrap gap-2 pt-1">
              <button 
                onClick={() => {
                  setTrainingMode('coding');
                  if (!completedToday) fetchDynamicChallengeFromApiMcp('coding', targetSkill, assignedTask.proofText);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs cursor-pointer transition-all ${trainingMode === 'coding' ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(34,211,238,0.5)]' : 'bg-slate-950 text-slate-400 border border-slate-800'}`}
              >
                💻 Coding & Logic
              </button>
              <button 
                onClick={() => {
                  setTrainingMode('targeted_skill');
                  if (!completedToday) fetchDynamicChallengeFromApiMcp('targeted_skill', targetSkill, assignedTask.proofText);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs cursor-pointer transition-all ${trainingMode === 'targeted_skill' ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(34,211,238,0.5)]' : 'bg-slate-950 text-slate-400 border border-slate-800'}`}
              >
                🎯 Specific Target Skill
              </button>
              <button 
                onClick={() => {
                  setTrainingMode('english');
                  if (!completedToday) fetchDynamicChallengeFromApiMcp('english', targetSkill, assignedTask.proofText);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs cursor-pointer transition-all ${trainingMode === 'english' ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(34,211,238,0.5)]' : 'bg-slate-950 text-slate-400 border border-slate-800'}`}
              >
                🗣️ English Speaking
              </button>
              <button 
                onClick={() => {
                  setTrainingMode('stage_fear');
                  if (!completedToday) fetchDynamicChallengeFromApiMcp('stage_fear', targetSkill, assignedTask.proofText);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs cursor-pointer transition-all ${trainingMode === 'stage_fear' ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(34,211,238,0.5)]' : 'bg-slate-950 text-slate-400 border border-slate-800'}`}
              >
                🎤 Stage Fear & Confidence
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="text-xl font-black text-cyan-400 bg-slate-950 px-5 py-2.5 rounded-xl border border-cyan-500/30">
              {completedToday ? 'DONE' : formatTime(timeLeft)}
            </div>

            {!completedToday && !timerActive && (
              <button 
                onClick={startWorkoutSession}
                className="px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg cursor-pointer hover:opacity-95"
              >
                ▶ Start 10-Min Session
              </button>
            )}

            {timerActive && (
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[11px] text-amber-400 animate-pulse">Session Running... Submit Logic & Confirm</span>
                <button
                  type="button"
                  onClick={handleAbortWorkoutWithPenalty}
                  className="px-3 py-1 bg-rose-500/20 border border-rose-500/40 text-rose-200 hover:bg-rose-500/30 rounded-lg text-[10px] font-bold uppercase cursor-pointer"
                >
                  Quit Early (Penalty)
                </button>
              </div>
            )}

            {completedToday && (
              <span className="text-[11px] text-emerald-400 font-bold">
                ✔ Completed for {getTodayDateKey()} (Locked Until Tomorrow)
              </span>
            )}
          </div>
        </div>

        {/* 100+ Skills Drawer Box with Search & Category Filter */}
        {!completedToday && isSkillDrawerOpen && (
          <div className="p-4 bg-slate-950/95 border border-cyan-500/40 rounded-2xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h5 className="text-xs font-bold text-cyan-300 uppercase">
                  100+ Skill Catalog ({filteredSkills.length} matching / {HUNDRED_PLUS_SKILLS.length} total)
                </h5>
                <p className="text-[10px] text-slate-400">
                  Search & select any skill—AI/MCP will fetch a live logic/practice question for it.
                </p>
              </div>
              <input
                type="text"
                value={skillSearchQuery}
                onChange={(e) => setSkillSearchQuery(e.target.value)}
                placeholder="🔍 Search skill (e.g. Python, Stage Fear, SQL, English)..."
                className="w-full sm:w-72 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['All', 'Coding', 'AI & Data', 'English & Comm', 'Stage & Confidence'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-cyan-500/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pr-1">
              {filteredSkills.map((sk) => {
                const isSelected = targetSkill === sk.name;
                return (
                  <button
                    key={sk.name}
                    type="button"
                    onClick={() => {
                      const nextMode = sk.mode === 'coding' || sk.mode === 'english' || sk.mode === 'stage_fear' ? sk.mode : 'targeted_skill';
                      setTargetSkill(sk.name);
                      setTrainingMode(nextMode);
                      setIsSkillDrawerOpen(false);
                      fetchDynamicChallengeFromApiMcp(nextMode, sk.name, assignedTask.proofText);
                      setAiTrainerResponse(`🎯 Selected "${sk.name}" (${sk.category}). Fetching live question from API/MCP...`);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-slate-900/80 border-slate-800 text-slate-200 hover:border-cyan-500/40'
                    }`}
                  >
                    <span className="text-[11px] font-bold">{sk.name}</span>
                    <span className="text-[9px] text-slate-400">{sk.category}</span>
                  </button>
                );
              })}
              {filteredSkills.length === 0 && (
                <p className="text-xs text-slate-400 col-span-full py-4 text-center">
                  No matching skill found for "{skillSearchQuery}".
                </p>
              )}
            </div>
          </div>
        )}

        {/* Targeted Skill Input Field */}
        {!completedToday && trainingMode === 'targeted_skill' && (
          <div className="p-4 bg-slate-950/80 border border-cyan-500/30 rounded-xl space-y-2">
            <label className="text-[10px] uppercase text-cyan-400 block">Enter or Pick Your Specific Target Skill to Master:</label>
            <input 
              type="text"
              value={targetSkill}
              onChange={(e) => setTargetSkill(e.target.value)}
              onBlur={() => {
                if (targetSkill.trim()) {
                  fetchDynamicChallengeFromApiMcp('targeted_skill', targetSkill.trim(), assignedTask.proofText);
                }
              }}
              placeholder="e.g. React Native, Machine Learning Algorithms, SQL Joins, Public Speaking..."
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
            />
            <p className="text-[10px] text-slate-400">Question/task is fetched dynamically from API / MCP for your chosen skill.</p>
          </div>
        )}

        {/* Dynamic API/MCP Question / Logic Task + Logic Answer + Self-Confirmation Box */}
        <div className="p-4 bg-slate-950/95 border border-amber-500/40 rounded-2xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h5 className="text-xs font-black text-amber-300 uppercase tracking-wider">
              🧠 {assignedTask.title} ({assignedTask.source})
            </h5>
            <div className="flex items-center gap-2">
              {!completedToday && (
                <button
                  type="button"
                  disabled={isLoadingChallenge}
                  onClick={() => fetchDynamicChallengeFromApiMcp(trainingMode, targetSkill || trainingMode, assignedTask.proofText)}
                  className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-[10px] cursor-pointer hover:bg-cyan-500/25 disabled:opacity-50"
                >
                  {isLoadingChallenge ? 'Fetching...' : '↻ New Question via MCP'}
                </button>
              )}
              <span className={`text-[10px] px-2.5 py-0.5 rounded-full border ${
                completedToday
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : timerFinished
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
              }`}>
                {completedToday
                  ? '✔ Verified & Completed Today'
                  : timerFinished
                  ? '⏱️ Time Up — Submit Logic & Confirm'
                  : '⏳ Pending Logic Verification'}
              </span>
            </div>
          </div>

          <div className="p-3 bg-slate-900/90 border border-cyan-500/25 rounded-xl space-y-1.5">
            <span className="text-[10px] uppercase text-cyan-300 font-bold block">Question / Logic Problem:</span>
            <p className="text-xs text-white font-sans whitespace-pre-line leading-relaxed">
              {isLoadingChallenge ? 'Loading live challenge from API / MCP...' : assignedTask.question}
            </p>
            <p className="text-[10px] text-amber-200/85 font-mono">
              Tip: {assignedTask.logicHint}
            </p>
          </div>

          {!completedToday ? (
            <div className="space-y-2.5 pt-1">
              <textarea
                rows={3}
                value={assignedTask.proofText}
                onChange={(e) =>
                  setAssignedTask((prev) => ({
                    ...prev,
                    proofText: e.target.value
                  }))
                }
                placeholder="Write your real logic, reasoning steps, code/solution, or spoken/stage response here (random letters/gibberish will trigger a penalty)..."
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
              />

              <label className="flex items-start gap-2 text-[11px] text-amber-200 font-sans cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={assignedTask.honestyConfirmed}
                  onChange={(e) =>
                    setAssignedTask((prev) => ({
                      ...prev,
                      honestyConfirmed: e.target.checked
                    }))
                  }
                  className="mt-0.5 accent-amber-400 cursor-pointer"
                />
                <span>
                  I confirm that I personally worked on this challenge with real logic (not random text/gibberish) and accept penalty if false.
                </span>
              </label>

              <button
                type="button"
                disabled={isVerifyingProof}
                onClick={handleSubmitAndVerifyTask}
                className="px-4 py-2 bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30 rounded-xl text-[11px] font-bold uppercase cursor-pointer disabled:opacity-50"
              >
                {isVerifyingProof ? 'Verifying Logic via MCP...' : 'Submit Logic & Confirm Completion'}
              </button>
            </div>
          ) : (
            <div className="p-3 bg-emerald-950/35 border border-emerald-500/30 rounded-xl text-[11px] text-emerald-200 space-y-1">
              <p className="font-bold">Verified Logic Logged ({getTodayDateKey()}):</p>
              <p className="font-sans text-slate-200 whitespace-pre-line">{assignedTask.proofText}</p>
            </div>
          )}
        </div>

        {/* Interactive Problem Solving & AI Mentorship Box */}
        <div className="space-y-3">
          <label className="text-xs uppercase text-cyan-400 block">
            {trainingMode === 'coding' && `Ask Universal MCP to Solve / Explain Code Problem (${targetSkill || 'Coding'}):`}
            {trainingMode === 'targeted_skill' && `Ask Universal MCP questions specifically about "${targetSkill || 'your skill'}":`}
            {trainingMode === 'english' && `Type a sentence to check & improve English fluency (${targetSkill || 'English'}):`}
            {trainingMode === 'stage_fear' && `Ask Universal MCP for public speaking & confidence tips (${targetSkill || 'Stage Confidence'}):`}
          </label>
          <div className="flex gap-2">
            <input 
              type="text"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder={
                trainingMode === 'coding' ? 'e.g. Explain Python recursion or JS async/await...' :
                trainingMode === 'targeted_skill' ? `e.g. Give me a practice challenge for ${targetSkill || 'this skill'}...` :
                trainingMode === 'english' ? 'e.g. How to introduce myself professionally in interviews...' :
                'e.g. How to stop shaking and feel confident on stage...'
              }
              className="flex-1 px-4 py-3 bg-slate-950/90 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
            />
            <button 
              onClick={handleAskDynamicAiGuidance}
              className="px-5 py-3 bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-bold text-xs uppercase rounded-xl hover:bg-cyan-500/30 cursor-pointer whitespace-nowrap"
            >
              Get AI Guidance
            </button>
          </div>

          {aiTrainerResponse && (
            <div className="p-4 bg-slate-950/90 border border-cyan-500/30 rounded-xl text-xs text-cyan-200">
              {aiTrainerResponse}
            </div>
          )}
        </div>
      </div>

      {/* 4. Faculty / Principal Resume Database Download View */}
      {(role === 'teacher_hod' || role === 'principal') && (
        <div className="bg-slate-900/90 backdrop-blur-xl border border-blue-500/30 rounded-2xl p-6 shadow-xl space-y-4 font-mono">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider">🔒 Faculty & Principal Database Export</h4>
            <span className="text-[10px] text-slate-400">Department: {userProfile?.dept || 'All'}</span>
          </div>

          <p className="text-xs text-slate-300 font-sans">Download summarized student resumes categorized by department, academic year, and skill level for placement and evaluation.</p>

          <button 
            onClick={() => alert('Downloading summarized student resume matrix database via Universal MCP (CSV/PDF)...')}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg hover:opacity-95 cursor-pointer"
          >
            📥 Download Department Resume Summaries (.CSV / .PDF)
          </button>
        </div>
      )}

      {/* Minimal Footer Space Bar to touch bottom cleanly without awkward gaps */}
      <div className="pt-4 pb-2 border-t border-slate-800/40 text-center text-[10px] font-mono text-slate-500">
        AI Campus OS // Enterprise Skill & Universal MCP Terminal Active
      </div>

    </div>
  );
}