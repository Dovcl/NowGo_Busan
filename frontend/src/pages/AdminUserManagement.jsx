// 회원 관리 — 관리자 전용. require_admin이 실제 보안 경계(routers/admin_users.py),
// 여기 role 체크는 UX일 뿐(AdminEventReview.jsx와 같은 패턴).
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useAuth } from "../context/AuthContext"
import {
  fetchAdminUsers,
  fetchAdminUserStats,
  createAdminUser,
  updateUsersRole,
  withdrawUsers,
  restoreUsers,
  adminUsersExportUrl,
} from "../services/adminService"

const PAGE_SIZE = 10

export default function AdminUserManagement() {
  const { t } = useTranslation("admin")
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [stats, setStats] = useState(null)
  const [items, setItems] = useState(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [selected, setSelected] = useState([])
  const [busy, setBusy] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)

  useEffect(() => {
    if (!authLoading && user?.role !== "admin") navigate("/", { replace: true })
  }, [authLoading, user, navigate])

  useEffect(() => {
    if (user?.role === "admin") fetchAdminUserStats().then(setStats)
  }, [user])

  const isAdmin = user?.role === "admin"

  useEffect(() => {
    if (!isAdmin) return
    fetchAdminUsers({ search, status, dateFrom, dateTo, page, pageSize: PAGE_SIZE }).then((res) => {
      setItems(res.items)
      setTotal(res.total)
      setSelected([])
    })
  }, [isAdmin, search, status, dateFrom, dateTo, page])

  if (authLoading || !isAdmin) return null

  function reload() {
    fetchAdminUsers({ search, status, dateFrom, dateTo, page, pageSize: PAGE_SIZE }).then((res) => {
      setItems(res.items)
      setTotal(res.total)
    })
    fetchAdminUserStats().then(setStats)
  }

  function toggleSelect(id) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]))
  }

  function toggleSelectAll() {
    setSelected((prev) => (prev.length === items.length ? [] : items.map((u) => u.id)))
  }

  async function runBulk(action) {
    if (selected.length === 0) return
    setBusy(true)
    try {
      if (action === "role-tourist") await updateUsersRole(selected, "tourist")
      if (action === "role-admin") await updateUsersRole(selected, "admin")
      if (action === "withdraw") await withdrawUsers(selected)
      if (action === "restore") await restoreUsers(selected)
      setSelected([])
      reload()
    } catch (err) {
      alert(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function toggleRole(u) {
    setBusy(true)
    try {
      await updateUsersRole([u.id], u.role === "admin" ? "tourist" : "admin")
      reload()
    } catch (err) {
      alert(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function toggleWithdraw(u) {
    setBusy(true)
    try {
      if (u.is_withdrawn) await restoreUsers([u.id])
      else await withdrawUsers([u.id])
      reload()
    } catch (err) {
      alert(err.message)
    } finally {
      setBusy(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="h-full overflow-y-auto">
      <div className="page">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div>
            <h1 className="page-title">
              {t("userManagement.title")}
            </h1>
            <p className="text-on-surface-variant mt-1.5">{t("userManagement.subtitle")}</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <a
              href={adminUsersExportUrl()}
              className="btn"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              {t("userManagement.exportCsv")}
            </a>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="btn btn-primary"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              {t("userManagement.addAccount")}
            </button>
          </div>
        </div>

        <div className="flex gap-16 my-7">
          <StatCard label={t("userManagement.totalUsers")} value={stats?.total_users} />
          <StatCard label={t("userManagement.newToday")} value={stats?.new_today} />
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <select
              value=""
              disabled={selected.length === 0 || busy}
              onChange={(e) => runBulk(e.target.value)}
              className="btn px-3"
            >
              <option value="" disabled>
                {t("userManagement.bulkAction", { count: selected.length })}
              </option>
              <option value="role-admin">{t("userManagement.roleToAdmin")}</option>
              <option value="role-tourist">{t("userManagement.roleToTourist")}</option>
              <option value="withdraw">{t("userManagement.withdraw")}</option>
              <option value="restore">{t("userManagement.restore")}</option>
            </select>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(1)
              }}
              className="btn px-3"
            >
              <option value="">{t("userManagement.statusAll")}</option>
              <option value="active">{t("userManagement.statusActive")}</option>
              <option value="withdrawn">{t("userManagement.statusWithdrawn")}</option>
            </select>

            <div className="flex flex-wrap items-center gap-1.5 text-[15px]">
              {t("userManagement.joinDate")}
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value)
                  setPage(1)
                }}
                className="h-[46px] px-2 border border-outline-variant bg-surface text-sm"
              />
              ~
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value)
                  setPage(1)
                }}
                className="h-[46px] px-2 border border-outline-variant bg-surface text-sm"
              />
            </div>

            <div className="relative flex-1 min-w-[200px]">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                search
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder={t("userManagement.searchPlaceholder")}
                className="field pl-10"
              />
            </div>
          </div>

          <div className="overflow-x-auto border-t-2 border-on-surface">
            <table className="w-full text-left whitespace-nowrap">
              <thead>
                <tr className="border-b border-line">
                  <th className="py-2 pr-2 w-8">
                    <input
                      type="checkbox"
                      checked={items?.length > 0 && selected.length === items.length}
                      onChange={toggleSelectAll}
                      className="w-5 h-5 accent-primary align-middle"
                    />
                  </th>
                  <Th>{t("userManagement.columnUser")}</Th>
                  <Th>{t("userManagement.columnSource")}</Th>
                  <Th>{t("userManagement.columnJoinDate")}</Th>
                  <Th>{t("userManagement.columnStatus")}</Th>
                  <Th className="text-right">{t("userManagement.columnAction")}</Th>
                </tr>
              </thead>
              <tbody>
                {items === null ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-on-surface-variant">
                      {t("userManagement.loading")}
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-on-surface-variant">
                      {t("userManagement.noUsers")}
                    </td>
                  </tr>
                ) : (
                  items.map((u) => (
                    <UserRow
                      key={u.id}
                      u={u}
                      checked={selected.includes(u.id)}
                      onToggle={() => toggleSelect(u.id)}
                      onToggleRole={() => toggleRole(u)}
                      onToggleWithdraw={() => toggleWithdraw(u)}
                      busy={busy}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-sm text-on-surface-variant">
              {t("userManagement.totalCount", {
                total,
                from: items ? (page - 1) * PAGE_SIZE + 1 : 0,
                to: items ? (page - 1) * PAGE_SIZE + items.length : 0,
              })}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="btn-icon disabled:opacity-30"
              >
                <span className="material-symbols-outlined text-[22px]">chevron_left</span>
              </button>
              <span className="font-bold px-2">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="btn-icon disabled:opacity-30"
              >
                <span className="material-symbols-outlined text-[22px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {showAddModal && (
        <AddUserModal
          onClose={() => setShowAddModal(false)}
          onCreated={() => {
            setShowAddModal(false)
            reload()
          }}
        />
      )}
    </div>
  )
}

