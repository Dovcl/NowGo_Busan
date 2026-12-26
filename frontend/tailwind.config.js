/** @type {import('tailwindcss').Config} */
// "바다 사진집" 디자인 — 흰 바탕 + 바다색 파랑, 각진 모서리, 그림자 없음.
const heading = ["var(--font-heading)"]
const body = ["var(--font-body)"]

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#0b6fb8",
        "primary-dark": "#095a96",
        "on-primary": "#ffffff",
        "on-surface": "#10273d", // 본문 글자
        "on-surface-variant": "#4f6478", // 보조 글자
        outline: "#4f6478",
        "outline-variant": "#a9c3d6", // 버튼·입력창 테두리
        line: "#cfe0ec", // 목록 구분선
        surface: "#ffffff",
        "surface-container-low": "#e9f5fc", // 연한 바다색 면
        "surface-container": "#e2edf5", // 사진 없음·막대 바탕
        error: "#b42318",
        // NowGo Score 상태색 — 점·막대에만 쓰고 글자는 항상 on-surface로 읽히게 한다
        "semantic-safe": "#12934b",
        "semantic-caution": "#ffb81c",
        "semantic-danger": "#e5352b",
        "traffic-busy": "#f07a1a", // 부산 붐빔 4단계 중 "혼잡"
        // 행사 분류색 (mock/events.js)
        "event-festival": "#0e7f41",
        "event-performance": "#06396b",
        "event-exhibition": "#0b6fb8",
        "event-sports": "#7a5aa6",
        "event-market": "#a85a00",
      },
      // 카드·버튼은 모두 각지게, 점·프로필·지도 핀만 rounded-full
      borderRadius: { DEFAULT: "0", md: "0", lg: "0", xl: "0", "2xl": "0", "3xl": "0" },
      fontFamily: { sans: body, heading },
    },
  },
  plugins: [],
}
