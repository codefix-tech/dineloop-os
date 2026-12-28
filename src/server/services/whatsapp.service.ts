import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export interface SendTemplateParams {
  toPhoneE164: string;
  templateName: string;
  variables: string[];
  bodyText?: string;
  contentSid?: string;
  restaurantPhoneId?: string | null;
}

export interface SendTemplateResult {
  providerMessageId: string;
}

export interface WhatsAppProvider {
  sendTemplate(params: SendTemplateParams): Promise<SendTemplateResult>;
}

class MockWhatsAppProvider implements WhatsAppProvider {
  async sendTemplate(params: SendTemplateParams): Promise<SendTemplateResult> {
    const providerMessageId = `mock_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    logger.info(
      {
        provider: "mock",
        templateName: params.templateName,
        variablesCount: params.variables.length,
        providerMessageId,
      },
      "Dispatched mock WhatsApp template",
    );
    return { providerMessageId };
  }
}

class MetaCloudWhatsAppProvider implements WhatsAppProvider {
  async sendTemplate(params: SendTemplateParams): Promise<SendTemplateResult> {
    const phoneNumberId = params.restaurantPhoneId || env.WHATSAPP_PHONE_NUMBER_ID;
    const accessToken = env.WHATSAPP_ACCESS_TOKEN;

    if (!phoneNumberId || !accessToken) {
      throw new Error("Meta WhatsApp credentials are not configured");
    }

    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: params.toPhoneE164.replace("+", ""),
        type: "template",
        template: {
          name: params.templateName,
          language: { code: "en" },
          components: [
            {
              type: "body",
              parameters: params.variables.map((text) => ({ type: "text", text })),
            },
          ],
        },
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Meta WhatsApp API failed (${res.status}): ${errorText}`);
    }

    const data = (await res.json()) as { messages?: Array<{ id: string }> };
    const providerMessageId = data.messages?.[0]?.id;
    if (!providerMessageId) {
      throw new Error("Meta WhatsApp API response missing message id");
    }

    return { providerMessageId };
  }
}

class TwilioWhatsAppProvider implements WhatsAppProvider {
  async sendTemplate(params: SendTemplateParams): Promise<SendTemplateResult> {
    const accountSid = env.TWILIO_ACCOUNT_SID;
    const authToken = env.TWILIO_AUTH_TOKEN;
    const fromRaw = env.TWILIO_WHATSAPP_FROM;

    if (!accountSid || !authToken || !fromRaw) {
      throw new Error("Twilio WhatsApp credentials are not configured");
    }

    const from = fromRaw.startsWith("whatsapp:") ? fromRaw : `whatsapp:${fromRaw}`;
    const to = params.toPhoneE164.startsWith("whatsapp:")
      ? params.toPhoneE164
      : `whatsapp:${params.toPhoneE164}`;

    const form = new URLSearchParams();
    form.set("To", to);
    form.set("From", from);

    const contentSid = params.contentSid || env.TWILIO_CONTENT_SID;
    if (params.bodyText) {
      form.set("Body", params.bodyText);
    } else if (contentSid) {
      form.set("ContentSid", contentSid);
    } else {
      form.set("Body", params.variables.join(" "));
    }

    const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      },
    );

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Twilio WhatsApp API failed (${res.status}): ${errorText.slice(0, 200)}`);
    }

    const data = (await res.json()) as { sid?: string };
    if (!data.sid) {
      throw new Error("Twilio WhatsApp API response missing message sid");
    }

    return { providerMessageId: data.sid };
  }
}

export function getWhatsAppProvider(): WhatsAppProvider {
  if (env.WHATSAPP_PROVIDER === "twilio") {
    return new TwilioWhatsAppProvider();
  }
  if (env.WHATSAPP_PROVIDER === "meta") {
    return new MetaCloudWhatsAppProvider();
  }
  return new MockWhatsAppProvider();
}
