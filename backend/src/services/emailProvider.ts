import { env } from "../config/env";

export interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

export interface EmailProvider {
  send(params: SendEmailParams): Promise<void>;
}

/**
 * Resend provider — default. https://resend.com
 * Free tier: 100 emails/day, 3000/month, no credit card required.
 * Chosen over raw SMTP/Nodemailer for a portfolio project because it needs
 * zero mail-server setup and has first-class deliverability out of the box.
 */
class ResendProvider implements EmailProvider {
  private apiKey: string;
  private from: string;

  constructor(apiKey: string, from: string) {
    this.apiKey = apiKey;
    this.from = from;
  }

  async send({ to, subject, html }: SendEmailParams): Promise<void> {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: this.from, to, subject, html }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Resend send failed (${res.status}): ${body}`);
    }
  }
}

/**
 * Console provider — used automatically in development when no RESEND_API_KEY
 * is configured, so signup/reset flows are runnable locally without an email
 * account. This is explicitly NOT used in production (see getEmailProvider).
 */
class ConsoleProvider implements EmailProvider {
  async send({ to, subject, html }: SendEmailParams): Promise<void> {
    // eslint-disable-next-line no-console
    console.log(`\n📧 [DEV EMAIL] To: ${to}\nSubject: ${subject}\n${html}\n`);
  }
}

let cachedProvider: EmailProvider | null = null;

export function getEmailProvider(): EmailProvider {
  if (cachedProvider) return cachedProvider;

  if (env.resendApiKey) {
    cachedProvider = new ResendProvider(env.resendApiKey, env.emailFrom);
  } else if (env.nodeEnv === "production") {
    throw new Error(
      "RESEND_API_KEY is required in production. Set it in your environment or switch EMAIL_PROVIDER."
    );
  } else {
    cachedProvider = new ConsoleProvider();
  }

  return cachedProvider;
}
