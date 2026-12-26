const TOAST_MAX_AGE_MS = 6 * 60 * 60 * 1000

// "[특보] 제12-64호 : 2026.12.25.07:00 / 풍랑주의보 발표 (*)" → "풍랑주의보 발표"
export function shortTitle(title) {
  return title.split(" / ").pop().replace(/\s*\(\*\)\s*$/, "")
}

// 같은 현상(풍랑 등)의 해제·변경이 뒤에 나왔으면 끝난 경보로 본다
function isActiveAlert(warning, warnings) {
  const title = shortTitle(warning.title)
  if (title.includes("해제")) return false
  const kinds = [...title.matchAll(/([가-힣]+)경보/g)].map((m) => m[1])
  return kinds.some((kind) => !warnings.some((w) => {
    const later = shortTitle(w.title)
    return w.issuedAt > warning.issuedAt && later.includes(kind) && /해제|변경/.test(later)
  }))
}

// 팝업으로 띄울 1건: 아직 안 띄운 6시간 이내 특보 중 유효한 경보 우선, 없으면 최신 (warnings는 최신순)
export function pickToast(warnings, lastToastedAt, now = Date.now()) {
  const recent = warnings.filter(
    (w) => w.issuedAt > lastToastedAt && now - new Date(w.issuedAt).getTime() < TOAST_MAX_AGE_MS
  )
  return recent.find((w) => isActiveAlert(w, warnings)) ?? recent[0] ?? null
}
