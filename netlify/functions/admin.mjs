// Private: every request must come from a signed-in person who has the "admin" role.
import { getUser } from '@netlify/identity';
import { DEFAULTS, entries, guests, images, json, sameOrigin, settings, site, SLOTS, text } from '../shared.mjs';

const pictureType = b =>
  b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg'
  : b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? 'image/png' : null;
const ENTRY = /^(rsvp|tribute)\/[\w:.-]+$/;

export default async (req, context) => {
  const user = await getUser();
  if (!user) return json({ error: 'Please sign in.' }, 401);
  if (!user.roles?.includes('admin')) return json({ error: 'This account has not been given access.' }, 403);
  if (req.method !== 'GET' && !sameOrigin(req)) return json({ error: 'Not allowed.' }, 403);

  const { action, slot } = context.params, call = req.method + ' ' + action;

  if (call === 'GET all') {
    const [rsvps, tributes, s, pictures] = await Promise.all([entries('rsvp/'), entries('tribute/'), settings(), images()]);
    return json({ user: user.email, rsvps, tributes, settings: s, images: pictures });
  }
  if (action === 'image') {
    if (!SLOTS.includes(slot)) return json({ error: 'Unknown picture.' }, 404);
    if (req.method === 'DELETE') { await site().delete('image/' + slot); return json({ images: await images() }); }
    if (req.method !== 'POST') return json({ error: 'Not found' }, 404);
    const data = await req.arrayBuffer(), type = pictureType(new Uint8Array(data.slice(0, 4)));
    if (!type) return json({ error: 'Please choose a JPG or PNG picture.' }, 415);
    if (data.byteLength > 4_000_000) return json({ error: 'That picture is too large.' }, 413);
    await site().set('image/' + slot, data, { metadata: { type } });
    return json({ images: await images() });
  }

  let b = {};
  if (req.method !== 'GET') try { b = await req.json(); } catch { return json({ error: 'Something was missing.' }, 400); }

  if (call === 'POST settings') {
    const now = await settings(), next = {};
    for (const [k, max] of [['venue', 160], ['address', 240], ['replyBy', 80], ['contact', 160], ['heroCaption', 160]]) next[k] = k in b ? text(b[k], max) : now[k];
    next.showStatements = 'showStatements' in b ? b.showStatements === true : now.showStatements;
    next.moments = now.moments.map((m, i) => {
      const n = b.moment?.index === i ? b.moment : m;
      return { year: text(n.year, 12), title: text(n.title, 90), text: text(n.text, 220) };
    });
    await site().setJSON('settings', next);
    return json({ settings: { ...DEFAULTS, ...next } });
  }
  if (call === 'POST tribute' && ENTRY.test(b.key) && b.key.startsWith('tribute/')) {
    const t = await guests().get(b.key, { type: 'json' });
    if (!t) return json({ error: 'That tribute no longer exists.' }, 404);
    if (b.show === true && !t.mayShare) return json({ error: 'This person did not agree to have their tribute shown.' }, 403);
    await guests().setJSON(b.key, { ...t, show: b.show === true });
    return json({ ok: true });
  }
  if (call === 'DELETE entry' && ENTRY.test(b.key)) { await guests().delete(b.key); return json({ ok: true }); }
  return json({ error: 'Not found' }, 404);
};
export const config = { path: ['/api/admin/:action', '/api/admin/:action/:slot'] };
