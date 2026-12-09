import { useState } from 'react'
import { ArrowRight, Check, Crosshair, MapPin, MessageSquareText } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { assetPath } from './asset-path'
import { checkoutUrl, formatDuration, getClub, getPlayer, mapsForPlan, money, priceBasisUnit } from './catalog'
import type { FormationSize, Player } from './catalog'
import { FormationSelect, PlanPicker } from './BookingOptions'
import { quoteRate } from './commerce'
import { BookingLink, Breadcrumb, EmptyState, FavoriteButton, PackagePrice, SelectControl, Status } from './components'
import { cheapestOffer, getProductOffers, offerBookingUrl, offerPath, playerDemandOffers, tiers } from './demand-catalog'
import type { Offer } from './demand-catalog'
import { ClubSupport } from './Support'

export function MissingPage({ title, to = '/services', action = '前往点单大厅' }: { title: string; to?: string; action?: string }) {
  return <div className="container inner-page">
    <EmptyState title={title} description="请从对应大厅或订单列表重新打开。"
      action={<Link to={to} className="button button--primary">{action}<ArrowRight size={17} /></Link>} />
  </div>
}

export function ServiceDetailPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const offers = getProductOffers(id)
  if (!offers.length) return <MissingPage title="未找到这项服务" />
  const clubId = params.get('club')
  const local = getProductOffers(id, clubId ?? undefined)
  const initial = local.find(({ id }) => id === params.get('offer')) ?? cheapestOffer(local.length ? local : offers).offer
  const locked = Boolean(local.length && clubId && (params.get('scope') === 'club' || !params.has('offer')))
  return <ServiceDetail key={id + params.toString()} offers={locked ? local : offers} initial={initial} locked={locked} />
}

function ServiceDetail({ offers, initial, locked }: { offers: Offer[]; initial: Offer; locked: boolean }) {
  const [clubId, setClubId] = useState(initial.clubId)
  const [offerId, setOfferId] = useState(initial.id)
  const [planId, setPlanId] = useState('')
  const [size, setSize] = useState<FormationSize>()
  const available = offers.filter((offer) => offer.clubId === clubId)
  const offer = available.find(({ id }) => id === offerId) ?? cheapestOffer(available).offer
  const { service } = offer
  const club = getClub(clubId)!
  const suggested = cheapestOffer([offer])
  const plan = service.plans.find(({ id }) => id === planId) ?? suggested.plan
  const rate = plan.rates.find((item) => item.size === (size ?? suggested.rate.size)) ?? plan.rates[0]
  const maps = mapsForPlan(service.maps, plan)

  function choose(next: Offer) {
    setClubId(next.clubId)
    setOfferId(next.id)
    setPlanId('')
    setSize(undefined)
  }

  return (
    <div className="container inner-page detail-page">
      <Breadcrumb to={locked ? '/clubs/' + initial.clubId : '/services'} parent={locked ? getClub(initial.clubId)!.name : '点单大厅'} current={service.name} />
      <div className="detail-grid">
        <div>
          <div className="service-detail-hero">
            <img src={assetPath(service.cover)} alt="" width="800" height="450" />
            <div><span className="detail-mode">{offer.branch.name} <i /> {service.category}</span><h1>{service.name}</h1><p>{service.summary}</p></div>
          </div>
          <section className="detail-section">
            <h2>玩法与结算</h2>
            <ul className="includes-list">
              {[offer.rules.notice, offer.rules.play, offer.rules.settlement].map((line) => <li key={line}><Check size={17} />{line}</li>)}
            </ul>
            <div className="skill-tags" aria-label="适用地图">{maps.map((map) => <span key={map.name}><MapPin size={13} />
              {map.name}{map.difficulties ? ' · ' + map.difficulties.join('/') : ''}</span>)}</div>
          </section>
          <section className="detail-section">
            <h2>可选陪玩</h2>
            <div className="eligible-list">{offer.roster.map((item) => (
              <Link className="eligible-player" key={item.id} to={'/players/' + item.id}>
                <img src={assetPath(item.portrait)} alt="" width="44" height="44" />
                <span><strong>{item.name}</strong><small>{item.rank}</small></span>
                <Status status={item.status} /><ArrowRight size={16} />
              </Link>
            ))}</div>
          </section>
        </div>
        <aside className="booking-panel offer-detail-panel" aria-label="选择服务套餐">
          <h2>选择套餐</h2>
          {locked ? <p>{club.name}</p> : <label className="field"><span>所属俱乐部</span>
            <SelectControl value={clubId} onChange={(event) => choose(cheapestOffer(offers.filter((item) => item.clubId === event.target.value)).offer)}>
              {[...new Set(offers.map((item) => item.clubId))].map((clubId) =>
                <option key={clubId} value={clubId}>{getClub(clubId)?.name}</option>)}
            </SelectControl>
          </label>}
          {available.length > 1 ? <label className="field"><span>地图及服务等级</span>
            <SelectControl value={offer.id} onChange={(event) => {
              const next = available.find(({ id }) => id === event.target.value)
              if (next) choose(next)
            }}>
              {available.map((item) => <option key={item.id} value={item.id}>{offerPath(item).slice(0, 2).join(' · ')}</option>)}
            </SelectControl>
          </label> : <p>{offerPath(offer).slice(0, 2).join(' · ')}</p>}
          <PlanPicker plans={service.plans} value={plan.id} formation={rate.size} onChange={setPlanId} />
          <FormationSelect plan={plan} value={rate.size} onChange={setSize} />
          <div className="booking-total">
            <div><span>套餐合计</span><small>{money(rate.price)} / {plan.unit === 'package' ? '整套' : priceBasisUnit(rate.basis)}</small></div>
            <strong className="price">{money(quoteRate(rate, 1).fen)}</strong>
          </div>
          <BookingLink to={checkoutUrl(service, undefined, plan, club, rate.size, locked ? 'club' : 'global', offer.id)}
            className="button button--primary button--block">{locked ? '自助下单' : '立即下单'} <ArrowRight size={17} /></BookingLink>
        </aside>
      </div>
    </div>
  )
}

