import type { NextRequest } from "next/server";
import { API_URL, ATTENDEE_COOKIE } from "@/lib/api";

// Same-origin proxy for the attendee session only. /verify-payment's Set-Cookie is relayed onto this site,
// so the HTTP-only cookie is first-party wherever the API is hosted; /attendee/* gets it back as a Bearer
// token. Every other call still goes from the browser straight to the API.
const ROUTES = new Set(["POST bookings/verify-payment", "GET attendee/me", "POST attendee/logout"]);

async function forward(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  if (!ROUTES.has(`${req.method} ${path}`)) return Response.json({ error: "Not found" }, { status: 404 });

  const token = req.cookies.get(ATTENDEE_COOKIE)?.value;
  if (path === "attendee/me" && !token) return Response.json({ error: "Unauthorized" }, { status: 401 }); // signed out: no API round trip

  const body = req.method === "POST" ? await req.text() : undefined;
  try {
    const res = await fetch(`${API_URL}/api/${path}`, {
      method: req.method,
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { "content-type": "application/json" } : {}) },
      body,
      cache: "no-store",
    });
    const headers = new Headers({ "content-type": res.headers.get("content-type") ?? "application/json", "cache-control": "no-store" });
    for (const c of res.headers.getSetCookie()) headers.append("set-cookie", c); // payment sets it, logout clears it
    return new Response(res.body, { status: res.status, headers });
  } catch {
    return Response.json({ error: "Can't reach the booking server. Check your connection and try again." }, { status: 502 });
  }
}

export { forward as GET, forward as POST };
