import { NextResponse, type NextRequest } from 'next/server';

/**
 * The finding-review tool is a local, single-user utility: it has no auth,
 * lists every scan in scan-results/, and reads source files from absolute
 * paths recorded in them. Deployed alongside the webhook it would hand all
 * of that to anyone with the URL, so in production it answers 404 unless
 * REVIEW_TOOL_ENABLED=1 is set deliberately (behind your own auth).
 */
export function middleware(_req: NextRequest): NextResponse {
  const enabled =
    process.env.NODE_ENV !== 'production' || process.env.REVIEW_TOOL_ENABLED === '1';
  return enabled ? NextResponse.next() : new NextResponse(null, { status: 404 });
}

export const config = {
  matcher: ['/review/:path*', '/api/review/:path*', '/api/scans/:path*', '/api/scan-file/:path*'],
};
