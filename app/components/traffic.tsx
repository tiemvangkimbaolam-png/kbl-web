'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const PROD_HOST = 'tiemvangkimbaolam.id.vn';
const TRACKED_PATH_RE = /^\/(?:$|bang-gia$|tin-tuc(?:\/[a-zA-Z0-9_-]+)?$|gioi-thieu$|chinh-sach$|tra-cuu$|gio-hang$|g\/[a-f0-9]{32}$|san-pham\/[a-z0-9-]+$|vi\/san-pham\/[^/?#]+$)/;
const ALLOWED_UTM = new Set([
  'google', 'bing', 'yahoo', 'duckduckgo', 'chatgpt', 'perplexity',
  'facebook', 'instagram', 'youtube', 'tiktok', 'zalo', 'telegram', 'threads'
]);

export const IGNORE_TRAFFIC_KEY = 'kbl_ignore_traffic';
const SESSION_SRC_KEY = 'kbl_traffic_src';
const VISIT_DAY_KEY = 'kbl_visit_day';
const PV_PREFIX = 'kbl_pv_at:';

function vnDayClient(): string {
  return new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
}

function classifyReferrerHost(rawHost: string, ownHost: string): string {
  const host = rawHost.toLowerCase().replace(/^www\./, '');
  if (!host) return 'direct';
  if (host === ownHost.toLowerCase().replace(/^www\./, '')) return 'internal';
  if (host.includes('google.')) return 'google';
  if (host.includes('bing.')) return 'bing';
  if (host.includes('yahoo.')) return 'yahoo';
  if (host.includes('duckduckgo.')) return 'duckduckgo';
  if (host === 'chatgpt.com' || host.endsWith('.chatgpt.com') || host.includes('openai.com')) return 'chatgpt';
  if (host.includes('perplexity.ai')) return 'perplexity';
  if (host.includes('facebook.') || host === 'fb.com' || host === 'fb.me' || host.endsWith('.fb.com')) return 'facebook';
  if (host.includes('instagram.')) return 'instagram';
  if (host.includes('threads.net') || host.includes('threads.com')) return 'threads';
  if (host.includes('youtube.') || host === 'youtu.be') return 'youtube';
  if (host.includes('tiktok.')) return 'tiktok';
  if (host.includes('zalo.')) return 'zalo';
  if (host === 't.me' || host.includes('telegram.')) return 'telegram';
  return 'referral';
}

function resolveSessionSource(): string {
  let detected = '';
  try {
    const utm = (new URLSearchParams(location.search).get('utm_source') || '').trim().toLowerCase();
    if (utm && /^[a-z0-9_.-]{1,40}$/.test(utm)) {
      detected = ALLOWED_UTM.has(utm) ? utm : 'campaign';
    } else if (document.referrer) {
      const refHost = new URL(document.referrer).hostname;
      const cls = classifyReferrerHost(refHost, location.hostname);
      if (cls !== 'internal') detected = cls;
    }
  } catch {}

  // Preserve the external acquisition channel throughout the user's browsing session
  try {
    if (detected && detected !== 'direct' && detected !== 'internal') {
      sessionStorage.setItem(SESSION_SRC_KEY, detected);
      return detected;
    }
    const existing = sessionStorage.getItem(SESSION_SRC_KEY);
    if (existing) return existing;
    const fallback = detected || 'direct';
    sessionStorage.setItem(SESSION_SRC_KEY, fallback);
    return fallback;
  } catch {
    return detected || 'direct';
  }
}

function isIgnoredBrowser(): boolean {
  if (typeof window === 'undefined') return true;
  if (location.hostname !== PROD_HOST) return true;
  if (navigator.doNotTrack === '1' || (window as any).doNotTrack === '1') return true;
  if (navigator.webdriver === true) return true;
  if (/headless|phantomjs|puppeteer|playwright|lighthouse|googlebot|bingbot|facebookexternalhit|bytespider/i.test(navigator.userAgent || '')) {
    return true;
  }
  if ((document as any).visibilityState === 'prerender') return true;
  try {
    if (localStorage.getItem(IGNORE_TRAFFIC_KEY) === '1') return true;
  } catch {}
  return false;
}

function postEvent(event: string, path: string, source: string) {
  fetch('/api/public/traffic', {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, path, source })
  }).catch(() => {});
}

export default function Traffic() {
  const pathname = usePathname();
  const pathRef = useRef('');
  const sourceRef = useRef('direct');
  const lastActionRef = useRef<Record<string, number>>({});

  // Track every public pageview across both initial load and Next.js SPA route changes
  useEffect(() => {
    if (isIgnoredBrowser()) return;
    const path = pathname || location.pathname;
    if (!TRACKED_PATH_RE.test(path)) {
      pathRef.current = '';
      return;
    }
    const source = resolveSessionSource();
    pathRef.current = path;
    sourceRef.current = source;

    // 1) Daily unique visitor beacon (at most once per Vietnam day per browser + server dedup)
    const today = vnDayClient();
    let shouldSendVisit = false;
    try {
      if (localStorage.getItem(VISIT_DAY_KEY) !== today) {
        localStorage.setItem(VISIT_DAY_KEY, today);
        shouldSendVisit = true;
      }
    } catch {
      shouldSendVisit = true;
    }
    if (shouldSendVisit) {
      postEvent('visit', path, source);
    }

    // 2) Pageview beacon with 30-second same-path dedup (eliminates StrictMode & F5 spam)
    const now = Date.now();
    let shouldSendView = true;
    try {
      const prev = Number(sessionStorage.getItem(PV_PREFIX + path) || 0);
      if (prev && now - prev < 30000) shouldSendView = false;
      else sessionStorage.setItem(PV_PREFIX + path, String(now));
    } catch {}
    if (shouldSendView) {
      postEvent('view', path, source);
    }
  }, [pathname]);

  // Global click conversion listener bound once, reading live pathRef & sourceRef
  useEffect(() => {
    if (typeof window === 'undefined' || location.hostname !== PROD_HOST) return;
    function onClick(e: MouseEvent) {
      if (isIgnoredBrowser()) return;
      const path = pathRef.current;
      if (!path) return;
      const el = (e.target as Element | null)?.closest('a,button');
      if (!el) return;
      const href = el.getAttribute('href') || '';
      let ev = '';
      if (href.startsWith('tel:')) ev = 'phone';
      else if (href.includes('zalo.me/')) ev = 'zalo';
      else if (href.includes('google.com/maps') || href.includes('maps.app.goo.gl') || href.includes('g.page/')) ev = 'directions';
      else if (href.startsWith('/vi/san-pham/')) ev = 'product';
      else if (el.matches('[data-open-message],#kbl-ai-launcher')) ev = 'consult';
      if (!ev) return;

      const now = Date.now();
      if (now - (lastActionRef.current[ev] || 0) < 2000) return;
      lastActionRef.current[ev] = now;
      postEvent(ev, path, sourceRef.current || 'direct');
    }
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return null;
}
