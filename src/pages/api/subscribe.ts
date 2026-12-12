import type { APIRoute } from 'astro';
import { getSecret } from 'astro:env/server';
import { createClient } from '@libsql/client';

export const prerender = false;

function getEnv(name: string): string | undefined {
  const value = getSecret(name);
  return value && value.trim() ? value.trim() : undefined;
}

function json(body: Record<string, unknown>, status = 200) {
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

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character);
}

async function notifyOwner(email: string) {
  const apiKey = getEnv('RESEND_API_KEY');
  if (!apiKey) {
    console.info('[subscribe] RESEND_API_KEY is not set — subscriber saved without a notification email.');
    return;
  }

  const recipients = getEnv('TO_EMAILS')?.split(',').map((email) => email.trim()).filter(Boolean);
  const to = recipients?.length ? recipients : [getEnv('NOTIFY_EMAIL') ?? 'jswfoam@gmail.com'];
  const from = getEnv('FROM_EMAIL') ?? getEnv('RESEND_FROM_EMAIL') ?? 'JSW Insulation <onboarding@resend.dev>';
  const siteUrl = getEnv('PUBLIC_SITE_URL') ?? 'https://www.jswinsulation.com';
  const safeEmail = escapeHtml(email);
  const signedUpAt = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'America/Detroit',
  }).format(new Date());

  const text = [
    'A new email address just joined the JSW Insulation launch notification list.',
    '',
    `Email: ${email}`,
    `Signed up: ${signedUpAt} (Eastern)`,
    `Source: ${siteUrl}`,
    '',
    'Reply to this email to reach the subscriber directly.',
  ].join('\n');

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f3efe6;font-family:Inter,Helvetica,Arial,sans-serif;color:#17252a;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3efe6;padding:28px 14px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5ded1;">
            <tr>
              <td style="background:#0a1114;padding:22px 28px;border-bottom:4px solid #f07818;">
                <div style="font-size:13px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:#f07818;">JSW Insulation</div>
                <div style="font-size:12px;color:#a7b6ba;margin-top:4px;letter-spacing:0.05em;">Built for Michigan weather</div>
              </td>
            </tr>
            <tr>
              <td style="padding:30px 28px 10px;">
                <h1 style="margin:0 0 12px;font-size:25px;line-height:1.2;color:#17252a;">New website subscriber</h1>
                <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#4c5d63;">
                  Someone just joined the launch notification list for the new JSW Insulation website.
                </p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f5ef;border-radius:10px;border:1px solid #e9e2d6;">
                  <tr>
                    <td style="padding:16px 18px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#7a8a8f;width:96px;">Email</td>
                    <td style="padding:16px 18px 16px 0;font-size:15px;font-weight:600;color:#17252a;">
                      <a href="mailto:${safeEmail}" style="color:#c25a0c;text-decoration:none;">${safeEmail}</a>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:0 18px 16px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#7a8a8f;">Signed up</td>
                    <td style="padding:0 18px 16px 0;font-size:14px;color:#4c5d63;">${signedUpAt} (Eastern)</td>
                  </tr>
                </table>
                <p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:#7a8a8f;">
                  Reply directly to this email to reach the subscriber. View the site at
                  <a href="${siteUrl}" style="color:#c25a0c;text-decoration:underline;">${siteUrl}</a>.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px 26px;">
                <p style="margin:0;font-size:11px;line-height:1.5;color:#9aa8ac;">
                  Automated notification from the jswinsulation.com subscriber form.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to,
      subject: `New website subscriber: ${email}`,
      reply_to: email,
      text,
      html,
    }),
  });

  if (!response.ok) {
    let detail = '';
    try {
      detail = await response.text();
    } catch {
      detail = 'No response body';
    }
    console.error(`[subscribe] Resend notification failed (${response.status}): ${detail}`);
  }
}

export const POST: APIRoute = async ({ request }) => {
  const tursoUrl = getEnv('TURSO_URL') ?? getEnv('TURSO_DATABASE_URL');
  const tursoToken = getEnv('TURSO_AUTH_TOKEN');

  if (!tursoUrl || !tursoToken) {
    return json({ error: 'Subscription service is not configured yet. Please call us instead.' }, 503);
  }

  let email = '';
  let website = '';

  try {
    const body = (await request.json()) as { email?: unknown; website?: unknown };
    email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    website = typeof body.website === 'string' ? body.website.trim() : '';
  } catch {
    return json({ error: 'Invalid request body' }, 400);
  }

  // Honeypot field: real visitors never see or fill this.
  if (website) {
    return json({ ok: true, message: "You're on the list. We'll be in touch soon." });
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Please enter a valid email address' }, 400);
  }

  let inserted = 0;

  try {
    const client = createClient({ url: tursoUrl, authToken: tursoToken });

    try {
      const result = await client.execute({
        sql: 'INSERT OR IGNORE INTO subscribers (email, source) VALUES (?, ?)',
        args: [email, 'coming-soon'],
      });
      inserted = Number(result.rowsAffected ?? 0);
    } finally {
      client.close();
    }
  } catch (error) {
    console.error('[subscribe] Database error', error);
    return json({ error: 'Subscription service is temporarily unavailable. Please try again shortly.' }, 503);
  }

  if (inserted > 0) {
    try {
      await notifyOwner(email);
    } catch (error) {
      // The subscriber is already saved, so an email hiccup should not fail the request.
      console.error('[subscribe] Notification error', error);
    }
  }

  if (inserted === 0) {
    return json({ ok: true, message: "You're already on the list — we'll be in touch soon." });
  }

  return json({ ok: true, message: "You're on the list. We'll be in touch soon." });
};
