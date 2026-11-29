import { NextResponse } from 'next/server';
import mysql from 'mysql2/promise';
import { verifySessionFromRequest, isAdminRole } from '@/lib/auth-session';
import { recordAuditLog } from '@/lib/audit-log';

const dbConfig = {
  host: process.env.DATABASE_HOST || 'centerbeam.proxy.rlwy.net',
  port: 51544,
  user: 'root',
  password: process.env.DATABASE_PASSWORD || process.env.DB_PASSWORD || '',
  database: 'ai_campus_os',
};

// POST: Add new department/branch achievement
export async function POST(req: Request) {
  let connection;
  try {
    const session = verifySessionFromRequest(req);
    if (!session || !isAdminRole(session.role)) {
      return NextResponse.json(
        { success: false, error: 'Access Denied: Unauthorized administrative privileges required.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { departmentName, branchName, title, description, dateAwarded } = body;

    if (!departmentName || !branchName || !title || !description) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 });
    }

    connection = await mysql.createConnection(dbConfig);
    await connection.execute(
      'INSERT INTO department_achievements (department_name, branch_name, title, description, date_awarded) VALUES (?, ?, ?, ?, ?)',
      [
        departmentName.trim().toUpperCase(),
        branchName.trim(),
        title.trim(),
        description.trim(),
        dateAwarded || new Date().toLocaleDateString(),
      ]
    );

    await recordAuditLog({
      actorId: session.id,
      actorEmail: session.email,
      actorRole: session.role,
      action: 'ADD_ACHIEVEMENT',
      target: `${departmentName.trim().toUpperCase()} / ${branchName.trim()}`,
      details: title.trim(),
    });

    return NextResponse.json({ success: true, message: 'Achievement added successfully' });
  } catch (err: any) {
    console.error('POST /api/departments/achievements Error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  } finally {
    if (connection) await connection.end();
  }
}