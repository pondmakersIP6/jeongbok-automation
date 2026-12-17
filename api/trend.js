const CACHE = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

function parseViewNumber(text) {
  if (!text) return 0;
  const s = String(text).replace(/,/g, '').trim();
  let m = s.match(/([0-9]+(?:\.[0-9]+)?)\s*[억億]/);
  if (m) return Math.round(parseFloat(m[1]) * 100000000);
  m = s.match(/([0-9]+(?:\.[0-9]+)?)\s*[만万]/);
  if (m) return Math.round(parseFloat(m[1]) * 10000);
  m = s.match(/([0-9]+(?:\.[0-9]+)?)\s*[천千]/);
  if (m) return Math.round(parseFloat(m[1]) * 1000);
  m = s.match(/([0-9]+(?:\.[0-9]+)?)\s*B\b/i);
  if (m) return Math.round(parseFloat(m[1]) * 1000000000);
  m = s.match(/([0-9]+(?:\.[0-9]+)?)\s*M\b/i);
  if (m) return Math.round(parseFloat(m[1]) * 1000000);
  m = s.match(/([0-9]+(?:\.[0-9]+)?)\s*K\b/i);
  if (m) return Math.round(parseFloat(m[1]) * 1000);
  m = s.match(/([0-9]+)\s*(?:회|回|views?)/i);
  if (m) return parseInt(m[1], 10);
  m = s.match(/(?:조회수)\s*([0-9]+)/);
  if (m) return parseInt(m[1], 10);
  m = s.match(/^([0-9]+)$/);
  return m ? parseInt(m[1], 10) : 0;
}

function parseDurationSec(text) {
  if (!text) return 30;
  const parts = String(text).trim().split(':').map(x => parseInt(x, 10) || 0);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 30;
}

function parseDaysElapsed(text) {
  if (!text) return 7;
  const s = String(text);
  if (/(\d+)\s*(?:분|分|min|초|秒|sec)/i.test(s)) return 0.25;
  let m = s.match(/(\d+)\s*(?:시간|時間|hour)/i);
  if (m) return Math.max(0.25, Math.round((parseInt(m[1], 10) / 24) * 100) / 100);
  m = s.match(/(\d+)\s*(?:일|日|day)/i);
  if (m) return Math.max(1, parseInt(m[1], 10));
  m = s.match(/(\d+)\s*(?:주|週間|week)/i);
  if (m) return parseInt(m[1], 10) * 7;
  m = s.match(/(\d+)\s*(?:개월|달|か月|ヶ月|カ月|month)/i);
  if (m) return parseInt(m[1], 10) * 30;
  m = s.match(/(\d+)\s*(?:년|年|year)/i);
  if (m) return parseInt(m[1], 10) * 365;
  return 7;
}

function extractShortMeta(s) {
  const parts = [];
  const metaParts = s.overlayMetadata?.secondRow?.metadataParts || [];
  for (const mp of metaParts) {
    if (mp?.text?.content) parts.push(mp.text.content);
  }
  if (s.overlayMetadata?.secondaryText?.content) {
    parts.push(s.overlayMetadata.secondaryText.content);
  }
  const joined = parts.join(' · ') || s.accessibilityText || '';
  const segs = joined.split(/[·,]/).map(x => x.trim()).filter(Boolean);

  let viewSeg = segs.find(x => /(?:조회수|회|回|view|\d[KMBkmb만万억億])/i.test(x)) || joined;
  let dateSeg = segs.find(x => /(?:전|前|ago)/i.test(x)) || '';
  dateSeg = dateSeg.replace(/\s*-\s*.*$/, '').trim();

  return {
    views: parseViewNumber(viewSeg),
    upload_date: dateSeg || '최근 쇼츠',
    days_elapsed: dateSeg ? parseDaysElapsed(dateSeg) : 3
  };
}

function walkRenderers(obj, out, seen) {
  if (!obj || typeof obj !== 'object') return;
  if (obj.videoRenderer && obj.videoRenderer.videoId) {
    const v = obj.videoRenderer;
    if (!seen.has(v.videoId)) {
      seen.add(v.videoId);
      const title = (v.title?.runs || []).map(r => r.text).join('') || v.title?.simpleText || '';
      const channel = (v.ownerText?.runs || []).map(r => r.text).join('') || '';
      const chPath = v.ownerText?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.canonicalBaseUrl || '';
      const viewRaw = v.viewCountText?.simpleText || (v.viewCountText?.runs || []).map(r => r.text).join('') || '';
      const views = parseViewNumber(viewRaw);
      const pubText = v.publishedTimeText?.simpleText || '';
      const durText = v.lengthText?.simpleText || '';
      const isShort = (v.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url || '').includes('/shorts/');
      out.push({
        id: v.videoId,
        title,
        channel: channel || 'YouTube',
        channel_url: chPath ? `https://www.youtube.com${chPath}` : '',
        url: isShort ? `https://www.youtube.com/shorts/${v.videoId}` : `https://www.youtube.com/watch?v=${v.videoId}`,
        upload_date: pubText || '최근',
        days_elapsed: parseDaysElapsed(pubText),
        views,
        subscribers: 0,
        duration_sec: isShort ? Math.min(60, parseDurationSec(durText)) : parseDurationSec(durText),
      });
    }
  }
  if (obj.shortsLockupViewModel && obj.shortsLockupViewModel.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId) {
    const s = obj.shortsLockupViewModel;
    const vid = s.onTap.innertubeCommand.reelWatchEndpoint.videoId;
    if (!seen.has(vid)) {
      seen.add(vid);
      const title = s.overlayMetadata?.primaryText?.content || s.accessibilityText || vid;
      const meta = extractShortMeta(s);
      out.push({
        id: vid,
        title,
        channel: 'YouTube Shorts',
        channel_url: '',
        url: `https://www.youtube.com/shorts/${vid}`,
        upload_date: meta.upload_date,
        days_elapsed: meta.days_elapsed,
        views: meta.views,
        subscribers: 0,
        duration_sec: 30,
      });
    }
  }
  if (Array.isArray(obj)) {
    for (const x of obj) walkRenderers(x, out, seen);
  } else {
    for (const k of Object.keys(obj)) walkRenderers(obj[k], out, seen);
  }
}

