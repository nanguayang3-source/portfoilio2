import { packageTotal } from './catalog'
import type { Category, Difficulty, Mode, PriceBasis, Region, Unit } from './catalog'
import { coinsFromFen, readExtraFen, readRechargeFen } from './commerce'

export interface Profile {
  id: string
  displayName: string
  gameId: string
  region: Region
  bio: string
  avatar: string
}

export interface Order {
  id: string
  createdAt: string
  status: '待接单' | '待安排'
  serviceName: string
  mode: Mode
  playerName: string
  cover: string
  planLabel: string
  unit: Unit
  amount: number
  unitPrice: number
  priceBasis?: PriceBasis
  extra?: number
  demandPath?: string[]
  voice?: '无需试音' | '希望试音'
  quantity: number
  total: number
  coins: number
  playerCount: number
  clubName: string
  clubId?: string
  category: Category | ''
  map: string
  difficulty?: Difficulty | ''
  gameplay?: string
  goal?: string
  gameId: string
  region: Region
  note: string
}

export interface WalletEntry {
  id: string
  createdAt: string
  kind: 'recharge' | 'payment'
  fen: number
  coins: number
  orderId?: string
  label: string
}

interface CommerceState {
  orders: Order[]
  ledger: WalletEntry[]
}

export type PlaceOrderResult = { status: 'paid'; order: Order } | { status: 'insufficient'; balance: number }

const namespace = 'gray-sector.'
const profileKey = namespace + 'v1.profile'
const favoritesKey = namespace + 'v1.favorites'
const legacyOrderPrefix = namespace + 'v1.order.'
const commerceKey = namespace + 'v2.commerce'
const defaultProfile: Profile = {
  id: 'GY-021408', displayName: '灰域访客', gameId: '', region: '国服',
  bio: '', avatar: '/media/roster-01.webp',
}
const legacyCoverNames = new Set(['escort.webp', 'coaching.webp', 'squad.webp', 'warfare.webp'])

function read<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value === null ? fallback : JSON.parse(value) ?? fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

function normalizeLegacyOrders(): Order[] {
  type LegacyOrder = Omit<Order, 'unit' | 'amount' | 'coins' | 'playerCount' | 'clubName' | 'category' | 'map'> & { hoursPerPlan: number }
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(legacyOrderPrefix))
      .flatMap((key) => {
        const order = read<LegacyOrder | null>(key, null)
        if (!order?.id || !order.createdAt || !order.hoursPerPlan) return []
        const { hoursPerPlan, ...fields } = order
        const name = typeof order.cover === 'string' ? order.cover.split('/').at(-1) ?? '' : ''
        const cover = legacyCoverNames.has(name) ? name : 'escort.webp'
        return [{
          ...fields, cover: './media/' + cover,
          unit: 'hour' as const, amount: hoursPerPlan, coins: 0, playerCount: 1,
          clubName: '灰域俱乐部', category: '' as const, map: '',
        }]
      })
      .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
  } catch {
    return []
  }
}

function readCommerce(): CommerceState {
  const state = read<CommerceState | null>(commerceKey, null)
  const orders = Array.isArray(state?.orders) ? state.orders : []
  const savedIds = new Set(orders.map(({ id }) => id))
  return {
    orders: [...orders, ...normalizeLegacyOrders().filter(({ id }) => !savedIds.has(id))]
      .sort((first, second) => second.createdAt.localeCompare(first.createdAt)),
    ledger: Array.isArray(state?.ledger) ? state.ledger : [],
  }
}

export function walletFromLedger(ledger: WalletEntry[]) {
  let totalRecharged = 0
  let totalSpent = 0
  for (const entry of ledger) {
    if (entry.kind === 'recharge') totalRecharged += entry.coins
    else totalSpent += entry.coins
  }
  return { balance: totalRecharged - totalSpent, totalRecharged, totalSpent }
}

export function ledgerWithBalances(ledger: WalletEntry[]) {
  let { balance } = walletFromLedger(ledger)
  return ledger.map((entry) => {
    const delta = entry.kind === 'recharge' ? entry.coins : -entry.coins
    const after = balance
    balance -= delta
    return { ...entry, delta, balance: after }
  })
}

async function withWalletLock<T>(operation: () => T): Promise<T> {
  if (!navigator.locks) return operation()
  let entered = false
  try {
    return await navigator.locks.request(commerceKey, () => {
      entered = true
      return operation()
    })
  } catch (error) {
    if (!entered && error instanceof DOMException && error.name === 'SecurityError') return operation()
    throw error
  }
}

export const clubRepository = {
  getProfile(): Profile {
    const stored = read<Partial<Profile>>(profileKey, {})
    return { ...defaultProfile, ...stored, id: defaultProfile.id }
  },
  saveProfile: (profile: Profile) => write(profileKey, profile),
  getFavorites(): string[] {
    const stored = read<unknown>(favoritesKey, [])
    return Array.isArray(stored) ? stored.filter((item): item is string => typeof item === 'string') : []
  },
  saveFavorites: (favorites: string[]) => write(favoritesKey, favorites),
  readCommerce,
  recharge(amountFen: number, transactionId: string): Promise<WalletEntry> {
    return withWalletLock(() => {
      const state = readCommerce()
      const previous = state.ledger.find((entry) => entry.id === transactionId && entry.kind === 'recharge')
      if (previous) return previous
      if (readRechargeFen(String(amountFen / 100)) !== amountFen) throw new Error('输入有效的充值金额')
      const entry: WalletEntry = {
        id: transactionId, createdAt: new Date().toISOString(), kind: 'recharge',
        fen: amountFen, coins: coinsFromFen(amountFen), label: '灰域币充值',
      }
      write(commerceKey, { ...state, ledger: [entry, ...state.ledger] })
      return entry
    })
  },
  placeOrder(order: Order): Promise<PlaceOrderResult> {
    return withWalletLock(() => {
      const state = readCommerce()
      const existing = state.orders.find((item) => item.id === order.id)
      if (existing) return { status: 'paid', order: existing }
      const extra = order.extra ?? 0
      if (![order.unitPrice, order.quantity, order.playerCount, order.total].every((value) => Number.isSafeInteger(value) && value > 0) ||
          readExtraFen(String(extra / 100)) !== extra ||
          order.total !== packageTotal(order.unitPrice, order.priceBasis ?? 'per-companion', order.playerCount, order.quantity) + extra ||
          order.coins !== coinsFromFen(order.total)) throw new Error('订单金额无效')
      const { balance } = walletFromLedger(state.ledger)
      if (balance < order.coins) return { status: 'insufficient', balance }
      const entry: WalletEntry = {
        id: order.id + '-PAY', orderId: order.id, createdAt: order.createdAt, kind: 'payment',
        fen: order.total, coins: order.coins, label: order.serviceName,
      }
      write(commerceKey, { orders: [order, ...state.orders], ledger: [entry, ...state.ledger] })
      return { status: 'paid', order }
    })
  },
  ownsKey: (key: string | null) => key === null || key.startsWith(namespace),
}

export function displayDate(date: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Shanghai',
  }).format(new Date(date))
}

export function newDemoId(prefix = 'GY') {
  const entropy = crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().padStart(7, '0')
  return prefix + '-' + Date.now().toString(36).toUpperCase() + '-' + entropy
}
