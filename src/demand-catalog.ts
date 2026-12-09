import {
  checkoutUrl, clubs, eligiblePlayers, getClub, getClubPlayers, getClubServices, mapsForPlan,
  startingPackage,
} from './catalog'
import type { BookingScope, FormationRate, FormationSize, GameMap, Plan, Player, Service, Unit } from './catalog'

export const branches = [
  { id: 'missions', name: '3×3任务', kind: '玩法', aliases: '3x3 三乘三 部门任务' },
  { id: 'fun', name: '趣味单', kind: '玩法', aliases: '挑战' },
  { id: 'black-tide', name: '黑潮爆破', kind: '玩法', aliases: '爆破' },
  { id: 'space', name: '航天基地', kind: '地图', aliases: '航天' },
  { id: 'az3', name: 'AZ3', kind: '地图', aliases: '超临界' },
  { id: 'prison', name: '潮汐监狱', kind: '地图', aliases: '监狱' },
  { id: 'dam', name: '零号大坝', kind: '地图', aliases: '大坝' },
  { id: 'babel', name: '巴克什', kind: '地图', aliases: '巴别塔' },
  { id: 'valley', name: '长弓溪谷', kind: '地图', aliases: '长弓' },
  { id: 'extraction', name: '烽火地带', kind: '玩法', aliases: '护航 撤离 开黑' },
  { id: 'warfare', name: '全面战场', kind: '玩法', aliases: '攻防 大战场' },
] as const

export const tiers = {
  stages: '阶段任务', special: '特殊任务', challenge: '趣味技术',
  'star-live': '明星主播', 'star-pro': '明星Pro', star: '明星打手',
  'college-pro': '大专Pro', college: '大专', '985-pro': '985Pro', '985': '985',
  '211-pro': '211Pro', '211': '211', 'casual-pro': '娱乐Pro', casual: '娱乐',
  field: '组队服务',
} as const

type Branch = typeof branches[number]
type BranchId = Branch['id']
type TierId = keyof typeof tiers
type MapId = 'dam' | 'valley' | 'space' | 'babel' | 'prison' | 'az3'

export const tierOrder = [
  'stages', 'special', 'challenge', 'star-live', 'star-pro', 'star', 'college-pro', 'college', '985-pro', '985',
  '211-pro', '211', 'casual-pro', 'casual', 'field',
] as const satisfies readonly TierId[]

interface Rules {
  notice: string
  play: string
  settlement: string
}

export interface Offer {
  id: string
  clubId: string
  branch: Branch
  tier: TierId
  service: Service
  rules: Rules
  allowsExtra: boolean
  roster: Player[]
}

const fieldMaps: Record<MapId, GameMap> = {
  dam: { name: '零号大坝', difficulties: ['普通', '机密'] },
  valley: { name: '长弓溪谷', difficulties: ['普通', '机密'] },
  space: { name: '航天基地', difficulties: ['机密', '绝密'] },
  babel: { name: '巴克什', difficulties: ['机密', '绝密'] },
  prison: { name: '潮汐监狱', difficulties: ['绝密'] },
  az3: { name: 'AZ3', difficulties: ['机密', '绝密'] },
}

const mapClubs: Record<MapId, string[]> = {
  dam: ['grit', 'night', 'raptor'], valley: ['grit', 'raptor', 'ember'],
  space: ['grit', 'bulwark', 'nomad'], babel: ['bulwark', 'nomad', 'ember'],
  prison: ['bulwark', 'night', 'nomad'], az3: ['nomad', 'ember', 'bulwark'],
}

const mapIds = Object.keys(fieldMaps) as MapId[]
const proMaps: MapId[] = ['space', 'babel', 'prison']
const mapCovers: Record<MapId, string> = {
  dam: '/media/club-grit.webp', valley: '/media/club-raptor.webp', space: '/media/club-nomad.webp',
  babel: '/media/club-bulwark.webp', prison: '/media/account-field.webp', az3: '/media/escort.webp',
}
const commonRules = {
  notice: '开局前请确认区服、地图及阵容。页面报价用于试算，正式规则以俱乐部确认为准。',
  play: '在订单备注写明偏好及任务要求。',
  settlement: '按选定规格核对订单；实际对局进度与结果由双方另行确认。',
}

