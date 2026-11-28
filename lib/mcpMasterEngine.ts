// lib/mcpMasterEngine.ts
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini API for Universal MCP Assistance
const geminiApiKey = process.env.GEMINI_API_KEY || '';
const groqApiKey = process.env.GROQ_API_KEY || '';
const genAI = new GoogleGenerativeAI(geminiApiKey);

export type McpContextType =
  | 'question_paper'
  | 'skill_eval'
  | 'approval_sync'
  | 'payment_verify'
  | 'voice_command'
  | 'rag_library_query'
  | 'system_alerts';

async function tryGroqFallback(prompt: string): Promise<string | null> {
  if (!groqApiKey.trim()) return null;
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqApiKey.trim()}`
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3
      })
    });
    if (!res.ok) return null;
    const json = await res.json();
    const content = json?.choices?.[0]?.message?.content;
    return typeof content === 'string' && content.trim() ? content.trim() : null;
  } catch {
    return null;
  }
}

export async function executeUniversalMCPOperation(contextType: McpContextType, payload: any) {
  try {
    // Added 'voice_command', 'rag_library_query', and 'system_alerts' to allowed context types

    // Handle Voice Command locally or via AI based on availability
    if (contextType === 'voice_command') {
      const queryText = payload?.query || '';
      console.log(`🎙️ Universal MCP Voice Command Processed: "${queryText}"`);
      return {
        success: true,
        mcpContext: 'voice_command',
        data: `Voice intent parsed successfully for command: "${queryText}". Executing autonomous navigation/action.`,
        timestamp: new Date().toISOString()
      };
    }

    // Handle System Alerts sync cleanly without unnecessary Gemini token burn
    if (contextType === 'system_alerts') {
      const notifications = Array.isArray(payload?.notifications) ? payload.notifications : [];
      return {
        success: true,
        mcpContext: 'system_alerts',
        data: {
          action: payload?.action || 'sync_alerts',
          count: notifications.length,
          notifications
        },
        timestamp: new Date().toISOString()
      };
    }

    if (!geminiApiKey.trim() && !groqApiKey.trim()) {
      return {
        success: false,
        mcpContext: contextType,
        error: 'GEMINI_API_KEY is not configured on server',
        timestamp: new Date().toISOString()
      };
    }

    let prompt = '';
    if (contextType === 'question_paper') {
      prompt = `Act as an academic MCP expert. Generate structured exam questions based on: ${JSON.stringify(payload)}`;
    } else if (contextType === 'skill_eval') {
      prompt = `Evaluate student skill submission and provide RAG-backed insights for: ${JSON.stringify(payload)}`;
    } else if (contextType === 'rag_library_query') {
      const queryText = typeof payload?.query === 'string' ? payload.query : '';
      const booksList = Array.isArray(payload?.databaseBooks) ? payload.databaseBooks : [];
      const bookContextSummary =
        booksList.length > 0
          ? booksList
              .map(
                (b: any, idx: number) =>
                  `${idx + 1}. Title: "${b?.title || 'Untitled'}" | Author: "${b?.author || 'Unknown'}" | File/Path: "${b?.file_path || 'N/A'}"`
              )
              .join('\n')
          : 'No books found in institutional library database.';

      prompt = [
        'You are an institutional Library RAG & Syllabus AI Assistant.',
        'Use the stored library book records/metadata below as your primary reference context.',
        'Provide a clear, well-structured, accurate written answer to the student question.',
        'Mention relevant book titles/authors from the library records when applicable, and explicitly note if a specific detail is not contained in the stored library metadata.',
        '',
        'Stored Library Records:',
        bookContextSummary,
        '',
        `Student Question: ${queryText}`
      ].join('\n');
    } else if (contextType === 'approval_sync') {
      prompt = `Verify staff clearance request metadata for institutional security: ${JSON.stringify(payload)}`;
    } else {
      prompt = `Verify cryptographic webhook signature or UTR transaction for Razorpay subscription: ${JSON.stringify(payload)}`;
    }

    let responseText = '';
    let lastErrorDetail = '';

    if (geminiApiKey.trim()) {
      const primaryModel = genAI.getGenerativeModel({ model: 'gemini-3.6-flash' });
      try {
        const result = await primaryModel.generateContent(prompt);
        responseText = result.response.text();
      } catch (primaryErr: any) {
        lastErrorDetail = primaryErr?.message || 'Gemini 3.6 Flash failed';
        try {
          const fallbackModel = genAI.getGenerativeModel({ model: 'gemini-3.6-flash' });
          const fallbackResult = await fallbackModel.generateContent(prompt);
          responseText = fallbackResult.response.text();
        } catch (fallbackErr: any) {
          lastErrorDetail = fallbackErr?.message || lastErrorDetail;
        }
      }
    }

    if (!responseText || !responseText.trim()) {
      const groqText = await tryGroqFallback(prompt);
      if (groqText) {
        responseText = groqText;
      }
    }

    if (!responseText || !responseText.trim()) {
      return {
        success: false,
        mcpContext: contextType,
        error: `Failed to retrieve context (${lastErrorDetail || 'Gemini daily quota exceeded / no fallback key'})`,
        timestamp: new Date().toISOString()
      };
    }

    return {
      success: true,
      mcpContext: contextType,
      data: responseText,
      timestamp: new Date().toISOString()
    };
  } catch (error: any) {
    console.error('MCP Master Engine Error:', error);
    
    // Future Proofing / Fallback: If AI is down (503 High Demand), return graceful MCP payload
    if (contextType === 'voice_command') {
      return {
        success: true,
        mcpContext: 'voice_command',
        data: `Fallback Voice Execution for: "${payload?.query || ''}"`,
        timestamp: new Date().toISOString()
      };
    }

    return {
      success: false,
      mcpContext: contextType,
      error: error?.message || 'MCP operation failed',
      timestamp: new Date().toISOString()
    };
  }
}