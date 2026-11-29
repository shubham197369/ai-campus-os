import { NextResponse } from 'next/server';
import mysql from 'mysql2/promise';
import { verifySessionFromRequest, isAdminRole } from '@/lib/auth-session';

const dbConfig = {
  host: process.env.DATABASE_HOST || 'centerbeam.proxy.rlwy.net',
  port: 51544,
  user: 'root',
  password:process.env.DATABASE_PASSWORD || process.env.DB_PASSWORD || '',
  database: 'ai_campus_os',
};  

export async function GET() {
  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);

    const [departments]: any = await connection.execute('SELECT * FROM departments ORDER BY id ASC');
    const [branches]: any = await connection.execute('SELECT * FROM branches');
    const [staff]: any = await connection.execute('SELECT * FROM department_staff');
    const [achievements]: any = await connection.execute('SELECT * FROM department_achievements');

    const formattedDepts = departments.map((dept: any) => {
      const deptBranches = branches
        .filter((b: any) => b.department_name?.toUpperCase() === dept.name?.toUpperCase())
        .map((b: any) => b.branch_name);

      const deptStaff = staff.filter(
        (s: any) => s.department_name?.toUpperCase() === dept.name?.toUpperCase()
      );

      const deptAchievements = achievements.filter(
        (a: any) => a.department_name?.toUpperCase() === dept.name?.toUpperCase()
      );

      return {
        id: dept.id,
        name: dept.name,
        branches: deptBranches.length > 0 ? deptBranches : ['General'],
        staff: deptStaff,
        achievements: deptAchievements,
        deleteRequestedAt: dept.delete_requested_at,
        daysLeft: dept.days_left,
      };
    });

    return NextResponse.json({ success: true, departments: formattedDepts });
  } catch (err: any) {
    console.error('GET /api/departments Error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  } finally {
    if (connection) await connection.end();
  }
}

export async function POST(req: Request) {
  let connection;
  try {
    const body = await req.json();
    const { action, departmentName, branchName, userRole } = body;

    // 🔒 STRICT SERVER SESSION + RBAC SECURITY CHECK
    const session = verifySessionFromRequest(req);
    const effectiveRole = session?.role || userRole || '';
    const allowedRoles = ['PRINCIPAL', 'ADMIN', 'HOD', 'SYSTEM_ADMIN'];
    const currentRole = String(effectiveRole || '').toUpperCase().trim();

    if (!session || !allowedRoles.includes(currentRole) || !isAdminRole(session.role)) {
      return NextResponse.json(
        { success: false, error: 'Access Denied: Unauthorized administrative privileges required.' },
        { status: 403 }
      );
    }

    connection = await mysql.createConnection(dbConfig);

    if (action === 'add_department') {
      const deptUpper = departmentName.trim().toUpperCase();
      await connection.execute('INSERT IGNORE INTO departments (name) VALUES (?)', [deptUpper]);
      await connection.execute(
        'INSERT INTO branches (department_name, branch_name) VALUES (?, ?)',
        [deptUpper, 'General']
      );
      return NextResponse.json({ success: true, message: 'Department created successfully' });
    }

    if (action === 'add_branch') {
      const deptUpper = departmentName.trim().toUpperCase();
      const branchTrim = branchName.trim();
      await connection.execute(
        'INSERT INTO branches (department_name, branch_name) VALUES (?, ?)',
        [deptUpper, branchTrim]
      );
      return NextResponse.json({ success: true, message: 'Branch added successfully' });
    }

    if (action === 'request_deletion') {
      const deptUpper = departmentName.trim().toUpperCase();
      const currentDate = new Date().toLocaleDateString();
      await connection.execute(
        'UPDATE departments SET delete_requested_at = ?, days_left = 28 WHERE name = ?',
        [currentDate, deptUpper]
      );
      return NextResponse.json({ success: true, message: '28-day deletion grace period initiated' });
    }

    if (action === 'cancel_deletion') {
      const deptUpper = departmentName.trim().toUpperCase();
      await connection.execute(
        'UPDATE departments SET delete_requested_at = NULL, days_left = NULL WHERE name = ?',
        [deptUpper]
      );
      return NextResponse.json({ success: true, message: 'Deletion cancelled and department restored' });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (err: any) {
    console.error('POST /api/departments Error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  } finally {
    if (connection) await connection.end();
  }
}