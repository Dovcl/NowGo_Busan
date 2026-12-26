// "보관함" — 내가 만든 리스트(구글 지도 "저장된 장소"의 컬렉션 그리드)를 모아 보여준다.
// 카드를 누르면 SavedListDetail로 들어가 순서를 바꿀 수 있다.
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import Photo from "../components/Photo"
import { useAuth } from "../context/AuthContext"
import { createList, fetchListItems, fetchMyLists } from "../services/listsService"
import { fetchPlaceById } from "../services/placesService"

export default function SavedLists() {
  const { t } = useTranslation("saved")
  const { isLoggedIn, openLoginModal } = useAuth()
  const [lists, setLists] = useState(null)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState("")
  const navigate = useNavigate()

  const load = () => {
    if (!isLoggedIn) return setLists([])
    fetchMyLists().then(async (rawLists) => {
      const withCover = await Promise.all(
        rawLists.map(async (list) => {
          if (list.itemCount === 0) return { ...list, cover: null }
          const [firstId] = await fetchListItems(list.id)
          const place = firstId != null ? await fetchPlaceById(firstId) : null
          return { ...list, cover: place?.image ?? null }
        })
      )
      setLists(withCover)
    })
  }

  useEffect(load, [isLoggedIn])

  const submitCreate = async (e) => {
    e.preventDefault()
    if (!newName.trim()) return
    await createList(newName.trim())
    setNewName("")
    setCreating(false)
    load()
  }

  if (!isLoggedIn) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 text-center px-4">
        <p>{t("loginPrompt")}</p>
        <button type="button" onClick={openLoginModal} className="btn btn-primary">
          {t("login")}
        </button>
      </div>
    )
  }

  const totalPlaces = lists?.reduce((sum, l) => sum + l.itemCount, 0) ?? 0

  return (
    <div className="h-full overflow-y-auto">
      <div className="page xl:pr-[200px]">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 mb-7">
          <div>
            <h1 className="page-title">{t("title")}</h1>
            <p className="text-on-surface-variant mt-1.5">{t("subtitle")}</p>
          </div>
          <p className="flex gap-5 text-on-surface-variant whitespace-nowrap">
            <span>{t("savedPlacesLabel")} <b className="ml-1 text-[22px] text-on-surface">{totalPlaces}</b></span>
            <span>{t("listsLabel")} <b className="ml-1 text-[22px] text-on-surface">{lists?.length ?? 0}</b></span>
          </p>
        </div>

        {lists === null ? (
          <div className="flex justify-center py-8">
            <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-8">
            {lists.map((list) => (
              <button key={list.id} type="button" onClick={() => navigate(`/saved/${list.id}`)} className="group text-left min-w-0">
                <Photo src={list.cover} alt={list.name} className="w-full h-[170px] lg:h-[300px]" />
                <span className="block mt-3 font-heading text-[23px] leading-8 group-hover:text-primary transition-colors">{list.name}</span>
                <span className="text-on-surface-variant">{t("itemCount", { count: list.itemCount })}</span>
              </button>
            ))}

            {creating ? (
              <form onSubmit={submitCreate} className="flex flex-col gap-2.5 justify-center p-6 h-[170px] lg:h-[300px] border-[1.5px] border-dashed border-primary">
                <input
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onBlur={() => !newName.trim() && setCreating(false)}
                  placeholder={t("listNamePlaceholder")}
                  className="field"
                />
                <button type="submit" className="btn btn-primary">
                  {t("add")}
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="flex flex-col items-center justify-center gap-1.5 h-24 lg:h-[300px] border-[1.5px] border-dashed border-primary text-primary font-bold hover:bg-surface-container-low transition-colors"
              >
                <span className="material-symbols-outlined">add</span>
                {t("createNewList")}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
