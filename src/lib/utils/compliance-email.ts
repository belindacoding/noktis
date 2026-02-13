import { getResend } from "@/lib/resend";
import { db } from "@/db";
import { aiInsights } from "@/db/schema";
import { eq } from "drizzle-orm";

interface AlertEmailParams {
  alertId: string;
  severity: string;
  message: string;
  alertType: string;
  metadata?: Record<string, unknown>;
}

interface AccountInfo {
  id: string;
  name: string;
  propFirm: string | null;
}

/**
 * Send a compliance email for critical alerts via Resend.
 *
 * - Only sends for severity === 'critical'
 * - Dedup: skips if metadata.emailSentAt is already set on this alert
 * - Updates metadata.emailSentAt after successful send
 * - Wrapped in try/catch — email failure must NOT break the webhook
 */
export async function sendComplianceEmail(
  userEmail: string,
  userName: string | null,
  alert: AlertEmailParams,
  account: AccountInfo
) {
  // Only send for critical alerts
  if (alert.severity !== "critical") return;

  try {
    // Check if email was already sent for this alert row
    const existing = await db.query.aiInsights.findFirst({
      where: eq(aiInsights.id, alert.alertId),
    });

    const meta = (existing?.metadata ?? {}) as Record<string, unknown>;
    if (meta.emailSentAt) return;

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://noktis.ai";
    const firmLabel = account.propFirm?.toUpperCase() ?? "Prop Firm";
    const displayName = userName ?? "Trader";

    await getResend().emails.send({
      from: "Noktis Alerts <alerts@noktis.ai>",
      to: userEmail,
      subject: `[Noktis] ${alert.message}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 0;">
          <div style="background: #1c1c1e; border-radius: 12px; overflow: hidden;">
            <div style="background: #dc2626; padding: 16px 24px;">
              <h1 style="color: #fff; font-size: 16px; margin: 0; font-weight: 600;">
                Compliance Alert
              </h1>
            </div>
            <div style="padding: 24px;">
              <p style="color: #f5f5f5; font-size: 14px; line-height: 1.6; margin: 0 0 16px;">
                Hi ${displayName},
              </p>
              <p style="color: #f5f5f5; font-size: 14px; line-height: 1.6; margin: 0 0 16px;">
                <strong style="color: #fca5a5;">${alert.message}</strong>
              </p>
              <div style="background: #2c2c2e; border-radius: 8px; padding: 16px; margin: 0 0 20px;">
                <p style="color: #a1a1aa; font-size: 12px; margin: 0 0 4px;">Account</p>
                <p style="color: #f5f5f5; font-size: 14px; font-weight: 600; margin: 0;">
                  ${account.name} · ${firmLabel}
                </p>
              </div>
              <a href="${appUrl}/prop-firm?accountId=${account.id}"
                style="display: inline-block; background: #3b82f6; color: #fff; text-decoration: none; padding: 10px 24px; border-radius: 6px; font-size: 13px; font-weight: 600;">
                View Compliance Dashboard
              </a>
            </div>
          </div>
          <p style="color: #71717a; font-size: 11px; text-align: center; margin-top: 16px;">
            Noktis · Prop firm compliance is safety-critical.
          </p>
        </div>
      `,
    });

    // Mark email as sent
    await db
      .update(aiInsights)
      .set({
        metadata: { ...meta, emailSentAt: new Date().toISOString() },
      })
      .where(eq(aiInsights.id, alert.alertId));
  } catch (err) {
    // Email failure must NOT break the webhook
    console.error("[compliance-email] Failed to send:", err);
  }
}
