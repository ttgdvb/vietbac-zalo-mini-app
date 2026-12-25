import axios from 'axios';
import { useQuery } from '@tanstack/react-query';

/** A post published on the center's WordPress website. */
export interface NewsPost {
  id: string;
  title: string;
  thumb: string;
  link: string;
  description?: string;
  date?: number;
}

const websiteUrl = (import.meta.env.VITE_CENTER_WEBSITE_URL?.trim() || '').replace(/\/+$/, '');
const STORAGE_KEY = 'website-posts-v2';
const POST_COUNT = 10;
/** WordPress category "Tin tức - sự kiện" (slug tin-tuc-su-kien). */
const NEWS_CATEGORY_ID = 6;

const isHttps = (value: unknown): value is string =>
  typeof value === 'string' && value.startsWith('https://');

/** WordPress sends titles and excerpts as HTML; show them as plain text. */
function plainText(value: unknown) {
  if (typeof value !== 'string') return '';
  const text = new DOMParser().parseFromString(value, 'text/html').body.textContent ?? '';
  return text
    .replace(/\s*\[(…|&hellip;|\.\.\.)\]\s*$/, '…')
    .replace(/\s+/g, ' ')
    .trim();
}

interface WpPost {
  id?: number;
  date_gmt?: string;
  link?: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  _embedded?: {
    'wp:featuredmedia'?: {
      source_url?: string;
      media_details?: { sizes?: Record<string, { source_url?: string }> };
    }[];
  };
}

function thumbOf(post: WpPost) {
  const media = post._embedded?.['wp:featuredmedia']?.[0];
  const sizes = media?.media_details?.sizes ?? {};
  const url =
    sizes.medium_large?.source_url ??
    sizes.medium?.source_url ??
    sizes.large?.source_url ??
    media?.source_url;
  return isHttps(url) ? url : '';
}

function fromWordPress(value: unknown): NewsPost[] {
  if (!Array.isArray(value)) return [];
  return (value as WpPost[]).flatMap((post) => {
    const title = plainText(post.title?.rendered);
    if (typeof post.id !== 'number' || !title || !isHttps(post.link)) return [];
    const date = post.date_gmt ? Date.parse(post.date_gmt + 'Z') : NaN;
    return [
      {
        id: String(post.id),
        title,
        link: post.link,
        thumb: thumbOf(post),
        description: plainText(post.excerpt?.rendered) || undefined,
        date: Number.isFinite(date) ? date : undefined,
      },
    ];
  });
}

function isNewsPost(value: unknown): value is NewsPost {
  const post = value as NewsPost | null;
  return Boolean(post) && typeof post!.id === 'string' && !!post!.title && isHttps(post!.link);
}

/** The last list this phone received, shown at once while a fresh one loads. */
function savedPosts(): NewsPost[] | undefined {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    return Array.isArray(saved) ? saved.filter(isNewsPost) : undefined;
  } catch {
    return undefined;
  }
}

async function fetchWebsitePosts(): Promise<NewsPost[]> {
  if (!websiteUrl) throw new Error('Center website URL is missing.');
  const { data } = await axios.get(websiteUrl + '/wp-json/wp/v2/posts', {
    params: {
      per_page: POST_COUNT,
      categories: NEWS_CATEGORY_ID,
      _embed: 'wp:featuredmedia',
      _fields: 'id,date_gmt,link,title,excerpt,_links,_embedded',
    },
    timeout: 15000,
  });
  const posts = fromWordPress(data);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  } catch {
    // Storage may be full or blocked; the list still shows for this visit.
  }
  return posts;
}

/** Newest posts of the center's website: publishing there updates the Mini App. */
export const useWebsitePosts = () =>
  useQuery({
    queryKey: ['home', 'website-posts'],
    queryFn: fetchWebsitePosts,
    initialData: savedPosts,
    // Saved posts show immediately but are always refreshed.
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60_000,
    retry: 1,
  });

export function formatPostDate(value?: number) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

