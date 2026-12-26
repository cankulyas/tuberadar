export interface Video { id: string; title: string; views: number; published: string; thumb: string }
export interface Channel {
  id: string; title: string; thumb: string; country?: string; created: string;
  subscribers?: number; views: number; videos: number; latest: Video[]; top: Video[];
}
export interface Candidate { id: string; title: string; thumb: string }

export type Query = { kind: 'id' | 'handle' | 'name'; value: string };

export function parseQuery(input: string): Query {
  const text = input.trim();
  const id = text.match(/(?:^|\/channel\/)(UC[\w-]{22})(?![\w-])/)?.[1];
  if (id) return { kind: 'id', value: id };
  const handle = text.match(/(?:^|youtube\.com\/)@([^/?#\s]+)/i)?.[1];
  if (handle) return { kind: 'handle', value: decodeURIComponent(handle) };
  return { kind: 'name', value: text };
}

export const average = (c: Channel): number => (c.videos > 0 ? Math.round(c.views / c.videos) : 0);

// Cells starting with = + - @ are prefixed so spreadsheets do not run them as formulas.
const cell = (value: string | number): string => {
  const text = String(value);
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
};

export function toCsv(c: Channel): string {
  const rows: (string | number)[][] = [
    ['channel', c.title], ['subscribers', c.subscribers ?? 'hidden'], ['views', c.views],
    ['videos', c.videos], ['country', c.country ?? ''], ['created', c.created], [],
    ['title', 'views', 'published', 'url'],
    ...c.latest.map((v) => [v.title, v.views, v.published, `https://www.youtube.com/watch?v=${v.id}`]),
  ];
  return '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
}
