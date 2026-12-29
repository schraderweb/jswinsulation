import { getSecret } from 'astro:env/server';
import { createClient } from '@libsql/client';

export function getEnv(name: string): string | undefined {
  const value = getSecret(name);
  return value && value.trim() ? value.trim() : undefined;
}

export function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character);
}

export function openDatabase() {
  const url = getEnv('TURSO_URL') ?? getEnv('TURSO_DATABASE_URL');
  const authToken = getEnv('TURSO_AUTH_TOKEN');
  return url && authToken ? createClient({ url, authToken }) : undefined;
}

interface OwnerEmail {
  subject: string;
  replyTo?: string;
  text: string;
  html: string;
}

/** Emails the owner through Resend. Returns whether the email was accepted. */
export async function sendOwnerEmail({ subject, replyTo, text, html }: OwnerEmail): Promise<boolean> {
  const apiKey = getEnv('RESEND_API_KEY');
  if (!apiKey) {
    console.info('[email] RESEND_API_KEY is not set — no notification email sent.');
    return false;
  }

  const recipients = getEnv('TO_EMAILS')?.split(',').map((email) => email.trim()).filter(Boolean);
  const to = recipients?.length ? recipients : [getEnv('NOTIFY_EMAIL') ?? 'jswfoam@gmail.com'];
  const from = getEnv('FROM_EMAIL') ?? getEnv('RESEND_FROM_EMAIL') ?? 'JSW Insulation <onboarding@resend.dev>';

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to, subject, reply_to: replyTo, text, html }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => 'No response body');
    console.error(`[email] Resend notification failed (${response.status}): ${detail}`);
  }
  return response.ok;
}
