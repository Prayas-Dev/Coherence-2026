/**
 * Google OAuth2 - Step 2: Handle callback
 * GET /api/auth/google/callback?code=...
 * Exchanges code for tokens and displays the refresh token
 * so the user can copy it into .env.local.
 */

import { NextRequest, NextResponse } from "next/server";
import { getTokensFromCode } from "@/services/gmailService";

export async function GET(request: NextRequest) {
    const code = request.nextUrl.searchParams.get("code");

    if (!code) {
        return NextResponse.json(
            { ok: false, error: "No authorization code received from Google." },
            { status: 400 }
        );
    }

    try {
        const tokens = await getTokensFromCode(code);

        // Return an HTML page showing the refresh token for easy copying
        const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Google OAuth - Success</title>
        <style>
          body { font-family: system-ui, sans-serif; max-width: 700px; margin: 60px auto; padding: 20px; background: #0a0a0a; color: #ededed; }
          h1 { color: #4ade80; }
          .token-box { background: #1a1a2e; border: 1px solid #333; border-radius: 8px; padding: 16px; margin: 16px 0; word-break: break-all; font-family: monospace; font-size: 13px; }
          .label { color: #888; font-size: 12px; text-transform: uppercase; margin-bottom: 4px; }
          .instructions { background: #1a2e1a; border: 1px solid #2d5a2d; border-radius: 8px; padding: 16px; margin-top: 24px; }
          .instructions h3 { color: #4ade80; margin-top: 0; }
          code { background: #333; padding: 2px 6px; border-radius: 4px; font-size: 13px; }
          a { color: #60a5fa; }
        </style>
      </head>
      <body>
        <h1>✅ Gmail Authorization Successful!</h1>
        <p>Your Google account has been authorized. Copy the values below into your <code>.env.local</code> file.</p>

        <div class="token-box">
          <div class="label">Refresh Token</div>
          <div>${tokens.refresh_token || "⚠️ No refresh token received — you may have already authorized. Revoke access at https://myaccount.google.com/permissions and try again."}</div>
        </div>

        ${tokens.access_token ? `
        <div class="token-box">
          <div class="label">Access Token (temporary, for reference only)</div>
          <div>${tokens.access_token}</div>
        </div>
        ` : ""}

        <div class="instructions">
          <h3>Next Steps:</h3>
          <ol>
            <li>Open <code>.env.local</code> in your project root</li>
            <li>Add or update: <code>GOOGLE_REFRESH_TOKEN=${tokens.refresh_token || "YOUR_TOKEN_HERE"}</code></li>
            <li>Restart the dev server (<code>Ctrl+C</code> then <code>npm run dev</code>)</li>
            <li>You're ready to send emails! Test at <a href="/api/email/send">/api/email/send</a></li>
          </ol>
        </div>
      </body>
      </html>
    `;

        return new NextResponse(html, {
            status: 200,
            headers: { "Content-Type": "text/html" },
        });
    } catch (err) {
        const msg = err instanceof Error ? err.message : "Token exchange failed";
        return NextResponse.json({ ok: false, error: msg }, { status: 500 });
    }
}
