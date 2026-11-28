// app/api/pyq/list/route.ts
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const department = (searchParams.get('department') || '').trim();
    const semester = (searchParams.get('semester') || '').trim();
    const subject = (searchParams.get('subject') || '').trim();
    const rawLimit = Number(searchParams.get('limit') || '100');
    const safeLimit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(Math.floor(rawLimit), 1), 200)
      : 100;

    const conditions: string[] = [];
    const params: any[] = [];

    if (department && department.toUpperCase() !== 'ALL') {
      conditions.push('LOWER(department) = LOWER(?)');
      params.push(department);
    }

    if (semester && semester.toUpperCase() !== 'ALL') {
      conditions.push('LOWER(semester) = LOWER(?)');
      params.push(semester);
    }

    if (subject && subject.toUpperCase() !== 'ALL') {
      conditions.push('LOWER(subject) LIKE LOWER(?)');
      params.push(`%${subject}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `SELECT * FROM pyq_papers ${whereClause} ORDER BY id DESC LIMIT ?`;
    params.push(safeLimit);

    // Read-replicas se saare PYQs fetch karna
    const [rows]: any = await db.query(sql, params);
    return NextResponse.json(
      { success: true, pyqs: rows },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}