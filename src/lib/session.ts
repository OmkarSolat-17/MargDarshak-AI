import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { emptyProfile } from "./profile";
import { getProfile, saveProfile } from "./db";

export const COOKIE = "tj_uid";

/**
 * Records that this session was seeded with demo data.
 *
 * On serverless hosts each instance has its own /tmp, so a session written by
 * one instance can be invisible to the next. Verified on the live Vercel
 * deployment: /api/state returned the full demo profile while /api/resume-lab,
 * moments later, reported no resume on file.
 *
 * The cookie travels with the request, so any instance can tell that this
 * visitor had the demo loaded and rebuild it. Real users who imported their
 * own resume never get this cookie and are never silently overwritten.
 */
export const SEED_COOKIE = "tj_seed";

export interface Session {
  userId: string;
  isNew: boolean;
}

export function resolveSession(req: NextRequest): Session {
  const existing = req.cookies.get(COOKIE)?.value;
  if (existing && /^[0-9a-f-]{36}$/i.test(existing)) {
    if (!getProfile(existing)) saveProfile(emptyProfile(existing));
    return { userId: existing, isNew: false };
  }
  const userId = randomUUID();
  saveProfile(emptyProfile(userId));
  return { userId, isNew: true };
}

/** Wraps a handler so every response carries the anonymous session cookie. */
export interface SessionOpts {
  extraCookies?: { name: string; value: string }[];
}

export function withSession<T>(
  req: NextRequest,
  handler: (session: Session) => Promise<T> | T,
  opts: SessionOpts = {},
): Promise<NextResponse> {
  const session = resolveSession(req);
  return Promise.resolve(handler(session))
    .then((body) => {
      const res = NextResponse.json(body as object);
      res.cookies.set(COOKIE, session.userId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
      for (const c of opts.extraCookies ?? []) {
        res.cookies.set(c.name, c.value, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 365,
        });
      }
      return res;
    })
    .catch((err: Error) => {
      console.error("[margdarshak] route error:", err);
      const res = NextResponse.json({ error: err.message || "Something went wrong" }, { status: 500 });
      res.cookies.set(COOKIE, session.userId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
      return res;
    });
}