function rates(yuan: number, basis: FormationRate['basis'], sizes: FormationSize[]): FormationRate[] {
  return sizes.map((size) => ({ size, basis, price: yuan * 100 }))
}

function hourOptions(base: Plan): Plan[] {
  return [6, 12].map((amount) => ({
    id: amount + 'h', label: amount === 6 ? '包天' : '包夜', unit: 'hour', amount,
    rates: base.rates.map((rate) => ({ ...rate, price: rate.price * amount })),
  }))
}

function hourlyPlans(yuan: number, sizes: FormationSize[]): Plan[] {
  const base: Plan = { id: '1h', label: '按小时', unit: 'hour', amount: 1, rates: rates(yuan, 'per-companion', sizes) }
  return [base, ...hourOptions(base)]
}

function withHourOptions(service: Service): Service {
  const hourly = service.plans.find((plan) => plan.unit === 'hour' && plan.amount === 1)
  return hourly ? { ...service, maxUnits: 12, plans: [...service.plans, ...hourOptions(hourly)] } : service
}

interface Product {
  id: string
  name: string
  summary: string
  plans: Plan[]
  category: Service['category']
  cover: string
  maxUnits: number
  rules?: Partial<Rules>
}

function productService(product: Product, maps: GameMap[], mode: Service['mode'] = '烽火地带'): Service {
  return {
    id: product.id, name: product.name, summary: product.summary, cover: product.cover, category: product.category,
    mode, maps, plans: product.plans, maxUnits: product.maxUnits,
    includes: [product.rules?.play ?? commonRules.play, product.rules?.settlement ?? commonRules.settlement],
  }
}

function roundProduct(id: string, name: string, summary: string, cover: string, yuan: number, sizes: FormationSize[]): Product {
  return {
    id, name, summary, category: '趣味单', cover, maxUnits: 5,
    plans: [{ id: '1r', label: '单局', unit: 'round', amount: 1, rates: rates(yuan, 'per-team', sizes) }],
    rules: {
      play: '开局前约定本局挑战条件、有效物品及统计范围。',
      settlement: '按预约局数记录进度；挑战是否达成，以双方核对的对局结果为准。',
    },
  }
}

const singleRoundFun: Array<[string, string, string, string, number, string[]]> = [
  ['young', '天才少年单', '围绕本局的对战表现制定挑战目标。', '/media/escort.webp', 119, ['night', 'raptor']],
  ['five-red', '单局5红单', '单局红色品质物资挑战，开局前约定有效物品。', '/media/newcomer.webp', 189, ['night', 'grit']],
  ['six-red', '单局6红单', '围绕六件红色品质物资安排单局挑战。', '/media/club-nomad.webp', 219, ['night', 'nomad']],
  ['two-big-red', '单局2大红单', '在同一局尝试搜集两件约定的大红物资。', '/media/club-ember.webp', 169, ['grit', 'bulwark']],
  ['family', '单局全家福', '先约好物品清单，再在同一局里尝试集齐。', '/media/club-bulwark.webp', 159, ['night', 'ember']],
  ['disappointed', '大失所望单', '把不寻常的对局条件作为挑战目标。', '/media/club-night.webp', 89, ['raptor', 'ember']],
  ['straight', '顺子单', '先指定顺序或序号，再按约定收集。', '/media/extra-escort.webp', 99, ['night', 'raptor']],
  ['wish', '如愿以偿单', '开局前指定一个想挑战的目标。', '/media/squad.webp', 109, ['night', 'ember']],
  ['bad-luck', '倒霉蛋单', '按开局前约好的趣味条件挑战一局。', '/media/club-grit.webp', 89, ['raptor', 'nomad']],
  ['same-size', '大小相同单', '围绕相同占格的物品开展收集挑战。', '/media/club-raptor.webp', 89, ['night', 'grit']],
  ['oreo', '奥利奥单', '先约定物品之间的组合或排列再进图。', '/media/coaching.webp', 99, ['ember', 'raptor']],
  ['container', '容器单', '选择指定容器类别，在局内尝试完成目标。', '/media/newcomer.webp', 109, ['night', 'bulwark']],
]

