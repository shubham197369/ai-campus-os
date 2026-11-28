// app/api/library/upload/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifySessionFromRequest } from '@/lib/auth-session';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const MAX_BOOK_UPLOAD_BYTES = 15 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);
const ALLOWED_UPLOAD_ROLES = new Set([
  'student',
  'teacher',
  'teacher_hod',
  'principal',
  'admin',
  'system_admin',
]);

async function safeAuditLog(entry: {
  actorId?: number | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  target?: string | null;
  details?: Record<string, any> | string | null;
}) {
  try {
    const auditMod: any = await import('@/lib/audit-log').catch(() => null);
    if (auditMod && typeof auditMod.recordAuditLog === 'function') {
      await auditMod.recordAuditLog(entry);
    }
  } catch {
    // Do not block library upload flow if audit log module/table is unavailable
  }
}

// 1. GET Method Added: Fetch all uploaded books from database on refresh/load
export async function GET() {
  try {
    const [rows]: any = await db.query('SELECT * FROM library_books ORDER BY id DESC');
    return NextResponse.json({ success: true, books: rows });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = verifySessionFromRequest(req);
    if (!session) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized: Valid session required to upload books' },
        { status: 401 }
      );
    }

    const normalizedRole = String(session.role || '').toLowerCase().trim();
    if (!ALLOWED_UPLOAD_ROLES.has(normalizedRole)) {
      return NextResponse.json(
        { success: false, message: 'Forbidden: Insufficient role permissions to upload books' },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const title = (formData.get('title') as string)?.trim() || '';
    const author = (formData.get('author') as string)?.trim() || '';
    const department = (formData.get('department') as string)?.trim() || '';
    const file = formData.get('file') as File | null;

    if (!title || !file) {
      return NextResponse.json({ success: false, message: 'Title and file are required' }, { status: 400 });
    }

    if (file.size > MAX_BOOK_UPLOAD_BYTES) {
      return NextResponse.json(
        { success: false, message: 'File size exceeds the 15MB upload limit' },
        { status: 400 }
      );
    }

    // 1. Strict File Extension & Type Security (Only PDF and Images allowed)
    const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];
    const fileExtension = path.extname(file.name).toLowerCase();
    const fileMime = (file.type || '').toLowerCase().trim();

    if (!allowedExtensions.includes(fileExtension) || (fileMime && !ALLOWED_MIME_TYPES.has(fileMime))) {
      return NextResponse.json({ 
        success: false, 
        message: 'Security Alert: Sirf PDF aur Image files (.pdf, .jpg, .jpeg, .png) allow hain! .exe ya .txt jaisi files allowed nahi hain.' 
      }, { status: 400 });
    }

    // 2. Convert file to Buffer & Generate SHA-256 Hash
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

    // 3. Duplicate & Similarity Check (Modified: Only checking exact file hash content conflict, allowing same titles for different editions)
    const [existingFiles]: any = await db.query(
      'SELECT * FROM library_books WHERE file_path LIKE ?',
      [`%${fileHash}%`]
    );

    if (existingFiles && existingFiles.length > 0) {
      return NextResponse.json({
        success: false,
        status: 'DUPLICATE',
        message: 'Yeh exact file content pehle se available hai! Niche purani file dekhein.',
        existingBook: existingFiles[0],
      }, { status: 409 });
    }

    // 4. Save File Securely in public/uploads with hash prefix
    const uploadDir = path.join(process.cwd(), 'public/uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const safeFileName = path.basename(file.name).replace(/[^a-zA-Z0-9_.-]/g, '_');
    const fileName = `${Date.now()}-${fileHash.substring(0, 8)}-${safeFileName}`;
    const filePath = path.join(uploadDir, fileName);
    fs.writeFileSync(filePath, buffer);

    const dbFilePath = `/uploads/${fileName}`;

    // 5. Insert Metadata into Primary Master DB
    await db.query(
      'INSERT INTO library_books (title, author, department, file_path, vector_indexed) VALUES (?, ?, ?, ?, ?)',
      [title, author || 'Unknown', department || 'General', dbFilePath, 0]
    );

    await safeAuditLog({
      actorId: session.id ?? null,
      actorEmail: session.email ?? null,
      actorRole: session.role || 'unknown',
      action: 'LIBRARY_BOOK_UPLOADED',
      target: dbFilePath,
      details: {
        title,
        department: department || 'General',
        sha256: fileHash,
      },
    });

    return NextResponse.json({ 
      success: true, 
      status: 'SUCCESS',
      message: 'Book successfully uploaded, security verified, and queued for RAG indexing!',
      hash: fileHash,
      filePath: dbFilePath
    });

  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}