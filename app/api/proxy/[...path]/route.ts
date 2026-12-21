// Server-side proxy: the browser talks to this Vercel app over HTTPS,
// and this route forwards the request to the bot API (plain HTTP) on the server.
// Browsers block HTTPS pages from calling HTTP APIs, but server-to-server calls are fine.
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BACKEND_ORIGIN = process.env.BACKEND_ORIGIN || "http://ultimate.wisp.uno:13504";

async function forward(req: NextRequest, params: { path: string[] }) {
  const target = `${BACKEND_ORIGIN}/${params.path.join("/")}${req.nextUrl.search}`;

  const headers = new Headers();
  const contentType = req.headers.get("content-type");
  const auth = req.headers.get("authorization");
  const apiKey = req.headers.get("x-api-key");
  if (contentType) headers.set("content-type", contentType);
  if (auth) headers.set("authorization", auth);
  if (apiKey) headers.set("x-api-key", apiKey);

  const hasBody = !["GET", "HEAD"].includes(req.method);
  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body: hasBody ? await req.arrayBuffer() : undefined,
      cache: "no-store",
    });
    const out = new NextResponse(upstream.body, { status: upstream.status });
    const ct = upstream.headers.get("content-type");
    if (ct) out.headers.set("content-type", ct);
    return out;
  } catch {
    return NextResponse.json({ error: "Bot API is unreachable" }, { status: 502 });
  }
}

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(req: NextRequest, ctx: Ctx) { return forward(req, await ctx.params); }
export async function POST(req: NextRequest, ctx: Ctx) { return forward(req, await ctx.params); }
export async function PUT(req: NextRequest, ctx: Ctx) { return forward(req, await ctx.params); }
export async function PATCH(req: NextRequest, ctx: Ctx) { return forward(req, await ctx.params); }
export async function DELETE(req: NextRequest, ctx: Ctx) { return forward(req, await ctx.params); }
