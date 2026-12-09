export const modes = ['烽火地带', '全面战场', '黑潮爆破'] as const
export const categories = ['趣味单', '娱乐单', '护航单'] as const
export const regions = ['国服', '国际服'] as const

export type Mode = typeof modes[number]
export type Category = typeof categories[number]
export type Region = typeof regions[number]
export type Unit = 'hour' | 'round' | 'package'
export type BookingScope = 'global' | 'club' | 'player'
export type Difficulty = '普通' | '机密' | '绝密'
export type FormationSize = 1 | 2 | 3
export type PriceBasis = 'per-companion' | 'per-team'

export interface FormationRate {
  size: FormationSize
  basis: PriceBasis
  price: number
}

export interface GameMap {
  name: string
  difficulties?: readonly Difficulty[]
}

export interface Plan {
  id: string
  label: string
  unit: Unit
  amount: number
  rates: FormationRate[]
  mapNames?: readonly string[]
}

export interface Service {
  id: string
  name: string
  mode: Mode
  category: Category
  cover: string
  summary: string
  includes: string[]
  maps: GameMap[]
  plans: Plan[]
  maxUnits: number
  goals?: readonly string[]
  gameplay?: string
  offerNote?: string
}

export interface Player {
  id: string
  name: string
  handle: string
  portrait: string
  clubId: string
  status: 'online' | 'busy' | 'offline'
  rank: string
  modes: Mode[]
  maps: string[]
  skills: string[]
  intro: string
  services: string[]
}

export interface Club {
  id: string
  name: string
  description: string
  intro: string
  cover: string
  accent: string
  mark: string
  members: string[]
  services: string[]
}

const dam: GameMap = { name: '零号大坝', difficulties: ['普通', '机密'] }
const valley: GameMap = { name: '长弓溪谷', difficulties: ['普通', '机密'] }
const babel: GameMap = { name: '巴克什', difficulties: ['机密', '绝密'] }
const space: GameMap = { name: '航天基地', difficulties: ['机密', '绝密'] }
const classified = (map: GameMap): GameMap => ({ ...map, difficulties: ['机密'] })
const warfareMaps: GameMap[] = ['攀升', '烬区', '临界点'].map((name) => ({ name }))

// Demo rates are configured in yuan and stored as integer fen.
function perCompanion(yuan: number, ...sizes: FormationSize[]): FormationRate[] {
  return sizes.map((size) => ({ size, basis: 'per-companion', price: yuan * 100 }))
}

function duo(yuan: number): FormationRate {
  return { size: 2, basis: 'per-team', price: yuan * 100 }
}

function plans(unit: Unit, entries: Array<[string, number, FormationRate[], (readonly string[])?]>): Plan[] {
  return entries.map(([label, amount, rates, mapNames]) => ({
    id: amount + (unit === 'hour' ? 'h' : 'r'), label, unit, amount, rates, mapNames,
  }))
}