const fixedFun: Array<{ product: Product; maps: MapId[]; clubs: string[] }> = [
  {
    product: {
      id: 'return-secret', name: '重返绝密', summary: '以机密局为起点，约定进入绝密的挑战条件。', category: '趣味单',
      cover: '/media/club-nomad.webp', maxUnits: 1,
      plans: [['体验档', 199], ['基础档', 369], ['进阶档', 569]].map(([label, price], index) => ({
        id: 'p' + (index + 1), label: String(label), amount: 1, unit: 'package', rates: rates(Number(price), 'per-team', [2]),
      })),
      rules: {
        notice: '按整队套餐计价。先选档位，再确认起始地图和挑战目标。',
        play: '从约定的机密局开始。完成约定条件后，再尝试绝密阶段。',
        settlement: '以约定阶段完成情况核对进度。未设置保底物资或固定补偿。',
      },
    },
    maps: ['space', 'babel'], clubs: ['nomad', 'bulwark'],
  },
  {
    product: {
      id: 'turtle-soup', name: '海龟汤', summary: '把局内任务和是非问答结合，猜出开局前约定的谜底。', category: '趣味单',
      cover: '/media/squad.webp', maxUnits: 1,
      plans: [{ id: 'p1', label: '主题套餐', amount: 1, unit: 'package', rates: rates(329, 'per-team', [2]) }],
      rules: {
        notice: '由发单方提前准备谜底，开局前一起确认获得提问机会的任务。',
        play: '完成约定目标后可提问，出题方只回答是或否。',
        settlement: '猜中约定谜底即结束问答，其他结算条件由俱乐部另行确认。',
      },
    },
    maps: ['dam', 'valley', 'babel'], clubs: ['night', 'ember'],
  },
]

const missionStages = [
  ['第一阶段', mapCovers.dam], ['第二阶段', '/media/club-night.webp'], ['第三阶段', mapCovers.space],
  ['第四阶段', mapCovers.babel], ['全阶段（合并）', '/media/extra-escort.webp'], ['自定义玩法', '/media/squad.webp'],
] as const
const specialMissions = [
  ['终局联系', '/media/club-night.webp'], ['擒贼擒王', '/media/club-ember.webp'],
  ['支配标杆', mapCovers.dam], ['命运契约（普通小任务）', '/media/newcomer.webp'],
  ['金枪客', '/media/extra-escort.webp'], ['狙击精英', mapCovers.valley],
] as const

function missionProduct(id: string, name: string, cover: string, yuan: number): Product {
  return {
    id, name, summary: '双陪协助推进所选任务，开局前核对任务清单与已有进度。', category: '趣味单',
    cover, maxUnits: 1,
    plans: [{ id: 'p1', label: '任务套餐', amount: 1, unit: 'package', rates: rates(yuan, 'per-team', [2]) }],
    rules: {
      play: '提供任务名称及当前进度。阶段与特殊任务的开局内容分别确认。',
      settlement: '以游戏内任务进度核对完成情况，套餐口径不含战损补偿。',
    },
  }
}

const entertainment: Array<[string, string, number, boolean, string, string?]> = [
  ['casual-4', '娱乐单（四套）', 49, false, '按小时开黑，开局前按四套装备口径沟通。', '/media/squad.webp'],
  ['casual-4-pro', '娱乐单Pro（四套）', 59, true, '指定地图的四套开黑档，先约定队伍节奏。'],
  ['casual-5', '娱乐单（五套）', 63, false, '按小时开黑，开局前按五套装备口径沟通。', '/media/escort.webp'],
  ['casual-5-pro', '娱乐单Pro（五套）', 73, true, '指定地图的五套开黑档，先核对配装。', '/media/club-ember.webp'],
  ['knife-run', '跑刀陪玩单', 39, false, '轻装搜寻物资，可在备注注明路线偏好。', '/media/newcomer.webp'],
  ['knife-run-pro', '跑刀陪玩单Pro', 49, true, '指定地图轻装开黑，按小时一起走图。', '/media/extra-escort.webp'],
]

const technicalPricing = {
  'star-live': [169, 199], 'star-pro': [149, 179], star: [129, 159],
  'college-pro': [110, 145], college: [99, 129], '985-pro': [88, 119], '985': [79, 109],
  '211-pro': [69, 99], '211': [59, 89],
} as const

