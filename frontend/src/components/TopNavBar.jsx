import { useState } from "react"
import { NavLink, useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useAuth } from "../context/AuthContext"
import { useLanguage } from "../context/LanguageContext"
import NotificationBell from "./NotificationBell"

const NAV_ITEMS = [
  { to: "/", key: "home" },
  { to: "/map", key: "map" },
  { to: "/recommend", key: "events" },
  { to: "/bumbim", key: "bumbim" },
  { to: "/profile", key: "profile" },
]

export default function TopNavBar() {
  const { t } = useTranslation("common")
  const { isLoggedIn, openLoginModal } = useAuth()
  const { language, setLanguage, supportedLanguages } = useLanguage()
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const navigate = useNavigate()

  const handleProfileClick = (e) => {
    if (!isLoggedIn) {
      e.preventDefault()
      openLoginModal()
    }
  }

  return (
    <header className="flex justify-between items-center shrink-0 h-[52px] px-5 z-40 bg-surface text-on-surface lg:w-52 lg:h-full lg:flex-col lg:items-start lg:justify-start lg:py-9 lg:pl-8 lg:pr-0 lg:border-r lg:border-line">
      <NavLink to="/" className="font-heading text-xl lg:text-[25px] leading-9 tracking-[-0.03em] text-primary whitespace-nowrap">
        NowGo Busan
      </NavLink>
      {/* 링크는 모바일에서 하단 탭바가 이미 담당해서 중복 안 되게 데스크톱에만 노출 */}
      <nav className="hidden lg:flex flex-col gap-5 mt-11">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            onClick={item.to === "/profile" ? handleProfileClick : undefined}
            className={({ isActive }) =>
              `text-[17px] leading-6 transition-colors hover:text-primary ${isActive ? "text-primary font-bold" : ""}`
            }
          >
            {t(`nav.${item.key}`)}
          </NavLink>
        ))}
      </nav>
      <div className="flex items-center -mr-2 lg:mr-0 lg:-ml-2 lg:mt-12">
        <div className="relative">
          <button className="btn-icon" type="button" onClick={() => setLangMenuOpen((open) => !open)}>
            <span className="material-symbols-outlined">language</span>
          </button>
          {langMenuOpen && (
            <div className="absolute right-0 lg:right-auto lg:left-0 mt-1 bg-surface border border-outline-variant py-1 min-w-[132px] z-50">
              {supportedLanguages.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    setLanguage(lang)
                    setLangMenuOpen(false)
                  }}
                  className={`w-full text-left px-4 py-2.5 text-[15px] hover:bg-surface-container-low transition-colors ${
                    lang === language ? "text-primary font-bold" : ""
                  }`}
                >
                  {t(`language.${lang}`)}
                </button>
              ))}
            </div>
          )}
        </div>
        <NotificationBell />
        <button type="button" onClick={() => (isLoggedIn ? navigate("/profile") : openLoginModal())} className="btn-icon">
          <span className={`material-symbols-outlined ${isLoggedIn ? "filled-icon text-primary" : ""}`}>account_circle</span>
        </button>
      </div>
    </header>
  )
}
