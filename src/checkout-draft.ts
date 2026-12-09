import { clubs, getClub, getPlayer, mapsForPlan, regions } from './catalog'
import type { BookingScope, Difficulty, FormationSize, Region } from './catalog'
import { draftStorageKey, isDraftId, maximumCopies, quoteRate, readExtraFen } from './commerce'
import { clubDemandOffers, getProductOffers, offerPath, offerRoster, playerDemandOffers } from './demand-catalog'
import { newDemoId } from './repository'
import type { Order, Profile } from './repository'

export type Stage = 0 | 1 | 2
export type VoicePreference = NonNullable<Order['voice']>

export interface Draft {
  id: string
  stage: Stage
  scope: BookingScope
  clubId: string
  offerId: string
  serviceId: string
  planId: string
  playerId: string
  playerCount: FormationSize
  quantity: number
  map: string
  difficulty: Difficulty | ''
  goal: string
  gameId: string
  region: Region
  note: string
  voice: VoicePreference
  extra: number
  reviewKey?: string
  submittedAt?: string
}

export function bookingOptions(draft: Draft) {
  const lockedPlayer = draft.scope === 'player' ? getPlayer(draft.playerId) : undefined
  const club = getClub(lockedPlayer?.clubId ?? draft.clubId) ?? clubs[0]
  const offers = lockedPlayer ? playerDemandOffers(lockedPlayer) : clubDemandOffers(club.id)
  const offer = offers.find(({ id }) => id === draft.offerId) ??
    offers.find(({ service }) => service.id === draft.serviceId) ?? offers[0]
  const service = offer.service
  const chosenPlan = service.plans.find(({ id }) => id === draft.planId) ?? service.plans[0]
  const maps = mapsForPlan(service.maps, chosenPlan)
  const map = maps.find(({ name }) => name === draft.map) ??
    (maps.length === 1 || service.mode === '烽火地带' ? maps[0] : undefined)
  const difficulties = map?.difficulties ?? []
  const roster = offerRoster(offer, map?.name)
  const plan = lockedPlayer && map ? { ...chosenPlan, rates: chosenPlan.rates.filter(({ size }) => size <= roster.length) } : chosenPlan
  const rate = plan.rates.find(({ size }) => size === draft.playerCount) ?? plan.rates[0]
  return { club, offers, offer, service, plan, rate, maps, map, difficulties, roster, lockedPlayer }
}

export function normalizeDraft(draft: Draft): Draft {
  const { club, offer, service, plan, rate, map, difficulties, roster, lockedPlayer } = bookingOptions(draft)
  const extra = draft.scope === 'player' && offer.allowsExtra && plan.unit === 'hour' ? readExtraFen(String((draft.extra ?? 0) / 100)) : 0
  return {
    ...draft,
    clubId: club.id, offerId: offer.id, serviceId: service.id, planId: plan.id, playerCount: rate.size,
    playerId: lockedPlayer?.id ?? (roster.some(({ id }) => id === draft.playerId) ? draft.playerId : ''),
    quantity: Math.max(1, Math.min(draft.quantity, maximumCopies(service, plan))),
    map: map?.name ?? '',
    difficulty: difficulties.find((item) => item === draft.difficulty) ?? difficulties[0] ?? '',
    goal: service.goals?.find((item) => item === draft.goal) ?? service.goals?.[0] ?? '',
    voice: draft.voice === '希望试音' ? draft.voice : '无需试音',
    extra: extra ?? 0,
  }
}

export function createDraft(search: URLSearchParams, profile: Profile): Draft | undefined {
  const player = getPlayer(search.get('player'))
  const requestedClub = getClub(search.get('club'))
  const requestedScope = search.get('scope')
  const scope: BookingScope = requestedScope === 'global' || requestedScope === 'club' || requestedScope === 'player'
    ? requestedScope : player ? 'player' : requestedClub ? 'club' : 'global'
  if ((scope === 'player' && !player) || (scope === 'club' && !requestedClub)) return
  const serviceId = search.get('service') ?? ''
  const club = scope === 'player' && player ? getClub(player.clubId)! :
    requestedClub ?? getClub(getProductOffers(serviceId)[0]?.clubId) ?? clubs[0]
  const requestedSize = Number(search.get('formation'))
  return normalizeDraft({
    id: newDemoId(), stage: 0, scope, clubId: club.id, serviceId, offerId: search.get('offer') ?? '', planId: search.get('plan') ?? '',
    playerId: player?.id ?? '', playerCount: requestedSize === 2 || requestedSize === 3 ? requestedSize : 1,
    quantity: 1, map: '', difficulty: '', goal: '', gameId: profile.gameId, region: profile.region, note: '', voice: '无需试音', extra: 0,
  })
}

