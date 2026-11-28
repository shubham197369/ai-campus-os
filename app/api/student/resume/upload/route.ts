// app/api/student/resume/upload/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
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
    // Do not block resume upload flow if audit log module/table is unavailable
  }
}

export async function GET(req: NextRequest) {
  try {
    const studentName = req.nextUrl.searchParams.get('student_name');
    
    if (studentName) {
      const [rows] = await db.query(
        'SELECT * FROM student_resumes WHERE student_name = ? ORDER BY id DESC LIMIT 1',
        [studentName]
      );
      return NextResponse.json({ success: true, resumes: rows });
    }

    const [rows] = await db.query('SELECT * FROM student_resumes ORDER BY id DESC');
    return NextResponse.json({ success: true, resumes: rows });
  } catch (error: any) {
    console.error('GET Resume Error:', error);
    return NextResponse.json(
      { success: false, message: error?.sqlMessage || error?.message || 'Failed to fetch resumes', error: error?.message || 'Database error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const rawStudentName = (formData.get('student_name') as string) || 'Kaveri Patil';
    const rawDepartment = (formData.get('department') as string) || 'MCA';
    const rawClassName = (formData.get('class_name') as string) || 'Sem-3';
    const studentName = rawStudentName.trim().slice(0, 120) || 'Kaveri Patil';
    const department = rawDepartment.trim().slice(0, 80) || 'MCA';
    const className = rawClassName.trim().slice(0, 80) || 'Sem-3';
    const file = formData.get('file') as File | null;

    if (!file || typeof file.arrayBuffer !== 'function') {
      return NextResponse.json({ success: false, message: 'Resume file is required' }, { status: 400 });
    }

    // 7 MB Limit Check
    const MAX_SIZE = 7 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ success: false, message: 'File size must be less than 7 MB' }, { status: 400 });
    }

    const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];
    const fileExtension = path.extname(file.name || '').toLowerCase();
    const fileMime = (file.type || '').toLowerCase().trim();

    if (!allowedExtensions.includes(fileExtension) || (fileMime && !ALLOWED_MIME_TYPES.has(fileMime))) {
      return NextResponse.json({ 
        success: false, 
        message: 'Security Alert: Sirf .pdf, .jpg, .jpeg, .png files allowed hain!' 
      }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

    // Check existing resumes for this student or matching file_hash
    const [existingResumes]: any = await db.query(
      'SELECT * FROM student_resumes WHERE student_name = ? OR file_hash = ?',
      [studentName, fileHash]
    );

    const uploadDir = path.resolve(process.cwd(), 'public/uploads/resumes');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Delete old physical files and conflicting records so replacement never hits UNIQUE conflict
    if (existingResumes && existingResumes.length > 0) {
      for (const oldRes of existingResumes) {
        if (typeof oldRes.file_path === 'string' && oldRes.file_path.trim()) {
          const normalizedRelative = oldRes.file_path.replace(/^\/+/, '').replace(/^public\//i, '');
          const oldFilePath = path.resolve(process.cwd(), 'public', normalizedRelative);
          if (oldFilePath.startsWith(uploadDir + path.sep) && fs.existsSync(oldFilePath)) {
            fs.unlinkSync(oldFilePath);
          }
        }
      }
      await db.query('DELETE FROM student_resumes WHERE student_name = ? OR file_hash = ?', [studentName, fileHash]);
    }

    const safeOriginalName = path.basename(file.name || 'resume.pdf').replace(/[^a-zA-Z0-9_.-]/g, '_');
    const fileName = `${Date.now()}-${fileHash.substring(0, 8)}-${safeOriginalName}`;
    const filePath = path.join(uploadDir, fileName);
    fs.writeFileSync(filePath, buffer);

    const dbFilePath = `/uploads/resumes/${fileName}`;

    // Insert new record
    await db.query(
      'INSERT INTO student_resumes (student_name, department, class_name, file_path, file_hash) VALUES (?, ?, ?, ?, ?)',
      [studentName, department, className, dbFilePath, fileHash]
    );

    await safeAuditLog({
      action: 'STUDENT_RESUME_UPLOADED',
      target: dbFilePath,
      details: {
        studentName,
        department,
        className,
        sha256: fileHash,
      },
    });

    return NextResponse.json({ 
      success: true, 
      status: 'SUCCESS',
      message: 'Resume uploaded & successfully replaced previous record!',
      filePath: dbFilePath,
      domain: department
    });

  } catch (error: any) {
    console.error('POST Resume Error:', error);
    const detailMsg = error?.sqlMessage || error?.message || 'Resume upload failed on server';
    return NextResponse.json(
      { success: false, message: detailMsg, error: detailMsg, code: error?.code || null },
      { status: 500 }
    );
  }
}