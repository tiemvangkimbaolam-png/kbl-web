import { z } from 'zod';
import * as S from './store';

export const TRAFFIC_PATH_RE = /^\/(?:$|bang-gia$|tin-tuc(?:\/[a-zA-Z0-9_-]+)?$|gioi-thieu$|chinh-sach$|tra-cuu$|gio-hang$|g\/[a-f0-9]{32}$|san-pham\/[a-z0-9-]+$|vi\/san-pham\/[^/?#]+$)/;

export const TRAFFIC_EVENTS = [
  'visit',
  'view',
  'phone',
  'zalo',
  'directions',
  'product',
  'consult',
  'reserve',
  'order'
] as const;

export const TRAFFIC_SOURCES = [
  'direct',
  'internal',
  'google',
  'bing',
  'yahoo',
  'duckduckgo',
  'chatgpt',
  'perplexity',
  'facebook',
  'instagram',
  'youtube',
  'tiktok',
  'zalo',
  'telegram',
  'threads',
  'referral',
  'campaign'
] as const;

export const eventInput = z
  .object({
    event: z.enum(TRAFFIC_EVENTS),
    path: z.string().max(220).regex(TRAFFIC_PATH_RE),
    source: z.enum(TRAFFIC_SOURCES)
  })
  .strict();

const BOT_UA_RE = /(?:bot|crawl|spider|slurp|mediapartners|adsbot|bingpreview|facebookexternalhit|facebot|whatsapp|telegrambot|twitterbot|linkedinbot|discordbot|pinterest|slackbot|applebot|yandex|baiduspider|sogou|duckduckbot|bytespider|petalbot|semrush|ahrefs|mj12bot|dotbot|screaming frog|headlesschrome|phantomjs|puppeteer|playwright|selenium|webdriver|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|statuscake|gptbot|oai-searchbot|claudebot|anthropic-ai|perplexitybot|ccbot|curl\/|wget\/|python-requests|python-urllib|httpx|aiohttp|go-http-client|java\/|okhttp|axios\/|node-fetch|undici|postmanruntime|insomnia)/i;

// Asia/Ho_Chi_Minh is fixed UTC+7 (no DST).
export function vnDay(at = Date.now()): string {
  return new Date(at + 7 * 3600000).toISOString().slice(0, 10);
}

export function isLikelyBotRequest(req?: Request): boolean {
  if (!req) return false;
  const ua = (req.headers.get('user-agent') || '').trim();
  if (ua && BOT_UA_RE.test(ua)) return true;

  // Reject speculative prerender / link preview / prefetch probes
  const purpose = (
    req.headers.get('sec-purpose') ||
    req.headers.get('purpose') ||
    req.headers.get('x-purpose') ||
    req.headers.get('x-moz') ||
    ''
  ).toLowerCase();
  if (purpose.includes('prefetch') || purpose.includes('preview') || purpose.includes('prerender')) {
    return true;
  }

  // Honor Cloudflare Bot Management score when available on production Workers
  const cf = (req as any).cf;
  if (cf?.botManagement?.verifiedBot === true) return true;
  if (typeof cf?.botManagement?.score === 'number' && cf.botManagement.score > 0 && cf.botManagement.score < 30) {
    return true;
  }

  return false;
}

async function claimDailyUnique(req: Request | undefined, day: string): Promise<boolean> {
  if (!req) return true;
  const ip = (req.headers.get('cf-connecting-ip') || '').trim();
  const ua = (req.headers.get('user-agent') || '').trim().slice(0, 180);
  // Only enforce server-side ephemeral dedup when network/browser headers are present
  if (!ip && !ua) return true;
  const token = await S.sha(`kbl-visit:${day}:${ip}:${ua}`);
  const now = Date.now();
  const res = await S.sql()
    .prepare("INSERT OR IGNORE INTO records(kind,id,data,created_at,updated_at) VALUES('traffic-dedup',?,'1',?,?)")
    .bind(token, now, now)
    .run();
  return Number(res?.meta?.changes || 0) === 1;
}

export async function recordTraffic(value: unknown, req?: Request) {
  const v = eventInput.parse(value);
  if (isLikelyBotRequest(req)) {
    return { ok: true, ignored: 'bot' as const };
  }

  const day = vnDay();
  if (v.event === 'visit') {
    const firstToday = await claimDailyUnique(req, day);
    if (!firstToday) {
      return { ok: true, ignored: 'duplicate' as const };
    }
  }

  const id = `${day}:${v.event}:${v.source}`;
  const now = Date.now();
  await S.sql()
    .prepare(
      "INSERT INTO records(kind,id,data,created_at,updated_at) VALUES('traffic',?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=json_set(records.data,'$.count',json_extract(records.data,'$.count')+1),updated_at=excluded.updated_at"
    )
    .bind(id, JSON.stringify({ day, event: v.event, source: v.source, count: 1 }), now, now)
    .run();

  return { ok: true };
}

export async function trafficSummary() {
  return {
    rows: await S.list('traffic', 2000),
    timezone: 'Asia/Ho_Chi_Minh',
    accuracyVersion: 2,
    note: 'Ngày thống kê theo giờ Việt Nam (UTC+7). Đã lọc Bot/Crawler, tách riêng Khách duy nhất/ngày và loại trừ thiết bị quản trị. Không lưu IP, cookie hay thông tin cá nhân.'
  };
}
