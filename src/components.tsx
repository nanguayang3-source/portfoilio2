import { useState } from 'react'
import type { FormEvent, ReactNode, SelectHTMLAttributes } from 'react'
import {
  ArrowRight, ChevronDown, ChevronRight, ClipboardList, Heart, House, LayoutGrid, Search,
  Trophy, UserRound, UsersRound,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { LinkProps, Path } from 'react-router-dom'
import { assetPath } from './asset-path'
import {
  checkoutUrl, eligiblePlayers, formatDuration, formationNames, getClub, money, packageTotal, priceBasisUnit,
  serviceListing, statusLabels,
} from './catalog'
import type { Club, FormationRate, Mode, Plan, Player, Service } from './catalog'
import { useClub } from './club'
import { cheapestOffer, offerBookingUrl, playerDemandOffers } from './demand-catalog'
import type { Offer } from './demand-catalog'

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="灰域俱乐部首页">
      <img src={assetPath('/mark.svg')} width="40" height="40" alt="" />
      <span className="brand-name">
        <strong>灰域俱乐部</strong>
        <span>GRAY SECTOR CLUB</span>
      </span>
    </Link>
  )
}

const navigation = [
  { href: '/', label: '首页', icon: House },
  { href: '/services', label: '点单大厅', icon: LayoutGrid },
  { href: '/clubs', label: '俱乐部', icon: Trophy },
  { href: '/players', label: '陪玩大厅', icon: UsersRound },
]

export function Header({ route: displayed }: { route: Partial<Path> }) {
  const { pathname = '/', search = '' } = displayed
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const isClubs = pathname === '/' && new URLSearchParams(search).get('section') === 'clubs'
  const isOrders = pathname.startsWith('/orders/') || pathname.startsWith('/order-success/') ||
    (pathname === '/account' && new URLSearchParams(search).get('tab') === 'orders')
  const route = pathname === '/checkout' ? '/services' : '/' + (pathname.split('/')[1] ?? '')
  const active = isClubs ? '/clubs' : route

  function searchServices(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = query.trim()
    navigate(trimmed ? '/services?' + new URLSearchParams({ q: trimmed }).toString() : '/services')
    setQuery('')
  }

  return (
    <header className={'site-head' + (pathname === '/' ? ' site-head--home' : '')}>
      <button className="skip-link" onClick={() => document.getElementById('main-content')?.focus()}>
        跳到主要内容
      </button>
      <div className="container head-inner">
        <Brand />
        <nav className="site-nav" aria-label="主导航">
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link key={href} to={href} aria-current={active === href ? 'page' : undefined}><Icon size={16} />{label}</Link>
          ))}
        </nav>
        <div className="head-actions">
          <form className="header-search" onSubmit={searchServices}>
            <button type="submit" aria-label="提交服务搜索"><Search size={17} /></button>
            <input type="search" aria-label="全站服务搜索" placeholder="搜索服务、玩法或地图" value={query} onChange={(event) => setQuery(event.target.value)} />
          </form>
          <Link to="/account?tab=orders" className="orders-link" aria-current={isOrders ? 'page' : undefined} aria-label="我的订单">
            <ClipboardList size={17} />
            <span>我的订单</span>
          </Link>
          <Link to="/account" className="account-link icon-button" aria-label="个人中心" title="个人中心" aria-current={pathname === '/account' && !isOrders ? 'page' : undefined}>
            <UserRound size={18} />
            <span>个人中心</span>
          </Link>
        </div>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <Brand />
        <p>三角洲行动陪玩 · 烽火地带与全面战场</p>
        <nav aria-label="页脚导航">
          <Link to="/services">点单大厅</Link>
          <Link to="/clubs">俱乐部</Link>
          <Link to="/players">陪玩大厅</Link>
          <Link to="/account?tab=orders">订单记录</Link>
        </nav>
      </div>
    </footer>
  )
}

export function PageHeading({ title, description, aside }: { title: string; description?: string; aside?: ReactNode }) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {aside}
    </div>
  )
}

export function Breadcrumb({ to, parent, current }: { to: string; parent: string; current: string }) {
  return (
    <nav className="breadcrumb" aria-label="当前位置">
      <Link to={to}>{parent}</Link>
      <ChevronRight size={14} aria-hidden="true" />
      <span aria-current="page">{current}</span>
    </nav>
  )
}

export function Status({ status }: { status: Player['status'] }) {
  return <span className={'status-pill status-' + status}><i />{statusLabels[status]}</span>
}

export function FavoriteButton({ player, withText = false }: { player: Player; withText?: boolean }) {
  const { favorites, toggleFavorite } = useClub()
  const saved = favorites.includes(player.id)
  const label = (saved ? '取消收藏' : '收藏') + player.name
  const className = withText ? 'button button--quiet favorite-button' : 'icon-button favorite-button'
  return (
    <button type="button" className={className} aria-pressed={saved} aria-label={label} title={label} onClick={() => toggleFavorite(player.id, player.name)}>
      <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
      {withText && (saved ? '已收藏' : '收藏陪玩')}
    </button>
  )
}

