// 어떤 공공/외부 API를 쓰는지 정리한 정적 안내 페이지 — 관리자 전용.
// AdminDataInspector(실시간 DB 테이블 조회)와 달리 이 페이지는 백엔드 호출이 없는
// 순수 문서 페이지라, 보안 경계도 필요 없다(role 체크는 UX일 뿐).
import { useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useAuth } from "../context/AuthContext"

export default function AdminDataSources() {
  const { t } = useTranslation("admin")
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!authLoading && user?.role !== "admin") navigate("/", { replace: true })
  }, [authLoading, user, navigate])

  if (authLoading || user?.role !== "admin") return null

  const items = t("dataSources.items", { returnObjects: true })

  return (
    <div className="h-full overflow-y-auto">
      <div className="page xl:pr-[200px]">
        <div>
          <h1 className="page-title">
            {t("dataSources.title")}
          </h1>
          <p className="text-on-surface-variant mt-1.5 mb-7">{t("dataSources.subtitle")}</p>
        </div>

        <div className="border-t-2 border-on-surface">
          {items.map((item) => (
            <div key={item.name} className="flex flex-wrap justify-between gap-x-5 py-3.5 border-b border-line">
              <h3 className="font-bold">{item.name}</h3>
              <span className="text-sm text-on-surface-variant">{item.provider}</span>
              <p className="w-full text-[15px]">{item.usage}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
