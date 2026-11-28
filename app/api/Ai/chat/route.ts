import { NextResponse } from 'next/server';
import { verifySessionFromRequest } from '@/lib/auth-session';
import { recordAuditLog } from '@/lib/audit-log';

export async function POST(req: Request) {
  try {
    const { message, context } = await req.json();

    if (typeof message !== 'string' || !message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    const cleanMessage = message.trim();
    const cleanContext = typeof context === 'string' && context.trim() ? context.trim() : 'General Student Growth';
    const session = verifySessionFromRequest(req);

    // Check if API key exists in environment
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      // Fallback structured dynamic response if API Key is not set in .env yet
      return NextResponse.json({
        reply: `[System Engine]: Processed your request "${cleanMessage}". Please configure GEMINI_API_KEY in .env.local for full live AI streaming.`
      });
    }

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `You are an AI Career Mentor for a college student. Context: ${cleanContext}. User query: ${cleanMessage}`
          }]
        }]
      })
    });

    const data = await response.json();

    if (!response.ok || data?.error) {
      console.error('Gemini Career Mentor API error:', data?.error || response.statusText);
      return NextResponse.json({
        reply: `[System Engine]: Unable to generate a live AI response right now for "${cleanMessage}". Please try again shortly.`
      });
    }

    const aiReply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Unable to process response at the moment.";

    if (session) {
      await recordAuditLog({
        actorId: session.id ?? null,
        actorEmail: session.email ?? null,
        actorRole: session.role || 'unknown',
        action: 'AI_CAREER_MENTOR_QUERY',
        target: cleanContext.slice(0, 120),
        details: {
          promptLength: cleanMessage.length,
        },
      });
    }

    return NextResponse.json({ reply: aiReply });

  } catch (error) {
    return NextResponse.json({ error: 'AI Processing Failed' }, { status: 500 });
  }
}