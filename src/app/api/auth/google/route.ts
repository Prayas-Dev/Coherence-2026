/**
 * Google OAuth2 - Step 1: Redirect to consent screen
 * GET /api/auth/google → redirects to Google sign-in
 * One-time use to obtain a refresh token.
 */

import { NextResponse } from "next/server";
import { getAuthUrl } from "@/services/gmailService";

export async function GET() {
    try {
        const authUrl = getAuthUrl();
        return NextResponse.redirect(authUrl);
    } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to generate auth URL";
        return NextResponse.json({ ok: false, error: msg }, { status: 500 });
    }
}