export const services: Service[] = [
  {
    id: 'extraction-escort', name: '烽火组队护航', mode: '烽火地带', category: '护航单',
    cover: '/media/escort.webp', summary: '按局组队进图，陪玩负责报点、路线沟通和撤离协助。',
    includes: ['开局前确认配装、地图和撤离目标', '按订单约定的局数一起组队', '对局结果以游戏内结算为准'],
    maps: [classified(dam), classified(valley), classified(babel)], maxUnits: 6,
    plans: plans('round', [
      ['1 局护航', 1, [...perCompanion(79, 1), duo(148)]],
      ['2 局护航', 2, [...perCompanion(148, 1), duo(278)]],
      ['3 局护航', 3, [...perCompanion(208, 1), duo(398)]],
    ]),
  },
  {
    id: 'extraction-coach', name: '烽火地图任务挑战', mode: '烽火地带', category: '趣味单',
    cover: '/media/coaching.webp', summary: '选好地图，组队做部门任务或按约定条件挑战一条撤离路线。',
    includes: ['可备注部门任务名称或自定挑战规则', '进图前确认目标与局数', '任务进度以游戏内记录为准'],
    maps: [dam, valley, classified(babel)], goals: ['部门任务协作', '撤离路线挑战', '自定挑战'], maxUnits: 10,
    plans: plans('round', [
      ['2 局任务挑战', 2, perCompanion(49, 1, 2)], ['3 局任务挑战', 3, perCompanion(69, 1, 2)],
      ['5 局主题挑战', 5, perCompanion(109, 1, 2)],
    ]),
  },
  {
    id: 'extraction-squad', name: '烽火休闲开黑', mode: '烽火地带', category: '娱乐单',
    cover: '/media/squad.webp', summary: '按小时开黑，跑日常、认撤离点，进图节奏开局前一起商量。',
    includes: ['支持单陪和双陪', '适合新手熟图与日常组队', '按订单所选时长安排陪玩'],
    maps: [dam, valley, classified(babel), classified(space)], maxUnits: 6,
    plans: plans('hour', [
      ['1 小时开黑', 1, perCompanion(49, 1, 2)], ['2 小时开黑', 2, perCompanion(88, 1, 2)],
      ['3 小时开黑', 3, perCompanion(128, 1, 2)],
    ]),
  },
  {
    id: 'warfare-squad', name: '全面战场小队攻防', mode: '全面战场', category: '娱乐单',
    cover: '/media/warfare.webp', summary: '和队友开麦打攻防，按兵种分工推进、守点或支援。',
    includes: ['支持 1 至 3 位陪玩，含你最多 4 人', '可备注兵种和地图偏好', '实际匹配地图以游戏队列为准'],
    maps: warfareMaps, gameplay: '攻防模式', maxUnits: 6,
    plans: plans('hour', [
      ['1 小时组队', 1, perCompanion(59, 1, 2, 3)], ['2 小时组队', 2, perCompanion(108, 1, 2, 3)],
      ['3 小时组队', 3, perCompanion(158, 1, 2, 3)],
    ]),
  },
  {
    id: 'warfare-coach', name: '全面战场兵种挑战', mode: '全面战场', category: '趣味单',
    cover: '/media/warfare-fun.webp', summary: '按局约定一个兵种或小队目标，围绕攻防据点配合。',
    includes: ['可选兵种配合、守点或自定挑战', '开局前确认目标和局数', '实际匹配地图以游戏队列为准'],
    maps: warfareMaps, gameplay: '攻防模式', goals: ['兵种配合', '小队守点', '自定挑战'], maxUnits: 10,
    plans: plans('round', [
      ['2 局兵种挑战', 2, perCompanion(69, 1, 2, 3)], ['3 局兵种挑战', 3, perCompanion(98, 1, 2, 3)],
      ['5 局兵种挑战', 5, perCompanion(148, 1, 2, 3)],
    ]),
  },
  {
    id: 'warfare-lead', name: '进阶撤离护航', mode: '烽火地带', category: '护航单',
    cover: '/media/extra-escort.webp', summary: '巴克什或航天基地的机密、绝密组队护航，适合熟悉撤离玩法的玩家。',
    includes: ['开局前根据配装约定路线与撤离点', '单陪或双陪按所选套餐安排', '物资与撤离结果以对局为准'],
    maps: [babel, space], maxUnits: 6,
    plans: plans('round', [
      ['1 局进阶护航', 1, [...perCompanion(99, 1), duo(188)]],
      ['2 局双陪护航', 2, [duo(358)]],
      ['3 局航天双陪', 3, [duo(518)], [space.name]],
    ]),
  },
]

type Member = [name: string, handle: string, skill: string, note: string, legacyId?: string]
type ClubSeed = Omit<Club, 'members'> & { roster: Member[] }

