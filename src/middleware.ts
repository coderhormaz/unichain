import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(req: NextRequest) {
  // For now, we'll handle authentication client-side in the components
  // This middleware can be extended later for server-side protection
  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*']
}