export interface NewsArticle {
  id: string;
  title: string;
  date?: number;
  cover: string;
  /** Sanitized article body: text, headings, lists and images only, links turned into text. */
  html: string;
}

const KEEP_TAGS = new Set([
  'P',
  'BR',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'FIGURE',
  'FIGCAPTION',
  'IMG',
  'TABLE',
  'THEAD',
  'TBODY',
  'TR',
  'TD',
  'TH',
  'HR',
]);
// Dropped with everything inside: embeds would play or open content from other sites.
const DROP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'VIDEO',
  'AUDIO',
  'FORM',
  'INPUT',
  'BUTTON',
  'SELECT',
  'TEXTAREA',
  'SVG',
  'NOSCRIPT',
  'TEMPLATE',
  'LINK',
  'META',
]);

/** Old posts link images over http; the Mini App only loads https. */
const https = (url: string) => url.trim().replace(/^http:\/\//i, 'https://');

/** WordPress puts a small size in src; pick the srcset image closest to a phone's width. */
function imageSource(img: Element) {
  const candidates = (img.getAttribute('srcset') ?? '')
    .split(',')
    .map((part) => part.trim().split(/\s+/))
    .map(([url, size]) => ({ url, width: parseInt(size ?? '', 10) }))
    .filter(({ url, width }) => url && width > 0)
    .sort((a, b) => a.width - b.width);
  const fit = candidates.filter(({ width }) => width <= 1024).pop() ?? candidates[0];
  const url = https(fit?.url ?? img.getAttribute('src') ?? '');
  return isHttps(url) ? url : '';
}

/**
 * Keeps the article readable inside the Mini App without letting it lead anywhere else:
 * Zalo does not allow Mini Apps to open third-party links (review policy 4.1).
 */
function sanitizeArticle(html: string) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const clean = (node: Element) => {
    for (const child of Array.from(node.children)) {
      if (DROP_TAGS.has(child.tagName)) {
        child.remove();
        continue;
      }
      clean(child);
      if (child.tagName === 'IMG') {
        const src = imageSource(child);
        if (!src) {
          child.remove();
          continue;
        }
        const alt = child.getAttribute('alt') ?? '';
        for (const name of child.getAttributeNames()) child.removeAttribute(name);
        child.setAttribute('src', src);
        child.setAttribute('alt', alt);
        child.setAttribute('loading', 'lazy');
        continue;
      }
      if (!KEEP_TAGS.has(child.tagName)) {
        // Links and layout wrappers become their content.
        child.replaceWith(...Array.from(child.childNodes));
        continue;
      }
      const centered = /text-align:\s*center/i.test(child.getAttribute('style') ?? '');
      for (const name of child.getAttributeNames()) child.removeAttribute(name);
      if (centered) child.setAttribute('class', 'is-centered');
    }
  };
  clean(doc.body);
  return doc.body.innerHTML;
}

/** One post of the website, read and shown inside the Mini App. */
export async function fetchWebsiteArticle(id: string): Promise<NewsArticle> {
  if (!websiteUrl) throw new Error('Center website URL is missing.');
  const { data } = await axios.get<
    WpPost & { content?: { rendered?: string }; _embedded?: WpPost['_embedded'] }
  >(websiteUrl + '/wp-json/wp/v2/posts/' + encodeURIComponent(id), {
    params: {
      _embed: 'wp:featuredmedia',
      _fields: 'id,date_gmt,title,content,_links,_embedded',
    },
    timeout: 15000,
  });
  const media = data._embedded?.['wp:featuredmedia']?.[0];
  const sizes = media?.media_details?.sizes ?? {};
  const cover = https(
    sizes.large?.source_url ?? sizes.medium_large?.source_url ?? media?.source_url ?? ''
  );
  const date = data.date_gmt ? Date.parse(data.date_gmt + 'Z') : NaN;
  return {
    id,
    title: plainText(data.title?.rendered),
    date: Number.isFinite(date) ? date : undefined,
    cover: isHttps(cover) ? cover : '',
    html: sanitizeArticle(data.content?.rendered ?? ''),
  };
}
