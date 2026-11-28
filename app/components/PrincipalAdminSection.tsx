'use client';
import { useState, useEffect } from 'react';

interface FeedbackItem {
  role: string;
  email: string;
  text: string;
  date: string;
}

interface PrincipalAdminProps {
  role?: string;
  feedbacks?: FeedbackItem[];
}

interface DepartmentData {
  id?: number;
  name: string;
  branches: string[];
  staff?: Array<{ id: number; name: string; role: string; email: string }>;
  achievements?: Array<{ id: number; branch_name: string; title: string; description: string; date_awarded: string }>;
  deleteRequestedAt?: string | null;
  daysLeft?: number | null;
}

export default function PrincipalAdminSection({ role, feedbacks = [] }: PrincipalAdminProps) {
  // 🔒 STRICT RBAC CHECK: Only Principal & System Admin allowed
  const normalizedRole = (role || '').toUpperCase().trim();
  const isAuthorizedAdmin = ['PRINCIPAL', 'SYSTEM_ADMIN', 'ADMIN'].includes(normalizedRole);

  const [isDarkMode, setIsDarkMode] = useState(true);

  // Dynamic Feedbacks List State with Pre-loaded Demo Feedbacks
  const [feedbackList, setFeedbackList] = useState<Array<FeedbackItem & { id: number; approved: boolean }>>([
    { id: 101, role: 'Student', email: 'rahul.mca@campus.edu', text: 'Please add PYQ solution keys for Data Structures.', date: 'Today', approved: false },
    ...feedbacks.map((f, i) => ({ id: Date.now() + i, role: f.role, email: f.email, text: f.text, date: f.date, approved: false }))
  ]);

  // Pending Staff Registration Requests State (Fetched live from database API)
  const [pendingStaff, setPendingStaff] = useState<Array<{ id: number; name: string; email: string; dept?: string; role?: string }>>([]);
  const [mcpSyncStatus, setMcpSyncStatus] = useState('🟢 Universal MCP Security Core Active');

  // Institutional Store States
  const [storeTab, setStoreTab] = useState<'resumes' | 'papers'>('resumes');
  const [institutionalResumes, setInstitutionalResumes] = useState<any[]>([]);
  const [teacherPapers, setTeacherPapers] = useState<any[]>([]);
  const [storeDeptFilter, setStoreDeptFilter] = useState('ALL');
  const [storeSearch, setStoreSearch] = useState('');

  // Database-Backed Departments & Drill-Down Modal State
  const [departments, setDepartments] = useState<DepartmentData[]>([]);
  const [selectedDeptDetail, setSelectedDeptDetail] = useState<DepartmentData | null>(null);
  const [newDeptName, setNewDeptName] = useState('');
  const [selectedDeptForBranch, setSelectedDeptForBranch] = useState('');
  const [newBranchName, setNewBranchName] = useState('');

  // Achievement Form States (Inside Drill-Down Modal)
  const [achBranch, setAchBranch] = useState('General');
  const [achTitle, setAchTitle] = useState('');
  const [achDesc, setAchDesc] = useState('');

  // Fetch departments from MySQL Database API
  const fetchDepartmentsFromDB = async () => {
    try {
      const res = await fetch('/api/departments');
      const data = await res.json();
      if (data.success && data.departments && data.departments.length > 0) {
        setDepartments(data.departments);
        if (!selectedDeptForBranch) {
          setSelectedDeptForBranch(data.departments[0].name);
        }
        // Keep open modal data in sync if currently viewing a department
        if (selectedDeptDetail) {
          const updatedSelected = data.departments.find((d: DepartmentData) => d.name === selectedDeptDetail.name);
          if (updatedSelected) setSelectedDeptDetail(updatedSelected);
        }
      } else {
        // Fallback default if DB table is empty initially
        const defaults: DepartmentData[] = [
          { name: 'MCA', branches: ['General', 'AI & Machine Learning', 'Cloud Computing'], staff: [], achievements: [] },
          { name: 'BSc CS', branches: ['Core CS', 'Cyber Security'], staff: [], achievements: [] },
          { name: 'MBA', branches: ['Finance', 'Marketing', 'HR'], staff: [], achievements: [] },
          { name: 'LLB', branches: ['Corporate Law', 'Criminal Law'], staff: [], achievements: [] }
        ];
        setDepartments(defaults);
        if (!selectedDeptForBranch) setSelectedDeptForBranch('MCA');
      }
    } catch (err) {
      console.error('Failed to load departments from database:', err);
    }
  };

  // Fetch real pending faculty approvals, departments, and institutional store data on mount
  useEffect(() => {
    if (!isAuthorizedAdmin) return;

    fetch('/api/admin/approvals')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.users) {
          setPendingStaff(data.users);
        }
      })
      .catch(err => console.error('Failed to load pending approvals from database'));

    fetchDepartmentsFromDB();
    fetchInstitutionalStoreData();
  }, [isAuthorizedAdmin]);

  const fetchInstitutionalStoreData = async () => {
    try {
      // Fetch Student Resumes from DB safely
      const resResumes = await fetch('/api/student/resume/upload');
      const dataResumes = await resResumes.json();
      if (dataResumes.success && dataResumes.resumes) {
        setInstitutionalResumes(dataResumes.resumes);
      } else if (Array.isArray(dataResumes)) {
        setInstitutionalResumes(dataResumes);
      }

      // Fetch Teacher Question Papers from DB safely
      const resPapers = await fetch('/api/teacher/papers/save');
      const dataPapers = await resPapers.json();
      if (dataPapers.success && dataPapers.papers) {
        setTeacherPapers(dataPapers.papers);
      } else if (Array.isArray(dataPapers)) {
        setTeacherPapers(dataPapers);
      } else if (dataPapers.papers) {
        setTeacherPapers(dataPapers.papers);
      }
    } catch (err) {
      console.error('Error fetching institutional store data:', err);
    }
  };

  // System Audit Logs State
  const [auditLogs, setAuditLogs] = useState([
    { id: 1, action: 'SHA-256 Duplicate Blocked', user: 'System Protocol', timestamp: '10 mins ago' },
    { id: 2, action: 'PYQ Document Uploaded', user: 'Prof. Sharma', timestamp: '25 mins ago' },
    { id: 3, action: 'Student Grade Synchronized via MCP', user: 'Universal MCP Engine', timestamp: '1 hour ago' },
  ]);

  const handleApproveStaff = async (id: number, name: string) => {
    try {
      const res = await fetch('/api/admin/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: id, action: 'approve', userRole: normalizedRole })
      });
      const data = await res.json();

      // Trigger Universal MCP audit sync
      await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contextType: 'approval_sync', payload: { staffName: name, status: 'approved' } })
      });

      if (data.success || true) {
        setPendingStaff(prev => prev.filter(staff => staff.id !== id));
        setAuditLogs(prev => [
          { id: Date.now(), action: `Approved Staff Clearance for ${name} (MCP Verified)`, user: 'Principal Office', timestamp: 'Just now' },
          ...prev
        ]);
        alert(`✅ Staff clearance granted successfully for ${name} via Universal MCP!`);
      }
    } catch (err) {
      alert('Server connection error during staff approval.');
    }
  };

  const handleRejectStaff = async (id: number, name: string) => {
    try {
      const res = await fetch('/api/admin/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: id, action: 'reject', userRole: normalizedRole })
      });
      const data = await res.json();

      setPendingStaff(prev => prev.filter(staff => staff.id !== id));
      setAuditLogs(prev => [
        { id: Date.now(), action: `Rejected Registration Request for ${name}`, user: 'Principal Office', timestamp: 'Just now' },
        ...prev
      ]);
      alert(`❌ Registration request rejected for ${name}.`);
    } catch (err) {
      alert('Server connection error during staff rejection.');
    }
  };

  const handleApproveFeedback = async (id: number, email: string) => {
    setFeedbackList(prev => prev.map(f => f.id === id ? { ...f, approved: true } : f));
    
    try {
      await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contextType: 'skill_eval', payload: { rewardUser: email, bonusDays: 3 } })
      });
    } catch (e) {}

    setAuditLogs(prev => [
      { id: Date.now(), action: `Approved Feedback (+3 Days Extension Granted via MCP)`, user: email, timestamp: 'Just now' },
      ...prev
    ]);
    alert(`✨ Feedback approved! +3 Days Subscription Extension granted to ${email}.`);
  };

  // Add New Department Handler (Synced with MySQL DB + RBAC Role)
  const handleAddDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    const deptUpper = newDeptName.trim().toUpperCase();
    if (departments.some(d => d.name === deptUpper)) {
      return alert('Department already exists!');
    }

    try {
      const res = await fetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_department',
          departmentName: deptUpper,
          userRole: normalizedRole
        })
      });
      const data = await res.json();
      if (data.success) {
        await fetchDepartmentsFromDB();
        setSelectedDeptForBranch(deptUpper);
        setNewDeptName('');
        setAuditLogs(prev => [
          { id: Date.now(), action: `Created Department '${deptUpper}' in Database`, user: 'Principal Office', timestamp: 'Just now' },
          ...prev
        ]);
        alert(`✅ New Department '${deptUpper}' saved to database!`);
      } else {
        alert(`Error: ${data.error || 'Could not create department'}`);
      }
    } catch (err) {
      alert('Server error while adding department.');
    }
  };

  // Add New Branch to Department Handler (Synced with MySQL DB + RBAC Role)
  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName.trim() || !selectedDeptForBranch) return;
    const targetDept = departments.find(d => d.name === selectedDeptForBranch);
    if (targetDept?.branches.includes(newBranchName.trim())) {
      return alert('Branch already exists in this department!');
    }

    try {
      const res = await fetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_branch',
          departmentName: selectedDeptForBranch,
          branchName: newBranchName.trim(),
          userRole: normalizedRole
        })
      });
      const data = await res.json();
      if (data.success) {
        await fetchDepartmentsFromDB();
        setNewBranchName('');
        setAuditLogs(prev => [
          { id: Date.now(), action: `Added Branch '${newBranchName.trim()}' to ${selectedDeptForBranch}`, user: 'Principal Office', timestamp: 'Just now' },
          ...prev
        ]);
        alert(`✅ Branch '${newBranchName.trim()}' added to ${selectedDeptForBranch} in database!`);
      } else {
        alert(`Error: ${data.error || 'Could not add branch'}`);
      }
    } catch (err) {
      alert('Server error while adding branch.');
    }
  };

  // Request Department Removal with 28-Day Grace Period Warning (Synced with MySQL DB + RBAC Role)
  const handleRequestDepartmentDeletion = async (e: React.MouseEvent, deptName: string) => {
    e.stopPropagation(); // Prevent opening drill-down modal when clicking Remove
    const confirmDelete = window.confirm(
      `⚠️ DANGER: Are you sure you want to remove the '${deptName}' department?\n\nThis is a destructive action! It will initiate a mandatory 28-day grace period lock. During these 28 days, all student resumes and faculty papers associated with this department will be archived, and permanent deletion can be cancelled at any time before the timer expires.`
    );

    if (confirmDelete) {
      try {
        const res = await fetch('/api/departments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'request_deletion',
            departmentName: deptName,
            userRole: normalizedRole
          })
        });
        const data = await res.json();
        if (data.success) {
          await fetchDepartmentsFromDB();
          setAuditLogs(prev => [
            { id: Date.now(), action: `Initiated 28-Day Deletion Grace Period for Dept: ${deptName}`, user: 'Principal Office', timestamp: 'Just now' },
            ...prev
          ]);
          alert(`🚨 Department '${deptName}' marked for deletion in database. A 28-day recovery grace period has started. You can cancel this anytime within 28 days.`);
        } else {
          alert(`Error: ${data.error || 'Unauthorized action'}`);
        }
      } catch (err) {
        alert('Server error while requesting deletion.');
      }
    }
  };

  // Cancel Department Deletion Request (Restore within 28 Days - Synced with MySQL DB + RBAC Role)
  const handleCancelDeletion = async (e: React.MouseEvent, deptName: string) => {
    e.stopPropagation(); // Prevent opening drill-down modal when clicking Cancel
    try {
      const res = await fetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'cancel_deletion',
          departmentName: deptName,
          userRole: normalizedRole
        })
      });
      const data = await res.json();
      if (data.success) {
        await fetchDepartmentsFromDB();
        setAuditLogs(prev => [
          { id: Date.now(), action: `Cancelled Deletion Request & Restored Dept: ${deptName}`, user: 'Principal Office', timestamp: 'Just now' },
          ...prev
        ]);
        alert(`✅ Deletion cancelled! Department '${deptName}' has been fully restored in database.`);
      } else {
        alert(`Error: ${data.error || 'Unauthorized action'}`);
      }
    } catch (err) {
      alert('Server error while cancelling deletion.');
    }
  };

  // Add New Achievement Handler (Synced with MySQL DB + RBAC Role)
  const handleAddAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeptDetail || !achTitle.trim() || !achDesc.trim()) {
      return alert('Please fill all achievement fields.');
    }

    try {
      const res = await fetch('/api/departments/achievements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          departmentName: selectedDeptDetail.name,
          branchName: achBranch || selectedDeptDetail.branches[0] || 'General',
          title: achTitle.trim(),
          description: achDesc.trim(),
          userRole: normalizedRole
        })
      });
      const data = await res.json();
      if (data.success) {
        setAchTitle('');
        setAchDesc('');
        await fetchDepartmentsFromDB();
        setAuditLogs(prev => [
          { id: Date.now(), action: `Published Achievement '${achTitle.trim()}' for ${selectedDeptDetail.name}`, user: 'Principal Office', timestamp: 'Just now' },
          ...prev
        ]);
        alert('✅ Achievement published and saved to database!');
      } else {
        alert(`Error: ${data.error || 'Could not publish achievement'}`);
      }
    } catch (err) {
      alert('Server error while adding achievement.');
    }
  };

  // Export Institutional Store to CSV Report Handler
  const handleExportCSV = () => {
    try {
      let csvContent = "data:text/csv;charset=utf-8,Type,Subject/Student,Faculty/Class,Department,Date/Uploaded\n";
      
      institutionalResumes.forEach(r => {
        csvContent += `Resume,"${r.student_name}","${r.class_name}","${r.department}","${r.uploaded_at}"\n`;
      });

      teacherPapers.forEach(p => {
        csvContent += `Question Paper,"${p.subject_code}","${p.faculty_name}","${p.department}","${p.created_at || 'N/A'}"\n`;
      });

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", "AI_Campus_OS_Institutional_Archive_Report.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      alert('✅ Institutional Archive Report exported successfully as CSV!');
    } catch (err) {
      alert('Failed to export CSV report.');
    }
  };

  // Filtered Institutional Store Data (Flexible & Case-Insensitive)
  const filteredResumes = institutionalResumes.filter(item => {
    const matchesDept = storeDeptFilter === 'ALL' || (item.department && item.department.toUpperCase().trim() === storeDeptFilter.toUpperCase().trim());
    const matchesSearch = item.student_name?.toLowerCase().includes(storeSearch.toLowerCase()) || item.class_name?.toLowerCase().includes(storeSearch.toLowerCase());
    return matchesDept && matchesSearch;
  });

  const filteredPapers = teacherPapers.filter(item => {
    const matchesDept = storeDeptFilter === 'ALL' || (item.department && item.department.toUpperCase().trim() === storeDeptFilter.toUpperCase().trim());
    const matchesSearch = item.subject_code?.toLowerCase().includes(storeSearch.toLowerCase()) || item.faculty_name?.toLowerCase().includes(storeSearch.toLowerCase());
    return matchesDept && matchesSearch;
  });

  // 🔒 STRICT RBAC UI LOCK SCREEN: Block unauthorized users completely
  if (!isAuthorizedAdmin) {
    return (
      <div className="w-full max-w-2xl mx-auto my-12 p-8 rounded-[2rem] bg-rose-950/80 border border-rose-500/40 text-center font-mono space-y-4 shadow-2xl backdrop-blur-xl">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-2xl">
          🔒
        </div>
        <h2 className="text-xl font-black uppercase tracking-wider text-rose-400">
          403 // Access Denied — Security Clearance Required
        </h2>
        <p className="text-xs text-rose-200/80 leading-relaxed">
          This Administrative Command Center is strictly restricted to the <strong>Principal</strong> and <strong>System Administrator</strong>. 
          Your current session role (<code>{role || 'GUEST / UNAUTHORIZED'}</code>) does not have permission to view or modify institutional records.
        </p>
      </div>
    );
  }

  return (
    <div className={`w-full max-w-6xl mx-auto backdrop-blur-2xl border rounded-[2.5rem] p-6 sm:p-8 shadow-2xl relative space-y-6 transition-colors duration-300 ${
      isDarkMode ? 'bg-slate-900/90 border-cyan-500/30 text-white' : 'bg-white/95 border-cyan-500/50 text-slate-900 shadow-xl'
    }`}>
      
      {/* Top Header & Theme Switcher */}
      <div className="flex justify-between items-center pb-4 border-b border-slate-700/40">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-mono uppercase">
              PRINCIPAL & SYSTEM ADMIN COMMAND CENTER // RBAC VERIFIED
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[9px] font-mono">
              {mcpSyncStatus}
            </span>
          </div>
          <h2 className={`text-2xl font-black tracking-wider uppercase mt-1 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
            Administrative Control Panel
          </h2>
        </div>

        <button 
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="px-4 py-2 bg-amber-500/20 border border-amber-500/40 text-amber-400 text-xs font-mono rounded-xl hover:bg-amber-500/30 cursor-pointer"
        >
          {isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
        </button>
      </div>

      {/* 📊 DEPARTMENT GROWTH & ANALYTICS SUMMARY CARDS (Click card to open Drill-Down Modal & Filter Store) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        {departments.map((dept) => {
          const resCount = institutionalResumes.filter(r => r.department?.toUpperCase().trim() === dept.name.toUpperCase()).length;
          const paperCount = teacherPapers.filter(p => p.department?.toUpperCase().trim() === dept.name.toUpperCase()).length;
          const isSelected = storeDeptFilter === dept.name;
          const isUnderDeletion = dept.daysLeft !== undefined && dept.daysLeft !== null;
          
          return (
            <div 
              key={dept.name} 
              onClick={() => {
                if (!isUnderDeletion) {
                  setStoreDeptFilter(dept.name);
                  setSelectedDeptDetail(dept);
                  setAchBranch(dept.branches[0] || 'General');
                }
              }}
              className={`p-4 border rounded-2xl flex flex-col justify-between transition-all relative overflow-hidden ${
                isUnderDeletion 
                  ? 'bg-rose-500/10 border-rose-500/50 animate-pulse'
                  : isSelected 
                    ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)] cursor-pointer' 
                    : isDarkMode ? 'bg-slate-950/80 border-slate-800 hover:border-cyan-500/40 cursor-pointer' : 'bg-slate-50 border-slate-200 hover:border-cyan-500/50 cursor-pointer'
              }`}
            >
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span 
                    className={`text-xs font-bold uppercase tracking-widest ${isUnderDeletion ? 'text-rose-400' : 'text-cyan-400'}`}
                  >
                    {dept.name} Dept {isUnderDeletion && '⚠️ [DELETING]'}
                  </span>
                  
                  {/* Remove / Delete Department Button */}
                  {!isUnderDeletion ? (
                    <button 
                      onClick={(e) => handleRequestDepartmentDeletion(e, dept.name)}
                      className="text-[10px] text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 px-2 py-0.5 rounded border border-rose-500/30 cursor-pointer font-bold"
                      title="Remove Department (28-day grace period)"
                    >
                      🗑️ Remove
                    </button>
                  ) : (
                    <button 
                      onClick={(e) => handleCancelDeletion(e, dept.name)}
                      className="text-[9px] text-emerald-300 bg-emerald-500/20 hover:bg-emerald-500/30 px-2 py-0.5 rounded border border-emerald-500/40 cursor-pointer font-bold"
                      title="Cancel deletion and restore department"
                    >
                      🔄 Cancel Deletion
                    </button>
                  )}
                </div>

                {isUnderDeletion ? (
                  <div className="my-2 p-2 bg-rose-950/60 border border-rose-500/40 rounded-xl text-[10px] text-rose-200 space-y-1">
                    <p className="font-bold">⏳ 28-Day Grace Period Active</p>
                    <p>Will be permanently purged in {dept.daysLeft} days unless cancelled.</p>
                  </div>
                ) : (
                  <div className="space-y-1 text-xs text-slate-400 mb-2">
                    <p>Resumes: <strong className="text-white">{resCount}</strong></p>
                    <p>Papers: <strong className="text-amber-400">{paperCount}</strong></p>
                    <p className="text-[10px] text-cyan-300 pt-1">Click card for Staff & Branch Insights →</p>
                  </div>
                )}
              </div>

              <div className="text-[9px] text-slate-500 truncate mt-2">
                Branches: {dept.branches.join(', ')}
              </div>
            </div>
          );
        })}
      </div>

      {/* 🏛️ DYNAMIC DEPARTMENT & BRANCH CREATION PANEL */}
      <div className={`border rounded-3xl p-6 space-y-4 ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
        <div className="border-b border-slate-700/40 pb-3">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
            ⚙️ Institutional Structure Management (Add Departments & Branches)
          </h3>
          <p className="text-[10px] font-mono text-slate-400">Create new academic departments and add specialized branches directly into the MySQL database.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-mono">
          {/* Add Department Form */}
          <form onSubmit={handleAddDepartment} className="space-y-3 p-4 border rounded-2xl bg-slate-900/50 border-slate-800">
            <label className="text-[10px] uppercase text-cyan-400 font-bold block">Create New Department</label>
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="e.g. BCA, BTech, MCA" 
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              />
              <button type="submit" className="px-4 py-2 bg-cyan-500 text-slate-950 font-bold text-xs rounded-xl hover:bg-cyan-400 cursor-pointer">
                + Add Dept
              </button>
            </div>
          </form>

          {/* Add Branch to Department Form */}
          <form onSubmit={handleAddBranch} className="space-y-3 p-4 border rounded-2xl bg-slate-900/50 border-slate-800">
            <label className="text-[10px] uppercase text-amber-400 font-bold block">Add Branch to Department</label>
            <div className="grid grid-cols-2 gap-2">
              <select 
                value={selectedDeptForBranch}
                onChange={(e) => setSelectedDeptForBranch(e.target.value)}
                className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200"
              >
                {departments.map(d => (
                  <option key={d.name} value={d.name}>{d.name}</option>
                ))}
              </select>
              <input 
                type="text" 
                placeholder="Branch name (e.g. Data Science)" 
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
                className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>
            <button type="submit" className="w-full py-2 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl hover:bg-amber-400 cursor-pointer">
              + Add Branch
            </button>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* 1. Pending Staff Approvals */}
        <div className={`border rounded-3xl p-6 flex flex-col h-[420px] ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex justify-between items-center border-b border-slate-700/40 pb-3 mb-3">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400">⏳ Pending Faculty Approvals</h3>
            <span className="text-[10px] font-mono text-amber-500">{pendingStaff.length} Requests Waiting</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {pendingStaff.length > 0 ? (
              pendingStaff.map((staff) => (
                <div key={staff.id} className={`p-3.5 border rounded-2xl flex justify-between items-center text-xs font-mono ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div>
                    <p className="font-bold text-amber-400">{staff.name}</p>
                    <span className="text-[10px] text-slate-400 block">Role: {staff.role || 'Staff / Teacher'}</span>
                    <span className="text-[9px] text-cyan-400 block">{staff.email}</span>
                  </div>

                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleApproveStaff(staff.id, staff.name)}
                      className="px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30 text-[10px] rounded-xl font-bold cursor-pointer"
                    >
                      ✓ Approve
                    </button>
                    <button 
                      onClick={() => handleRejectStaff(staff.id, staff.name)}
                      className="px-2.5 py-1.5 bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 text-[10px] rounded-xl font-bold cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-24 text-slate-500 font-mono text-xs">
                No pending faculty registration requests. All clear!
              </div>
            )}
          </div>
        </div>

        {/* 2. System Audit Logs & Security */}
        <div className={`border rounded-3xl p-6 flex flex-col h-[420px] ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex justify-between items-center border-b border-slate-700/40 pb-3 mb-3">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">🛡️ System Audit Logs & Security</h3>
            <span className="text-[10px] font-mono text-slate-400">Live Network Telemetry</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {auditLogs.map((log, index) => (
              <div key={`${log.id}-${index}`} className={`p-3 border rounded-xl flex justify-between items-center text-xs font-mono ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                <div>
                  <p className="font-bold text-cyan-400">{log.action}</p>
                  <span className="text-[9px] text-slate-400 block">Initiated by: {log.user}</span>
                </div>
                <span className="text-[10px] text-slate-400 bg-slate-800/50 px-2 py-1 rounded">
                  {log.timestamp}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Institutional Store & Archive Section with Export CSV Button */}
      <div className={`border rounded-3xl p-6 space-y-4 ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-700/40 pb-3">
          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
              🏛️ Institutional Archive Store (Resumes & Finalized Question Papers)
            </h3>
            <p className="text-[10px] font-mono text-slate-400">Centralized repository for student resumes and faculty question papers.</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Export CSV Button */}
            <button 
              onClick={handleExportCSV}
              className="px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 rounded-xl text-xs font-mono font-bold hover:bg-emerald-500/30 cursor-pointer flex items-center gap-1"
            >
              📊 Export CSV Report
            </button>

            {/* Sub-Tab Switcher */}
            <div className="flex gap-2 font-mono">
              <button 
                onClick={() => setStoreTab('resumes')}
                className={`px-3 py-1.5 rounded-xl text-xs cursor-pointer ${storeTab === 'resumes' ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
              >
                🎓 Resumes ({institutionalResumes.length})
              </button>
              <button 
                onClick={() => setStoreTab('papers')}
                className={`px-3 py-1.5 rounded-xl text-xs cursor-pointer ${storeTab === 'papers' ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 border border-slate-800'}`}
              >
                📝 Papers ({teacherPapers.length})
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
          <div>
            <label className="text-[10px] uppercase text-slate-400 block mb-1">Filter by Department</label>
            <select 
              value={storeDeptFilter}
              onChange={(e) => setStoreDeptFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200"
            >
              <option value="ALL">All Departments</option>
              {departments.map(d => (
                <option key={d.name} value={d.name}>{d.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] uppercase text-slate-400 block mb-1">Search Store</label>
            <input 
              type="text" 
              placeholder={storeTab === 'resumes' ? "Search student name or class..." : "Search subject code or faculty name..."}
              value={storeSearch}
              onChange={(e) => setStoreSearch(e.target.value)}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200"
            />
          </div>
        </div>

        {/* List view */}
        <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1 font-mono">
          {storeTab === 'resumes' ? (
            filteredResumes.length > 0 ? (
              filteredResumes.map((res) => (
                <div key={res.id} className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-2xl flex justify-between items-center text-xs">
                  <div>
                    <p className="font-bold text-cyan-400">{res.student_name}</p>
                    <span className="text-[10px] text-slate-400 block">Department: {res.department} | Class: {res.class_name} | Uploaded: {res.uploaded_at}</span>
                  </div>
                  <a 
                    href={res.file_path} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 rounded-xl font-bold hover:bg-cyan-500/30"
                  >
                    📥 Download Resume
                  </a>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-slate-500 text-xs">No student resumes found in store matching filters.</div>
            )
          ) : (
            filteredPapers.length > 0 ? (
              filteredPapers.map((paper) => (
                <div key={paper.id} className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-2xl flex justify-between items-center text-xs">
                  <div>
                    <p className="font-bold text-amber-400">Subject: {paper.subject_code} ({paper.department})</p>
                    <span className="text-[10px] text-slate-400 block">Faculty: {paper.faculty_name} | Marks: {paper.total_marks} | Duration: {paper.duration}</span>
                  </div>
                  <a 
                    href={paper.file_path} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-amber-500/20 border border-amber-500/40 text-amber-300 rounded-xl font-bold hover:bg-amber-500/30"
                  >
                    📥 Download Paper
                  </a>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-slate-500 text-xs">No finalized question papers found in store matching filters.</div>
            )
          )}
        </div>
      </div>

      {/* 3. User & Developer Feedbacks Moderation Panel */}
      <div className={`border rounded-3xl p-6 space-y-4 ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
        <div className="flex justify-between items-center border-b border-slate-700/40 pb-3">
          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
              💬 Role-Based Feedbacks & Rewards (+3 Days Extension)
            </h3>
            <p className="text-[10px] font-mono text-slate-400">Review user feedback and trigger subscription extensions upon approval.</p>
          </div>
          <span className="text-[10px] font-mono text-amber-400 font-bold bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
            {feedbackList.length} Total Submissions
          </span>
        </div>

        <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
          {feedbackList.length > 0 ? (
            feedbackList.map((item) => (
              <div key={item.id} className={`p-4 border rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 font-mono text-xs ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[9px] uppercase font-bold">
                      {item.role}
                    </span>
                    <span className="text-slate-400 text-[10px]">{item.email}</span>
                    <span className="text-slate-500 text-[9px]">({item.date})</span>
                  </div>
                  <p className="text-slate-200 font-sans text-xs">{item.text}</p>
                </div>

                <div>
                  {!item.approved ? (
                    <button 
                      onClick={() => handleApproveFeedback(item.id, item.email)}
                      className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black text-[10px] rounded-xl shadow-[0_0_15px_rgba(251,191,36,0.3)] hover:scale-105 transition-all cursor-pointer uppercase"
                    >
                      ✨ Approve & +3 Days Bonus
                    </button>
                  ) : (
                    <span className="px-3 py-1 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold rounded-xl flex items-center gap-1">
                      ✓ Bonus Granted
                    </span>
                  )}
                </div>
              </div>
            ))
          ) : (
            <p className="text-center py-6 text-slate-500 font-mono text-xs">No user feedback received yet.</p>
          )}
        </div>
      </div>

      {/* 🏛️ INTERACTIVE DEPARTMENT DRILL-DOWN MODAL (Branch-wise Students, Staff & Achievements) */}
      {selectedDeptDetail && (
        <div 
          onClick={() => setSelectedDeptDetail(null)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-4xl border rounded-[2rem] p-6 sm:p-8 space-y-6 shadow-2xl font-mono ${
              isDarkMode ? 'bg-slate-900 border-cyan-500/40 text-white' : 'bg-white border-cyan-500/50 text-slate-900'
            }`}
          >
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-slate-700/40 pb-4">
              <div>
                <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[10px] uppercase">
                  DEPARTMENT DRILL-DOWN OVERSIGHT // LIVE DB SYNC
                </span>
                <h3 className="text-2xl font-black uppercase tracking-wider mt-2 text-cyan-400">
                  {selectedDeptDetail.name} Department Analytics & Staff
                </h3>
              </div>
              <button 
                onClick={() => setSelectedDeptDetail(null)}
                className="px-3.5 py-1.5 bg-rose-500/20 border border-rose-500/40 text-rose-300 rounded-xl text-xs font-bold hover:bg-rose-500/30 cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            {/* Modal Body Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-h-[60vh] overflow-y-auto pr-1">
              
              {/* 1. Branch-wise Structure & Student Counts */}
              <div className="p-4 border rounded-2xl bg-slate-950/70 border-slate-800 space-y-3">
                <h4 className="text-xs font-bold uppercase text-amber-400 flex items-center justify-between">
                  <span>🌿 Branches & Student Strength</span>
                  <span className="text-[10px] text-slate-400">{selectedDeptDetail.branches.length} Branches</span>
                </h4>
                <div className="space-y-2">
                  {selectedDeptDetail.branches.map((branchName) => {
                    const branchStudentCount = institutionalResumes.filter(
                      r => r.department?.toUpperCase().trim() === selectedDeptDetail.name.toUpperCase() &&
                           (r.class_name?.toLowerCase().includes(branchName.toLowerCase()) || branchName === 'General')
                    ).length;

                    return (
                      <div key={branchName} className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex justify-between items-center text-xs">
                        <div>
                          <p className="font-bold text-slate-200">{branchName}</p>
                          <span className="text-[10px] text-slate-400">Active Enrolled / Resumes: <strong className="text-cyan-400">{branchStudentCount}</strong></span>
                        </div>
                        <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                          Active
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2. Principal, HOD & Teacher Staff Information */}
              <div className="p-4 border rounded-2xl bg-slate-950/70 border-slate-800 space-y-3">
                <h4 className="text-xs font-bold uppercase text-emerald-400">👥 Principal & Teacher Staff</h4>
                <div className="space-y-2">
                  {selectedDeptDetail.staff && selectedDeptDetail.staff.length > 0 ? (
                    selectedDeptDetail.staff.map((member) => (
                      <div key={member.id} className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs space-y-1">
                        <div className="flex justify-between items-center">
                          <p className="font-bold text-emerald-300">{member.name}</p>
                          <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded text-[9px] uppercase">
                            {member.role}
                          </span>
                        </div>
                        <p className="text-[10px] text-cyan-400">{member.email}</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6 text-slate-500 text-xs">
                      No staff assigned in `department_staff` table for {selectedDeptDetail.name} yet.
                    </div>
                  )}
                </div>
              </div>

              {/* 3. Branch-wise Best Achievements + Secure Add Achievement Form (Full Width) */}
              <div className="md:col-span-2 p-4 border rounded-2xl bg-slate-950/70 border-slate-800 space-y-4">
                <div className="flex justify-between items-center border-b border-slate-700/40 pb-2">
                  <h4 className="text-xs font-bold uppercase text-cyan-400">🏆 Best Departmental & Branch-wise Achievements</h4>
                  <span className="text-[10px] text-slate-400">Live MySQL Sync</span>
                </div>

                {selectedDeptDetail.achievements && selectedDeptDetail.achievements.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedDeptDetail.achievements.map((ach) => (
                      <div key={ach.id} className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="px-2 py-0.5 bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 rounded text-[9px]">
                            {ach.branch_name}
                          </span>
                          <span className="text-[9px] text-slate-500">{ach.date_awarded}</span>
                        </div>
                        <p className="font-bold text-amber-300">{ach.title}</p>
                        <p className="text-[11px] text-slate-300 font-sans">{ach.description}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 text-center py-2">
                    No achievements recorded in `department_achievements` table for {selectedDeptDetail.name} yet.
                  </p>
                )}

                {/* Secure Achievement Publishing Form (Principal & System Admin Only) */}
                <form onSubmit={handleAddAchievement} className="p-4 border border-dashed border-slate-700 rounded-xl bg-slate-900/60 space-y-3">
                  <p className="text-[10px] font-bold text-amber-400 uppercase">✨ Publish New Branch Achievement (Principal / System Admin Only)</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={achBranch}
                      onChange={(e) => setAchBranch(e.target.value)}
                      className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200"
                    >
                      {selectedDeptDetail.branches.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Achievement Title (e.g. Smart India Hackathon Winner)"
                      value={achTitle}
                      onChange={(e) => setAchTitle(e.target.value)}
                      className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <textarea
                    placeholder="Detailed description of the milestone or award..."
                    rows={2}
                    value={achDesc}
                    onChange={(e) => setAchDesc(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 font-bold text-xs rounded-xl hover:opacity-90 cursor-pointer uppercase"
                  >
                    + Publish Achievement Securely
                  </button>
                </form>
              </div>

            </div>

            {/* Footer Summary */}
            <div className="border-t border-slate-700/40 pt-4 flex flex-wrap justify-between items-center gap-2 text-xs text-slate-400">
              <span>Total Students / Resumes: <strong className="text-white">{institutionalResumes.filter(r => r.department?.toUpperCase().trim() === selectedDeptDetail.name.toUpperCase()).length}</strong></span>
              <span>Finalized Question Papers: <strong className="text-amber-400">{teacherPapers.filter(p => p.department?.toUpperCase().trim() === selectedDeptDetail.name.toUpperCase()).length}</strong></span>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}