import { formatDuration, money, packageTotal, priceBasisUnit } from './catalog'
import type { FormationRate, Plan, Service } from './catalog'
import type { Order } from './repository'

export const COIN_NAME = '灰域币'
export const COINS_PER_YUAN = 10
export const RECHARGE_PRESETS = [10, 30, 50, 100, 200] as const
export const RECHARGE_MIN_YUAN = 1
export const RECHARGE_MAX_YUAN = 1000
export const MAX_ORDER_QUANTITY = 5
export const MAX_EXTRA_YUAN = 100
export const ARRANGEMENT_NOTICE = '当前仅记录阵容和陪玩偏好，暂不安排组队。'

const coinNumber = new Intl.NumberFormat('zh-CN')

export function coinsFromFen(fen: number) {
  return Math.ceil(fen * COINS_PER_YUAN / 100)
}

export function formatCoins(coins: number) {
  return coinNumber.format(coins) + ' ' + COIN_NAME
}

export function readRechargeFen(input: string) {
  if (!/^\d+$/.test(input.trim())) return undefined
  const yuan = Number(input)
  return yuan >= RECHARGE_MIN_YUAN && yuan <= RECHARGE_MAX_YUAN ? yuan * 100 : undefined
}

export function quoteRate(rate: FormationRate, quantity: number, extra = 0) {
  const fen = packageTotal(rate.price, rate.basis, rate.size, quantity) + extra
  return { fen, coins: coinsFromFen(fen) }
}

export function maximumCopies(service: Service, plan: Plan) {
  const copies = Math.floor(service.maxUnits / plan.amount)
  return plan.unit === 'hour' ? copies : Math.min(MAX_ORDER_QUANTITY, copies)
}

export function readExtraFen(value: string) {
  if (!/^\d*$/.test(value.trim())) return undefined
  const yuan = Number(value)
  return yuan <= MAX_EXTRA_YUAN ? yuan * 100 : undefined
}

export function orderPriceRows(order: Order): Array<[string, string]> {
  const basis = order.priceBasis ?? 'per-companion'
  return [
    ['每份包含', order.unit === 'package' ? order.planLabel : formatDuration(order.unit, order.amount)],
    ['每份单价', money(order.unitPrice) + ' / ' + (basis === 'per-team' && order.unit === 'package' ? '整套' : priceBasisUnit(basis))],
    ['购买份数', order.quantity + (order.unit === 'package' ? ' 套' : ' 份')],
    ['陪玩人数', order.playerCount + ' 位' + (basis === 'per-team' ? ' · 整队计价' : '')],
    ...(order.unit !== 'package' && order.quantity > 1 ? [['服务总量', formatDuration(order.unit, order.amount * order.quantity)] as [string, string]] : []),
    ...(order.extra ? [['一次性加价', money(order.extra)] as [string, string]] : []),
  ]
}

export function isDraftId(value: string | null): value is string {
  return value !== null && /^GY-[A-Z0-9]{1,14}-[A-Z0-9]{7}$/.test(value)
}

export function draftStorageKey(id: string) {
  return 'gray-sector.v2.draft.' + id
}

export function checkoutDraftUrl(id: string) {
  return '/checkout?' + new URLSearchParams({ draft: id }).toString()
}

export function rechargeUrl(draftId: string) {
  return '/account?' + new URLSearchParams({ tab: 'recharge', draft: draftId }).toString()
}
