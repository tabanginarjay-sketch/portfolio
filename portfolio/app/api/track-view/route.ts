import { NextRequest, NextResponse } from 'next/server';

const COOLDOWN_MS = 24 * 60 * 60 * 1000; // Strict 24-hour cooldown (max 1 email per device/IP per day)
const COOLDOWN_COOKIE = 'aj_v24';
const MAX_EMAILS_PER_HOUR = 15;

// In-memory rate-limit & deduplication cache (supplements client localStorage + HttpOnly cookie)
const recentVisitors = new Map<string, number>();
let hourlyWindowStart = Date.now();
let hourlyCount = 0;

const BOT_PATTERN =
  /bot|crawler|spider|slurp|headless|puppeteer|playwright|lighthouse|facebookexternalhit|facebot|meta-externalagent|linkedinbot|twitterbot|whatsapp|telegrambot|discordbot|slackbot|snapchat|viber|line\/|bytedance|tiktok|applebot|googlebot|bingbot|duckduckbot|yandex|baiduspider|semrush|ahrefs|mj12bot|gptbot|claudebot|anthropic|oai-searchbot|vercel|pingdom|uptime|monitor|curl|wget|python|node-fetch|axios|postman|insomnia|phantomjs|selenium|webdriver|preview|embed|scraper/i;

function parseDevice(ua: string): string {
  if (/iPhone/i.test(ua)) return 'Mobile (iOS / iPhone)';
  if (/iPad/i.test(ua)) return 'Tablet (iPadOS)';
  if (/Android/i.test(ua)) return /Mobile/i.test(ua) ? 'Mobile (Android)' : 'Tablet (Android)';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'Desktop (macOS)';
  if (/Windows NT 10/i.test(ua)) return 'Desktop (Windows 10/11)';
  if (/Windows/i.test(ua)) return 'Desktop (Windows)';
  if (/CrOS/i.test(ua)) return 'Laptop (ChromeOS)';
  if (/Linux/i.test(ua)) return 'Desktop (Linux)';
  return 'Unknown Device';
}

function parseBrowser(ua: string): string {
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'Facebook / Messenger In-App';
  if (/Instagram/i.test(ua)) return 'Instagram In-App';
  if (/LinkedInApp/i.test(ua)) return 'LinkedIn In-App';
  if (/Edg\//i.test(ua)) return 'Microsoft Edge';
  if (/OPR\/|Opera/i.test(ua)) return 'Opera';
  if (/SamsungBrowser/i.test(ua)) return 'Samsung Internet';
  if (/Firefox\//i.test(ua)) return 'Mozilla Firefox';
  if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return 'Google Chrome';
  if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return 'Apple Safari';
  return 'Other Browser';
}

function safeDecode(value: string | null): string {
  if (!value) return '';
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function getClientIp(request: NextRequest): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

function pruneExpired(now: number) {
  if (recentVisitors.size > 500) {
    for (const [k, ts] of recentVisitors.entries()) {
      if (now - ts > COOLDOWN_MS) {
        recentVisitors.delete(k);
      }
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const userAgent = request.headers.get('user-agent') || '';
    if (!userAgent || BOT_PATTERN.test(userAgent)) {
      return NextResponse.json({ tracked: false, reason: 'bot_filtered' });
    }

    // 1. Strict 24-hour HttpOnly cookie dedupe (stops reload, multi-tab, and repeat-visit spam)
    if (request.cookies.get(COOLDOWN_COOKIE)?.value === '1') {
      return NextResponse.json({ tracked: false, reason: 'cooldown_cookie_24h' });
    }

    const now = Date.now();
    pruneExpired(now);

    const ip = getClientIp(request);
    const device = parseDevice(userAgent);
    const browser = parseBrowser(userAgent);
    const visitorKey = `${ip}|${device}|${browser}`;

    // 2. Server-side 24-hour IP+Device dedupe (stops Incognito & in-app browser spam!)
    const lastSeen = recentVisitors.get(visitorKey);
    if (lastSeen && now - lastSeen < COOLDOWN_MS) {
      return NextResponse.json({ tracked: false, reason: 'cooldown_ip_24h' });
    }

    // 3. Global hourly safety cap (prevents burst email flooding)
    if (now - hourlyWindowStart > 60 * 60 * 1000) {
      hourlyWindowStart = now;
      hourlyCount = 0;
    }
    if (hourlyCount >= MAX_EMAILS_PER_HOUR) {
      return NextResponse.json({ tracked: false, reason: 'hourly_cap_reached' });
    }

    // Mark visitor immediately before outbound calls to prevent race-condition double sends
    recentVisitors.set(visitorKey, now);
    hourlyCount += 1;

    // Increment persistent unique-daily view count via Abacus counter service
    let count: number | null = null;
    try {
      const counterRes = await fetch(
        'https://abacus.jasoncameron.dev/hit/tabanginarjay-portfolio-v1/views',
        { cache: 'no-store' }
      );
      if (counterRes.ok) {
        const counterData = await counterRes.json();
        if (typeof counterData?.value === 'number') {
          count = counterData.value;
        }
      }
    } catch {
      // Continue gracefully even if counter service momentarily times out
    }

    // Extract detailed geolocation from Vercel Edge headers
    const city = safeDecode(request.headers.get('x-vercel-ip-city'));
    const region = safeDecode(request.headers.get('x-vercel-ip-country-region'));
    const country = safeDecode(request.headers.get('x-vercel-ip-country'));
    const postal = safeDecode(request.headers.get('x-vercel-ip-postal-code'));
    const lat = safeDecode(request.headers.get('x-vercel-ip-latitude'));
    const lng = safeDecode(request.headers.get('x-vercel-ip-longitude'));

    const locationParts = [city, region, country].filter(Boolean);
    const baseLocation = locationParts.length > 0 ? locationParts.join(', ') : 'Unknown Location';
    const location = postal ? `${baseLocation} (${postal})` : baseLocation;
    const mapsLink =
      lat && lng && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng))
        ? `https://www.google.com/maps?q=${lat},${lng}`
        : 'Unavailable';

    const timestampPHT = new Intl.DateTimeFormat('en-PH', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());

    const response = NextResponse.json({
      tracked: true,
      count,
      location,
      city: city || 'Unknown',
      region: region || 'Unknown',
      country: country || 'Unknown',
      postal: postal || 'N/A',
      coordinates: lat && lng ? `${lat}, ${lng}` : 'Unavailable',
      mapsLink,
      ip: ip !== 'unknown' ? ip : 'Hidden',
      device,
      browser,
      timestampPHT: `${timestampPHT} (PHT)`,
    });

    // Persist 24-hour HttpOnly cooldown cookie on visitor browser
    response.cookies.set(COOLDOWN_COOKIE, '1', {
      maxAge: 60 * 60 * 24,
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });

    return response;
  } catch {
    return NextResponse.json({ tracked: false }, { status: 200 });
  }
}