const clubSeeds: ClubSeed[] = [
  {
    id: 'grit', name: '砾线俱乐部', description: '烽火护航 · 路线协作',
    intro: '常打零号大坝和长弓溪谷。适合想熟悉撤离点、练队内报点或找人一起跑图的玩家。',
    cover: '/media/club-grit.webp', accent: '#d3a478', mark: 'M3 36 14 12l7 13 7-13 11 24h-8l-4-10-6 11-6-11-4 10z',
    services: ['extraction-escort', 'extraction-squad', 'extraction-coach', 'warfare-lead'],
    roster: [
      ['山鬼', 'RIDGELINE', '撤离指挥', '喜欢先看撤离条件，报点直接，适合想稳一点的队友。', 'shan-gui'],
      ['墨影', 'INK', '地图侦察', '熟悉坝顶与侧翼的岔路，能按队伍情况改道。', 'mo-ying'],
      ['青崖', 'CRAG', '侧翼报点', '近中距离协同较多，开局会先确认队友习惯。'],
      ['柯石', 'FLINT', '新手熟图', '从地标讲到撤离条件，第一局会刻意放慢节奏。'],
      ['断岩', 'BRECCIA', '高危踩点', '擅长判断进退时机，优先帮队伍稳定节奏。'],
      ['双脊', 'TWINRIDGE', '资源规划', '更在意装备投入和撤离窗口，习惯提前整理清单。'],
    ],
  },
  {
    id: 'night', name: '夜航俱乐部', description: '部门任务 · 主题挑战',
    intro: '陪做部门任务，也接限装或指定撤离路线等自定挑战。下单时可写任务名称，进图前约好目标。',
    cover: '/media/club-night.webp', accent: '#e8dec7', mark: 'M21 5 38 15l-4 8-13-8-13 8-4-8zM21 22l11 7-11 9L10 29z',
    services: ['extraction-coach', 'warfare-coach', 'extraction-squad'],
    roster: [
      ['夜岚', 'VANTA', '任务复盘', '喜欢把挑战拆成几个能记住的步骤，结束后可以简单复盘。', 'ye-lan'],
      ['雨雾', 'DRIZZLE', '休闲跑图', '擅长慢节奏地清任务，想换路线可以临时商量。', 'yu-wu'],
      ['栖灯', 'BEACON', '主题挑战', '喜欢接事先写清规则的趣味单，进图前复述一遍约定。'],
      ['深雀', 'NIGHTJAR', '限装趣玩', '会帮队友选对局内常见的简单挑战，偏轻松节奏。'],
      ['澄浪', 'LOWTIDE', '地图标记', '用地图标点协助跑任务，语音少也能配合。'],
      ['星钩', 'SKYHOOK', '攻防挑战', '常打全面战场攻防，可以在订单备注里写想练的兵种。'],
    ],
  },
  {
    id: 'outpost', name: '前哨俱乐部', description: '全面战场 · 小队攻防',
    intro: '常在攀升和烬区组队，服务以兵种分工、目标攻防和开麦配合为主。',
    cover: '/media/club-outpost.webp', accent: '#c1c6a4', mark: 'M5 8h14v7h-7v22H5zm18 0h15v16H23v13h-7V17h15v-2h-8z',
    services: ['warfare-squad', 'warfare-coach', 'extraction-squad'],
    roster: [
      ['北辰', 'POLAR', '目标攻防', '习惯在进图后确认兵种，玩全面战场更偏小队指挥。', 'bei-chen'],
      ['林羽', 'KESTREL', '团队协同', '擅长支援与守点，也愿意陪新人熟悉不同兵种。', 'lin-yu'],
      ['沧旷', 'EXPANSE', '载具协同', '常配合队伍的推进节奏，喜欢帮队友整理目标优先级。'],
      ['飞矩', 'VECTOR', '主动转点', '擅长边移动边汇报信息，推进前会等队伍集合。'],
      ['砾鲸', 'WHALE', '工兵支援', '偏爱支援位，能配合开黑小队保持战线稳定。'],
      ['松岔', 'FORK', '轻松组队', '可以专心打据点，也可以休闲开黑，开局前先聊好节奏。'],
    ],
  },
  {
    id: 'bulwark', name: '磐石俱乐部', description: '进阶护航 · 巴克什',
    intro: '进阶护航主接巴克什机密和绝密。组队前沟通配装与撤离目标，支持队内报点。',
    cover: '/media/club-bulwark.webp', accent: '#e1d2aa', mark: 'M21 3 38 12v11L21 40 4 23V12zm0 6L9 16v5l12 12 12-12v-5zM14 18l7-4 7 4v3l-7 7-7-7z',
    services: ['warfare-lead', 'extraction-escort', 'warfare-squad'],
    roster: [
      ['嶂纹', 'ESCARP', '高危护航', '巴克什常用地标比较熟，适合想练路线选择的队友。'],
      ['岸桥', 'QUAY', '撤离路线', '开局前按地图选撤离点，局内根据队伍情况改路线。'],
      ['斑岩', 'GRANITE', '烟区协作', '习惯先给队友明确目的地，放慢高压力局的沟通。'],
      ['仓火', 'FOUND', '火力补位', '常玩队内补位，擅长根据阵容选自己的位置。'],
      ['塔响', 'RINGTOWER', '巷区报点', '报点偏简短，喜欢把进退意图说清楚再开局。'],
      ['寸隙', 'GAP', '时机判断', '擅长跟进队友决策，也可以在局后说明路线取舍。'],
    ],
  },
  {
    id: 'raptor', name: '灰隼俱乐部', description: '长弓溪谷 · 熟图开黑',
    intro: '以长弓溪谷和零号大坝为主。可以从认地标和撤离点开始，也能约队友跑日常任务。',
    cover: '/media/club-raptor.webp', accent: '#e0c393', mark: 'M2 8 21 15 40 8l-6 13-9 3-4 14-4-14-9-3zm11 9 3 4 5 1 5-1 3-4-8 3z',
    services: ['extraction-coach', 'extraction-escort', 'extraction-squad'],
    roster: [
      ['灰哨', 'GRAYWATCH', '山谷熟图', '喜欢边带路边标记地形，方便队友下一局自己找。'],
      ['梢影', 'CANOPY', '低声开黑', '擅长少语音配合，主要用短句和地图标点。'],
      ['驿路', 'WAYSTATION', '日常任务', '接单前会看准备做什么任务，优先帮你明确目标。'],
      ['蝶坡', 'MOTHSLOPE', '新人协作', '不催人，习惯在容易迷路的地点等等队友。'],
      ['原翎', 'QUILL', '纵深侦察', '擅长提前观察队伍附近的信息，再一起决定走向。'],
      ['雁梭', 'SWIFT', '撤离配合', '优先规划撤离，愿意练习约定条件下的协同。'],
    ],
  },
  {
    id: 'ember', name: '赤垣俱乐部', description: '休闲开黑 · 轻松组队',
    intro: '适合想轻松玩几局的队伍，兼顾烽火任务和全面战场配合，支持开黑强度提前沟通。',
    cover: '/media/club-ember.webp', accent: '#e59a6a', mark: 'M20 3 37 13v11L25 37V23l5-4v-3l-10-5-9 5v6l6 5v11L4 26V13zm0 13 6 3-6 6-6-6z',
    services: ['extraction-squad', 'warfare-squad', 'extraction-coach', 'warfare-coach'],
    roster: [
      ['燎谷', 'SPARK', '娱乐开麦', '喜欢打轻松局，组队前可以先聊好语音和玩法。'],
      ['余烬', 'ASHLINE', '主题车队', '偏爱兵种搭配主题，可以按队友说好的规则组车。'],
      ['赤炉', 'KILN', '任务协作', '擅长配合新玩家清日常，目标可以写在备注里。'],
      ['火柚', 'POMELO', '气氛陪玩', '更注重开黑气氛，欢迎临时换一个大家爱玩的玩法。'],
      ['灯芯', 'WICK', '入门报点', '善于用简单的方向说明发生了什么，适合入门。'],
      ['温砾', 'CINDER', '攻防支援', '懂目标攻防，队里需要支援位时可以及时调整。'],
    ],
  },
  {
    id: 'nomad', name: '行砂俱乐部', description: '航天基地 · 进阶护航',
    intro: '进阶单主接航天基地，有按局购买的双陪套餐。进图前一起确认配装、目标和撤离路线。',
    cover: '/media/club-nomad.webp', accent: '#dbc197', mark: 'M4 30 21 4l17 26H29l-8-13-8 13zM13 34h16l-8 6z',
    services: ['warfare-lead', 'extraction-coach', 'extraction-escort'],
    roster: [
      ['游砂', 'DUNERUN', '航天熟图', '对航天基地场景熟悉，带路时会提醒队友认地标。'],
      ['沙罗', 'SOFTSAND', '目标拆解', '习惯把复杂任务拆为几个简单开局目标。'],
      ['断穹', 'DOME', '高危带队', '紧张局里保持简短沟通，擅长协调队伍的移动节奏。'],
      ['路尘', 'TRAILDUST', '资源取舍', '愿意根据预算调整目标，约单可写资源偏好。'],
      ['斜阳', 'SUNDOWN', '定位报点', '能按习惯选择简单或细致的报点，自由约定。'],
      ['盐棱', 'SALT', '撤离协作', '喜欢先约好撤离路线，照顾对地图不熟的队友。'],
    ],
  },
  {
    id: 'harbor', name: '回港俱乐部', description: '全面战场 · 兵种配合',
    intro: '主打全面战场小队攻防和兵种挑战，也提供烽火开黑。下单可备注常用兵种和地图偏好。',
    cover: '/media/club-harbor.webp', accent: '#bac9bc', mark: 'M5 10h32v7H25v19h-8V17H5zM9 23h6v8l-6-4zm18 0h6v4l-6 4z',
    services: ['warfare-squad', 'warfare-coach', 'extraction-squad'],
    roster: [
      ['潮向', 'CURRENT', '战场协同', '偏好全队围绕目标推进，方便多人开黑沟通。'],
      ['泊舟', 'MOOR', '残局配合', '适合想打攻防配合的队友，组队前确认兵种。'],
      ['回声', 'ECHO-SQUAD', '局内支援', '擅长处理队伍需要的支援任务，讲话节奏比较慢。'],
      ['桨风', 'PADDLE', '趣味组队', '会配合队伍的自定主题，有想法直接写进备注。'],
      ['汐环', 'RIPPLE', '多排沟通', '喜欢多人车队，擅长让队友轮流说清需求。'],
      ['灯塔', 'LIGHTHOUSE', '兵种陪练', '可以和你尝试不同兵种，局后聊配合细节。'],
    ],
  },
]

