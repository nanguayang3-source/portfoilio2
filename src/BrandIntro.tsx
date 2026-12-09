import { useEffect, useRef, useState } from 'react'
import { assetPath } from './asset-path'

const sessionKey = 'gray-sector:brand-intro'

export function BrandIntro() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [visible, setVisible] = useState(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    try { return sessionStorage.getItem(sessionKey) !== 'seen' } catch { return true }
  })

  useEffect(() => {
    if (!visible) return
    const element = dialog.current
    element?.showModal()
    const timeout = window.setTimeout(finish, 2050)
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    function matchPreference() {
      if (preference.matches) finish()
    }
    preference.addEventListener('change', matchPreference)
    return () => {
      window.clearTimeout(timeout)
      preference.removeEventListener('change', matchPreference)
      element?.close()
    }
  }, [visible])

  function finish() {
    try { sessionStorage.setItem(sessionKey, 'seen') } catch { /* Session storage can be blocked by the browser. */ }
    setVisible(false)
  }

  if (!visible) return null
  return (
    <dialog className="brand-intro" ref={dialog} aria-label="灰域俱乐部入场动画" onCancel={(event) => {
      event.preventDefault()
      finish()
    }}>
      <div className="brand-intro-grid" aria-hidden="true" />
      <div className="brand-intro-scan" aria-hidden="true" />
      <div className="brand-intro-lockup">
        <div className="brand-intro-emblem"><img src={assetPath('/mark.svg')} width="108" height="108" alt="" /></div>
        <p>灰域俱乐部</p>
        <span>GRAY SECTOR CLUB</span>
      </div>
      <button type="button" className="brand-intro-skip" onClick={finish}>跳过入场 <kbd>Esc</kbd></button>
    </dialog>
  )
}
