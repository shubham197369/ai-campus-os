import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    success: true,
    notifications: [],
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    return NextResponse.json({
      success: true,
      notification: body ?? null,
    });
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
}