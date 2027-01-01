import { getStore } from '@netlify/blobs';

// "guests" holds private replies. "site" holds pictures and wording that the public page shows.
export const guests = () => getStore({ name: 'guests', consistency: 'strong' });
export const site = () => getStore({ name: 'site', consistency: 'strong' });

export const SLOTS = ['landing', 'hero', 'logo', ...Array.from({ length: 9 }, (_, i) => 'photo-' + (i + 1))];
const blank = { year: '', title: '', text: '' };
export const DEFAULTS = {
  venue: '', address: '', replyBy: '', contact: '',
  landingAlt: 'InfraCredit tribute artwork: Chinua Azubike in front of a large number 10 filled with event photos. It reads: A decade of vision. A legacy of impact.',
  showStatements: true,
  moments: [
    { year: '2017', title: 'The first guaranteed bond', text: 'The signing of Viathan Group’s ₦10 billion bond, the first InfraCredit guaranteed.' },
    { year: '2019', title: 'Nigeria’s first corporate green bond', text: 'North South Power’s ₦8.5 billion, 15-year bond for hydropower.' },
    { year: '2022', title: 'Partnership with FSD Africa', text: 'An agreement to help climate-aligned projects reach the bond market.' },
    { year: '2023', title: 'Solar power for rural telephony', text: 'Local-currency finance backed by the UK-funded climate blending facility.' },
    { year: '2025', title: 'A public company', text: 'InfraCredit’s listing on NASD, with investment from MOBILIST.' },
    { year: '2025', title: 'Partnership with AMDA', text: 'Working with mini-grid developers to open up long-term local capital.' },
    blank, blank, blank,
  ],
};
export const STATEMENTS = [
  { name: 'Sanjeev Gupta', role: 'Chairman of the Board, InfraCredit', text: 'I commend Chinua for his visionary leadership and exceptional contribution.' },
  { name: 'Daniel Mueller', role: 'Executive Director and COO, InfraCredit', text: 'Chinua’s pioneering leadership has been instrumental in establishing InfraCredit.' },
];

export const text = (v, max) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max);
export const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
export const sameOrigin = req => req.headers.get('origin') === new URL(req.url).origin;

export const settings = async () => ({ ...DEFAULTS, ...(await site().get('settings', { type: 'json' })) });
// Which pictures have been uploaded, with a version so that browsers fetch a changed one.
export const images = async () => Object.fromEntries((await site().list({ prefix: 'image/' })).blobs.map(b => [b.key.slice(6), b.etag.replace(/\W/g, '').slice(0, 16)]));
export const entries = async prefix => {
  const store = guests(), keys = (await store.list({ prefix })).blobs.map(b => b.key), out = [];
  for (let i = 0; i < keys.length; i += 25)
    out.push(...await Promise.all(keys.slice(i, i + 25).map(async key => ({ ...(await store.get(key, { type: 'json' })), key }))));
  return out.filter(e => e.at).sort((a, b) => b.at.localeCompare(a.at));
};
