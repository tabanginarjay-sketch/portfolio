'use client';

import { useEffect } from 'react';

const LAST_NOTIFIED_KEY = 'arjay_portfolio_last_notified_ts_v2';
const VISIT_COUNT_KEY = 'arjay_portfolio_device_visits_v2';
const OWNER_IGNORE_KEY = 'arjay_portfolio_owner_ignore';
const COOLDOWN_MS = 24 * 60 * 60 * 1000; // Strict 1 email max per device per 24 hours

function formatSource(referrer: string, params: URLSearchParams): string {
  const utmSource = params.get('utm_source') || params.get('source');
  if (utmSource) return `Campaign / UTM: ${utmSource}`;
  if (!referrer) return 'Direct Link / Typed URL';
  try {
    const u = new URL(referrer);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host.includes('linkedin')) return `LinkedIn (${referrer})`;
    if (host.includes('facebook') || host.includes('fb.com') || host.includes('messenger')) {
      return `Facebook / Messenger (${referrer})`;
    }
    if (host.includes('instagram')) return `Instagram (${referrer})`;
    if (host.includes('github')) return `GitHub (${referrer})`;
    if (host.includes('google')) return `Google Search (${host})`;
    if (host.includes('mail.google') || host.includes('outlook')) return `Email Link (${host})`;
    return referrer;
  } catch {
    return referrer;
  }
}

function getVisitorLabel(params: URLSearchParams): string {
  // Supports personalized portfolio share links like ?from=CompanyHR or ?ref=RecruiterName or ?name=Juan
  const tagged =
    params.get('from') ||
    params.get('ref') ||
    params.get('name') ||
    params.get('company') ||
    params.get('recruiter');
  if (tagged && tagged.trim().length > 0) {
    return tagged.trim().slice(0, 80);
  }
  return 'Anonymous Visitor (Use ?from=Name on shared links to tag specific recipients)';
}

function hasCooldownCookie(): boolean {
  try {
    return document.cookie.split(';').some((c) => c.trim().startsWith('aj_visit_24h=1'));
  } catch {
    return false;
  }
}

export default function VisitTracker() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Never fire for automated browsers / headless crawlers
    if (navigator.webdriver) return;

    const params = new URLSearchParams(window.location.search);

    // Owner ignore toggle: visit https://arjaytabangin.vercel.app/?me=1 on your own devices to permanently skip self-emails (?me=0 to re-enable)
    try {
      if (params.get('me') === '1') {
        window.localStorage.setItem(OWNER_IGNORE_KEY, '1');
        return;
      }
      if (params.get('me') === '0') {
        window.localStorage.removeItem(OWNER_IGNORE_KEY);
      }
      if (window.localStorage.getItem(OWNER_IGNORE_KEY) === '1') {
        return;
      }
    } catch {
      // Ignore storage errors in strict private modes
    }

    // Never send emails during local development or preview builds
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')) {
      return;
    }

    // Strict 24-hour device cooldown via localStorage + cookie (ZERO refresh / multi-tab spam!)
    const now = Date.now();
    let deviceVisitNum = 1;
    try {
      const lastTs = Number(window.localStorage.getItem(LAST_NOTIFIED_KEY) || '0');
      if ((Number.isFinite(lastTs) && now - lastTs < COOLDOWN_MS) || hasCooldownCookie()) {
        return;
      }
      deviceVisitNum = Number(window.localStorage.getItem(VISIT_COUNT_KEY) || '0') + 1;
    } catch {
      if (hasCooldownCookie()) return;
    }

    let timer: number | null = null;
    let triggered = false;

    const scheduleTracking = () => {
      if (triggered || document.visibilityState === 'hidden') return;
      if (timer !== null) return;

      // Require 3.5 seconds of visible active viewing so accidental instant taps & link previewers never trigger emails
      timer = window.setTimeout(async () => {
        if (triggered || document.visibilityState === 'hidden') return;
        triggered = true;

        // Lock 24-hour client cooldown right away to prevent duplicate concurrent tabs
        try {
          window.localStorage.setItem(LAST_NOTIFIED_KEY, String(Date.now()));
          window.localStorage.setItem(VISIT_COUNT_KEY, String(deviceVisitNum));
          document.cookie = 'aj_visit_24h=1; Max-Age=86400; Path=/; SameSite=Lax';
        } catch {}

        try {
          const res = await fetch('/api/track-view', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            keepalive: true,
          });

          if (!res.ok) return;
          const data = await res.json();
          if (!data?.tracked) return;

          const viewLabel = typeof data.count === 'number' ? `#${data.count}` : 'New View';
          const visitorLabel = getVisitorLabel(params);
          const source = formatSource(document.referrer, params);
          const screenInfo = `${window.screen.width}x${window.screen.height} (Viewport: ${window.innerWidth}x${window.innerHeight})`;
          const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown';
          const language = navigator.language || 'Unknown';
          const navConn = (
            navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number } }
          ).connection;
          const network = navConn?.effectiveType
            ? `${navConn.effectiveType.toUpperCase()}${navConn.downlink ? ` (~${navConn.downlink} Mbps)` : ''}`
            : 'Unknown';
          const visitorType =
            deviceVisitNum > 1
              ? `Returning Visitor (Day #${deviceVisitNum} on this device)`
              : 'First-Time Visitor on this device';
          const themeActive = document.documentElement.classList.contains('light')
            ? 'Light Mode'
            : 'Dark Mode';

          const subjectTag =
            visitorLabel.startsWith('Anonymous') ? data.location : `${visitorLabel} — ${data.location}`;

          // Silently notify Ar-jay via email (max 1 email per device/IP every 24 hours)
          await fetch('https://formsubmit.co/ajax/tabanginarjay@gmail.com', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            keepalive: true,
            body: JSON.stringify({
              _subject: `Portfolio View ${viewLabel} — ${subjectTag} (${data.device})`,
              Total_Unique_Views: viewLabel,
              Visitor_Name_Or_Tag: visitorLabel,
              Visitor_Status: visitorType,
              Location_City_Country: data.location,
              Approx_Coordinates: data.coordinates || 'Unavailable',
              Google_Maps_Approx_Area: data.mapsLink || 'Unavailable',
              Visitor_IP: data.ip || 'Hidden',
              Device_OS: data.device,
              Browser_App: data.browser || 'Unknown',
              Screen_And_Viewport: screenInfo,
              Timezone_And_Language: `${timezone} • ${language}`,
              Network_Speed: network,
              Theme_Preference: themeActive,
              Traffic_Source: source,
              Visited_Page: window.location.href,
              Time_PH: data.timestampPHT,
              _template: 'table',
              _captcha: 'false',
            }),
          });
        } catch {
          // Silent failure — never affect visitor experience
        }
      }, 3500);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        scheduleTracking();
      } else if (timer !== null && !triggered) {
        window.clearTimeout(timer);
        timer = null;
      }
    };

    if (document.visibilityState === 'visible') {
      scheduleTracking();
    }
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, []);

  // Completely invisible on the website UI
  return null;
}
