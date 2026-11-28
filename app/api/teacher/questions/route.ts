// app/api/teacher/questions/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { ChromaClient } from 'chromadb';

const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

export async function POST(req: NextRequest) {
  try {
    const { teacherId, department, semester, subjectCode, topic, chapters, questionType, numQuestions } = await req.json();

    if (!department || !subjectCode) {
      return NextResponse.json({ success: false, message: 'Department and subject code are required fields.' }, { status: 400 });
    }

    // 1. Fetch relevant context from ChromaDB based on subject, chapters and department
    let vectorContext = `Department: ${department}, Semester: ${semester || 'Sem-3'}, Subject Code: ${subjectCode}.`;
    try {
      const chroma = new ChromaClient({ path: 'http://localhost:3000' });
      const collection = await chroma.getOrCreateCollection({ name: 'campus_library_vectors' });
      const results = await collection.query({
        queryTexts: [`${subjectCode} ${chapters || topic || 'examination question paper syllabus'}`],
        nResults: 3,
      });

      if (results && results.documents && results.documents[0]) {
        vectorContext = results.documents[0].join('\n---\n');
      }
    } catch (chromaErr) {
      console.log('⚠️ ChromaDB standalone mode note for teacher question hub.');
    }

    const systemPrompt = `You are an expert Academic Question Paper Generator for Cyberpunk AI Campus OS. Generate a high-quality professional examination question paper for Department: ${department}, Semester: ${semester || 'Sem-3'}, Subject Code: ${subjectCode}.

STRICT FORMATTING & CONTENT RULES:
1. Do not use markdown tables or complex HTML tags. Format clearly as clean structured text with sections and numbered questions.
2. Strictly generate questions based on the specified chapters/units provided by faculty: "${chapters || topic || 'Complete Syllabus'}".
3. Include proper marks allocation and comprehensive questions with clear options for MCQs.

Verified Syllabus/Library Context:
${vectorContext}`;

    const userPrompt = `Generate ${numQuestions || 5} ${questionType || 'Mixed (MCQ & Descriptive)'} questions strictly from chapters/units: "${chapters || topic || 'Complete Syllabus'}". Include proper marks allocation per question.`;

    let generatedPaper = '';
    let aiSource = '';

    // 2. Try Groq API first (Using your chosen model: openai/gpt-oss-120b)
    if (GROQ_API_KEY) {
      try {
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${GROQ_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'openai/gpt-oss-120b',
            messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
            temperature: 0.4,
            max_tokens: 2048,
          }),
        });
        const groqData = await groqRes.json();
        if (groqData.choices && groqData.choices[0]) {
          generatedPaper = groqData.choices[0].message.content;
          aiSource = 'Groq AI Engine (GPT-OSS-120B)';
        }
      } catch (err) {
        console.warn('Groq failed for teacher question generator.');
      }
    }

    // 3. Fallback to Gemini API if Groq fails (Using your chosen model: gemini-3.8-flash)
    if (!generatedPaper && GEMINI_API_KEY) {
      try {
        const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${GEMINI_API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: `${systemPrompt}\n\nTask: ${userPrompt}` }] }] }),
        });
        const geminiData = await geminiRes.json();
        if (geminiData.candidates && geminiData.candidates[0]) {
          generatedPaper = geminiData.candidates[0].content.parts[0].text;
          aiSource = 'Gemini AI Engine (3.8-Flash)';
        }
      } catch (err) {
        console.warn('Gemini failed for teacher question generator.');
      }
    }

    // Ultimate Offline Fallback
    if (!generatedPaper) {
      generatedPaper = `📝 [Cyberpunk Campus OS - Official Question Paper]\n\nDepartment: ${department} | Semester: ${semester || 'Sem-3'} | Subject Code: ${subjectCode}\nChapters: ${chapters || topic || 'General Assessment'}\n\nQ1. Define and explain the core concepts from ${chapters || 'the syllabus'}. (10 Marks)\nQ2. Illustrate with examples the mechanisms associated with the curriculum. (10 Marks)\nQ3. Solve the computational case study based on standard departmental guidelines. (15 Marks)\n\n*(Note: Generated via offline secure template mode.)*`;
      aiSource = 'Offline Template Fallback';
    }

    return NextResponse.json({
      success: true,
      source: aiSource,
      department,
      semester: semester || 'Sem-3',
      subjectCode,
      chapters: chapters || 'All Chapters',
      questionPaper: generatedPaper,
      createdAt: new Date().toISOString(),
    });

  } catch (error: any) {
    console.error('Teacher Question API Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}