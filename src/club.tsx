import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, CircleAlert } from 'lucide-react'
import { clubRepository, walletFromLedger } from './repository'
import type { Order, PlaceOrderResult, Profile, WalletEntry } from './repository'

interface ClubState {
  profile: Profile
  orders: Order[]
  favorites: string[]
  ledger: WalletEntry[]
  wallet: ReturnType<typeof walletFromLedger>
  saveProfile: (profile: Profile) => void
  toggleFavorite: (id: string, name: string) => void
  recharge: (amountFen: number, transactionId: string) => Promise<WalletEntry>
  placeOrder: (order: Order) => Promise<PlaceOrderResult>
}

const ClubContext = createContext<ClubState | null>(null)

export function useClub() {
  const club = useContext(ClubContext)
  if (!club) throw new Error('ClubProvider is missing')
  return club
}

export function ClubProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState(clubRepository.getProfile)
  const [commerce, setCommerce] = useState(clubRepository.readCommerce)
  const [favorites, setFavorites] = useState(clubRepository.getFavorites)
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null)

  useEffect(() => {
    const synchronize = (event: StorageEvent) => {
      if (!clubRepository.ownsKey(event.key)) return
      setProfile(clubRepository.getProfile())
      setFavorites(clubRepository.getFavorites())
      setCommerce(clubRepository.readCommerce())
    }
    window.addEventListener('storage', synchronize)
    return () => window.removeEventListener('storage', synchronize)
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  function saveProfile(next: Profile) {
    clubRepository.saveProfile(next)
    setProfile(next)
    setNotice({ text: '个人资料已保存' })
  }

  function toggleFavorite(id: string, name: string) {
    const current = clubRepository.getFavorites()
    const exists = current.includes(id)
    const next = exists ? current.filter((favorite) => favorite !== id) : [...current, id]
    try {
      clubRepository.saveFavorites(next)
      setFavorites(next)
      setNotice({ text: exists ? '已取消收藏「' + name + '」' : '已收藏「' + name + '」' })
    } catch {
      setNotice({ text: '收藏未保存，请重试。', error: true })
    }
  }

  async function recharge(amountFen: number, transactionId: string) {
    const entry = await clubRepository.recharge(amountFen, transactionId)
    setCommerce(clubRepository.readCommerce())
    return entry
  }

  async function placeOrder(order: Order) {
    const result = await clubRepository.placeOrder(order)
    setCommerce(clubRepository.readCommerce())
    return result
  }

  return (
    <ClubContext.Provider value={{
      profile, favorites, ...commerce, wallet: walletFromLedger(commerce.ledger),
      saveProfile, toggleFavorite, recharge, placeOrder,
    }}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {notice && (
          <div className="toast">
            {notice.error ? <CircleAlert size={18} /> : <Check size={18} />}
            {notice.text}
          </div>
        )}
      </div>
    </ClubContext.Provider>
  )
}
