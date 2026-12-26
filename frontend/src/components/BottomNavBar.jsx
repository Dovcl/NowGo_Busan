import { NavLink } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useAuth } from "../context/AuthContext"

const NAV_ITEMS = [
  { to: "/", key: "home", icon: "home" },
  { to: "/map", key: "map", icon: "map" },
  { to: "/recommend", key: "events", icon: "celebration" },
  { to: "/bumbim", key: "bumbim", icon: "traffic" },
  { to: "/profile", key: "profile", icon: "person" },
]

export default function BottomNavBar() {
  const { t } = useTranslation("common")
  const { isLoggedIn, openLoginModal } = useAuth()

  return (
    <nav className="lg:hidden flex shrink-0 h-[68px] bg-surface border-t border-line z-30">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/"}
          onClick={(e) => {
            if (item.to === "/profile" && !isLoggedIn) {
              e.preventDefault()
              openLoginModal()
            }
          }}
          className={({ isActive }) =>
            `flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 text-xs text-center transition-colors ${
              isActive ? "text-primary font-bold" : "text-on-surface-variant"
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span className={`material-symbols-outlined ${isActive ? "filled-icon" : ""}`}>
                {item.icon}
              </span>
              <span>{t(`nav.${item.key}`)}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
