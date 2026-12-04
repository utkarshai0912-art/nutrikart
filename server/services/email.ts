import crypto from 'node:crypto';
import { getDb } from '../db/sqlite.js';

export interface EmailNotificationResult {
  status: 'sent' | 'queued_local' | 'failed';
  provider: string;
  id: string;
}

export async function sendSupportEmailNotification(params: {
  subject: string;
  bodyText: string;
  replyTo?: string;
}): Promise<EmailNotificationResult> {
  const db = getDb();
  const id = crypto.randomUUID();
  const recipient = process.env.ADMIN_ALERT_EMAIL || 'support@nutrikart.co.in';
  const resendKey = process.env.RESEND_API_KEY || '';
  const webhookUrl = process.env.EMAIL_WEBHOOK_URL || '';

  if (resendKey) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'NutriKart Alerts <noreply@nutrikart.co.in>',
          to: [recipient],
          reply_to: params.replyTo,
          subject: params.subject,
          text: params.bodyText,
        }),
      });
      if (!resp.ok) {
        const err = await resp.text();
        db.prepare(
          `INSERT INTO email_outbox (id, recipient, subject, body_text, provider, status, error_message)
           VALUES (?, ?, ?, ?, 'resend', 'failed', ?)`
        ).run(id, recipient, params.subject, params.bodyText, err.slice(0, 500));
        return { status: 'failed', provider: 'resend', id };
      }
      db.prepare(
        `INSERT INTO email_outbox (id, recipient, subject, body_text, provider, status)
         VALUES (?, ?, ?, ?, 'resend', 'sent')`
      ).run(id, recipient, params.subject, params.bodyText);
      return { status: 'sent', provider: 'resend', id };
    } catch (err) {
      db.prepare(
        `INSERT INTO email_outbox (id, recipient, subject, body_text, provider, status, error_message)
         VALUES (?, ?, ?, ?, 'resend', 'failed', ?)`
      ).run(
        id,
        recipient,
        params.subject,
        params.bodyText,
        err instanceof Error ? err.message : 'Network error'
      );
      return { status: 'failed', provider: 'resend', id };
    }
  }

  if (webhookUrl) {
    try {
      const resp = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: recipient,
          replyTo: params.replyTo,
          subject: params.subject,
          text: params.bodyText,
        }),
      });
      const status = resp.ok ? 'sent' : 'failed';
      db.prepare(
        `INSERT INTO email_outbox (id, recipient, subject, body_text, provider, status)
         VALUES (?, ?, ?, ?, 'webhook', ?)`
      ).run(id, recipient, params.subject, params.bodyText, status);
      return { status, provider: 'webhook', id };
    } catch {
      db.prepare(
        `INSERT INTO email_outbox (id, recipient, subject, body_text, provider, status, error_message)
         VALUES (?, ?, ?, ?, 'webhook', 'failed', 'Webhook error')`
      ).run(id, recipient, params.subject, params.bodyText);
      return { status: 'failed', provider: 'webhook', id };
    }
  }

  // Local / unconfigured SMTP fallback: record in email_outbox for audit & testing
  db.prepare(
    `INSERT INTO email_outbox (id, recipient, subject, body_text, provider, status)
     VALUES (?, ?, ?, ?, 'local-outbox', 'queued_local')`
  ).run(id, recipient, params.subject, params.bodyText);

  return { status: 'queued_local', provider: 'local-outbox', id };
}
