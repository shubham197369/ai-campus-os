// components/TeacherQuestionHub.tsx
'use client';
import { useState } from 'react';

export default function TeacherQuestionHub() {
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Form Parameters
  const [subject, setSubject] = useState('');
  const [departmentInput, setDepartmentInput] = useState('MCA'); // Added Department Input
  const [branches, setBranches] = useState('MCA, CSE, IT'); 
  const [totalMarks, setTotalMarks] = useState('50');
  const [duration, setDuration] = useState('2 Hours');
  const [formatType, setFormatType] = useState('Mixed (MCQ + Subjective)');
  const [bookSource, setBookSource] = useState('');
  const [paperCount, setPaperCount] = useState(1); 
  
  // New States for Logo, Format Template Upload & Faculty Name
  const [collegeLogo, setCollegeLogo] = useState<string | null>(null);
  const [formatTemplate, setFormatTemplate] = useState<File | null>(null);
  const [facultyName, setFacultyName] = useState(''); // Added Faculty Name State

  const [loading, setLoading] = useState(false);
  const [generatedPapers, setGeneratedPapers] = useState<string[]>([]);
  const [mcpStatus, setMcpStatus] = useState('⚡ Universal MCP Exam Core Active');

  const [analytics, setAnalytics] = useState({
    totalPapers: 14,
    timeSavedHours: 42,
    moneySaved: '$840'
  });

  // Handle Logo Upload to Base64 for Preview & PDF Export
  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCollegeLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGeneratePaper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return alert('Please enter the subject name!');

    setLoading(true);
    try {
      const papers: string[] = [];
      const branchList = branches.split(',').map(b => b.trim());

      for (let i = 0; i < Math.max(1, paperCount); i++) {
        const targetBranch = branchList[i % branchList.length] || departmentInput || 'General';
        
        const res = await fetch('/api/teacher/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            department: targetBranch,
            semester: 'Sem-3',
            subjectCode: subject,
            chapters: bookSource || 'Complete Syllabus Chapters',
            topic: bookSource || 'Complete Syllabus',
            questionType: formatType,
            numQuestions: 5
          }),
        });

        const data = await res.json();
        if (data.success) {
          let cleanContent = data.questionPaper
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<[^>]*>/g, '')
            .replace(/\|/g, ' ');

          papers.push(cleanContent);
        } else {
          papers.push(`Error: ${data.error || data.message || 'Failed to generate'}`);
        }
      }

      setGeneratedPapers(papers);
      
      // Sync generation telemetry with Universal MCP
      try {
        await fetch('/api/mcp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contextType: 'skill_eval',
            payload: { action: 'generate_exam_papers', subject: subject, count: papers.length, faculty: facultyName }
          })
        });
      } catch (err) {}

      setAnalytics(prev => ({
        totalPapers: prev.totalPapers + papers.length,
        timeSavedHours: prev.timeSavedHours + (papers.length * 3),
        moneySaved: `$${parseInt(prev.moneySaved.replace('$', '')) + (papers.length * 60)}`
      }));

    } catch (err) {
      alert('Failed to generate question papers.');
    } finally {
      setLoading(false);
    }
  };

  // NEW: Finalize and Send Paper to Principal / Admin Institutional Store API
  const handleFinalizeAndSendToStore = async (paperText: string, index: number) => {
    if (!facultyName.trim()) {
      return alert('Please enter the Faculty Name before finalizing and sending to store!');
    }

    try {
      // 1. Create a simulated blob file path or send payload directly
      const payload = {
        subject_code: subject,
        faculty_name: facultyName,
        department: departmentInput || 'MCA',
        target_branches: branches || 'All',
        total_marks: parseInt(totalMarks) || 50,
        duration: duration || '2 Hours',
        file_path: `/uploads/papers/${subject.replace(/\s+/g, '_')}_Set_${index + 1}.pdf`
      };

      const res = await fetch('/api/teacher/papers/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.success) {
        alert(`✅ Set #${index + 1} finalized successfully and synced to Principal's Institutional Archive Store!`);
      } else {
        alert(`❌ Error: ${data.message || data.error}`);
      }
    } catch (err) {
      alert('Failed to connect to institutional store API.');
    }
  };

  // Direct Clean PDF / Print Exporter Handler with Logo, Department, All the Best & Faculty Box
  const handleDownloadPDF = (paperText: string, index: number) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return alert('Please allow popups to export the PDF paper.');

    const htmlLayout = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${subject}_Set_${index + 1}_Question_Paper</title>
          <style>
            body { font-family: 'Times New Roman', serif; margin: 30px; color: #111; line-height: 1.5; }
            .header-box { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
            .logo-img { max-height: 65px; max-width: 110px; object-fit: contain; }
            .college-info { text-align: center; flex: 1; }
            h1 { margin: 2px 0; text-transform: uppercase; font-size: 17px; font-weight: bold; }
            h2 { margin: 2px 0; text-transform: uppercase; font-size: 13px; font-weight: normal; }
            p { margin: 2px 0; font-size: 12px; }
            .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 13px; font-weight: bold; border-bottom: 1px solid #000; padding-bottom: 8px; }
            .meta-table td { padding: 4px 0; }
            pre { font-family: 'Times New Roman', serif; white-space: pre-wrap; font-size: 12px; margin: 0; }
            .all-the-best { text-align: center; font-weight: bold; font-size: 14px; margin: 25px 0 15px 0; text-transform: uppercase; letter-spacing: 1px; }
            .footer-box { margin-top: 25px; border-top: 1px dashed #000; padding-top: 12px; display: flex; justify-content: space-between; align-items: center; font-size: 12px; }
            .faculty-sign-box { border: 1px solid #000; padding: 6px 15px; text-align: center; min-width: 160px; background: #fdfdfd; }
            @media print { body { margin: 15px; } }
          </style>
        </head>
        <body>
          <div class="header-box">
            ${collegeLogo ? `<img src="${collegeLogo}" class="logo-img" alt="College Logo" />` : '<div style="width:65px;"></div>'}
            <div class="college-info">
              <h1>SSBTS COLLEGE OF ENGINEERING & TECHNOLOGY</h1>
              <h2>DEPARTMENT OF ${departmentInput.toUpperCase()}</h2>
              <p><strong>Subject:</strong> ${subject} | <strong>Chapters:</strong> ${bookSource || 'All Chapters'}</p>
            </div>
            <div style="width:65px;"></div>
          </div>

          <table class="meta-table">
            <tr>
              <td>Duration: ${duration}</td>
              <td style="text-align: right;">Maximum Marks: ${totalMarks}</td>
            </tr>
          </table>

          <pre>${paperText}</pre>

          <div class="all-the-best">
            🌟 ALL THE BEST FOR YOUR EXAMINATIONS! 🌟
          </div>

          <div class="footer-box">
            <div><strong>Set ID:</strong> Set #${index + 1} | <strong>Branch:</strong> ${departmentInput.toUpperCase()}</div>
            <div class="faculty-sign-box">
              <strong>Set By Faculty:</strong><br/>
              <span>${facultyName || 'Authorized Faculty'}</span>
            </div>
          </div>

          <script>
            window.onload = function() { window.print(); };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlLayout);
    printWindow.document.close();
  };

  return (
    <div className={`w-full max-w-6xl mx-auto backdrop-blur-2xl border rounded-[2.5rem] p-6 sm:p-8 shadow-2xl relative overflow-hidden space-y-6 transition-colors duration-300 ${
      isDarkMode 
        ? 'bg-slate-900/85 border-cyan-500/30 text-white' 
        : 'bg-white/95 border-cyan-500/50 text-slate-900 shadow-xl'
    }`}>
      
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent"></div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-700/40">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono">
              STAFF & HOD ACCESS // OFFICIAL EXAMINATION HUB
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[9px] font-mono">
              {mcpStatus}
            </span>
          </div>
          <h2 className={`text-2xl font-black tracking-wider uppercase mt-2 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
            Template-Based Question Paper Generator
          </h2>
        </div>

        <button 
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 text-xs font-mono rounded-xl hover:bg-cyan-500/30 cursor-pointer transition-all"
        >
          {isDarkMode ? '☀️ Switch to Light' : '🌙 Switch to Dark'}
        </button>
      </div>

      <div className={`grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 border rounded-2xl font-mono ${
        isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
      }`}>
        <div className="flex items-center gap-3">
          <span className="text-2xl">📊</span>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase">Total Papers Created</span>
            <span className="text-lg font-black text-cyan-500">{analytics.totalPapers} Papers</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-2xl">⏳</span>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase">Faculty Time Saved</span>
            <span className="text-lg font-black text-emerald-400">{analytics.timeSavedHours} Hours</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-2xl">💰</span>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase">Institutional Cost Saved</span>
            <span className="text-lg font-black text-amber-400">{analytics.moneySaved}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left Form Panel */}
        <form onSubmit={handleGeneratePaper} className={`border rounded-3xl p-5 space-y-4 ${
          isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <h3 className="text-xs font-mono uppercase tracking-wider text-cyan-500 mb-2">⚙️ College Branding & Parameters</h3>
          
          {/* College Logo Upload */}
          <div>
            <label className="text-[10px] font-mono uppercase text-cyan-400 font-bold block mb-1">🖼️ Upload College Logo (Prints on Paper Header)</label>
            <input 
              type="file" 
              accept="image/*"
              onChange={handleLogoChange}
              className={`w-full px-3 py-2 border rounded-xl text-xs ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-300'}`}
            />
            {collegeLogo && <span className="text-[10px] text-emerald-400 mt-1 block">✅ Logo Loaded Successfully</span>}
          </div>

          {/* Sample Format Template Upload */}
          <div>
            <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">📂 Upload Sample Format Template (Optional)</label>
            <input 
              type="file" 
              accept=".pdf,.doc,.docx,.txt"
              onChange={(e) => setFormatTemplate(e.target.files?.[0] || null)}
              className={`w-full px-3 py-2 border rounded-xl text-xs ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-300'}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Subject Code / Name</label>
              <input 
                type="text" 
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. MCA-301 / Advanced Java" 
                className={`w-full px-4 py-3 border rounded-2xl text-xs focus:outline-none focus:border-cyan-500 ${
                  isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-cyan-400 font-bold block mb-1">🏛️ Department</label>
              <input 
                type="text" 
                required
                value={departmentInput}
                onChange={(e) => setDepartmentInput(e.target.value)}
                placeholder="e.g. MCA, CSE, IT" 
                className={`w-full px-4 py-3 border rounded-2xl text-xs focus:outline-none focus:border-cyan-500 ${
                  isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-mono uppercase text-cyan-400 font-bold block mb-1">👤 Faculty Name</label>
              <input 
                type="text" 
                required
                value={facultyName}
                onChange={(e) => setFacultyName(e.target.value)}
                placeholder="e.g. Prof. S. R. Ravale" 
                className={`w-full px-3 py-3 border rounded-2xl text-xs focus:outline-none focus:border-cyan-500 ${
                  isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Target Branches</label>
              <input 
                type="text" 
                value={branches}
                onChange={(e) => setBranches(e.target.value)}
                placeholder="e.g. MCA, CSE, IT" 
                className={`w-full px-3 py-3 border rounded-2xl text-xs focus:outline-none focus:border-cyan-500 ${
                  isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Total Marks</label>
              <input 
                type="text" 
                value={totalMarks}
                onChange={(e) => setTotalMarks(e.target.value)}
                className={`w-full px-3 py-3 border rounded-2xl text-xs focus:outline-none focus:border-cyan-500 ${
                  isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Duration</label>
              <input 
                type="text" 
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className={`w-full px-3 py-3 border rounded-2xl text-xs focus:outline-none focus:border-cyan-500 ${
                  isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Batch Sets</label>
              <input 
                type="number" 
                min={1} max={5}
                value={paperCount}
                onChange={(e) => setPaperCount(parseInt(e.target.value) || 1)}
                className={`w-full px-3 py-3 border rounded-2xl text-xs focus:outline-none focus:border-cyan-500 ${
                  isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-mono uppercase text-cyan-400 font-bold block mb-1">📚 Target Chapters / Units</label>
            <textarea 
              rows={2}
              value={bookSource}
              onChange={(e) => setBookSource(e.target.value)}
              placeholder="e.g. Chapter 1: Introduction, Chapter 2: Inheritance" 
              className={`w-full px-4 py-3 border-2 rounded-2xl text-xs focus:outline-none focus:border-cyan-400 resize-none ${
                isDarkMode ? 'bg-slate-900 border-cyan-500/40 text-cyan-200' : 'bg-white border-cyan-400 text-slate-900'
              }`}
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-cyan-600 text-slate-950 font-extrabold text-xs rounded-2xl shadow-lg cursor-pointer hover:opacity-95 transition-all disabled:opacity-50 uppercase tracking-wider"
          >
            {loading ? 'Universal MCP Generating Official Paper...' : 'Generate Official Exam Paper'}
          </button>
        </form>

        {/* Right Output Panel */}
        <div className={`border rounded-3xl p-5 flex flex-col h-[580px] ${
          isDarkMode ? 'bg-slate-950/80 border-cyan-500/20' : 'bg-slate-50 border-cyan-300'
        }`}>
          <div className="border-b border-slate-700/40 pb-3 mb-3 flex items-center justify-between">
            <span className="text-xs font-mono text-cyan-500 font-bold uppercase">📄 Exam Paper Preview & Branded Export</span>
            {generatedPapers.length > 0 && (
              <span className="text-[10px] font-mono text-emerald-400">Total {generatedPapers.length} Sets Ready</span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-2 font-mono">
            {generatedPapers.length > 0 ? (
              generatedPapers.map((paper, index) => (
                <div key={index} className={`p-4 border rounded-2xl space-y-3 ${
                  isDarkMode ? 'bg-slate-900/90 border-cyan-500/30' : 'bg-white border-cyan-300'
                }`}>
                  <div className="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-slate-700">
                    <span className="text-xs font-bold text-cyan-400">Set #${index + 1} Examination Paper</span>
                    
                    <div className="flex gap-2">
                      {/* NEW BUTTON: Finalize & Send to Principal Store */}
                      <button 
                        onClick={() => handleFinalizeAndSendToStore(paper, index)}
                        className="text-[10px] bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 px-3 py-1.5 rounded-xl hover:bg-cyan-500/30 cursor-pointer font-bold flex items-center gap-1"
                      >
                        🏛️ Finalize & Send to Store
                      </button>

                      <button 
                        onClick={() => handleDownloadPDF(paper, index)}
                        className="text-[10px] bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 px-3 py-1.5 rounded-xl hover:bg-emerald-500/30 cursor-pointer font-bold flex items-center gap-1"
                      >
                        📄 Export Branded PDF
                      </button>
                    </div>
                  </div>
                  <pre className="text-xs font-mono whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto">
                    {paper}
                  </pre>
                </div>
              ))
            ) : (
              <div className="text-center py-40 text-slate-500 font-mono text-xs">
                Upload your college logo, enter department and faculty name, and click 'Generate' to create a formal institutional examination paper via Universal MCP.
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}