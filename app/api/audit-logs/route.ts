import { connection, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminRole, verifySessionFromRequest } from '@/lib/auth-session';

export async function GET(req: Request) {
  await connection();

  try {
    const session = verifySessionFromRequest(req);

    if (!session) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized: Valid session required' },
        {
          status: 401,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          },
        }
      );
    }

    if (!isAdminRole(session.role)) {
      return NextResponse.json(
        { success: false, message: 'Forbidden: Admin or Principal access required' },
        {
          status: 403,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          },
        }
      );
    }

    const { searchParams } = new URL(req.url);
    const actionFilter = (searchParams.get('action') || '').trim();
    const actorRoleFilter = (searchParams.get('actorRole') || '').trim();
    const rawLimit = Number(searchParams.get('limit') || '50');
    const safeLimit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(Math.floor(rawLimit), 1), 200)
      : 50;

    await db.execute(
      `CREATE TABLE IF NOT EXISTS audit_logs (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        actor_id BIGINT NULL,
        actor_email VARCHAR(255) NULL,
        actor_role VARCHAR(100) NOT NULL,
        action VARCHAR(150) NOT NULL,
        target VARCHAR(255) NULL,
        details TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`
    );

    const conditions: string[] = [];
    const params: any[] = [];

    if (actionFilter && actionFilter.toUpperCase() !== 'ALL') {
      conditions.push('action = ?');
      params.push(actionFilter);
    }

    if (actorRoleFilter && actorRoleFilter.toUpperCase() !== 'ALL') {
      conditions.push('LOWER(actor_role) = LOWER(?)');
      params.push(actorRoleFilter);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT id, actor_id, actor_email, actor_role, action, target, details, created_at
      FROM audit_logs
      ${whereClause}
      ORDER BY id DESC
      LIMIT ?
    `;

    params.push(safeLimit);

    const [rows]: any = await db.query(sql, params);

    const logs = Array.isArray(rows)
      ? rows.map((row: any) => {
          let parsedDetails: any = row.details ?? null;
          if (typeof row.details === 'string' && row.details.trim().startsWith('{')) {
            try {
              parsedDetails = JSON.parse(row.details);
            } catch {
              parsedDetails = row.details;
            }
          }
          return {
            id: row.id,
            actorId: row.actor_id ?? null,
            actorEmail: row.actor_email ?? null,
            actorRole: row.actor_role,
            action: row.action,
            target: row.target ?? null,
            details: parsedDetails,
            createdAt: row.created_at,
          };
        })
      : [];

    return NextResponse.json(
      {
        success: true,
        count: logs.length,
        logs,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (error) {
    console.error('GET /api/audit-logs Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load audit logs' },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  }
}
