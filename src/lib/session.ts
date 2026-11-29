import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { emptyProfile } from "./profile";
import { getProfile, saveProfile } from "./db";

export const COOKIE = "tj_uid";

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
export function withSession<T>(
  req: NextRequest,
  handler: (session: Session) => Promise<T> | T,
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
