# 정복_자동화 (`jeongbok-automation`)

> 폰드메이커스 캐릭터 IP 사업화·숏츠 벤치마킹 자동화 대시보드 (`Vercel` + `Supabase` + 로컬 `Zig` 워커 하이브리드)

## 구성
- **`index.html`**: 4탭 웹 대시보드 (① 트렌드 탐색 & 실시간 필터 ② 3자 만족 스토리 마이너 ③ 0.5초 RAW 보관함 ④ 팀 공유 Supabase DB 보관함)
- **`api/trend.js`**: YouTube 권역별(`KR`/`JP`/`EN`)·기간별 실시간 검색 파서
- **`api/story.js`**: Google News RSS 공개정보 수집 + 3자 만족(`팬덤·소속사·아티스트`) 안전 게이트
- **`Supabase`**: `trend_items`, `story_cards`, `raw_videos`, `raw_frames` + `raw-frames` 스토리지 버킷 (RLS 적용)
