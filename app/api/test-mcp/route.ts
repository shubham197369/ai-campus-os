import { NextResponse } from 'next/server';
import { executeUniversalMCPOperation } from '@/lib/mcpMasterEngine';

export async function GET() {
  try {
    // Question Paper context ke saath MCP Master Engine ko call kar rahe hain
    const mcpResponse = await executeUniversalMCPOperation('question_paper', {
      subject: 'Data Structures & Algorithms',
      difficulty: 'Medium',
      topic: 'Binary Search Trees & Graphs'
    });

    return NextResponse.json({
      status: 'MCP Master Engine Online 🚀',
      result: mcpResponse
    });
  } catch (error: any) {
    return NextResponse.json({
      status: 'MCP Test Failed ❌',
      error: error.message
    }, { status: 500 });
  }
}