async function fetchInnerTube(query, params, hl, gl, timeoutMs = 7000) {
  const payload = {
    context: {
      client: {
        clientName: 'WEB',
        clientVersion: '2.20250101.00.00',
        hl,
        gl
      }
    },
    query
  };
  if (params) payload.params = params;
  const r = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
    method: 'POST',
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Origin': 'https://www.youtube.com',
      'Referer': 'https://www.youtube.com/'
    },
    body: JSON.stringify(payload)
  });
  if (!r.ok) return [];
  const data = await r.json();
  const out = [];
  walkRenderers(data, out, new Set());
  return out;
}

async function fetchHtmlFallback(query, sp, lang, timeoutMs = 6500) {
  const spPart = sp ? `&sp=${encodeURIComponent(sp)}` : '';
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}${spPart}`;
  const r = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Accept-Language': lang,
      'Cookie': 'SOCS=CAI'
    }
  });
  if (!r.ok) return [];
  const html = await r.text();
  const m = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!m) return [];
  try {
    const data = JSON.parse(m[1]);
    const out = [];
    walkRenderers(data, out, new Set());
    return out;
  } catch {
    return [];
  }
}

export default async function handler(req, res) {
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const query = (body.query || req.query?.q || '빵빵이의 일상 쇼츠').trim();
    const region = body.region || 'KR';
    const days = Number(body.days_window || 7);
    const maxCands = Math.min(30, Math.max(6, Number(body.max_candidates || 20)));
    const preset_id = body.preset_id || 'enter_fandom';

    const cacheKey = `${region}|${days}|${query}`;
    const cached = CACHE.get(cacheKey);
    if (cached && (Date.now() - cached.ts) < CACHE_TTL_MS) {
      return res.status(200).json({ ...cached.payload, preset_id, cached: true });
    }

    const hl = region === 'JP' ? 'ja' : region === 'EN' ? 'en' : 'ko';
    const gl = region === 'JP' ? 'JP' : region === 'EN' ? 'US' : 'KR';
    const lang = region === 'JP' ? 'ja-JP,ja;q=0.9' : region === 'EN' ? 'en-US,en;q=0.9' : 'ko-KR,ko;q=0.9';
    const primaryParam = days <= 7 ? 'EgIIAw==' : days <= 31 ? 'EgIIBA==' : 'CAM=';

    const found = [];
    const seen = new Set();
    const addItems = (arr) => {
      for (const v of arr) {
        if (!seen.has(v.id)) { seen.add(v.id); found.push(v); }
      }
    };

    // 1. Primary: fast InnerTube JSON API (single call, ~0.8s)
    try {
      addItems(await fetchInnerTube(query, primaryParam, hl, gl, 7000));
    } catch {}

    // 2. Fallback A: if strict period returned < 5 items, expand to all-time via InnerTube
    let usedFallback = false;
    if (found.length < 5) {
      usedFallback = true;
      try {
        addItems(await fetchInnerTube(query, '', hl, gl, 7000));
      } catch {}
    }

    // 3. Fallback B: HTML scrape only if InnerTube yielded 0
    if (found.length === 0) {
      try {
        addItems(await fetchHtmlFallback(query, '', lang, 6500));
      } catch {}
    }

    const enriched = found.slice(0, maxCands).map(v => {
      const hours = Math.max(1, v.days_elapsed * 24);
      const vph = Math.round((v.views / hours) * 10) / 10;
      const outlier = Math.round((v.views / 10000) * 100) / 100;
      const recency = v.days_elapsed <= 7 ? 1.5 : (v.days_elapsed <= 14 ? 1.0 : 0.5);
      const surge_score = Math.round(((vph * 0.6 + outlier * 40) * recency) * 10) / 10;
      const days_elapsed_int = Math.max(1, Math.round(v.days_elapsed));
      return { ...v, days_elapsed: days_elapsed_int, vph, outlier_ratio: outlier, surge_score, preset_id, region, source_plugin: 'trend.youtube.innertube' };
    });

    enriched.sort((a, b) => b.surge_score - a.surge_score);

    const payload = {
      query, preset_id, region, days_window: days,
      scanned_count: enriched.length,
      used_fallback: usedFallback,
      all_videos: enriched,
      top_videos: enriched.slice(0, 3),
      note: usedFallback
        ? `기간 확장 검색 완료 (${enriched.length}편)`
        : `YouTube 실시간 검색 완료 (${enriched.length}편)`
    };

    if (enriched.length > 0) {
      CACHE.set(cacheKey, { ts: Date.now(), payload });
      if (CACHE.size > 60) CACHE.delete(CACHE.keys().next().value);
    }

    res.status(200).json(payload);
  } catch (e) {
    res.status(200).json({ error: String(e.message || e), scanned_count: 0, all_videos: [], top_videos: [] });
  }
}
