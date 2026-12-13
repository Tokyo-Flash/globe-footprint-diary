// 데모 데이터 (Phase 2에서 Supabase 기록으로 교체)
window.HOME_BASE = { city: "서울", country: "대한민국", iso: "KOR", lat: 37.5665, lng: 126.978 };

window.VISITS = [
  { city: "서울", country: "대한민국", iso: "KOR", lat: 37.5665, lng: 126.978,
    arrive: "2024-03-01T09:00", depart: "2024-03-05T18:00",
    title: "봄의 시작", memo: "한강 산책과 벚꽃 구경." },
  { city: "도쿄", country: "일본", iso: "JPN", lat: 35.6762, lng: 139.6503,
    arrive: "2024-04-10T11:30", depart: "2024-04-14T20:00",
    title: "도쿄 벚꽃 여행", memo: "아사쿠사와 신주쿠, 라멘 투어." },
  { city: "시안", country: "중국", iso: "CHN", lat: 34.3416, lng: 108.9398,
    arrive: "2024-09-01T15:00", depart: "2024-12-14T22:00",
    title: "시안 생활", memo: "병마용과 성벽, 비앙비앙면." },
  { city: "후쿠오카", country: "일본", iso: "JPN", lat: 33.5904, lng: 130.4017,
    arrive: "2024-12-15T17:15", depart: "2024-12-18T18:15",
    title: "후쿠오카 겨울 여행", memo: "텐진과 하카타, 돈코츠 라멘." },
  { city: "상하이", country: "중국", iso: "CHN", lat: 31.2304, lng: 121.4737,
    arrive: "2024-12-18T19:30", depart: "2024-12-20T20:00",
    title: "상하이 경유", memo: "와이탄 야경과 황푸강 페리." },
  { city: "방콕", country: "태국", iso: "THA", lat: 13.7563, lng: 100.5018,
    arrive: "2025-01-20T13:00", depart: "2025-01-25T23:00",
    title: "방콕 겨울 탈출", memo: "왕궁과 짜뚜짝 시장." },
  { city: "파리", country: "프랑스", iso: "FRA", lat: 48.8566, lng: 2.3522,
    arrive: "2025-05-03T10:00", depart: "2025-05-09T16:00",
    title: "파리 일주일", memo: "에펠탑과 센강, 몽마르트." },
  { city: "서울", country: "대한민국", iso: "KOR", lat: 37.5665, lng: 126.978,
    arrive: "2025-05-10T08:00", depart: "2025-05-20T09:00",
    title: "집으로", memo: "여행 끝, 다시 일상." }
].sort((a, b) => new Date(a.arrive) - new Date(b.arrive));