export function PlayerDetailPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const player = getPlayer(id)
  return player ? <PlayerDetail player={player} requestedMode={params.get('mode')} /> :
    <MissingPage title="未找到这位陪玩" to="/players" action="返回陪玩大厅" />
}

function PlayerDetail({ player, requestedMode }: { player: Player; requestedMode: string | null }) {
  const club = getClub(player.clubId)!
  const offers = playerDemandOffers(player)
  const featured = cheapestOffer(offers.filter(({ service }) => service.mode === requestedMode)) ?? cheapestOffer(offers)
  const products = [...new Set(offers.map(({ service }) => service.name))]
  const skillMaps = [...new Set(offers.flatMap(({ service }) => service.maps.map(({ name }) => name)))]
  const skillTiers = [...new Set(offers.map(({ tier }) => tier))].filter((tier) => tier !== 'field')

  return (
    <div className="container inner-page detail-page">
      <Breadcrumb to="/players" parent="陪玩大厅" current={player.name} />
      <div className="detail-grid">
        <div>
          <div className="player-detail-hero">
            <img src={assetPath(player.portrait)} alt={player.name + '使用的三角洲行动干员头像'} width="508" height="508" />
            <div className="player-identity">
              <Status status={player.status} />
              <h1>{player.name}<span>{player.handle}</span></h1>
              <p className="detail-mode">{player.rank}<i />{player.modes.join(' / ')}</p>
              <Link className="text-link" to={'/clubs/' + club.id}>{club.name}<ArrowRight size={15} /></Link>
              <div className="profile-stats"><div><strong>{products.length}</strong><span>可选服务</span></div>
                <div><strong>{skillMaps.length}</strong><span>覆盖地图</span></div>
              </div>
              <FavoriteButton player={player} withText />
            </div>
          </div>
          <section className="detail-section player-skill-panel">
            <h2><Crosshair size={21} />游戏技能卡</h2>
            <p>{player.intro}</p>
            <div className="player-skill-item"><strong>服务考核</strong><span>{skillTiers.length ? skillTiers.map((tier) => tiers[tier]).join('、') : '组队服务'}</span></div>
            <div className="player-skill-item"><strong>服务地图</strong><span>{skillMaps.join('、') || '随游戏匹配'}</span></div>
            <div className="player-skill-item"><strong>服务类型</strong><span>{[...new Set(offers.map(({ service }) => service.category))].join('、')}</span></div>
            <div className="skill-tags">{player.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>
          </section>
          <section className="detail-section player-feedback">
            <h2>陪玩评价</h2>
            <div><MessageSquareText size={19} /><p>暂无已核验评价。</p></div>
          </section>
        </div>
        <aside className="booking-panel player-booking-panel" aria-label="指定陪玩点单">
          <h2>指定陪玩</h2>
          <div className="player-featured-offer">
            <span>起价</span><PackagePrice plan={featured.plan} rate={featured.rate} from />
            <strong>{featured.service.name}</strong>
            <small>{offerPath(featured.offer).slice(0, 2).join(' · ')} · {formatDuration(featured.plan.unit, featured.plan.amount)}</small>
          </div>
          <BookingLink to={offerBookingUrl(featured.offer, 'player', player)} className="button button--primary button--block">
            立即下单 <ArrowRight size={18} />
          </BookingLink>
          <ClubSupport name={club.name} label="沟通指引" />
        </aside>
      </div>
    </div>
  )
}