function Th({ children, className = "" }) {
  return <th className={`py-2.5 px-2 text-sm font-bold whitespace-nowrap ${className}`}>{children}</th>
}

function StatCard({ label, value }) {
  return (
    <div>
      <span className="text-on-surface-variant">{label}</span>
      <p className="font-heading text-[40px] leading-[52px]">{value ?? "-"}</p>
    </div>
  )
}

function UserRow({ u, checked, onToggle, onToggleRole, onToggleWithdraw, busy }) {
  const { t, i18n } = useTranslation("admin")
  return (
    <tr className={`border-b border-line ${u.is_withdrawn ? "opacity-50" : ""}`}>
      <td className="py-3 pr-2">
        <input type="checkbox" checked={checked} onChange={onToggle} className="w-5 h-5 accent-primary align-middle" />
      </td>
      <td className="py-3 px-2">
        <div className="flex items-center gap-2">
          <div className="flex flex-col min-w-0">
            <span className="font-bold">{u.nickname}</span>
            {u.email && <span className="text-sm text-on-surface-variant">{u.email}</span>}
          </div>
        </div>
      </td>
      <td className="py-3 px-2">
        {t(`userManagement.sourceLabel.${u.signup_source}`, { defaultValue: u.signup_source })}
        {u.role === "admin" && <span className="ml-1.5 text-sm font-bold text-primary">{t("userManagement.adminBadge")}</span>}
      </td>
      <td className="py-3 px-2 text-sm text-on-surface-variant">
        {new Date(u.created_at).toLocaleDateString({ ko: "ko-KR", en: "en-US", zh: "zh-CN" }[i18n.language] ?? "ko-KR")}
      </td>
      <td className="py-3 px-2">
        <span className="flex items-center gap-1.5 text-sm font-bold whitespace-nowrap">
          <span className={`w-3 h-3 rounded-full ${u.is_withdrawn ? "bg-outline-variant" : "bg-semantic-safe"}`} />
          {u.is_withdrawn ? t("userManagement.withdrawn") : t("userManagement.active")}
        </span>
      </td>
      <td className="py-3 px-2 text-right whitespace-nowrap">
        <button
          type="button"
          disabled={busy}
          onClick={onToggleRole}
          className="btn btn-sm mr-2"
        >
          {u.role === "admin" ? t("userManagement.roleToTourist") : t("userManagement.roleToAdmin")}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onToggleWithdraw}
          className={`btn btn-sm ${u.is_withdrawn ? "" : "text-error"}`}
        >
          {u.is_withdrawn ? t("userManagement.restoreAction") : t("userManagement.withdraw")}
        </button>
      </td>
    </tr>
  )
}

function AddUserModal({ onClose, onCreated }) {
  const { t } = useTranslation("admin")
  const [nickname, setNickname] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isAdminAccount, setIsAdminAccount] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      await createAdminUser({ nickname, email, password, role: isAdminAccount ? "admin" : "tourist" })
      onCreated()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal">
      <div className="bg-surface w-full max-w-[420px] p-8 relative flex flex-col gap-5">
        <button type="button" onClick={onClose} className="btn-icon absolute top-4 right-4">
          <span className="material-symbols-outlined">close</span>
        </button>

        <div>
          <h2 className="section-title pr-10">{t("userManagement.addModalTitle")}</h2>
          <p className="text-[15px] text-on-surface-variant mt-1.5">
            {t("userManagement.addModalSubtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            required
            placeholder={t("userManagement.nicknamePlaceholder")}
            className="field"
          />
          <input
            type="text"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder={t("userManagement.idPlaceholder")}
            className="field"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder={t("userManagement.passwordPlaceholder")}
            className="field"
          />

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isAdminAccount}
              onChange={(e) => setIsAdminAccount(e.target.checked)}
              className="w-5 h-5 accent-primary align-middle"
            />
            <span>{t("userManagement.grantAdmin")}</span>
          </label>

          {error && <p className="text-sm text-error">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full"
          >
            {loading ? t("userManagement.creating") : t("userManagement.createAccount")}
          </button>
        </form>
      </div>
    </div>
  )
}