type TechTier = keyof typeof technicalPricing
const spaceTiers: TechTier[] = ['star-live', 'star-pro', 'star', 'college-pro', 'college', '985-pro', '985', '211-pro', '211']
const technicalTiers: Record<MapId, TechTier[]> = {
  space: spaceTiers, babel: spaceTiers, az3: spaceTiers,
  prison: ['star-live', 'star-pro', 'star', 'college-pro', 'college', '985-pro', '985'],
  dam: ['211', '211-pro', '985', 'college'],
  valley: ['211', '211-pro', '985', '985-pro', 'college', 'college-pro'],
}

function createOffer(clubId: string, branchId: BranchId, tier: TierId, service: Service, rules: Rules, roster: Player[]): Offer {
  const branch = branches.find((item) => item.id === branchId)!
  return {
    id: [branchId, tier, service.id].join('/'), clubId, branch, tier, service, rules, roster,
    allowsExtra: service.plans.some((plan) => plan.unit === 'hour'),
  }
}

const byClub = new Map<string, Offer[]>(clubs.map((club) => [club.id,
  getClubServices(club.id).map((service) => createOffer(
    club.id, service.mode === '全面战场' ? 'warfare' : 'extraction', 'field', withHourOptions(service),
    { ...commonRules, play: service.includes[0], settlement: service.includes.at(-1) ?? commonRules.settlement },
    eligiblePlayers(service, club.id),
  )),
]))

function register(product: Product, hosts: string[], branch: BranchId, tier: TierId, mapNames: MapId[], mode?: Service['mode']) {
  const maps = mapNames.map((id): GameMap => {
    const map = fieldMaps[id]
    if (product.id === 'return-secret') return { ...map, difficulties: ['机密'] }
    if (id === 'space' || id === 'babel' || id === 'az3') {
      if (tier === '211' || tier === '211-pro') return { ...map, difficulties: ['机密'] }
      if (product.id === 'tech-assault' || product.id === 'tech-supply') return { ...map, difficulties: ['绝密'] }
    }
    if ((id === 'dam' || id === 'valley') && (product.id === 'tech-assault' || product.id === 'tech-supply')) {
      return { ...map, difficulties: ['机密'] }
    }
    return map
  })
  const service = productService(product, maps, mode)
  for (const clubId of hosts) {
    const members = getClubPlayers(clubId)
    const existing = byClub.get(clubId)!
    const related = members.filter((player) => existing.some((offer) => offer.tier === 'field' &&
      offer.service.category === product.category && player.services.includes(offer.service.id)))
    const roster = !related.length ? members : related
    existing.push(createOffer(clubId, branch, tier, service, { ...commonRules, ...product.rules }, roster))
  }
}

for (const [id, name, description, cover, price, hosts] of singleRoundFun) {
  register(roundProduct('fun-' + id, name, description, cover, price, id === 'five-red' || id === 'six-red' ? [2] : [1, 2]),
    hosts, 'fun', 'challenge', id === 'five-red' || id === 'six-red' ? ['space', 'babel', 'prison'] : ['dam', 'valley', 'babel'])
}
for (const { product, clubs: hosts, maps } of fixedFun) register(product, hosts, 'fun', 'challenge', maps)
for (const [index, [name, cover]] of missionStages.entries()) {
  register(missionProduct('mission-stage-' + (index + 1), name, cover, [89, 109, 129, 149, 389, 109][index]),
    ['night', 'grit', 'nomad'], 'missions', 'stages', ['dam', 'valley', 'space', 'babel'])
}
for (const [index, [name, cover]] of specialMissions.entries()) {
  register(missionProduct('mission-special-' + (index + 1), name, cover, 99 + 10 * index),
    ['night', 'raptor'], 'missions', 'special', ['dam', 'valley', 'babel'])
}
for (const map of mapIds) {
  for (const [id, name, price, pro, summary, cover = mapCovers[map]] of entertainment) {
    if (pro && !proMaps.includes(map)) continue
    register({ id, name, summary, plans: hourlyPlans(price, [1, 2]), category: '娱乐单', cover, maxUnits: 12 },
      mapClubs[map], map, pro ? 'casual-pro' : 'casual', [map])
  }
  for (const tier of technicalTiers[map]) {
    for (const [index, name] of ['技术猛攻单', '技术物资单'].entries()) {
      const id = index ? 'tech-supply' : 'tech-assault'
      const summary = index ? '默认双陪，按每位每小时计价。开局前约定物资目标。' : '单陪或双陪，按每位每小时计价，可备注配合方式。'
      const product: Product = {
        id, name, summary, plans: hourlyPlans(technicalPricing[tier][index], index ? [2] : [1, 2]),
        category: '护航单', cover: index ? '/media/newcomer.webp' : mapCovers[map], maxUnits: 12,
        rules: { notice: '考核档位是陪玩服务分级。请核对地图、每位单价、陪玩人数及服务时长。' },
      }
      register(product, mapClubs[map], map, tier, [map])
    }
  }
}