export function BookingLink(props: LinkProps) {
  const { pathname, search } = useLocation()
  return <Link {...props} state={{ bookingFrom: pathname + search }} />
}

export function PackagePrice({ plan, rate, from = false }: { plan: Plan; rate: FormationRate; from?: boolean }) {
  const unit = priceBasisUnit(rate.basis)
  const total = packageTotal(rate.price, rate.basis, rate.size)
  const caption = (rate.basis === 'per-team' || rate.size > 1 ? formationNames[rate.size] + ' · ' : '') +
    (plan.unit === 'package' ? '整套' : (total !== rate.price ? money(rate.price) + '/' + unit : '每' + unit) +
      ' · ' + formatDuration(plan.unit, plan.amount))
  return (
    <span className="price package-price">
      <span>{money(total)}{from && <small> 起</small>}</span>
      <small className="package-price-unit">{caption}</small>
    </span>
  )
}

export function PlayerCard({ player, mode }: { player: Player; mode?: Mode }) {
  const href = '/players/' + player.id + (mode ? '?mode=' + encodeURIComponent(mode) : '')
  const club = getClub(player.clubId)
  const offers = playerDemandOffers(player).filter(({ service }) => !mode || service.mode === mode)
  const choice = cheapestOffer(offers)
  return (
    <article className="player-card">
      <div className="player-media">
        <Link to={href} aria-label={'查看' + player.name + '的资料'}>
          <img src={assetPath(player.portrait)} alt="" loading="lazy" width="508" height="508" />
        </Link>
        <Status status={player.status} />
        <FavoriteButton player={player} />
      </div>
      <div className="player-card-body">
        <div className="player-card-head">
          <h3><Link to={href}>{player.name}<span>{player.handle}</span></Link></h3>
          <span className="player-offer-count">{new Set(offers.map(({ service }) => service.id)).size} 项服务</span>
        </div>
        <p className="player-card-mode">{player.rank}<span />{player.modes.join(' / ')}</p>
        <p className="player-card-club">{club?.name} · {player.maps[0]}</p>
        <div className="player-card-foot">
          {choice && <PackagePrice plan={choice.plan} rate={choice.rate} from />}
          {choice && <BookingLink to={offerBookingUrl(choice.offer, 'player', player)} className="button button--mini"
            aria-label={'向' + player.name + '下单'}>立即下单 <ArrowRight size={14} /></BookingLink>}
        </div>
      </div>
    </article>
  )
}

export interface FeaturedService {
  badge: string
  description: string
  tone: 'orange' | 'gold' | 'olive' | 'sand'
}

export function ServiceCard({ service, featured, club, offer }: {
  service: Service; featured?: FeaturedService; club?: Club; offer?: Offer
}) {
  const params = new URLSearchParams()
  if (offer) params.set('offer', offer.id)
  if (club || offer) params.set('club', club?.id ?? offer!.clubId)
  if (club) params.set('scope', 'club')
  const href = '/services/' + service.id + (params.size ? '?' + params.toString() : '')
  const listing = offer ? { ...cheapestOffer([offer]), club: getClub(offer.clubId)! } : serviceListing(service, club?.id)
  if (!listing) return null
  const roster = featured ? eligiblePlayers(listing.service, listing.club.id) : []

  return (
    <article className={'service-card' + (featured ? ' service-card--featured' : '')} data-tone={featured?.tone}>
      <Link to={href} className="service-cover" aria-label={'查看' + service.name + '的详情'}>
        <img src={assetPath(service.cover)} alt="" loading="lazy" width="800" height="450" />
        <span className="service-cover-tag">{featured?.badge ?? service.category}</span>
      </Link>
      <div className="service-card-body">
        {!featured && <span className="service-mode">{service.mode}</span>}
        <h3><Link to={href}>{service.name}</Link></h3>
        <p>{featured?.description ?? service.summary}</p>
        {featured && (
          <div className="featured-service-roster">
            {roster[0] && <img src={assetPath(roster[0].portrait)} alt="" width="14" height="14" loading="lazy" />}
            <span>{service.category} · {service.mode}</span>
          </div>
        )}
        <div className="service-card-foot">
          <PackagePrice plan={listing.plan} rate={listing.rate} from />
          <div>
            {!featured && <Link to={href} className="text-link" aria-label={service.name + '详情'}>详情</Link>}
            <BookingLink to={checkoutUrl(listing.service, undefined, listing.plan, listing.club, listing.rate.size,
              club ? 'club' : 'global', offer?.id)} className="button button--mini" aria-label={'下单 ' + service.name}>
              {featured ? '立即下单' : <>下单 <ArrowRight size={15} /></>}
            </BookingLink>
          </div>
        </div>
      </div>
    </article>
  )
}

export function EmptyState({ title, description, action, icon }: { title: string; description: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon ?? <Search size={24} />}</div>
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  )
}

export function SelectControl({ children, className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={'select-control ' + className}>
      <select {...props}>{children}</select>
      <ChevronDown size={15} aria-hidden="true" />
    </span>
  )
}

export function KeyValues({ rows }: { rows: ReadonlyArray<readonly [string, ReactNode]> }) {
  return (
    <dl className="key-values">
      {rows.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  )
}
