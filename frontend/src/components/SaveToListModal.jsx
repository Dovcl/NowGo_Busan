// 구글 지도의 "목록에 저장" 팝업 재현. 체크박스로 여러 리스트에 동시에 담을 수 있고,
// "새 목록"으로 그 자리에서 리스트를 만들어 바로 담을 수 있다.
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { addToList, createList, fetchMyLists, removeFromList } from "../services/listsService"

export default function SaveToListModal({ contentid, onClose }) {
  const { t } = useTranslation("saved")
  const [lists, setLists] = useState(null)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState("")

  useEffect(() => {
    fetchMyLists(contentid).then(setLists)
  }, [contentid])

  const toggle = async (list) => {
    setLists((prev) => prev.map((l) => (l.id === list.id ? { ...l, contains: !l.contains, itemCount: l.itemCount + (l.contains ? -1 : 1) } : l)))
    if (list.contains) {
      await removeFromList(list.id, contentid)
    } else {
      await addToList(list.id, contentid)
    }
  }

  const submitNewList = async () => {
    if (!newName.trim()) return
    const list = await createList(newName.trim())
    await addToList(list.id, contentid)
    setLists((prev) => [...prev, { ...list, contains: true, itemCount: 1 }])
    setNewName("")
    setCreating(false)
  }

  // "완료"는 원래 그냥 닫기만 했는데, 입력창에 이름을 쳐두고 (작은 "추가" 링크 대신)
  // 익숙한 큰 버튼인 "완료"를 누르면 그 입력이 그냥 버려지는 게 실제 버그였다 —
  // 닫기 전에 미완료 입력이 있으면 먼저 반영한다.
  const handleDone = async () => {
    if (creating && newName.trim()) await submitNewList()
    onClose()
  }

  return (
    <div className="modal" onClick={handleDone}>
      <div
        className="bg-surface w-full max-w-[420px] max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pl-8 pr-5 pt-7 pb-2">
          <h2 className="section-title">{t("saveToListTitle")}</h2>
          <button type="button" onClick={handleDone} className="btn-icon">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-8">
          {lists === null && (
            <div className="py-8 flex justify-center">
              <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
            </div>
          )}

          {lists?.map((list) => (
            <label
              key={list.id}
              className="flex items-center gap-3 py-3 border-b border-line cursor-pointer hover:text-primary transition-colors"
            >
              <div className="flex-1">
                <p className="font-bold">{list.name}</p>
                <p className="text-sm text-on-surface-variant">{t("placeCountInList", { count: list.itemCount })}</p>
              </div>
              <input
                type="checkbox"
                checked={list.contains}
                onChange={() => toggle(list)}
                className="w-5 h-5 accent-primary"
              />
            </label>
          ))}

          {creating ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                submitNewList()
              }}
              className="flex items-center gap-2 py-3"
            >
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onBlur={() => !newName.trim() && setCreating(false)}
                placeholder={t("listNamePlaceholder")}
                className="field flex-1 min-w-0"
              />
              <button type="submit" className="btn btn-primary">
                {t("add")}
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="link py-3.5"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              {t("newList")}
            </button>
          )}
        </div>

        <div className="px-8 pt-4 pb-7">
          <button type="button" onClick={handleDone} className="btn btn-primary w-full">
            {t("done")}
          </button>
        </div>
      </div>
    </div>
  )
}