for (const [index, tier] of (['star', 'college', '985', '211', 'casual'] as const).entries()) {
  register({
    id: tier === 'casual' ? 'black-tide-open' : 'black-tide-drill', name: tier === 'casual' ? '爆破休闲开黑' : '爆破组队陪练',
    summary: '围绕黑潮爆破的回合配合与据点沟通进行陪练。',
    category: tier === 'casual' ? '娱乐单' : '护航单', cover: tier === 'casual' ? '/media/warfare-fun.webp' : '/media/club-outpost.webp',
    plans: hourlyPlans(69 - index * 5, [1, 2]), maxUnits: 12,
    rules: { notice: '此服务为灰域预览配置。玩法入口与实际可售内容以俱乐部确认为准。' },
  }, ['outpost', 'harbor', 'ember'], 'black-tide', tier, [], '黑潮爆破')
}

export function clubDemandOffers(clubId: string) {
  return byClub.get(clubId) ?? []
}

export function offerRoster(offer: Offer, map?: string) {
  return map ? offer.roster.filter((player) => player.maps.includes(map)) : offer.roster
}

const offersByPlayer = new Map<string, Offer[]>()

export function playerDemandOffers(player: Player) {
  const saved = offersByPlayer.get(player.id)
  if (saved) return saved
  const offers = clubDemandOffers(player.clubId).flatMap((offer) => {
    if (!offer.roster.some(({ id }) => id === player.id)) return []
    const { service } = offer
    const maps = service.maps.filter(({ name }) => player.maps.includes(name))
    const capacity = new Map(maps.map(({ name }) => [name, offerRoster(offer, name).length]))
    const plans = service.plans.flatMap((plan) => {
      const applicable = mapsForPlan(maps, plan)
      const limit = service.maps.length ? Math.max(0, ...applicable.map(({ name }) => capacity.get(name)!)) : offer.roster.length
      const rates = plan.rates.filter(({ size }) => size <= limit)
      if (!rates.length) return []
      const mapNames = service.maps.length ? applicable.filter(({ name }) => rates.some(({ size }) => size <= capacity.get(name)!))
        .map(({ name }) => name) : undefined
      return [{ ...plan, rates, mapNames }]
    })
    if (!plans.length) return []
    return [{ ...offer, service: { ...service, plans, maps: maps.filter(({ name }) => plans.some((plan) => plan.mapNames?.includes(name))) } }]
  })
  offersByPlayer.set(player.id, offers)
  return offers
}

export function offerPath({ branch, tier, service }: Offer) {
  return [branch.name, tiers[tier], service.name]
}

export function cheapestOffer(offers: readonly Offer[]) {
  return offers.map((offer) => ({ offer, ...startingPackage([offer.service]) }))
    .sort((a, b) => a.total - b.total)[0]
}

const distinctProducts = new Map<string, Offer[]>()
for (const offers of byClub.values()) {
  for (const offer of offers) {
    const matches = distinctProducts.get(offer.service.id) ?? []
    matches.push(offer)
    distinctProducts.set(offer.service.id, matches)
  }
}

export const demandProducts = [...distinctProducts.values()].map((offers) => cheapestOffer(offers))

export function getProductOffers(id: string | undefined, clubId?: string) {
  return (distinctProducts.get(id ?? '') ?? []).filter((offer) => !clubId || offer.clubId === clubId)
}

export function offerBookingUrl(offer: Offer, scope: BookingScope, player?: Player) {
  const { plan, rate } = startingPackage([offer.service])
  return checkoutUrl(offer.service, player, plan, getClub(offer.clubId), rate.size, scope, offer.id)
}

export function offerUnit(unit: Unit) {
  return { hour: '按小时', round: '按局', package: '按整套' }[unit]
}
