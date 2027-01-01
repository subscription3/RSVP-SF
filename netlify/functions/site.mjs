// Public, read only: wording, pictures and approved tributes. Never returns guest details.
import { entries, images, json, settings, site, SLOTS, STATEMENTS } from '../shared.mjs';

export default async (req, context) => {
  const slot = context.params?.slot;
  if (slot) {
    const found = SLOTS.includes(slot) && await site().getWithMetadata('image/' + slot, { type: 'arrayBuffer' });
    if (!found) return new Response('Not found', { status: 404 });
    return new Response(found.data, { headers: {
      'Content-Type': found.metadata.type,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': new URL(req.url).searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'no-cache',
    } });
  }
  const [s, pictures, sent] = await Promise.all([settings(), images(), entries('tribute/')]);
  const approved = sent.filter(t => t.show && t.mayShare).map(({ name, organisation, text }) => ({ name, role: organisation, text }));
  const { showStatements, ...rest } = s;
  return json({ ...rest, images: pictures, statements: showStatements ? STATEMENTS : [], tributes: approved });
};
export const config = { path: ['/api/site', '/api/image/:slot'], method: 'GET' };
