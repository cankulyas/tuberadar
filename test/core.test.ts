import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseQuery, toCsv } from '../src/core.ts';
import { getChannel, search } from '../src/youtube.ts';

const reply = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

test('parses ids, handles, links and names', () => {
  const id = 'UC' + 'a'.repeat(22);
  assert.deepEqual(parseQuery(`https://youtube.com/channel/${id}`), { kind: 'id', value: id });
  assert.deepEqual(parseQuery('https://www.youtube.com/@abc?x=1'), { kind: 'handle', value: 'abc' });
  assert.deepEqual(parseQuery(' @abc '), { kind: 'handle', value: 'abc' });
  assert.deepEqual(parseQuery('my channel'), { kind: 'name', value: 'my channel' });
});

test('builds a channel and respects hidden subscribers', async () => {
  const fake = ((url: string) => {
    if (url.includes('/channels?')) return reply({ items: [{
      id: 'c', snippet: { title: 'T', publishedAt: '2020-01-01' },
      statistics: { hiddenSubscriberCount: true, viewCount: '10', videoCount: '2' },
      contentDetails: { relatedPlaylists: { uploads: 'u' } } }] });
    if (url.includes('/playlistItems?')) return reply({ items: [{ contentDetails: { videoId: 'a' } }] });
    return reply({ items: [
      { id: 'a', snippet: { title: 'old', publishedAt: '2021-01-01' }, statistics: { viewCount: '9' } },
      { id: 'b', snippet: { title: 'new', publishedAt: '2022-01-01' }, statistics: { viewCount: '1' } }] });
  }) as typeof fetch;
  const c = await getChannel('c', 'k', fake);
  assert.equal(c.subscribers, undefined);
  assert.equal(c.latest[0]!.title, 'new');
  assert.equal(c.top[0]!.title, 'old');
});

test('maps quota errors', async () => {
  const fake = (() => reply({ error: { errors: [{ reason: 'quotaExceeded' }] } }, 403)) as typeof fetch;
  await assert.rejects(search('x', 'k', fake), /quota/);
});

test('csv blocks formula injection', () => {
  const csv = toCsv({ id: 'c', title: '=1+1', thumb: '', created: '', views: 0, videos: 0, latest: [], top: [] });
  assert.match(csv, /"'=1\+1"/);
});
