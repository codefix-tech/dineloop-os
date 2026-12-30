import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export interface BrandedEmailParams {
  restaurantName: string;
  restaurantLogoDataUrl?: string | null;
  replyToEmail?: string | null;
  toEmail: string;
  subject: string;
  message: string;
  couponCode: string;
  discountLabel: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function extractSenderAddress(configuredFrom?: string): string {
  if (!configuredFrom) return "noreply@dineloop.store";
  const match = configuredFrom.match(/<([^>]+)>/);
  return (match?.[1] ?? configuredFrom).trim() || "noreply@dineloop.store";
}

/**
 * Sends a restaurant-branded HTML offer email via Resend.
 * Uses the restaurant's own name as sender display name, their uploaded logo
 * in the email header, and their contactEmail as Reply-To.
 */
export async function sendBrandedCampaignEmail(
  params: BrandedEmailParams,
): Promise<{ ok: boolean; provider: "resend" | "mock" }> {
  if (!env.RESEND_API_KEY) {
    logger.info(
      { toEmail: params.toEmail, restaurantName: params.restaurantName },
      "Mock branded campaign email dispatched (RESEND_API_KEY not set)",
    );
    return { ok: true, provider: "mock" };
  }

  const senderEmail = extractSenderAddress(env.RESEND_FROM_EMAIL);
  const safeName = params.restaurantName.replace(/[<>"]/g, "").trim() || "DineLoop Partner";
  const fromHeader = `${safeName} <${senderEmail}>`;

  const logoBlock = params.restaurantLogoDataUrl
    ? `<img src="${params.restaurantLogoDataUrl}" alt="${escapeHtml(safeName)}" style="width:56px;height:56px;border-radius:14px;object-fit:cover;border:1px solid #e2e8f0;margin-bottom:12px;" />`
    : `<div style="display:inline-block;width:52px;height:52px;line-height:52px;border-radius:14px;background:#064e3b;color:#ffffff;font-weight:800;font-size:22px;text-align:center;margin-bottom:12px;">${escapeHtml(safeName.charAt(0).toUpperCase())}</div>`;

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;background:#f8fafc;padding:24px;">
      <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:20px;padding:28px;">
        <div style="text-align:center;border-bottom:1px solid #f1f5f9;padding-bottom:18px;">
          ${logoBlock}
          <h1 style="margin:0;font-size:20px;color:#0f172a;">${escapeHtml(safeName)}</h1>
        </div>
        <p style="margin:20px 0;font-size:15px;line-height:1.6;color:#334155;">
          ${escapeHtml(params.message)}
        </p>
        <div style="background:#ecfdf5;border:1px dashed #059669;border-radius:14px;padding:16px;text-align:center;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#065f46;">
            ${escapeHtml(params.discountLabel)}
          </div>
          <div style="margin-top:6px;font-family:monospace;font-size:22px;font-weight:800;letter-spacing:0.12em;color:#0f172a;">
            ${escapeHtml(params.couponCode)}
          </div>
          <div style="margin-top:6px;font-size:12px;color:#475569;">
            Show this code at the counter on your visit.
          </div>
        </div>
      </div>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromHeader,
        to: [params.toEmail],
        ...(params.replyToEmail ? { reply_to: params.replyToEmail } : {}),
        subject: params.subject,
        html,
        text: `${safeName}: ${params.message}\n\nOffer: ${params.discountLabel}\nCode: ${params.couponCode}`,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      logger.warn(
        { status: res.status, errText: errText.slice(0, 160), toEmail: params.toEmail },
        "Branded campaign email failed",
      );
      return { ok: false, provider: "resend" };
    }

    return { ok: true, provider: "resend" };
  } catch (err) {
    logger.warn({ err, toEmail: params.toEmail }, "Branded campaign email request errored");
    return { ok: false, provider: "resend" };
  }
}
