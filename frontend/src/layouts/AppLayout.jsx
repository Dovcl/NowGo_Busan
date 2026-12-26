import { Outlet } from "react-router-dom"
import TopNavBar from "../components/TopNavBar"
import BottomNavBar from "../components/BottomNavBar"

// 데스크톱은 왼쪽 메뉴 + 본문, 모바일은 위 로고 줄 + 본문 + 아래 탭
export default function AppLayout() {
  return (
    <div className="bg-surface text-on-surface font-sans h-screen supports-[height:100dvh]:h-dvh flex flex-col lg:flex-row overflow-hidden">
      <TopNavBar />
      <main className="flex-1 min-h-0 min-w-0 flex flex-col">
        <Outlet />
      </main>
      <BottomNavBar />
    </div>
  )
}
