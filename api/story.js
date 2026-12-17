const BLOCKED = [
  '논란', '루머', '열애설', '고소', '분쟁', '탈퇴', '학폭', '불화',
  '비하', '사기', '마약', '음주', '혐의', '폭로', '저격', '악플',
  'scandal', 'lawsuit', 'rumor', 'arrest', 'controversy', 'boycott'
];
const CAUTION = ['계약', '정산', '소속사 갈등', '매출', '주가', '경쟁사', '비교', '순위 하락'];

function hasAny(str, arr) {
  const low = str.toLowerCase();
  return arr.some(k => low.includes(k.toLowerCase()));
}

function evaluateSafety(title) {
  if (hasAny(title, BLOCKED)) {
    return {
      risk_level: 'blocked',
      risk_reason: '민감/논란 키워드 감지 — 3자 안전 기준에 따라 자동 차단',
      monetize_tag: '[차단]',
      fandom_value: '부정 이슈로 팬덤 피로 유발 우려',
      agency_value: '브랜드/법적 리스크 존재',
      artist_value: '아티스트 이미지 훼손 위험',
      hook_3s_idea: '사용 불가 (차단됨)'
    };
  }
  const c = hasAny(title, CAUTION);
  if (hasAny(title, ['굿즈', '공모전', '팝업', 'MD', '콜라보', '티셔츠', '인형'])) {
    return {
      risk_level: c ? 'caution' : 'safe',
      risk_reason: c ? '사업 키워드 포함 — 캐릭터 각색 권장' : '3자 만족 통과 (참여형 굿즈·MD 소재)',
      monetize_tag: '[굿즈·팝업]',
      fandom_value: '팬 참여·소장 욕구 및 성덕 효능감 자극',
      agency_value: '공식 굿즈·팝업 자연 홍보 및 커머스 전환',
      artist_value: '팬사랑 및 개성 있는 IP 확장 강조',
      hook_3s_idea: '0-3초: 팬이 그린 시안/굿즈에 동료 캐릭터 팩폭 → 공식 채택 반전'
    };
  }
  if (hasAny(title, ['공연', '라이브', '페스티벌', '콘서트', '투어', '단독', '떼창', '무대'])) {
    return {
      risk_level: c ? 'caution' : 'safe',
      risk_reason: c ? '공연 비즈니스 언급 — 캐릭터 시점 각색 권장' : '3자 만족 통과 (공연·라이브 현장 소재)',
      monetize_tag: '[공연·라이브]',
      fandom_value: '현장 떼창·설렘·공연 추억 공감 폭발',
      agency_value: '오프라인 공연·페스티벌 티켓 관심 유입',
      artist_value: '라이브 실력·무대 카리스마 극대화',
      hook_3s_idea: '0-3초: 무대 직전 긴장한 6번 캐릭터 → 마이크 넘기는 순간 5번 각성'
    };
  }
  if (hasAny(title, ['신곡', '앨범', '컴백', '음원', '데모', 'MV', '뮤비', '발매', '싱글'])) {
    return {
      risk_level: c ? 'caution' : 'safe',
      risk_reason: c ? '실명 직접 인용 주의 — 캐릭터 작업실 치환 권장' : '3자 만족 통과 (음악·창작 비하인드 소재)',
      monetize_tag: '[음원·팬덤]',
      fandom_value: '작업 비하인드·데모 공개 독점 소속감',
      agency_value: '신곡·스트리밍 자연 관심 유도',
      artist_value: '아티스트의 음악적 진정성·노력 존중',
      hook_3s_idea: '0-3초: 새벽 2시 작업실 비밀 데모 1소절 → 팬덤 채팅 폭주'
    };
  }
  if (hasAny(title, ['친환경', 'ESG', '기부', '캠페인', '협약', 'MOU', '글로벌', '일본'])) {
    return {
      risk_level: c ? 'caution' : 'safe',
      risk_reason: c ? '기업 용어 다수 — 팬 시점 일상 에피소드로 순화 권장' : '3자 만족 통과 (선한 영향력·글로벌 확장 소재)',
      monetize_tag: '[브랜드·ESG]',
      fandom_value: '우리 팬덤·아티스트의 자부심 및 공유 욕구',
      agency_value: 'ESG·글로벌 파트너십 브랜드 호감도 상승',
      artist_value: '선한 영향력 및 프로페셔널 이미지 강화',
      hook_3s_idea: '0-3초: 격렬한 헤드뱅잉 직후 칼같이 텀블러 꺼내는 갭모에 반전'
    };
  }
  return {
    risk_level: c ? 'caution' : 'safe',
    risk_reason: c ? '민감 표현 일부 포함 — 일반 공감 소재로 순화 필요' : '3자 만족 기본 통과 (실명은 캐릭터로 치환 적용)',
    monetize_tag: '[팬덤·일상]',
    fandom_value: '덕질 일상·팬덤 공감대 형성',
    agency_value: '부정 리스크 없는 브랜드 친밀도 확보',
    artist_value: '아티스트 세계관 및 친근한 매력 보완',
    hook_3s_idea: '0-3초: 무대 위 프로 모습 vs 무대 아래 허당 6번 캐릭터 갭차이'
  };
}

function unescapeXml(s) {
  return (s || '')
    .replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
}

function extractTag(block, tag) {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(re);
  return m ? unescapeXml(m[1]) : '';
}

async function fetchRss(query) {
  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=ko&gl=KR&ceid=KR:ko`;
  const r = await fetch(rssUrl, {
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
  });
  if (!r.ok) return [];
  const xml = await r.text();
  return xml.match(/<item>[\s\S]*?<\/item>/g) || [];
}

export default async function handler(req, res) {
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const rawQuery = (body.query || req.query?.q || '폰드메이커스 OR 굿덕 OR 터치드 OR 유다빈밴드 OR 롤링쿼츠').trim();

    let effectiveQuery = rawQuery;
    let items = await fetchRss(effectiveQuery);

    // If user typed space-separated keywords without OR and got < 3 results, auto-convert to OR
    if (items.length < 3 && !/\bOR\b/i.test(rawQuery)) {
      const tokens = rawQuery.split(/[\s,]+/).map(x => x.trim()).filter(x => x.length >= 2);
      if (tokens.length >= 2) {
        effectiveQuery = tokens.join(' OR ');
        const orItems = await fetchRss(effectiveQuery);
        if (orItems.length > items.length) items = orItems;
      }
    }

    const cards = [];
    let safe_count = 0, caution_count = 0, blocked_count = 0;

    for (const block of items.slice(0, 15)) {
      const title = extractTag(block, 'title');
      if (!title) continue;
      const url = extractTag(block, 'link');
      const pub_date = extractTag(block, 'pubDate');
      const source = extractTag(block, 'source') || '공개 뉴스';
      const v = evaluateSafety(title);
      if (v.risk_level === 'safe') safe_count++;
      else if (v.risk_level === 'caution') caution_count++;
      else blocked_count++;

      cards.push({ title, source, pub_date, url, query: rawQuery, ...v });
    }

    res.status(200).json({
      query: rawQuery,
      effective_query: effectiveQuery,
      total_found: cards.length,
      safe_count,
      caution_count,
      blocked_count,
      cards
    });
  } catch (e) {
    res.status(200).json({ error: String(e.message || e), total_found: 0, safe_count: 0, caution_count: 0, blocked_count: 0, cards: [] });
  }
}
