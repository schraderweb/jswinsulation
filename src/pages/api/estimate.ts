import type { APIRoute } from 'astro';
import { escapeHtml, json, openDatabase, sendOwnerEmail } from '../../lib/server';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>;

  try {
    body = Object(await request.json());
  } catch {
    return json({ error: 'Invalid request body' }, 400);
  }

  const field = (name: string, max: number) => {
    const value = body[name];
    return typeof value === 'string' ? value.trim().slice(0, max) : '';
  };
  // One-line fields end up in the email subject, so line breaks are flattened.
  const line = (name: string, max: number) => field(name, max).replace(/\s+/g, ' ');

  const thanks = { ok: true, message: "Thanks! We got your request and we'll be in touch soon." };

  // Honeypot field: real visitors never see or fill this.
  if (field('website', 1)) return json(thanks);

  const name = line('name', 100);
  const phone = line('phone', 40);
  const email = line('email', 254).toLowerCase();
  const town = line('town', 100);
  const type = line('type', 60);
  const message = field('message', 2000);

  if (!name || !town || !type) {
    return json({ error: 'Please fill in your name, town and project type.' }, 400);
  }
  if (phone.replace(/\D/g, '').length < 7) {
    return json({ error: 'Please enter a valid phone number.' }, 400);
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Please enter a valid email address.' }, 400);
  }

  let saved = false;
  try {
    const client = openDatabase();
    if (client) {
      try {
        await client.execute({
          sql: 'INSERT INTO estimate_requests (name, phone, email, town, project_type, message) VALUES (?, ?, ?, ?, ?, ?)',
          args: [name, phone, email, town, type, message],
        });
        saved = true;
      } finally {
        client.close();
      }
    }
  } catch (error) {
    console.error('[estimate] Database error', error);
  }

  const rows = [
    ['Name', name],
    ['Phone', phone],
    ['Email', email || 'Not given'],
    ['Town', town],
    ['Project', type],
    ['Details', message || 'Not given'],
  ];

  let emailed = false;
  try {
    emailed = await sendOwnerEmail({
      subject: `Estimate request: ${name}, ${town}`,
      replyTo: email || undefined,
      text: rows.map(([label, value]) => `${label}: ${value}`).join('\n'),
      html: `<h1 style="font:700 20px Arial,sans-serif">New estimate request</h1><table style="font:15px/1.5 Arial,sans-serif">${rows
        .map(
          ([label, value]) =>
            `<tr><th align="left" valign="top" style="padding:4px 16px 4px 0">${label}</th><td style="white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
        )
        .join('')}</table>`,
    });
  } catch (error) {
    console.error('[estimate] Notification error', error);
  }

  // The lead is only lost if it reached neither the database nor the inbox.
  if (!saved && !emailed) {
    return json({ error: 'We could not send your request. Please call us at (231) 920-5777 instead.' }, 503);
  }

  return json(thanks);
};
