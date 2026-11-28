import { NextResponse } from 'next/server';
import { verifySessionFromRequest } from '@/lib/auth-session';

export async function GET(req: Request) {
  try {
    // Touching request headers keeps this handler dynamic under cacheComponents
    void req.headers.get('cookie');

    const session = verifySessionFromRequest(req);
    if (!session) {
      return NextResponse.json(
        { authenticated: false, user: null },
        {
          status: 401,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          },
        }
      );
    }

    return NextResponse.json(
      {
        authenticated: true,
        user: {
          id: session.id,
          name: session.username,
          email: session.email,
          role: session.role,
        },
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (error) {
    console.error('GET /api/auth/me Error:', error);
    return NextResponse.json(
      { authenticated: false, user: null },
      {
        status: 401,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  }
}