type ClubOffer = { maps?: GameMap[]; offerNote: string }

const clubOffers: Record<string, Record<string, ClubOffer>> = {
  grit: { 'extraction-escort': { maps: [classified(dam), classified(valley)], offerNote: '本店常接零号大坝和长弓溪谷机密护航。' } },
  night: { 'extraction-coach': { maps: [dam, valley], offerNote: '本店优先接部门任务与主题挑战，可在备注写任务名。' } },
  outpost: { 'warfare-squad': { maps: warfareMaps.slice(0, 2), offerNote: '常打攀升与烬区，欢迎备注兵种分工。' } },
  bulwark: { 'warfare-lead': { maps: [babel], offerNote: '进阶单专接巴克什，按局安排单陪或双陪。' } },
  raptor: { 'extraction-squad': { maps: [dam, valley], offerNote: '适合从普通难度开始熟悉地图和撤离点。' } },
  ember: { 'extraction-squad': { offerNote: '可以在备注写日常任务和语音偏好。' } },
  nomad: { 'warfare-lead': { maps: [space], offerNote: '进阶单专接航天基地，提供 3 局双陪套餐。' } },
  harbor: { 'warfare-coach': { offerNote: '以攻防模式的兵种分工和小队守点为主。' } },
}

function clubOffer(clubId: string, service: Service): Service {
  const override = clubOffers[clubId]?.[service.id]
  if (!override) return service
  const maps = override.maps ?? service.maps
  return { ...service, maps, offerNote: override.offerNote, plans: service.plans.filter((plan) => mapsForPlan(maps, plan).length > 0) }
}