export function checkoutOrder(draft: Draft, createdAt = draft.submittedAt ?? new Date().toISOString()): Order {
  const { club, offer, service, plan, rate } = bookingOptions(draft)
  const quote = quoteRate(rate, draft.quantity, draft.extra)
  const player = getPlayer(draft.playerId)
  return {
    id: draft.id, createdAt, status: '待安排',
    serviceName: service.name, category: service.category, mode: service.mode, cover: service.cover,
    playerName: player?.name ?? '', clubId: club.id, clubName: club.name,
    planLabel: plan.label, unit: plan.unit, amount: plan.amount, unitPrice: rate.price, priceBasis: rate.basis,
    quantity: draft.quantity, playerCount: rate.size, total: quote.fen, coins: quote.coins,
    extra: draft.extra, voice: draft.voice, demandPath: offerPath(offer),
    map: draft.map, difficulty: draft.difficulty, gameplay: service.gameplay, goal: draft.goal,
    gameId: draft.gameId.trim(), region: draft.region, note: draft.note.trim(),
  }
}

export function bookingReviewKey(draft: Draft) {
  const order = checkoutOrder(draft, '')
  return JSON.stringify([
    draft.scope, draft.clubId, draft.offerId, draft.planId, draft.playerId, draft.playerCount, draft.quantity,
    order.map, order.difficulty, order.gameplay, order.goal, order.unitPrice, order.priceBasis, order.coins, order.extra,
    order.gameId, order.region, order.note, order.voice,
  ])
}

export function restoreDraft(id: string | null) {
  if (!isDraftId(id)) return
  try {
    const stored = sessionStorage.getItem(draftStorageKey(id))
    if (!stored) return
    const saved: Draft = JSON.parse(stored)
    if (saved?.id !== id || !getClub(saved.clubId) || !getProductOffers(saved.serviceId).length ||
        ![0, 1, 2].includes(saved.stage) || typeof saved.gameId !== 'string' || typeof saved.note !== 'string' ||
        !regions.includes(saved.region) || !Number.isInteger(saved.quantity) || saved.quantity < 1 ||
        (saved.scope === 'player' && !getPlayer(saved.playerId))) return
    const scope = saved.scope === 'club' || saved.scope === 'player' ? saved.scope : 'global'
    const draft = normalizeDraft({ ...saved, scope })
    const needsReview = draft.stage > 0 && (!draft.gameId.trim() || draft.reviewKey !== bookingReviewKey(draft))
    return { draft: needsReview ? { ...draft, stage: 0 as const, submittedAt: undefined } : draft, needsReview }
  } catch {
    return undefined
  }
}

export function saveDraft(draft: Draft) {
  sessionStorage.setItem(draftStorageKey(draft.id), JSON.stringify(draft))
}

function pendingCheckoutOrders() {
  try {
    const prefix = draftStorageKey('')
    return Object.keys(sessionStorage).filter((key) => key.startsWith(prefix)).flatMap((key) => {
      const draft = restoreDraft(key.slice(prefix.length))?.draft
      return draft?.stage === 2 && draft.submittedAt ? [checkoutOrder(draft)] : []
    })
  } catch {
    return []
  }
}

export function orderRecords(paid: Order[]) {
  const paidIds = new Set(paid.map(({ id }) => id))
  return [
    ...paid.map((order) => ({ order, paid: true })),
    ...pendingCheckoutOrders().filter(({ id }) => !paidIds.has(id)).map((order) => ({ order, paid: false })),
  ].sort((a, b) => b.order.createdAt.localeCompare(a.order.createdAt))
}
