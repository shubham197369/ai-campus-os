'use client';
import { useState, useEffect } from 'react';

interface BooksSectionProps {
  role?: string;
}

export default function BooksSection({ role }: BooksSectionProps) {
  const isAdminOrPrincipal = role === 'principal' || role === 'teacher_hod';
  const [isDarkMode, setIsDarkMode] = useState(true);

  const [bookFile, setBookFile] = useState<File | null>(null);
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [uploadStatus, setUploadStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [booksDatabase, setBooksDatabase] = useState([
    { id: 1, title: 'Advanced Java Programming', author: 'Kogent Learning', uploadedBy: 'Prof. Sharma', size: '12.4 MB', file_path: '' },
    { id: 2, title: 'Introduction to Algorithms', author: 'Cormen et al.', uploadedBy: 'Student Rahul', size: '24.1 MB', file_path: '' },
    { id: 3, title: 'Software Engineering A Practitioner\'s Approach', author: 'Pressman', uploadedBy: 'Dr. Principal', size: '18.6 MB', file_path: '' },
  ]);

  // NEW: Fetch books from database on component load / refresh to prevent disappearance
  useEffect(() => {
    fetchLibraryBooks();
  }, []);

  const fetchLibraryBooks = async () => {
    try {
      setRefreshing(true);
      const res = await fetch('/api/library/upload');
      const data = await res.json();
      if (data.success && data.books) {
        const dbBooks = data.books.map((b: any) => ({
          id: b.id,
          title: b.title,
          author: b.author || 'Unknown',
          uploadedBy: 'Institutional User',
          size: '15 MB',
          file_path: b.file_path
        }));
        setBooksDatabase(dbBooks);
      }
    } catch (err) {
      console.error('Error fetching library books:', err);
    } finally {
      setRefreshing(false);
    }
  };

  // MCP AI RAG Assistant States Added Safely
  const [mcpQuery, setMcpQuery] = useState('');
  const [mcpAnswer, setMcpAnswer] = useState('');
  const [mcpLoading, setMcpLoading] = useState(false);
  const [copiedAnswer, setCopiedAnswer] = useState(false);

  const handleBookUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookFile) return alert('Please select a reference book PDF!');

    setLoading(true);
    setUploadStatus('Verifying Book Hash & Storing...');

    const formData = new FormData();
    formData.append('file', bookFile);
    formData.append('title', bookTitle || bookFile.name);
    formData.append('author', bookAuthor || 'Unknown');
    formData.append('department', 'General');

    try {
      const res = await fetch('/api/library/upload', { method: 'POST', body: formData });
      const data = await res.json();

      if (res.status === 409) {
        setUploadStatus(`⚠️ DUPLICATE BLOCKED: This exact book content already exists in library!`);
      } else if (res.ok) {
        setUploadStatus(`✅ VERIFIED: Reference book added successfully!`);
        setBookFile(null);
        setBookTitle('');
        setBookAuthor('');
        // Instant sync with database after successful upload
        fetchLibraryBooks();
      } else {
        setUploadStatus(`❌ Error: ${data.message || data.error}`);
      }
    } catch (err) {
      setUploadStatus('❌ Upload failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBook = (id: number, title: string) => {
    if (!isAdminOrPrincipal) {
      alert('🔒 Restricted: Only Principal or Admin can delete reference books!');
      return;
    }
    if (confirm(`Delete book "${title}" from library?`)) {
      setBooksDatabase(prev => prev.filter(b => b.id !== id));
    }
  };

  // Real PDF Download Handler fetching actual server storage path
  const handleDownloadBook = (book: any) => {
    if (book.file_path) {
      const element = document.createElement('a');
      element.href = book.file_path;
      element.download = book.title ? `${book.title.replace(/\s+/g, '_')}.pdf` : 'Reference_Book.pdf';
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
    } else {
      const element = document.createElement('a');
      const dummyContent = `%PDF-1.4\n1 0 obj\n<< /Title (${book.title}) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF`;
      const fileBlob = new Blob([dummyContent], { type: 'application/pdf' });
      element.href = URL.createObjectURL(fileBlob);
      element.download = `${book.title.replace(/\s+/g, '_')}_Reference.pdf`;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
    }
  };

  // Copy written AI answer directly to clipboard
  const handleCopyMcpAnswer = async () => {
    if (!mcpAnswer.trim()) return;
    try {
      await navigator.clipboard.writeText(mcpAnswer);
      setCopiedAnswer(true);
      setTimeout(() => setCopiedAnswer(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = mcpAnswer;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedAnswer(true);
      setTimeout(() => setCopiedAnswer(false), 2000);
    }
  };

  // Generate and download a valid PDF file containing the written RAG answer
  const handleDownloadAnswerPdf = () => {
    if (!mcpAnswer.trim()) return;

    const escapePdfText = (str: string) =>
      str
        .replace(/[^\x20-\x7E\n]/g, ' ')
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)');

    const rawLines = `AI Campus OS - Library RAG Answer\nQuestion: ${mcpQuery || 'Library Query'}\n\n${mcpAnswer}`
      .replace(/\r\n/g, '\n')
      .split('\n');

    const wrappedLines: string[] = [];
    for (const line of rawLines) {
      if (line.length <= 85) {
        wrappedLines.push(line);
      } else {
        for (let i = 0; i < line.length; i += 85) {
          wrappedLines.push(line.slice(i, i + 85));
        }
      }
    }

    const pageLines = wrappedLines.slice(0, 46);
    const streamCommands: string[] = ['BT', '/F1 11 Tf', '48 750 Td', '15 TL'];
    pageLines.forEach((line, idx) => {
      const safe = escapePdfText(line);
      if (idx === 0) {
        streamCommands.push(`(${safe}) Tj`);
      } else {
        streamCommands.push(`T* (${safe}) Tj`);
      }
    });
    streamCommands.push('ET');
    const contentStream = streamCommands.join('\n');

    const obj1 = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
    const obj2 = '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
    const obj3 =
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n';
    const obj4 = `4 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`;
    const obj5 = '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';

    const header = '%PDF-1.4\n';
    const offsets: number[] = [];
    let currentOffset = header.length;
    for (const part of [obj1, obj2, obj3, obj4, obj5]) {
      offsets.push(currentOffset);
      currentOffset += part.length;
    }

    const xrefStart = currentOffset;
    const xref =
      `xref\n0 6\n0000000000 65535 f \n` +
      offsets.map((off) => `${String(off).padStart(10, '0')} 00000 n \n`).join('');
    const trailer = `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    const pdfBlob = new Blob([header, obj1, obj2, obj3, obj4, obj5, xref, trailer], {
      type: 'application/pdf'
    });
    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Library_RAG_Answer.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  // Universal MCP RAG Assistant Handler for Library (stronger DB/book context + RAG retrieval)
  const handleAskMcpAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mcpQuery.trim()) return;

    setMcpLoading(true);
    setMcpAnswer('');
    setCopiedAnswer(false);

    try {
      const matchedBooks = booksDatabase.filter(
        (b) =>
          b.title.toLowerCase().includes(mcpQuery.toLowerCase()) ||
          b.author.toLowerCase().includes(mcpQuery.toLowerCase())
      );
      const contextBooks = matchedBooks.length > 0 ? matchedBooks : booksDatabase;

      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'rag_library_query',
          payload: {
            query: mcpQuery.trim(),
            useDatabaseDocuments: true,
            databaseBooks: contextBooks,
            instruction:
              'Answer strictly grounded in the institutional library books/DB documents provided. Cite book titles/authors when referencing a book, and clearly state if a specific detail is not present in the stored library records.'
          }
        })
      });
      const data = await res.json();
      if (data.success) {
        const formatted =
          typeof data.data === 'string'
            ? data.data
            : data?.answer
            ? String(data.answer)
            : JSON.stringify(data.data, null, 2);
        setMcpAnswer(formatted);
      } else {
        setMcpAnswer('❌ MCP RAG error: ' + (data.error || 'Failed to retrieve context'));
      }
    } catch (err) {
      setMcpAnswer('❌ Network error connecting to MCP neural engine.');
    } finally {
      setMcpLoading(false);
    }
  };

  const filteredBooks = booksDatabase.filter(b => 
    b.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    b.author.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className={`w-full max-w-5xl mx-auto backdrop-blur-2xl border rounded-[2.5rem] p-6 sm:p-8 shadow-2xl relative space-y-6 transition-colors duration-300 ${
      isDarkMode ? 'bg-slate-900/90 border-cyan-500/35 text-white' : 'bg-white/95 border-cyan-500/50 text-slate-900 shadow-xl'
    }`}>
      
      {/* Header & Theme Switcher */}
      <div className="flex justify-between items-center pb-4 border-b border-slate-700/40">
        <div>
          <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-[10px] font-mono uppercase">
            REFERENCE TEXTBOOKS & SYLLABUS LIBRARY
          </span>
          <h2 className={`text-2xl font-black tracking-wider uppercase mt-1 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
            Institutional Book Repository & Search
          </h2>
        </div>

        <button 
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="px-4 py-2 bg-blue-500/20 border border-blue-500/40 text-blue-400 text-xs font-mono rounded-xl hover:bg-blue-500/30 cursor-pointer"
        >
          {isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Upload Book Box */}
        <div className={`border rounded-3xl p-6 space-y-4 ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-blue-400">📚 Upload Reference Textbook PDF</h3>

          <form onSubmit={handleBookUpload} className="space-y-3">
            <div className={`relative border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer ${
              isDarkMode ? 'border-blue-500/30 hover:border-blue-400 bg-slate-900/60' : 'border-blue-400/50 bg-white'
            }`}>
              <input 
                type="file" 
                accept=".pdf"
                onChange={(e) => setBookFile(e.target.files?.[0] || null)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className="text-xs font-mono">
                {bookFile ? <span className="text-blue-400 font-bold">{bookFile.name}</span> : '📖 Click or drag Book PDF here'}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Book Title</label>
              <input 
                type="text"
                placeholder="e.g. Advanced Java Architecture"
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                className={`w-full px-3 py-2 border rounded-xl text-xs font-mono ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Author Name</label>
              <input 
                type="text"
                placeholder="e.g. Herbert Schildt"
                value={bookAuthor}
                onChange={(e) => setBookAuthor(e.target.value)}
                className={`w-full px-3 py-2 border rounded-xl text-xs font-mono ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
              />
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-blue-500 to-cyan-600 text-slate-950 font-black uppercase text-xs rounded-xl shadow-md cursor-pointer hover:opacity-95"
            >
              {loading ? 'Verifying Book Hash...' : 'Upload Reference Book'}
            </button>
          </form>

          {uploadStatus && (
            <div className={`p-3 border rounded-xl text-center text-xs font-mono ${isDarkMode ? 'bg-slate-900 border-blue-500/30 text-blue-300' : 'bg-white text-blue-600'}`}>
              {uploadStatus}
            </div>
          )}
        </div>

        {/* Search Reference Books & Download Section */}
        <div className={`border rounded-3xl p-6 flex flex-col h-[450px] ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex justify-between items-center border-b border-slate-700/40 pb-3 mb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-blue-400">🔍 Search Library & Download</h3>
              {/* Refresh Button Added Here */}
              <button 
                onClick={fetchLibraryBooks}
                disabled={refreshing}
                className="p-1.5 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/40 rounded-lg text-blue-300 text-[10px] cursor-pointer transition-transform active:rotate-180"
                title="Refresh Library List"
              >
                {refreshing ? '⏳' : '🔄'}
              </button>
            </div>
            <span className="text-[10px] font-mono text-slate-400">{booksDatabase.length} Books Available</span>
          </div>

          <input 
            type="text" 
            placeholder="Search book by title or author..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full px-3 py-2 border rounded-xl text-xs font-mono mb-3 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
          />

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {filteredBooks.map((book) => (
              <div key={book.id} className={`p-3 border rounded-xl flex justify-between items-center text-xs font-mono ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                <div className="space-y-1">
                  <p className="font-bold text-blue-400">{book.title}</p>
                  <span className="text-[9px] text-slate-400 block">Author: {book.author} | Size: {book.size || '15 MB'}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => handleDownloadBook(book)}
                    className="px-2.5 py-1.5 bg-blue-500/20 border border-blue-500/40 text-blue-300 hover:bg-blue-500/30 text-[10px] rounded-lg cursor-pointer font-bold"
                    title="Download Book PDF"
                  >
                    📥 Download
                  </button>

                  <button 
                    onClick={() => handleDeleteBook(book.id, book.title)}
                    className="px-2 py-1.5 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] rounded-lg hover:bg-rose-500/20 cursor-pointer"
                    title="Principal or Admin only"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* MCP RAG Book Intelligence Assistant Box */}
      <div className={`p-5 border rounded-3xl space-y-3 ${isDarkMode ? 'bg-slate-950/90 border-cyan-500/30' : 'bg-cyan-50/50 border-cyan-400/40'}`}>
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-mono font-bold uppercase tracking-widest text-cyan-400 flex items-center gap-2">
            🤖 MCP RAG Book Intelligence Assistant
          </h4>
          <span className="text-[10px] font-mono text-cyan-300/70">Powered by Universal MCP Engine</span>
        </div>

        <form onSubmit={handleAskMcpAssistant} className="flex gap-2">
          <input 
            type="text"
            placeholder="Ask anything about available library textbooks & syllabus topics..."
            value={mcpQuery}
            onChange={(e) => setMcpQuery(e.target.value)}
            className={`flex-1 px-3.5 py-2.5 border rounded-xl text-xs font-mono ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
          />
          <button 
            type="submit"
            disabled={mcpLoading}
            className="px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black uppercase text-[11px] rounded-xl shadow-[0_0_15px_rgba(34,211,238,0.4)] cursor-pointer hover:opacity-95 disabled:opacity-50"
          >
            {mcpLoading ? 'Analyzing...' : 'Ask AI'}
          </button>
        </form>

        {mcpAnswer && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleCopyMcpAnswer}
                className="px-3 py-1.5 bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/30 text-[10px] font-mono font-bold rounded-lg cursor-pointer"
              >
                {copiedAnswer ? '✅ Copied!' : '📋 Copy Answer'}
              </button>
              <button
                type="button"
                onClick={handleDownloadAnswerPdf}
                className="px-3 py-1.5 bg-blue-500/20 border border-blue-400/40 text-blue-200 hover:bg-blue-500/30 text-[10px] font-mono font-bold rounded-lg cursor-pointer"
              >
                📄 Download Answer PDF
              </button>
            </div>
            <div className={`p-4 border rounded-2xl text-xs font-mono leading-relaxed max-h-56 overflow-y-auto whitespace-pre-wrap select-text ${isDarkMode ? 'bg-slate-900 border-cyan-500/40 text-cyan-200' : 'bg-white border-cyan-300 text-slate-800'}`}>
              {mcpAnswer}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}