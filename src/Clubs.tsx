import { useEffect, useId, useState } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'
import { ArrowRight, ClipboardList, Search, Trophy, UsersRound } from 'lucide-react'
import { Link, useNavigationType, useParams, useSearchParams } from 'react-router-dom'
import { assetPath } from './asset-path'
import { categories, checkoutUrl, clubs, formatFormation, getClub, getClubPlayers, modes, statusLabels } from './catalog'
import type { Category, Club, Player } from './catalog'
import { BookingLink, Breadcrumb, EmptyState, PackagePrice, PageHeading, PlayerCard, SelectControl } from './components'
import { branches, cheapestOffer, clubDemandOffers, offerUnit, tiers } from './demand-catalog'
import type { Offer } from './demand-catalog'
import { MissingPage } from './Details'
import { ClubSupport } from './Support'
import './clubs.css'

export function ClubMark({ mark, size = 42 }: { mark: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 42 42" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d={mark} /></svg>
}

function clubColor(club: Club): CSSProperties {
  return { '--club-accent': club.accent } as CSSProperties
}

function matchesSearch(query: string, fields: string[]) {
  const text = fields.join(' ').toLowerCase()
  return query.trim().toLowerCase().split(/\s+/).every((word) => text.includes(word))
}

function availableCount(members: Player[]) {
  return members.filter((member) => member.status === 'online').length
}

function ClubSearch({ value, placeholder, onChange }: { value: string; placeholder: string; onChange: (value: string) => void }) {
  return (
    <label className="search-box club-search">
      <Search size={16} aria-hidden="true" />
      <input type="search" value={value} aria-label={placeholder} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

function ClearFilters({ onClick }: { onClick: () => void }) {
  return <button type="button" className="text-link reset-filters" onClick={onClick}>清除筛选</button>
}

const directory = clubs.map((club) => {
  const members = getClubPlayers(club.id)
  const offers = clubDemandOffers(club.id)
  const types = categories.filter((category) => offers.some(({ service }) => service.category === category))
  return { club, members, offers, types }
})

function ClubDirectoryCard({ entry, available }: { entry: typeof directory[number]; available: number }) {
  const { club, members, types } = entry
  const heading = useId()
  return (
    <article className="club-directory-card" style={clubColor(club)}>
      <Link className="club-directory-link" to={'/clubs/' + club.id} aria-labelledby={heading} aria-describedby={heading + '-roster'}>
        <div className="club-directory-cover">
          <img src={assetPath(club.cover)} alt="" width="760" height="520" loading="lazy" />
          <span className="club-crest"><ClubMark mark={club.mark} size={36} /></span>
          <div className="club-directory-copy">
            <h2 id={heading}>{club.name}</h2>
            <p>{club.description}</p>
          </div>
        </div>
        <div className="club-directory-info">
          <div className="club-directory-roster" id={heading + '-roster'}>
            <span className="club-availability" data-available={available > 0}><i aria-hidden="true" />{available} 人可接单</span>
            <span><UsersRound size={14} aria-hidden="true" />{members.length} 位陪玩</span>
          </div>
          <div className="club-directory-foot">
            <ul className="club-type-tags" aria-label="服务类型">
              {types.map((category) => <li key={category}>{category}</li>)}
            </ul>
            <span className="club-directory-arrow" aria-hidden="true"><ArrowRight size={16} /></span>
          </div>
        </div>
      </Link>
    </article>
  )
}

export function ClubsLobby() {
  const [params, setParams] = useSearchParams()
  const navigationType = useNavigationType()
  const urlQuery = params.get('q') ?? ''
  const [query, setQuery] = useState(urlQuery)
  const category = categories.find((item) => item === params.get('category')) ?? ''
  const mode = modes.find((item) => item === params.get('mode')) ?? ''
  const onlyAvailable = params.get('available') === '1'
  const filtered = Boolean(query || category || mode || onlyAvailable)
  const results = directory.flatMap((entry) => {
    const { club, offers, members } = entry
    const matching = offers.filter(({ service }) => (!category || service.category === category) && (!mode || service.mode === mode))
    const available = availableCount(members.filter((member) => matching.some(({ roster }) => roster.some(({ id }) => id === member.id))))
    const fields = [club.name, club.description, ...matching.flatMap(({ branch, service }) => [
      branch.name, branch.aliases, service.name, service.category, service.mode, ...service.maps.map(({ name }) => name),
    ])]
    return matching.length && (!onlyAvailable || available > 0) && matchesSearch(query, fields) ? [{ entry, available }] : []
  })

  useEffect(() => {
    if (navigationType === 'POP') setQuery(urlQuery)
  }, [navigationType, urlQuery])

  function setFilter(name: string, value: string) {
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      if (value) next.set(name, value)
      else next.delete(name)
      return next
    }, { replace: true })
  }

  function clear() {
    setQuery('')
    setParams({}, { replace: true })
  }

  function search(value: string) {
    setQuery(value)
    setFilter('q', value)
  }

  return (
    <div className="container inner-page club-lobby">
      <PageHeading title="俱乐部大厅" description="按擅长玩法与接单状态，找到合适的俱乐部。" />
      <div className="club-directory-toolbar">
        <div className="filter-types" role="group" aria-label="俱乐部服务类型">
          <button className="filter-chip" type="button" aria-pressed={!category} onClick={() => setFilter('category', '')}>全部类型</button>
          {categories.map((item) => (
            <button key={item} className="filter-chip" type="button" aria-pressed={category === item} onClick={() => setFilter('category', item)}>{item}</button>
          ))}
        </div>
        <div className="club-directory-controls">
          <SelectControl aria-label="俱乐部游戏模式" value={mode} onChange={(event) => setFilter('mode', event.target.value)}>
            <option value="">全部模式</option>
            {modes.map((item) => <option key={item}>{item}</option>)}
          </SelectControl>
          <button className="filter-chip club-available-filter" type="button" aria-pressed={onlyAvailable}
            onClick={() => setFilter('available', onlyAvailable ? '' : '1')}>仅看可接单</button>
          <ClubSearch value={query} placeholder="搜索俱乐部或玩法" onChange={search} />
        </div>
      </div>
      <div className="results-line">
        <span aria-live="polite">共 <strong>{results.length}</strong> 家俱乐部</span>
        {filtered && results.length > 0 && <ClearFilters onClick={clear} />}
      </div>
      {results.length > 0 ? (
        <div className="club-directory-grid filter-results" key={params.toString()}>
          {results.map(({ entry, available }) => <ClubDirectoryCard key={entry.club.id} entry={entry} available={available} />)}
        </div>
      ) : <EmptyState title="没有匹配的俱乐部" description="试试其他关键词，或清除服务类型和接单状态筛选。" action={<ClearFilters onClick={clear} />} icon={<Trophy size={23} />} />}
    </div>
  )
}

function ClubServices({ offers }: { offers: Offer[] }) {
  const id = useId()
  const groups = categories.map((category) => ({ category, offers: offers.filter(({ service }) => service.category === category) }))
    .filter((group) => group.offers.length)
  const [active, setActive] = useState<Category>(groups[0]?.category ?? categories[0])

  const activeIndex = groups.findIndex(({ category }) => active === category)

  function navigateTabs(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = groups.length - 1
    let next: number
    switch (event.key) {
      case 'ArrowLeft': next = index === 0 ? last : index - 1; break
      case 'ArrowRight': next = index === last ? 0 : index + 1; break
      case 'Home': next = 0; break
      case 'End': next = last; break
      default: return
    }
    event.preventDefault()
    setActive(groups[next].category)
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus()
  }

  return (
    <section id="club-quotes" className="club-detail-section club-services" aria-labelledby={id + '-heading'}>
      <h2 id={id + '-heading'}>服务与报价</h2>
      <div className="mode-tabs club-service-tabs" role="tablist" aria-labelledby={id + '-heading'}>
        {groups.map(({ category, offers: items }, index) => (
          <button key={category} type="button" role="tab" id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`}
            aria-selected={active === category} tabIndex={active === category ? 0 : -1}
            onClick={() => setActive(category)} onKeyDown={(event) => navigateTabs(event, index)}>
            {category}<span aria-hidden="true">{items.length}</span>
          </button>
        ))}
      </div>
      {groups.map(({ category, offers: items }, index) => (
        <div key={category} className="club-service-panel" id={`${id}-panel-${index}`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`}
          tabIndex={0} hidden={active !== category}>
          {activeIndex === index && <ClubQuoteTable offers={items} />}
        </div>
      ))}
    </section>
  )
}

