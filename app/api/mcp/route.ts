import { NextRequest, NextResponse } from 'next/server';
import { executeUniversalMCPOperation } from '@/lib/mcpMasterEngine';
import { isAdminRole, verifySessionFromRequest } from '@/lib/auth-session';
import { recordAuditLog } from '@/lib/audit-log';

const ALLOWED_CONTEXTS = [
  'question_paper',
  'skill_eval',
  'approval_sync',
  'payment_verify',
  'voice_command',
  'rag_library_query',
  'system_alerts',
] as const;

type AllowedContextType = (typeof ALLOWED_CONTEXTS)[number];

export async function GET(req: NextRequest) {
  return NextResponse.json({ 
    success: true, 
    message: 'Universal MCP Master Engine API is active and running smoothly.' 
  });
}

export async function POST(req: NextRequest) {
  try {
    const { contextType, payload } = await req.json();

    if (!contextType || !payload) {
      return NextResponse.json({ success: false, message: 'Context type and payload are required' }, { status: 400 });
    }

    if (!ALLOWED_CONTEXTS.includes(contextType as AllowedContextType)) {
      return NextResponse.json({ success: false, message: 'Invalid MCP contextType' }, { status: 400 });
    }

    const session = verifySessionFromRequest(req);
    const normalizedRole = String(session?.role || '').toLowerCase().trim();

    if (contextType === 'approval_sync' || contextType === 'payment_verify') {
      if (!session) {
        return NextResponse.json({ success: false, message: 'Unauthorized: Valid session required' }, { status: 401 });
      }
      if (!isAdminRole(session.role)) {
        return NextResponse.json({ success: false, message: 'Forbidden: Admin or Principal access required' }, { status: 403 });
      }
    }

    if (contextType === 'question_paper') {
      if (!session) {
        return NextResponse.json({ success: false, message: 'Unauthorized: Valid session required' }, { status: 401 });
      }
      if (!isAdminRole(session.role) && normalizedRole !== 'teacher_hod') {
        return NextResponse.json({ success: false, message: 'Forbidden: Faculty or Admin access required' }, { status: 403 });
      }
    }

    // Normalize RAG library payload so MCP engine receives clear book & query context
    const normalizedPayload =
      contextType === 'rag_library_query'
        ? {
            ...payload,
            query: typeof payload?.query === 'string' ? payload.query : '',
            databaseBooks: Array.isArray(payload?.databaseBooks) ? payload.databaseBooks : [],
            useDatabaseDocuments: true,
          }
        : payload;

    // Call the Universal MCP Master Engine (Supports voice_command, rag_library_query, and other contexts)
    const mcpResult = await executeUniversalMCPOperation(contextType, normalizedPayload);

    if (contextType === 'approval_sync' || contextType === 'payment_verify' || contextType === 'question_paper') {
      await recordAuditLog({
        actorId: session?.id ?? null,
        actorEmail: session?.email ?? null,
        actorRole: session?.role || 'unknown',
        action: `MCP_${contextType.toUpperCase()}`,
        target: typeof payload?.target === 'string' ? payload.target : contextType,
        details: {
          success: Boolean(mcpResult?.success),
        },
      });
    }

    return NextResponse.json(mcpResult);
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}