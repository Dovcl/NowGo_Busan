import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"
import Photo from "../components/Photo"
import Toggle from "../components/Toggle"
import { useAuth } from "../context/AuthContext"
import { useLanguage } from "../context/LanguageContext"
import { useWeatherWarnings } from "../context/WeatherWarningContext"
import { fetchMyLists, fetchListItems } from "../services/listsService"
import { fetchPlaceById } from "../services/placesService"

export default function Profile() {
  const { t } = useTranslation("profile")
  const { t: tCommon } = useTranslation("common")
  const { user, isLoggedIn, openLoginModal, logout } = useAuth()
  const { language, setLanguage, supportedLanguages } = useLanguage()
  const { notificationsEnabled, setNotificationsEnabled } = useWeatherWarnings()

  // 리스트별로 담긴 장소를 보여준다 ("즐겨찾기" 기본 리스트뿐 아니라 유저가
  // 직접 만든 리스트도 전부 — SaveToListModal에서 만든 리스트가 여기 안 보이면 안 됨).
  const [savedLists, setSavedLists] = useState([])

  useEffect(() => {
    if (!isLoggedIn) return setSavedLists([])
    fetchMyLists().then(async (lists) => {
      const withPlaces = await Promise.all(
        lists
          .filter((l) => l.itemCount > 0)
          .map(async (l) => {
            const contentids = await fetchListItems(l.id)
            const places = (await Promise.all(contentids.map(fetchPlaceById))).filter(Boolean)
            return { ...l, places }
          })
      )
      setSavedLists(withPlaces)
    })
  }, [isLoggedIn, language])

  return (
    <div className="h-full overflow-y-auto">
      <div className="page xl:pr-[200px]">
        <h1 className="page-title mb-7">
          {t("title")}
        </h1>

        <section className="flex flex-wrap items-center gap-5 px-5 py-5 lg:px-8 lg:py-7 mb-9 bg-surface-container-low">
          {isLoggedIn && (
            <span className="w-12 h-12 lg:w-[60px] lg:h-[60px] rounded-full bg-primary text-on-primary text-[22px] font-bold flex items-center justify-center shrink-0">
              {user.nickname?.slice(0, 1)}
            </span>
          )}
          <div className="flex-1 min-w-[180px]">
            <h2 className="font-heading text-[26px] leading-[38px]">{isLoggedIn ? user.nickname : t("startTitle")}</h2>
            <p>{isLoggedIn ? t("greeting", { nickname: user.nickname }) : t("startSubtitle")}</p>
          </div>
          {isLoggedIn ? (
            <button type="button" onClick={logout} className="btn">
              {t("logout")}
            </button>
          ) : (
            <button type="button" onClick={openLoginModal} className="btn btn-primary">
              {t("login")}
            </button>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-9 mb-12">
          <Setting title={t("languageTitle")}>
            {supportedLanguages.map((lang) => (
              <button key={lang} type="button" onClick={() => setLanguage(lang)} className={`${ROW} hover:text-primary`}>
                <span className={lang === language ? "font-bold text-primary" : ""}>{tCommon(`language.${lang}`)}</span>
                {lang === language && <span className="material-symbols-outlined text-primary text-[20px]">check</span>}
              </button>
            ))}
          </Setting>

          <Setting title={t("notificationsTitle")}>
            <div className={ROW}>
              <span>
                {t("notifWeatherWarning")}
                <span className="block text-sm text-on-surface-variant">{t("notifWeatherWarningDesc")}</span>
              </span>
              <Toggle checked={notificationsEnabled} onChange={setNotificationsEnabled} />
            </div>
          </Setting>

          <Setting title={t("generalTitle")}>
            {user?.role === "admin" && (
              <>
                <SettingLink to="/admin/users">{t("adminUsers")}</SettingLink>
                <SettingLink to="/admin/data">{t("adminData")}</SettingLink>
              </>
            )}
            {user?.role === "admin" ? (
              <SettingLink to="/admin/data-sources">
                {t("dataSource")}
                <span className="block text-sm text-on-surface-variant">{t("dataSourceValue")}</span>
              </SettingLink>
            ) : (
              <div className={ROW}>
                <span>
                  {t("dataSource")}
                  <span className="block text-sm text-on-surface-variant">{t("dataSourceValue")}</span>
                </span>
              </div>
            )}
            <div className={ROW}>
              <span>{t("appVersion")}</span>
              <span className="text-sm text-on-surface-variant">{t("appVersionValue")}</span>
            </div>
          </Setting>
        </div>

        {/* Saved places, grouped by list */}
        <section className="flex flex-col gap-7">
          <div className="flex justify-between items-center gap-4">
            <h2 className="section-title">{t("favoritesTitle")}</h2>
            {isLoggedIn && savedLists.length > 0 && (
              <Link to="/saved" className="link shrink-0">
                {t("viewAllSaved")}
              </Link>
            )}
          </div>

          {!isLoggedIn && (
            <p className="text-on-surface-variant">{t("loginPrompt")}</p>
          )}
          {isLoggedIn && savedLists.length === 0 && (
            <p className="text-on-surface-variant">
              {t("emptyFavorites")}
            </p>
          )}

          {savedLists.map((list) => (
            <SavedListSection key={list.id} list={list} />
          ))}
        </section>
      </div>
    </div>
  )
}

const SAVED_PREVIEW_COUNT = 3

function SavedListSection({ list }) {
  const { t } = useTranslation("profile")
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? list.places : list.places.slice(0, SAVED_PREVIEW_COUNT)
  const hiddenCount = list.places.length - SAVED_PREVIEW_COUNT

  return (
    <div>
      <h3 className="mb-3 font-bold">
        {list.name}
        <span className="ml-2 text-sm font-normal text-on-surface-variant">{t("placesCount", { count: list.places.length })}</span>
      </h3>
      <div className="grid grid-cols-3 gap-x-2 gap-y-5">
        {visible.map((place) => (
          <SavedPlaceCard key={place.id} place={place} />
        ))}
      </div>
      {hiddenCount > 0 && (
        <button type="button" onClick={() => setExpanded((v) => !v)} className="link mt-3.5">
          {expanded ? t("collapse") : t("showMore", { count: hiddenCount })}
        </button>
      )}
    </div>
  )
}

function SavedPlaceCard({ place }) {
  return (
    <Link to={`/place/${place.id}`} className="group min-w-0">
      <Photo src={place.image} alt={place.name} className="w-full h-[84px] lg:h-[200px]" />
      <h4 className="mt-2.5 text-sm lg:text-base font-bold leading-snug group-hover:text-primary transition-colors">{place.name}</h4>
      <p className="text-sm text-on-surface-variant">{place.category}</p>
    </Link>
  )
}

const ROW = "w-full flex justify-between items-center gap-4 py-3 border-b border-line text-left transition-colors"

function Setting({ title, children }) {
  return (
    <section className="mb-9 lg:mb-0">
      <h2 className="section-title mb-2">{title}</h2>
      {children}
    </section>
  )
}

function SettingLink({ to, children }) {
  return (
    <Link to={to} className={`${ROW} hover:text-primary`}>
      <span>{children}</span>
      <span className="material-symbols-outlined text-[20px]">chevron_right</span>
    </Link>
  )
}
