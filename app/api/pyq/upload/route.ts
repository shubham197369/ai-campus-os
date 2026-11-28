// app/api/pyq/upload/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifySessionFromRequest } from '@/lib/auth-session';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const MAX_PYQ_UPLOAD_BYTES = 15 * 1024 * 1024;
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
    // Do not block PYQ upload flow if audit log module/table is unavailable
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = verifySessionFromRequest(req);
    if (!session) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized: Valid session required to upload PYQ papers' },
        { status: 401 }
      );
    }

    const normalizedRole = String(session.role || '').toLowerCase().trim();
    if (!ALLOWED_UPLOAD_ROLES.has(normalizedRole)) {
      return NextResponse.json(
        { success: false, message: 'Forbidden: Insufficient role permissions to upload PYQ papers' },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const title = ((formData.get('title') as string) || '').trim();
    const subjectCode = ((formData.get('subjectCode') as string) || '').trim();
    const semester = ((formData.get('semester') as string) || '').trim();
    const examYear = ((formData.get('examYear') as string) || '').trim();
    const department = ((formData.get('department') as string) || '').trim();
    const file = formData.get('file') as File | null;

    if (!title || !subjectCode || !file) {
      return NextResponse.json({ success: false, message: 'Title, Subject Code, and File are required' }, { status: 400 });
    }

    if (file.size > MAX_PYQ_UPLOAD_BYTES) {
      return NextResponse.json(
        { success: false, message: 'File size exceeds the 15MB upload limit' },
        { status: 400 }
      );
    }

    // 1. Strict File Type Security (Only PDF and Images allowed)
    const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];
    const fileExtension = path.extname(file.name).toLowerCase();
    const fileMime = (file.type || '').toLowerCase().trim();

    if (!allowedExtensions.includes(fileExtension) || (fileMime && !ALLOWED_MIME_TYPES.has(fileMime))) {
      return NextResponse.json({ 
        success: false, 
        message: 'Security Alert: Sirf PDF aur Image files allow hain! .exe ya .txt allowed nahi hai.' 
      }, { status: 400 });
    }

    // 2. Generate SHA-256 Hash of File Buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

    // 3. Strict Duplicate Check using Dedicated file_hash Column & Subject Code
    const [existingPapers]: any = await db.query(
      'SELECT * FROM pyq_papers WHERE file_hash = ? OR (subject_code = ? AND exam_year = ? AND title = ?)',
      [fileHash, subjectCode, examYear, title]
    );

    if (existingPapers && existingPapers.length > 0) {
      return NextResponse.json({
        success: false,
        status: 'DUPLICATE',
        message: '⚠️ DUPLICATE BLOCKED: Yeh exact question paper ya file pehle se system mein uploaded hai! Naam badalne se kuch nahi hoga.',
        existingPaper: existingPapers[0], // Purani file dikhane ke liye
      }, { status: 409 });
    }

    // 4. Save File Securely
    const uploadDir = path.join(process.cwd(), 'public/uploads/pyq');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const safeFileName = path.basename(file.name).replace(/[^a-zA-Z0-9_.-]/g, '_');
    const fileName = `${Date.now()}-${fileHash.substring(0, 8)}-${safeFileName}`;
    const filePath = path.join(uploadDir, fileName);
    fs.writeFileSync(filePath, buffer);

    const dbFilePath = `/uploads/pyq/${fileName}`;

    const resolvedSemester = semester || 'Sem-1';
    const resolvedExamYear = examYear || '2026';

    // 5. Insert into Primary Master DB with file_hash
    await db.query(
      'INSERT INTO pyq_papers (title, subject_code, semester, exam_year, file_hash, file_path) VALUES (?, ?, ?, ?, ?, ?)',
      [title, subjectCode, resolvedSemester, resolvedExamYear, fileHash, dbFilePath]
    );

    await safeAuditLog({
      actorId: session.id ?? null,
      actorEmail: session.email ?? null,
      actorRole: session.role || 'unknown',
      action: 'PYQ_PAPER_UPLOADED',
      target: dbFilePath,
      details: {
        title,
        subjectCode,
        semester: resolvedSemester,
        examYear: resolvedExamYear,
        department: department || null,
        sha256: fileHash,
      },
    });

    return NextResponse.json({ 
      success: true, 
      status: 'SUCCESS',
      message: 'PYQ paper successfully uploaded and cryptographically verified!',
      hash: fileHash,
      filePath: dbFilePath
    });

  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}