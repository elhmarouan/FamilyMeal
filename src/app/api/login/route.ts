import { NextResponse } from "next/server";

const COOKIE_NAME = "family_auth";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export async function POST(request: Request) {
  const { password } = await request.json();

  const expectedPassword = process.env.FAMILY_PASSWORD;
  const secret = process.env.FAMILY_AUTH_SECRET;

  if (!expectedPassword || !secret) {
    return NextResponse.json(
      { error: "Auth non configurée sur le serveur" },
      { status: 500 }
    );
  }

  if (password !== expectedPassword) {
    return NextResponse.json({ error: "Mot de passe incorrect" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE_NAME, secret, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });

  return response;
}