const availableSlots = [5, 4, 5, 2, 4, 3, 2, 0]
export const players: Player[] = clubSeeds.flatMap((club, clubIndex) =>
  club.roster.map(([name, handle, skill, note, legacyId], memberIndex) => {
    const index = clubIndex * 6 + memberIndex
    const firstOffer = club.services[memberIndex % club.services.length]
    const secondOffer = club.services[(memberIndex + 1 + clubIndex % 2) % club.services.length]
    const offers = services.filter((service) => service.id === firstOffer || service.id === secondOffer)
      .map((service) => clubOffer(club.id, service))
    const preferred = offers.find((service) => service.id === firstOffer) ?? offers[0]
    const maps = [preferred.maps[memberIndex % preferred.maps.length], ...offers.flatMap((service) => service.maps)]
    const status = legacyId === 'mo-ying' ? 'offline' : legacyId === 'yu-wu' ? 'busy' :
      (memberIndex + clubIndex) % club.roster.length < availableSlots[clubIndex] ? 'online' :
      memberIndex % 2 === 0 ? 'busy' : 'offline'
    return {
      id: legacyId ?? handle.toLowerCase(), name, handle, clubId: club.id,
      portrait: '/media/roster-' + String(index + 1).padStart(2, '0') + '.webp',
      status,
      rank: skill,
      modes: [...new Set(offers.map((service) => service.mode))],
      maps: [...new Set(maps.map((map) => map.name))],
      skills: [...new Set([skill, preferred.category])],
      intro: note,
      services: offers.map((service) => service.id),
    }
  }),
)

