// Public, write only: saves an RSVP or a tribute.
import { randomUUID } from 'node:crypto';
import { guests, json, sameOrigin, text } from '../shared.mjs';

export default async (req, context) => {
  if (!sameOrigin(req)) return json({ error: 'Please use the form on the website.' }, 403);
  const raw = await req.text();
  if (raw.length > 12000) return json({ error: 'That is too long.' }, 413);
  let b;
  try { b = JSON.parse(raw); } catch { b = null; }
  if (!b || typeof b !== 'object') return json({ error: 'Something was missing.' }, 400);
  if (b.website) return json({ ok: true }); // hidden box that only robots fill in

  const kind = context.params.kind, at = new Date().toISOString();
  const common = { at, name: text(b.name, 120), organisation: text(b.organisation, 160) };
  let entry;
  if (kind === 'rsvp') {
    entry = { ...common, email: text(b.email, 160), designation: text(b.designation, 120), attendance: b.attendance, needs: text(b.needs, 300) };
    if (!entry.name || !entry.organisation || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry.email) || !['Attending', 'Unable to attend'].includes(entry.attendance))
      return json({ error: 'Something was missing.' }, 400);
  } else if (kind === 'tribute') {
    entry = { ...common, text: text(b.tribute, 1500), mayShare: b['may-share'] === 'Yes', show: false };
    if (!entry.name || !entry.text) return json({ error: 'Something was missing.' }, 400);
  } else return json({ error: 'Not found' }, 404);

  await guests().setJSON(`${kind}/${at}-${randomUUID()}`, entry);
  return json({ ok: true });
};
export const config = { path: '/api/reply/:kind', method: 'POST', rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
