import mysql from 'mysql2/promise';

const dbConfig = {
  host: process.env.DB_HOST || process.env.DATABASE_HOST || 'centerbeam.proxy.rlwy.net',
  port: Number(process.env.DB_PORT || process.env.DATABASE_PORT) || 51544,
  user: process.env.DB_USER || process.env.DATABASE_USER || 'root',
  password: process.env.DB_PASSWORD ?? process.env.DATABASE_PASSWORD ?? '',
  database: process.env.DB_NAME || process.env.DATABASE_NAME || 'ai_campus_os',
};

interface AuditEntry {
  actorId?: number | null;
  actorEmail?: string | null;
  actorRole: string;
  action: string;
  target?: string | null;
  details?: Record<string, any> | string | null;
}

function normalizeDetails(details?: Record<string, any> | string | null): string | null {
  if (details === undefined || details === null) return null;
  if (typeof details === 'string') return details;
  try {
    return JSON.stringify(details);
  } catch {
    return String(details);
  }
}

export async function recordAuditLog(entry: AuditEntry) {
  let connection;
  try {
    const safeRole = String(entry.actorRole || 'unknown').trim() || 'unknown';
    const safeAction = String(entry.action || 'UNKNOWN_ACTION').trim() || 'UNKNOWN_ACTION';
    const serializedDetails = normalizeDetails(entry.details);

    connection = await mysql.createConnection(dbConfig);
    await connection.execute(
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
    await connection.execute(
      `INSERT INTO audit_logs (actor_id, actor_email, actor_role, action, target, details)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        entry.actorId ?? null,
        entry.actorEmail ?? null,
        safeRole,
        safeAction,
        entry.target ?? null,
        serializedDetails,
      ]
    );
  } catch (err) {
    console.error('Audit log insert failed:', err);
  } finally {
    if (connection) await connection.end();
  }
}