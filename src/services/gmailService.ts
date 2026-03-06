/**
 * Gmail Service - MVC: Service layer
 * Handles Google OAuth2 authentication and email sending via Gmail API.
 */

import { google } from "googleapis";

const SCOPES = ["https://www.googleapis.com/auth/gmail.send"];

/**
 * Create an OAuth2 client from environment variables.
 */
export function getOAuth2Client() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || "http://localhost:3000/api/auth/google/callback";

    if (!clientId || !clientSecret) {
        throw new Error(
            "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set in .env.local"
        );
    }

    return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

/**
 * Generate the Google consent screen URL for one-time authorization.
 */
export function getAuthUrl(): string {
    const oauth2Client = getOAuth2Client();
    return oauth2Client.generateAuthUrl({
        access_type: "offline",
        scope: SCOPES,
        prompt: "consent", // Force consent to always get refresh_token
    });
}

/**
 * Exchange an authorization code for access + refresh tokens.
 */
export async function getTokensFromCode(code: string) {
    const oauth2Client = getOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);
    return tokens;
}

/**
 * Build a RFC 2822 MIME message and base64url-encode it.
 */
function buildRawEmail({
    to,
    subject,
    body,
    from,
}: {
    to: string;
    subject: string;
    body: string;
    from?: string;
}): string {
    const headers = [
        from ? `From: ${from}` : "",
        `To: ${to}`,
        `Subject: ${subject}`,
        "MIME-Version: 1.0",
        'Content-Type: text/html; charset="UTF-8"',
    ].filter(Boolean);

    // RFC 2822: blank line separates headers from body — must NOT be filtered out
    const lines = [...headers, "", body].join("\r\n");

    // Base64url encode (replace +/ with -_ and remove =)
    return Buffer.from(lines)
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

/**
 * Send an email via Gmail API using the stored refresh token.
 * Returns the Gmail message ID on success.
 */
export async function sendEmail({
    to,
    subject,
    body,
    from,
}: {
    to: string;
    subject: string;
    body: string;
    from?: string;
}): Promise<string> {
    const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
    if (!refreshToken) {
        throw new Error(
            "GOOGLE_REFRESH_TOKEN is not set. Complete the OAuth flow at /api/auth/google first."
        );
    }

    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ refresh_token: refreshToken });

    const gmail = google.gmail({ version: "v1", auth: oauth2Client });

    const raw = buildRawEmail({ to, subject, body, from });

    const response = await gmail.users.messages.send({
        userId: "me",
        requestBody: { raw },
    });

    const messageId = response.data.id;
    if (!messageId) {
        throw new Error("Gmail API returned no message ID");
    }

    return messageId;
}
