import { createContext, useCallback, useContext, useEffect, useState } from "react"
import { fetchWeatherWarnings } from "../services/environmentService"
import { pickToast } from "../lib/weatherWarning"
import AlertToast from "../components/AlertToast"

const WeatherWarningContext = createContext(null)

const LAST_SEEN_KEY = "nowgo_weather_warning_last_seen"
const LAST_TOASTED_KEY = "nowgo_weather_warning_last_toasted"
const NOTIF_ENABLED_KEY = "nowgo_weather_warning_notif_enabled"
// ETL이 15분 주기로 돌아서 그보다 훨씬 촘촘히 물어봐야 의미가 없다 — 1분이면
// "실시간"으로 체감되면서도 무의미한 요청 폭주는 아니다.
const POLL_INTERVAL_MS = 60_000
const TOAST_DURATION_MS = 8_000

export function WeatherWarningProvider({ children }) {
  const [warnings, setWarnings] = useState([])
  const [lastSeenAt, setLastSeenAt] = useState(() => localStorage.getItem(LAST_SEEN_KEY) ?? "")
  const [toast, setToast] = useState(null) // { title, issuedAt, moreCount }
  const [feedOpen, setFeedOpen] = useState(false)
  // 벨 드롭다운(피드)은 끄고 켜는 것과 무관하게 항상 동작 — 이건 "팝업으로 방해받을지"만
  // 끄는 스위치다(Slack 채널 음소거와 같은 개념). 기본값 true, 로그인 여부와 무관하게
  // 이 브라우저에서 유지.
  const [notificationsEnabled, setNotificationsEnabledState] = useState(
    () => localStorage.getItem(NOTIF_ENABLED_KEY) !== "false"
  )

  const setNotificationsEnabled = useCallback((enabled) => {
    setNotificationsEnabledState(enabled)
    localStorage.setItem(NOTIF_ENABLED_KEY, String(enabled))
  }, [])

  const poll = useCallback(async () => {
    let fresh
    try {
      fresh = await fetchWeatherWarnings()
    } catch {
      return // 조용히 다음 폴링 때 재시도 — 알림 기능이 앱 전체를 막으면 안 됨
    }
    setWarnings(fresh)

    // 첫 방문(lastSeenAt 없음)이면 기존 20건을 전부 "새 알림"으로 토스트하지 않고
    // 조용히 최신 시각으로 기준선만 맞춘다 — 그 이후 새로 올라오는 것만 토스트한다.
    if (!lastSeenAt) {
      if (fresh.length > 0) {
        setLastSeenAt(fresh[0].issuedAt)
        localStorage.setItem(LAST_SEEN_KEY, fresh[0].issuedAt)
      }
      return
    }

    // 팝업은 최신 1건만, 한 번 지나간 특보는 새로고침해도 다시 띄우지 않는다.
    // 나머지는 종 아이콘의 안 읽음 숫자와 목록으로만 알린다.
    const lastToastedAt = localStorage.getItem(LAST_TOASTED_KEY) ?? lastSeenAt
    if (!fresh.length || fresh[0].issuedAt <= lastToastedAt) return
    localStorage.setItem(LAST_TOASTED_KEY, fresh[0].issuedAt)
    const picked = pickToast(fresh, lastToastedAt)
    if (!picked || !notificationsEnabled) return
    const unread = fresh.filter((w) => w.issuedAt > lastSeenAt).length
    setToast({ ...picked, moreCount: Math.max(0, unread - 1) })
  }, [lastSeenAt, notificationsEnabled])

  useEffect(() => {
    if (!toast) return
    const handle = setTimeout(() => setToast(null), TOAST_DURATION_MS)
    return () => clearTimeout(handle)
  }, [toast])

  useEffect(() => {
    poll()
    const handle = setInterval(() => {
      if (document.visibilityState === "visible") poll()
    }, POLL_INTERVAL_MS)
    return () => clearInterval(handle)
  }, [poll])

  const unreadCount = warnings.filter((w) => w.issuedAt > lastSeenAt).length

  const markAllRead = useCallback(() => {
    if (warnings.length === 0) return
    const newest = warnings[0].issuedAt
    setLastSeenAt(newest)
    localStorage.setItem(LAST_SEEN_KEY, newest)
  }, [warnings])

  // 목록을 열면 모두 읽은 것으로 보고 떠 있던 팝업도 닫는다
  const openFeed = useCallback(() => {
    setFeedOpen(true)
    setToast(null)
    markAllRead()
  }, [markAllRead])
  const closeFeed = useCallback(() => setFeedOpen(false), [])

  const value = { warnings, unreadCount, feedOpen, openFeed, closeFeed, notificationsEnabled, setNotificationsEnabled }

  return (
    <WeatherWarningContext.Provider value={value}>
      {children}
      <AlertToast toast={toast} onOpen={openFeed} onDismiss={() => setToast(null)} />
    </WeatherWarningContext.Provider>
  )
}

export function useWeatherWarnings() {
  const ctx = useContext(WeatherWarningContext)
  if (!ctx) throw new Error("useWeatherWarnings는 WeatherWarningProvider 안에서만 쓸 수 있습니다")
  return ctx
}