export const clubs: Club[] = clubSeeds.map(({ roster, ...club }) => ({
  ...club,
  members: players.filter((player) => player.clubId === club.id).map((player) => player.id),
}))

export const statusLabels = { online: '可接单', busy: '服务中', offline: '暂不可接单' } as const
export const categoryDescriptions: Record<Category, string> = {
  趣味单: '任务协作、局内挑战与主题套餐',
  娱乐单: '日常开黑、跑刀陪玩与小队攻防',
  护航单: '玩图、技术协作与撤离护航',
}

export function getService(id: string | null | undefined) {
  return services.find((service) => service.id === id)
}

export function getPlayer(id: string | null | undefined) {
  return players.find((player) => player.id === id)
}

export function getClub(id: string | null | undefined) {
  return clubs.find((club) => club.id === id)
}

export function getClubPlayers(clubId: string) {
  return players.filter((player) => player.clubId === clubId)
}

export function getClubServices(clubId: string) {
  const club = getClub(clubId)
  return club ? services.filter((service) => club.services.includes(service.id)).map((service) => clubOffer(clubId, service)) : []
}

export function getServiceClubs(service: Service) {
  return clubs.filter((club) => club.services.includes(service.id))
}

export function mapsForPlan(maps: GameMap[], plan: Plan) {
  return plan.mapNames ? maps.filter((map) => plan.mapNames?.includes(map.name)) : maps
}

export function eligiblePlayers(service: Service, clubId: string, map?: string) {
  return getClubPlayers(clubId).filter((player) => player.services.includes(service.id) && (!map || player.maps.includes(map)))
}

export function playerServices(player: Player) {
  return getClubServices(player.clubId).filter((service) => player.services.includes(service.id))
}

export function packageTotal(price: number, basis: PriceBasis, size: number, copies = 1) {
  return price * copies * (basis === 'per-companion' ? size : 1)
}

export function startingPackage(offers: Service[]) {
  return offers.flatMap((service) => service.plans.flatMap((plan) => plan.rates.map((rate) => ({
    service, plan, rate, total: packageTotal(rate.price, rate.basis, rate.size),
  })))).sort((a, b) => a.total - b.total)[0]
}

export function serviceListing(service: Service, clubId?: string) {
  const choices = getServiceClubs(service).filter((club) => !clubId || club.id === clubId)
    .map((club) => ({ ...startingPackage([clubOffer(club.id, service)]), club }))
  return choices.sort((a, b) => a.total - b.total)[0]
}

export function startingPrice(service: Service) {
  return serviceListing(service).total
}

export function playerPrice(player: Player, mode?: Mode) {
  return startingPackage(playerServices(player).filter((service) => !mode || service.mode === mode))?.total ?? Infinity
}

const wholeYuan = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 })
const fractionalYuan = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function money(fen: number) {
  return '¥' + (fen % 100 === 0 ? wholeYuan : fractionalYuan).format(fen / 100)
}

export function formatDuration(unit: Unit, amount: number) {
  return amount + (unit === 'hour' ? ' 小时' : unit === 'round' ? ' 局' : ' 套')
}

export function formatPlan(plan: Plan) {
  if (plan.unit === 'package') return plan.label
  const amount = formatDuration(plan.unit, plan.amount)
  return plan.label === '包天' || plan.label === '包夜' ? plan.label + '（' + amount + '）' : amount
}

export const formationNames: Record<FormationSize, string> = { 1: '单陪', 2: '双陪', 3: '三陪' }

export function formatFormation(size: FormationSize) {
  return `${formationNames[size]}（你＋${size} 位陪玩）`
}

export function priceBasisUnit(basis: PriceBasis) {
  return basis === 'per-team' ? '队' : '位'
}

export function checkoutUrl(
  service?: Service, player?: Player, plan = service?.plans[0], club?: Club, formation?: FormationSize,
  scope: BookingScope = player ? 'player' : 'global', offerId?: string,
) {
  const params = new URLSearchParams()
  const selectedClub = getClub(player?.clubId) ?? club ?? (service && serviceListing(service)?.club)
  params.set('scope', scope)
  if (selectedClub) params.set('club', selectedClub.id)
  if (service) params.set('service', service.id)
  if (plan) params.set('plan', plan.id)
  if (player) params.set('player', player.id)
  if (formation) params.set('formation', String(formation))
  if (offerId) params.set('offer', offerId)
  return '/checkout' + (params.size ? '?' + params.toString() : '')
}
