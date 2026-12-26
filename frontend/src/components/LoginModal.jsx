import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { goToKakaoLogin, goToGoogleLogin, adminLogin, signup } from "../services/authService"
import { useAuth } from "../context/AuthContext"

export default function LoginModal({ open, onClose }) {
  const { t } = useTranslation("auth")
  const [mode, setMode] = useState("login") // "login" | "signup"
  const [nickname, setNickname] = useState("")
  const [id, setId] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const { refreshUser } = useAuth()

  // 모달 다시 열 때 이전 입력값이 남지 않도록 초기화
  useEffect(() => {
    if (open) {
      setMode("login")
      setNickname("")
      setId("")
      setPassword("")
      setShowPassword(false)
      setError("")
    }
  }, [open])

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      if (mode === "signup") await signup(nickname, id, password)
      else await adminLogin(id, password)
      await refreshUser()
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const toggleMode = () => {
    setMode((m) => (m === "login" ? "signup" : "login"))
    setPassword("")
    setError("")
  }

  return (
    <div className="modal">
      <div className="bg-surface w-full max-w-[420px] max-h-[90vh] overflow-y-auto relative">
        <button
          type="button"
          onClick={onClose}
          className="btn-icon absolute top-4 right-4"
        >
          <span className="material-symbols-outlined">close</span>
        </button>

        <div className="p-8 flex flex-col gap-5">
          <div className="pr-10 flex flex-col gap-1.5">
            <h2 className="section-title">{t("loginRequiredTitle")}</h2>
            <p className="text-on-surface-variant">
              {t("loginRequiredSubtitle")}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            {mode === "signup" && (
              <div className="relative group">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary transition-colors text-xl">
                  person
                </span>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  required
                  placeholder={t("nicknamePlaceholder")}
                  className="field pl-11"
                />
              </div>
            )}
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary transition-colors text-xl">
                mail
              </span>
              <input
                type="text"
                value={id}
                onChange={(e) => setId(e.target.value)}
                required
                placeholder={t("idPlaceholder")}
                className="field pl-11"
              />
            </div>
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary transition-colors text-xl">
                lock
              </span>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder={t("passwordPlaceholder")}
                className="field pl-11 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-xl">{showPassword ? "visibility_off" : "visibility"}</span>
              </button>
            </div>

            {error && <p className="text-sm text-error">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full"
            >
              {loading ? t("processing") : mode === "signup" ? t("signupSubmit") : t("loginSubmit")}
            </button>

            <button
              type="button"
              onClick={toggleMode}
              className="link text-sm self-center"
            >
              {mode === "signup" ? t("haveAccount") : t("noAccount")}
            </button>
          </form>

          <div className="relative flex items-center">
            <div className="flex-grow h-px bg-line" />
            <span className="px-4 text-sm text-on-surface-variant">{t("easyStart")}</span>
            <div className="flex-grow h-px bg-line" />
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={goToKakaoLogin}
              className="btn w-full bg-[#fee500] border-[#fee500] hover:bg-[#fdd800]"
            >
              <span className="material-symbols-outlined filled-icon text-xl">chat_bubble</span>
              {t("kakaoLogin")}
            </button>
            <button
              type="button"
              onClick={goToGoogleLogin}
              className="btn w-full"
            >
              <GoogleIcon />
              {t("googleLogin")}
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-sm text-on-surface-variant hover:text-primary self-center"
          >
            {t("later")}
          </button>
        </div>
      </div>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  )
}
