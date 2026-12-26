import { average } from './core.ts';
import type { Candidate, Channel, Video } from './core.ts';

declare global {
  interface Window { api: { call(name: string, ...args: unknown[]): Promise<{ ok: boolean; data?: any; error?: string }> } }
}

const en = {
  placeholder: 'Channel name, @handle or link', search: 'Search', compare: 'Compare', clear: 'Clear', export: 'Save CSV',
  key: 'API key', save: 'Save', saved: 'Key saved.', loading: 'Loading...', none: 'No channel found.',
  subscribers: 'Subscribers', views: 'Total views', videos: 'Videos', average: 'Avg. views per video', country: 'Country',
  created: 'Created', hidden: 'Hidden', latest: 'Latest videos', top: 'Most viewed of the last 50', source: 'Data from YouTube',
  nokey: 'Enter your YouTube API key first.', badkey: 'The API key was rejected.', quota: 'Daily API quota is used up.',
  network: 'No internet connection.', error: 'Something went wrong.',
};
const tr: typeof en = {
  placeholder: 'Kanal adı, @kullanıcı veya link', search: 'Ara', compare: 'Karşılaştır', clear: 'Temizle', export: 'CSV kaydet',
  key: 'API anahtarı', save: 'Kaydet', saved: 'Anahtar kaydedildi.', loading: 'Yükleniyor...', none: 'Kanal bulunamadı.',
  subscribers: 'Abone', views: 'Toplam izlenme', videos: 'Video', average: 'Video başı ortalama', country: 'Ülke',
  created: 'Açılış', hidden: 'Gizli', latest: 'Son videolar', top: 'Son 50 videonun en çok izlenenleri', source: 'Veriler YouTube\'dan',
  nokey: 'Önce YouTube API anahtarını gir.', badkey: 'API anahtarı reddedildi.', quota: 'Günlük API kotası doldu.',
  network: 'İnternet bağlantısı yok.', error: 'Bir şeyler ters gitti.',
};

let lang: 'en' | 'tr' = localStorage.getItem('lang') === 'tr' ? 'tr' : 'en';
let t = lang === 'tr' ? tr : en;
let shown: Channel[] = [];
let comparing = false;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

// textContent only: channel names are untrusted input.
function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
}

const num = (n: number) => n.toLocaleString(lang);
const date = (d: string) => new Date(d).toLocaleDateString(lang);
const status = (text: string) => { $('status').textContent = text; };

async function call(name: string, ...args: unknown[]): Promise<any> {
  const res = await window.api.call(name, ...args);
  if (res.ok) return res.data;
  const messages: Record<string, string> = { nokey: t.nokey, key: t.badkey, quota: t.quota, network: t.network, notfound: t.none };
  status(messages[res.error ?? ''] ?? t.error);
  throw new Error(res.error);
}

function image(src: string) {
  const img = el('img');
  img.src = src;
  img.alt = '';
  return img;
}

function videoList(title: string, videos: Video[]) {
  const box = el('div');
  box.append(el('h3', title));
  for (const v of videos) {
    const link = el('a', '', 'row');
    link.href = `https://www.youtube.com/watch?v=${v.id}`;
    link.target = '_blank';
    const info = el('span', v.title);
    info.append(el('small', `${num(v.views)} · ${date(v.published)}`));
    link.append(image(v.thumb), info);
    box.append(link);
  }
  return box;
}

function card(c: Channel) {
  const box = el('article');
  const head = el('div', '', 'row');
  head.append(image(c.thumb), el('h2', c.title));
  const stats = el('dl');
  const region = c.country ? new Intl.DisplayNames([lang], { type: 'region' }).of(c.country) ?? c.country : '-';
  const pairs = [
    [t.subscribers, c.subscribers === undefined ? t.hidden : num(c.subscribers)], [t.views, num(c.views)],
    [t.videos, num(c.videos)], [t.average, num(average(c))], [t.country, region], [t.created, date(c.created)],
  ];
  for (const [label, value] of pairs) {
    const item = el('div');
    item.append(el('dt', label), el('dd', value));
    stats.append(item);
  }
  const save = el('button', t.export);
  save.onclick = () => void call('export', c);
  box.append(head, stats, save, videoList(t.latest, c.latest), videoList(t.top, c.top));
  return box;
}

function render() {
  $('cards').replaceChildren(...shown.map(card));
  $('compare').hidden = shown.length !== 1;
  $('clear').hidden = shown.length === 0;
}

function translate() {
  t = lang === 'tr' ? tr : en;
  document.documentElement.lang = lang;
  $<HTMLInputElement>('query').placeholder = t.placeholder;
  $<HTMLInputElement>('key').placeholder = t.key;
  for (const node of document.querySelectorAll<HTMLElement>('[data-t]')) {
    node.textContent = t[node.dataset.t as keyof typeof en];
  }
  $('lang').textContent = lang === 'en' ? 'Türkçe' : 'English';
  render();
}

async function open(id: string) {
  status(t.loading);
  const channel: Channel = await call('channel', id);
  shown = comparing && shown.length ? [shown[0]!, channel] : [channel];
  comparing = false;
  $('results').replaceChildren();
  status('');
  render();
}

$('form').onsubmit = async (e) => {
  e.preventDefault();
  status(t.loading);
  const found: Candidate[] = await call('search', $<HTMLInputElement>('query').value);
  status(found.length ? '' : t.none);
  $('results').replaceChildren(...found.map((c) => {
    const button = el('button', '', 'row');
    button.append(image(c.thumb), el('span', c.title));
    button.onclick = () => void open(c.id);
    return button;
  }));
};
$('keyform').onsubmit = async (e) => {
  e.preventDefault();
  const input = $<HTMLInputElement>('key');
  if (!input.value.trim()) return;
  await call('setKey', input.value);
  input.value = '';
  status(t.saved);
};
$('compare').onclick = () => { comparing = true; $<HTMLInputElement>('query').select(); };
$('clear').onclick = () => { shown = []; comparing = false; render(); };
$('lang').onclick = () => { lang = lang === 'en' ? 'tr' : 'en'; localStorage.setItem('lang', lang); translate(); };

translate();
void call('hasKey').then((has) => { if (!has) status(t.nokey); });
