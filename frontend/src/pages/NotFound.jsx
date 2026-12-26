import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"
import igidae from "../assets/igidae.webp"

export default function NotFound() {
  const { t } = useTranslation("common")

  return (
    <div className="h-full overflow-y-auto flex flex-col items-center text-center pb-16">
      <img className="w-full h-[320px] lg:h-[480px] object-cover shrink-0" src={igidae} alt="" />
      <h1 className="page-title mt-10 px-5">{t("notFound.title")}</h1>
      <p className="mt-3 mb-6 px-5">{t("notFound.description")}</p>
      <Link to="/" className="btn btn-primary shrink-0">
        {t("notFound.backHome")}
      </Link>
    </div>
  )
}