const quotePageSize = 8
const initialQuoteFilters = { query: '', branch: '', tier: '', unit: '', sort: '' }

function ClubQuoteTable({ offers }: { offers: Offer[] }) {
  const [filters, setFilters] = useState(initialQuoteFilters)
  const [page, setPage] = useState(1)
  const availableBranches = branches.filter((branch) => offers.some((offer) => offer.branch.id === branch.id))
  const availableTiers = Object.entries(tiers).filter(([tier]) => offers.some((offer) => offer.tier === tier && (!filters.branch || offer.branch.id === filters.branch)))
  const results = offers.flatMap((offer) => {
    const { branch, tier, service } = offer
    if (filters.branch && branch.id !== filters.branch || filters.tier && tier !== filters.tier) return []
    if (!matchesSearch(filters.query, [branch.name, branch.aliases, tiers[tier], service.name, ...service.maps.map(({ name }) => name)])) return []
    const plans = service.plans.filter(({ unit }) => !filters.unit || unit === filters.unit)
    if (!plans.length) return []
    return [{ offer, price: cheapestOffer([{ ...offer, service: { ...service, plans } }]) }]
  })
  if (filters.sort) results.sort((left, right) => (left.price.total - right.price.total) * (filters.sort === 'low' ? 1 : -1))
  const pages = Math.ceil(results.length / quotePageSize)

  function update(name: keyof typeof filters, value: string) {
    setFilters((previous) => ({ ...previous, ...(name === 'branch' ? { tier: '' } : {}), [name]: value }))
    setPage(1)
  }

  return (
    <>
      <div className="club-quote-filters">
        <ClubSearch value={filters.query} placeholder="搜索服务、地图或等级" onChange={(value) => update('query', value)} />
        <SelectControl aria-label="地图或玩法" value={filters.branch} onChange={(event) => update('branch', event.target.value)}>
          <option value="">地图或玩法</option>
          {availableBranches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
        </SelectControl>
        <SelectControl aria-label="服务等级" value={filters.tier} onChange={(event) => update('tier', event.target.value)}>
          <option value="">全部等级</option>
          {availableTiers.map(([id, name]) => <option value={id} key={id}>{name}</option>)}
        </SelectControl>
        <SelectControl aria-label="计价单位" value={filters.unit} onChange={(event) => update('unit', event.target.value)}>
          <option value="">全部计价方式</option>
          {(['hour', 'round', 'package'] as const).map((unit) => <option key={unit} value={unit}>{offerUnit(unit)}</option>)}
        </SelectControl>
        <SelectControl aria-label="报价排序" value={filters.sort} onChange={(event) => update('sort', event.target.value)}>
          <option value="">默认排序</option><option value="low">价格从低到高</option><option value="high">价格从高到低</option>
        </SelectControl>
      </div>
      <div className="results-line club-quote-count" aria-live="polite"><span>共 <strong>{results.length}</strong> 项报价</span></div>
      {results.length ? <>
        <div className="club-quote-table" role="region" aria-label="俱乐部报价表" tabIndex={0}>
          <table>
            <thead><tr><th scope="col">地图 / 等级</th><th scope="col">服务与规格</th><th scope="col">套餐起价</th><th scope="col">下单</th></tr></thead>
            <tbody className="filter-results" key={JSON.stringify([filters, page])}>
              {results.slice((page - 1) * quotePageSize, page * quotePageSize).map(({ offer, price }) => {
                const query = new URLSearchParams({ club: offer.clubId, offer: offer.id, scope: 'club' })
                const url = checkoutUrl(offer.service, undefined, price.plan, getClub(offer.clubId), price.rate.size, 'club', offer.id)
                return <tr key={offer.id}>
                  <td><strong>{offer.branch.name}</strong><small>{tiers[offer.tier]}</small></td>
                  <td><Link className="club-quote-name" to={'/services/' + offer.service.id + '?' + query}>{offer.service.name}</Link>
                    <small>{offerUnit(price.plan.unit)} · {price.plan.rates.map(({ size }) => formatFormation(size)).join(' / ')}</small></td>
                  <td><PackagePrice plan={price.plan} rate={price.rate} from={price.plan.rates.length > 1} /></td>
                  <td><BookingLink className="button button--quiet" to={url}>下单 <ArrowRight size={14} aria-hidden="true" /></BookingLink></td>
                </tr>
              })}
            </tbody>
          </table>
        </div>
        {pages > 1 && <nav className="quote-pagination" aria-label="报价翻页">
          <button type="button" className="button button--quiet" disabled={page === 1} onClick={() => setPage(page - 1)}>上一页</button>
          <span aria-live="polite">{page} / {pages}</span>
          <button type="button" className="button button--quiet" disabled={page === pages} onClick={() => setPage(page + 1)}>下一页</button>
        </nav>}
      </> : <EmptyState title="没有匹配的报价" description="可以换个关键词，或放宽地图和计价条件。"
        action={<ClearFilters onClick={() => { setFilters(initialQuoteFilters); setPage(1) }} />} />}
    </>
  )
}

function ClubRules({ club, orderUrl }: { club: Club; orderUrl: string }) {
  return (
    <div className="club-info-rail">
      <section id="club-announcement" className="club-rules" aria-labelledby="club-announcement-heading">
        <h2 id="club-announcement-heading">俱乐部公告</h2>
        <p>{club.description}。店内报价按玩法、等级和阵容区分，套餐适用范围可在详情页查看。</p>
      </section>
      <aside id="club-rules" className="club-rules" aria-labelledby="club-rules-heading">
        <h2 id="club-rules-heading"><ClipboardList size={20} aria-hidden="true" />下单须知与售后</h2>
        <ol>
          <li><strong>选套餐和阵容</strong><p>按玩法核对地图、单陪或双陪报价，以及按人或按组计价。</p></li>
          <li><strong>填游戏信息</strong><p>填写区服和游戏昵称，任务、配装和开麦偏好可以写在备注里。</p></li>
          <li><strong>核对账单</strong><p>在订单详情查看状态，用订单编号在钱包明细中核对灰域币变动。</p></li>
        </ol>
        <ClubSupport name={club.name} actionUrl={orderUrl} label="查看售后指引" initialQuestion={2} />
      </aside>
    </div>
  )
}

function ClubMembers({ members }: { members: Player[] }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const results = members.filter((player) => (!status || player.status === status)
    && matchesSearch(query, [player.name, player.handle, player.rank, player.intro, ...player.modes, ...player.skills, ...player.maps]),
  )

  function clear() {
    setQuery('')
    setStatus('')
  }

  return (
    <section id="club-members" className="club-detail-section club-members" aria-labelledby="club-members-heading">
      <div className="club-members-heading">
        <h2 id="club-members-heading">陪玩成员</h2>
        <div className="club-directory-controls">
          <SelectControl aria-label="接单状态" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">全部接单状态</option>
            {Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </SelectControl>
          <ClubSearch value={query} placeholder="搜索昵称、打法或地图" onChange={setQuery} />
        </div>
      </div>
      <div className="results-line">
        <span aria-live="polite">共 <strong>{results.length}</strong> 位陪玩</span>
        {(query || status) && results.length > 0 && <ClearFilters onClick={clear} />}
      </div>
      {results.length > 0 ? <div className="player-grid filter-results" key={query + status}>
        {results.map((player) => <PlayerCard key={player.id} player={player} />)}
      </div> : <EmptyState title="没有匹配的陪玩" description="试试其他关键词，或查看全部接单状态。" action={<ClearFilters onClick={clear} />} />}
    </section>
  )
}

export function ClubDetailPage() {
  const { id } = useParams()
  const club = getClub(id)
  return club ? <ClubDetail key={club.id} club={club} /> : <MissingPage title="未找到这家俱乐部" to="/clubs" action="返回俱乐部大厅" />
}

function ClubDetail({ club }: { club: Club }) {
  const members = getClubPlayers(club.id)
  const offers = clubDemandOffers(club.id)
  const available = availableCount(members)
  const orderUrl = checkoutUrl(undefined, undefined, undefined, club, undefined, 'club')

  return (
    <div className="container inner-page club-detail" style={clubColor(club)}>
      <Breadcrumb to="/clubs" parent="俱乐部大厅" current={club.name} />
      <div className="club-detail-hero">
        <img src={assetPath(club.cover)} alt="" width="760" height="520" fetchPriority="high" />
        <div className="club-detail-intro">
          <div className="club-detail-brand">
            <span className="club-crest"><ClubMark mark={club.mark} size={46} /></span>
            <div><h1>{club.name}</h1><p>{club.description}</p></div>
          </div>
          <p>{club.intro}</p>
        </div>
      </div>
      <div className="club-detail-dock">
        <dl className="club-detail-stats">
          <div><dt>可接单陪玩</dt><dd className="club-availability" data-available={available > 0}><i aria-hidden="true" />{available}</dd></div>
          <div><dt>陪玩成员</dt><dd>{members.length}</dd></div>
          <div><dt>俱乐部服务</dt><dd>{offers.length}</dd></div>
        </dl>
        <div className="club-detail-actions">
          <ClubSupport name={club.name} actionUrl={orderUrl} />
          <BookingLink className="button button--primary" to={orderUrl}>自助下单 <ArrowRight size={17} aria-hidden="true" /></BookingLink>
        </div>
      </div>
      <nav className="club-section-nav" aria-label="俱乐部栏目">
        {([['club-quotes', '服务与报价'], ['club-members', '陪玩成员'], ['club-announcement', '俱乐部公告'], ['club-rules', '下单与售后']] as const).map(([target, label]) =>
          <button key={target} type="button" className="text-link" onClick={() => document.getElementById(target)?.scrollIntoView({
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
          })}>{label}</button>
        )}
      </nav>
      <div className="club-offers-layout">
        <ClubServices offers={offers} />
        <ClubRules club={club} orderUrl={orderUrl} />
      </div>
      <ClubMembers members={members} />
    </div>
  )
}
