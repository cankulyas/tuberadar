import { parseQuery } from './core.ts';
import type { Candidate, Channel, Video } from './core.ts';

type Fetch = typeof fetch;

async function call(path: string, params: Record<string, string>, key: string, f: Fetch): Promise<any> {
  const url = `https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(params)}`;
  const res = await f(url, { headers: { 'X-Goog-Api-Key': key }, signal: AbortSignal.timeout(15_000) })
    .catch(() => { throw new Error('network'); });
  if (res.ok) return res.json();
  const body: any = await res.json().catch(() => ({}));
  const reason = String(body.error?.errors?.[0]?.reason ?? '');
  if (/quota|rateLimit/i.test(reason)) throw new Error('quota');
  if (res.status === 400 || res.status === 403) throw new Error('key');
  throw new Error('api');
}

const thumb = (s: any): string => s.thumbnails?.medium?.url ?? s.thumbnails?.default?.url ?? '';

export async function search(input: string, key: string, f: Fetch = fetch): Promise<Candidate[]> {
  const q = parseQuery(input);
  if (!q.value) return [];
  if (q.kind === 'name') {
    const data = await call('search', { part: 'snippet', type: 'channel', maxResults: '6', q: q.value }, key, f);
    return (data.items ?? []).map((i: any) => ({ id: i.id.channelId, title: i.snippet.channelTitle, thumb: thumb(i.snippet) }));
  }
  const by: Record<string, string> = q.kind === 'id' ? { id: q.value } : { forHandle: q.value };
  const data = await call('channels', { part: 'snippet', ...by }, key, f);
  return (data.items ?? []).map((i: any) => ({ id: i.id, title: i.snippet.title, thumb: thumb(i.snippet) }));
}

export async function getChannel(id: string, key: string, f: Fetch = fetch): Promise<Channel> {
  const data = await call('channels', { part: 'snippet,statistics,contentDetails', id }, key, f);
  const c = data.items?.[0];
  if (!c) throw new Error('notfound');
  let videos: Video[] = [];
  const uploads = c.contentDetails?.relatedPlaylists?.uploads;
  if (uploads && Number(c.statistics.videoCount) > 0) {
    const list = await call('playlistItems', { part: 'contentDetails', playlistId: uploads, maxResults: '50' }, key, f);
    const ids = (list.items ?? []).map((i: any) => i.contentDetails.videoId).join(',');
    if (ids) {
      const details = await call('videos', { part: 'snippet,statistics', id: ids }, key, f);
      videos = (details.items ?? []).map((v: any) => ({
        id: v.id, title: v.snippet.title, published: v.snippet.publishedAt,
        views: Number(v.statistics.viewCount ?? 0), thumb: thumb(v.snippet),
      }));
    }
  }
  const s = c.statistics;
  return {
    id: c.id, title: c.snippet.title, thumb: thumb(c.snippet), country: c.snippet.country, created: c.snippet.publishedAt,
    subscribers: s.hiddenSubscriberCount ? undefined : Number(s.subscriberCount),
    views: Number(s.viewCount), videos: Number(s.videoCount),
    latest: [...videos].sort((a, b) => b.published.localeCompare(a.published)).slice(0, 10),
    top: [...videos].sort((a, b) => b.views - a.views).slice(0, 5),
  };
}
