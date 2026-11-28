// app/api/teacher/papers/save/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const [rows]: any = await db.query('SELECT * FROM teacher_question_papers ORDER BY id DESC');
    return NextResponse.json({ success: true, papers: rows });
  } catch (error: any) {
    console.error('Fetch Teacher Papers Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { subject_code, faculty_name, department, target_branches, total_marks, duration, file_path } = body;

    if (!subject_code || !faculty_name) {
      return NextResponse.json({ success: false, message: 'Subject code and Faculty name are required' }, { status: 400 });
    }

    await db.query(
      'INSERT INTO teacher_question_papers (subject_code, faculty_name, department, target_branches, total_marks, duration, file_path) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        subject_code, 
        faculty_name, 
        department || 'MCA', 
        target_branches || 'All', 
        total_marks || 50, 
        duration || '2 Hours', 
        file_path || '/uploads/papers/default_paper.pdf'
      ]
    );

    return NextResponse.json({ 
      success: true, 
      message: 'Finalized question paper successfully synced to Principal Institutional Store!' 
    });

  } catch (error: any) {
    console.error('Save Teacher Paper Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}