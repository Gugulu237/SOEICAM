import type { NextRequest } from "next/server";

// Keep the browser on its own host and port, including behind a reverse proxy.
// Requests for the Markdown homepage are already handled by the proxy.
export function GET(request: NextRequest) {
  return new Response(null, {
    status: 308,
    headers: { Location: "/fr" + request.nextUrl.search, Vary: "Accept" },
  });
}
