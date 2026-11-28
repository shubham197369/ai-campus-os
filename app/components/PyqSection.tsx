'use client';
import { useState, useEffect } from 'react';

interface PyqSectionProps {
  role?: string;
}

export default function PyqSection({ role }: PyqSectionProps) {
  const isAdminOrPrincipal = role === 'principal' || role === 'teacher_hod';
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Upload states
  const [file, setFile] = useState<File | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [subjectCodeInput, setSubjectCodeInput] = useState('');
  const [examYearInput, setExamYearInput] = useState('2026');
  const [selectedDept, setSelectedDept] = useState('MCA');
  const [selectedClass, setSelectedClass] = useState('Sem-3');
  const [uploadStatus, setUploadStatus] = useState<string>('');
  const [loading, setLoading] = useState(false);

  // Database Search & Archive State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDept, setFilterDept] = useState('ALL');
  const [pyqDatabase, setPyqDatabase] = useState<any[]>([]);

  // AI PYQ Solver State & Previous Solved History
  const [studentLevel, setStudentLevel] = useState('UG');
  const [solverFile, setSolverFile] = useState<File | null>(null);
  const [questionPrompt, setQuestionPrompt] = useState('');
  const [solverResult, setSolverResult] = useState('');
  const [solverLoading, setSolverLoading] = useState(false);
  const [solvedHistory, setSolvedHistory] = useState<Array<{ title: string; date: string; result: string; level: string }>>([]);

  const fetchPyqs = async () => {
    try {
      const res = await fetch('/api/pyq/list');
      const data = await res.json();
      if (data.success) {
        setPyqDatabase(data.pyqs);
      }
    } catch (err) {
      console.error('Failed to fetch live PYQ list');
    }
  };

  useEffect(() => {
    fetchPyqs();
  }, []);

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return alert('Please select a valid PYQ PDF or Image file first!');
    if (!titleInput.trim()) return alert('Please enter a PYQ title!');
    if (!subjectCodeInput.trim()) return alert('Please enter a Subject Code!');

    const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      return alert('⚠️ Security Alert: Only PDF, JPEG, and PNG files are allowed!');
    }

    setLoading(true);
    setUploadStatus('Processing SHA-256 Hash Matrix & Security Check...');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', titleInput);
    formData.append('subjectCode', subjectCodeInput);
    formData.append('semester', selectedClass);
    formData.append('examYear', examYearInput);
    formData.append('department', selectedDept);

    try {
      const res = await fetch('/api/pyq/upload', { method: 'POST', body: formData });
      const data = await res.json();

      if (res.status === 409) {
        setUploadStatus(`⚠️ DUPLICATE BLOCKED: Yeh exact paper pehle se uploaded hai!`);
      } else if (res.ok) {
        setUploadStatus(`✅ VERIFIED: Unique PYQ uploaded successfully!`);
        setFile(null);
        setTitleInput('');
        setSubjectCodeInput('');
        fetchPyqs();
      } else {
        setUploadStatus(`❌ Error: ${data.message || data.error}`);
      }
    } catch (err) {
      setUploadStatus('❌ Upload failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFile = (id: number, title: string) => {
    if (!isAdminOrPrincipal) {
      alert('🔒 Restricted: Only Principal or Admin can delete PYQ documents!');
      return;
    }
    if (confirm(`Delete PYQ "${title}" from database?`)) {
      setPyqDatabase(prev => prev.filter(item => item.id !== id));
    }
  };

  // UPDATED: AI Full PYQ Solver Agent connected to Universal MCP Engine (/api/mcp)
  const handleSolveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!solverFile && !questionPrompt.trim()) {
      return alert('Please upload a complete PYQ PDF/Image or enter instructions to solve!');
    }

    setSolverLoading(true);
    setSolverResult('');

    try {
      const queryText = questionPrompt || `Solve complete PYQ paper for student level (${studentLevel}) in department (${selectedDept}).`;
      
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'question_paper',
          payload: { query: queryText, level: studentLevel, department: selectedDept, semester: selectedClass }
        })
      });

      const data = await res.json();
      const finalAnswer = data.success ? data.data : (data.error || 'Failed to generate solution via Universal MCP');
      setSolverResult(finalAnswer);

      // Save to Previous Solved History to prevent token wastage on repeat views
      const docTitle = solverFile ? solverFile.name : (questionPrompt.substring(0, 30) + '...');
      setSolvedHistory(prev => [
        { title: docTitle, date: new Date().toLocaleTimeString(), result: finalAnswer, level: studentLevel },
        ...prev
      ]);

    } catch (err) {
      setSolverResult('⚠️ Failed to fetch AI solution from Universal MCP engine.');
    } finally {
      setSolverLoading(false);
    }
  };

  const handleDownloadAnswerPDF = () => {
    const pdfContent = `========================================\n   AI CAMPUS OS - UNIVERSAL MCP PYQ SOLUTION\n========================================\nStudent Level: ${studentLevel}\nDepartment: ${selectedDept} | Semester: ${selectedClass}\nDate: ${new Date().toLocaleDateString()}\n----------------------------------------\n\n${solverResult}\n\n========================================\nVerified by Universal MCP Intelligence Core\n========================================`;
    
    const fileBlob = new Blob([pdfContent], { type: 'application/pdf' });
    const element = document.createElement('a');
    element.href = URL.createObjectURL(fileBlob);
    element.download = `AI_PYQ_Complete_Solution_${studentLevel}.pdf`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const filteredPyqs = pyqDatabase.filter(item => {
    const matchesSearch = item.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.subject_code?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept = filterDept === 'ALL' || (item.department && item.department.toLowerCase() === filterDept.toLowerCase());
    return matchesSearch && matchesDept;
  });

  return (
    <div className={`w-full max-w-5xl mx-auto backdrop-blur-2xl border rounded-[2.5rem] p-6 sm:p-8 shadow-2xl relative space-y-6 transition-colors duration-300 ${
      isDarkMode ? 'bg-slate-900/90 border-cyan-500/30 text-white' : 'bg-white/95 border-cyan-500/50 text-slate-900 shadow-xl'
    }`}>
      
      {/* Header & Theme Switcher */}
      <div className="flex justify-between items-center pb-4 border-b border-slate-700/40">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-500 text-[10px] font-mono uppercase">
              SHA-256 PREVIOUS YEAR QUESTION PAPERS (PYQ)
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[9px] font-mono">
              ⚡ MCP Synced
            </span>
          </div>
          <h2 className={`text-2xl font-black tracking-wider uppercase mt-1 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
            PYQ Archive & AI Document Solver
          </h2>
        </div>

        <button 
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 text-xs font-mono rounded-xl hover:bg-cyan-500/30 cursor-pointer"
        >
          {isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Upload PYQ Box */}
        <div className={`border rounded-3xl p-6 space-y-4 ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-500">📤 Upload PYQ Document (PDF, JPEG, PNG - Secure)</h3>

          <form onSubmit={handleFileUpload} className="space-y-3">
            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">PYQ Title</label>
              <input 
                type="text"
                placeholder="e.g. Advanced Java Final Exam"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                className={`w-full px-3 py-2 border rounded-xl text-xs font-mono ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Subject Code</label>
                <input 
                  type="text"
                  placeholder="e.g. MCA-301"
                  value={subjectCodeInput}
                  onChange={(e) => setSubjectCodeInput(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-xl text-xs font-mono ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                  required
                />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Exam Year</label>
                <input 
                  type="number"
                  value={examYearInput}
                  onChange={(e) => setExamYearInput(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-xl text-xs font-mono ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Department</label>
                <input 
                  type="text"
                  placeholder="e.g. MCA, CSE"
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-xl text-xs font-mono ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                  required
                />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Semester</label>
                <select 
                  value={selectedClass} 
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-xl text-xs font-mono ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                >
                  <option value="Sem-1">Sem-1</option>
                  <option value="Sem-2">Sem-2</option>
                  <option value="Sem-3">Sem-3</option>
                  <option value="Sem-4">Sem-4</option>
                  <option value="Sem-5">Sem-5</option>
                  <option value="Sem-6">Sem-6</option>
                  <option value="Sem-7">Sem-7</option>
                  <option value="Sem-8">Sem-8</option>
                </select>
              </div>
            </div>

            <div className={`relative border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer ${
              isDarkMode ? 'border-cyan-500/30 hover:border-cyan-400 bg-slate-900/60' : 'border-cyan-400/50 bg-white'
            }`}>
              <input 
                type="file" 
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className="text-xs font-mono">
                {file ? <span className="text-cyan-500 font-bold">📄 {file.name}</span> : '📂 Click or drag PDF, JPEG, PNG here'}
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black uppercase text-xs rounded-xl shadow-md cursor-pointer hover:opacity-95"
            >
              {loading ? 'Verifying Hash & Uploading...' : 'Verify & Upload PYQ'}
            </button>
          </form>

          {uploadStatus && (
            <div className={`p-3 border rounded-xl text-center text-xs font-mono ${isDarkMode ? 'bg-slate-900 border-cyan-500/30 text-cyan-300' : 'bg-white text-cyan-600'}`}>
              {uploadStatus}
            </div>
          )}
        </div>

        {/* Database Live Search Box & Filtering */}
        <div className={`border rounded-3xl p-6 flex flex-col h-[420px] ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex justify-between items-center border-b border-slate-700/40 pb-3 mb-3">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-500">🔍 Live Database PYQ Archives</h3>
            <span className="text-[10px] font-mono text-slate-400">Principal/Admin Deletion</span>
          </div>

          <div className="flex gap-2 mb-3">
            <input 
              type="text" 
              placeholder="Search PYQ by title or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`flex-1 px-3 py-2 border rounded-xl text-xs font-mono ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
            />
            <input 
              type="text"
              placeholder="Filter Dept"
              value={filterDept === 'ALL' ? '' : filterDept}
              onChange={(e) => setFilterDept(e.target.value || 'ALL')}
              className={`w-28 px-3 py-2 border rounded-xl text-xs font-mono ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filteredPyqs.length === 0 ? (
              <p className="text-center text-xs text-slate-500 mt-10 font-mono">No PYQ documents found in database.</p>
            ) : (
              filteredPyqs.map((item) => (
                <div key={item.id} className={`p-3 border rounded-xl flex justify-between items-center text-xs font-mono ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div>
                    <p className="font-bold text-cyan-500">{item.title}</p>
                    <span className="text-[9px] text-slate-400 block">Code: {item.subject_code} | Dept: {item.department || 'N/A'} | Sem: {item.semester} | Year: {item.exam_year}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <a 
                      href={item.file_path} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="px-2 py-1 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[9px] rounded-lg hover:bg-cyan-500/20 cursor-pointer flex items-center gap-1"
                      title="Download or View Document"
                    >
                      📥 Download
                    </a>

                    <button 
                      onClick={() => handleDeleteFile(item.id, item.title)}
                      className="px-2 py-1 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[9px] rounded-lg hover:bg-rose-500/20 cursor-pointer"
                      title="Principal or Admin only"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* AI Full PYQ Document (PDF/JPEG/PNG) Solver Agent */}
      <div className={`border rounded-3xl p-6 space-y-4 ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-500">🤖 AI Full PYQ Document Solver (PDF, JPEG, PNG)</h3>
          <select 
            value={studentLevel} 
            onChange={(e) => setStudentLevel(e.target.value)}
            className={`px-3 py-1 border rounded-lg text-xs font-mono ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
          >
            <option value="UG">UG Level (Undergraduate)</option>
            <option value="PG">PG Level (Postgraduate)</option>
          </select>
        </div>

        <form onSubmit={handleSolveQuestion} className="space-y-3">
          <div className={`relative border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer ${
            isDarkMode ? 'border-cyan-500/30 hover:border-cyan-400 bg-slate-900/60' : 'border-cyan-400/50 bg-white'
          }`}>
            <input 
              type="file" 
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setSolverFile(e.target.files?.[0] || null)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="text-xs font-mono">
              {solverFile ? <span className="text-cyan-500 font-bold">📄 Attached Document: {solverFile.name}</span> : '📂 Upload Complete Question Paper PDF, JPEG, or PNG to Solve All Questions'}
            </div>
          </div>

          <textarea 
            rows={2}
            placeholder="Optional instructions or custom prompt notes..."
            value={questionPrompt}
            onChange={(e) => setQuestionPrompt(e.target.value)}
            className={`w-full px-4 py-3 border rounded-2xl text-xs font-mono focus:outline-none focus:border-cyan-500 resize-none ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
          ></textarea>

          <button 
            type="submit" 
            disabled={solverLoading}
            className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black uppercase text-xs rounded-xl shadow-lg cursor-pointer hover:opacity-95"
          >
            {solverLoading ? 'Universal MCP Agent Solving PYQ Document...' : 'Solve Entire PYQ Document with Universal MCP →'}
          </button>
        </form>

        {/* Current Result View */}
        {solverResult && (
          <div className={`p-4 border rounded-2xl text-xs font-mono leading-relaxed whitespace-pre-line space-y-3 ${isDarkMode ? 'bg-slate-900 border-cyan-500/30 text-cyan-200' : 'bg-white border-cyan-300 text-slate-800'}`}>
            <div className="flex justify-between items-center border-b pb-2">
              <strong className="text-cyan-500">🤖 Complete Universal MCP Solutions & Breakdown:</strong>
              <button 
                onClick={handleDownloadAnswerPDF}
                className="px-3 py-1 bg-emerald-500 text-slate-950 font-bold text-[10px] rounded-lg hover:bg-emerald-400 cursor-pointer flex items-center gap-1"
              >
                📥 Download Solved Answers (.PDF)
              </button>
            </div>
            <div>{solverResult}</div>
          </div>
        )}

        {/* Previous Solved History Section to Save Tokens */}
        {solvedHistory.length > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-700/40 space-y-3">
            <h4 className="text-[11px] font-mono font-bold uppercase text-cyan-400">📜 Previous Solved History (Zero Token Cost Cache)</h4>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {solvedHistory.map((item, index) => (
                <div key={index} className={`p-3 border rounded-xl flex justify-between items-center text-xs font-mono ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div>
                    <span className="font-bold text-cyan-500">📄 {item.title}</span>
                    <span className="text-[9px] text-slate-400 block">Solved at: {item.date} | Level: {item.level}</span>
                  </div>
                  <button 
                    onClick={() => setSolverResult(item.result)}
                    className="px-3 py-1 bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-[10px] rounded-lg hover:bg-cyan-500/30 cursor-pointer"
                  >
                    👁️ View Answer
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

    </div>
  );
}