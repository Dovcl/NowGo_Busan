import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { adminLogin } from "../services/authService"
import haeundae from "../assets/haeundae.webp"
import { useAuth } from "../context/AuthContext"

export default function AdminLogin() {
  const { t } = useTranslation("admin")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const { refreshUser } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      await adminLogin(email, password)
      await refreshUser()
      navigate("/")
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-surface text-on-surface font-sans">
      {/* Left: 시각적 배경 (모바일에서는 숨김) */}
      <section className="hidden lg:block w-[57%] relative">
        <img className="absolute inset-0 w-full h-full object-cover" src={haeundae} alt="" />
        <div className="relative p-16 text-white font-heading">
          <p className="text-2xl">NowGo Busan</p>
          <h2 className="mt-5 text-[60px] leading-[76px] tracking-[-0.03em]">
            {t("login.marketingLine1")}
            <br />
            {t("login.marketingLine2")}
          </h2>
        </div>
      </section>

      {/* Right: 로그인 폼 */}
      <section className="flex-1 flex items-center justify-center px-6 py-16">
        <form onSubmit={handleSubmit} className="w-full max-w-[420px] flex flex-col gap-6">
          <p className="lg:hidden font-heading text-2xl text-primary">NowGo Busan</p>

          <div>
            <h1 className="section-title mb-1">{t("login.portalTitle")}</h1>
            <p className="text-on-surface-variant">
              {t("login.portalSubtitle")}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold">
              {t("login.emailLabel")}
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-xl text-on-surface-variant">
                mail
              </span>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="field pl-11"
                placeholder="example@nowgo.com"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold">
              {t("login.passwordLabel")}
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-xl text-on-surface-variant">
                lock
              </span>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="field pl-11 pr-11"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined">{showPassword ? "visibility_off" : "visibility"}</span>
              </button>
            </div>
          </div>

          {error && <p className="text-sm text-error">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full"
          >
            {loading ? t("login.submitting") : t("login.submit")}
          </button>
        </form>
      </section>
    </div>
  )
}
