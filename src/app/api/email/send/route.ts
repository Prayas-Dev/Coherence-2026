/**
 * Email Send API - MVC: Route + Controller
 * POST /api/email/send
 * Body: { to, subject, body }
 * Sends an email via Gmail API and logs it in the email_logs table.
 */

import { NextRequest, NextResponse } from "next/server";
import { sendEmail } from "@/services/gmailService";
import { initDatabase } from "@/database/init";

// Ensure DB is initialized
initDatabase();

export async function POST(request: NextRequest) {
    try {
        const reqBody = (await request.json()) as {
            to?: string;
            subject?: string;
            body?: string;
            leadId?: number;
            campaignId?: number;
        };

        const to = typeof reqBody.to === "string" ? reqBody.to.trim() : "";
        const subject = typeof reqBody.subject === "string" ? reqBody.subject.trim() : "";
        const body = typeof reqBody.body === "string" ? reqBody.body.trim() : "";

        if (!to || !subject || !body) {
            return NextResponse.json(
                { ok: false, error: "'to', 'subject', and 'body' are required." },
                { status: 400 }
            );
        }

        // Basic email format check
        if (!to.includes("@")) {
            return NextResponse.json(
                { ok: false, error: "Invalid email address." },
                { status: 400 }
            );
        }

        // Send via Gmail API
        const messageId = await sendEmail({ to, subject, body });

        // Log to database (only if a valid leadId is provided)
        if (reqBody.leadId) {
            const { createEmailLog } = await import("@/models/EmailLog");
            createEmailLog({
                leadId: reqBody.leadId,
                campaignId: reqBody.campaignId ?? null,
                message: `Subject: ${subject}\n\n${body}`,
                status: "sent",
            });
        }

        return NextResponse.json({
            ok: true,
            messageId,
            message: `Email sent to ${to}`,
        });
    } catch (err) {
        console.error("POST /api/email/send error:", err);
        const msg = err instanceof Error ? err.message : "Failed to send email";
        return NextResponse.json({ ok: false, error: msg }, { status: 500 });
    }
}
