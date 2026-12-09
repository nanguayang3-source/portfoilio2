import { ArrowRight, ChevronLeft, ChevronRight, Search, SlidersHorizontal } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { categories, clubs, modes, players, statusLabels } from './catalog'
import type { Player } from './catalog'
import { EmptyState, PageHeading, PlayerCard, SelectControl, ServiceCard } from './components'
import { cheapestOffer, demandProducts, getProductOffers, offerPath, playerDemandOffers } from './demand-catalog'

const priceRanges = [
  { id: 'under-70', label: '¥70 以下', matches: (price: number) => price < 7000 },
  { id: '70-to-90', label: '¥70–90', matches: (price: number) => price >= 7000 && price <= 9000 },
  { id: 'over-90', label: '¥90 以上', matches: (price: number) => price > 9000 },
]

function useFilters() {
  const [params, setParams] = useSearchParams()
  function set(name: string, value: string) {
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      if (value) next.set(name, value)
      else next.delete(name)
      if (name !== 'page') next.delete('page')
      return next
    }, { replace: true })
  }
  return {
    get: (name: string) => params.get(name) ?? '',
    set,
    reset: () => setParams({}, { replace: true }),
  }
}

function ModeTabs({ active, onChange }: { active: string; onChange: (value: string) => void }) {
  return (
    <div className="mode-tabs" role="group" aria-label="游戏模式">
      <button type="button" aria-pressed={!active} onClick={() => onChange('')}>全部模式</button>
      {modes.map((mode) => (
        <button key={mode} type="button" aria-pressed={active === mode} onClick={() => onChange(mode)}>{mode}</button>
      ))}
    </div>
  )
}

function SearchBox({ value, onChange, title }: { value: string; onChange: (value: string) => void; title: string }) {
  return (
    <label className="search-box">
      <Search size={17} aria-hidden="true" />
      <input type="search" aria-label={title} placeholder={title} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

function ResetButton({ onClick }: { onClick: () => void }) {
  return <button type="button" className="text-link reset-filters" onClick={onClick}>清除筛选</button>
}

export function ServicesLobby() {
  const filters = useFilters()
  const query = filters.get('q')
  const mode = filters.get('mode')
  const category = filters.get('category')
  const price = filters.get('price')
  const range = priceRanges.find((item) => item.id === price)
  const results = demandProducts.flatMap(({ service }) => {
    if ((mode && service.mode !== mode) || (category && service.category !== category)) return []
    const choices = getProductOffers(service.id).filter((offer) => {
      const searchable = [service.name, service.category, service.mode, service.summary, offer.branch.aliases,
        ...offerPath(offer), ...offer.service.maps.map(({ name }) => name)].join(' ').toLowerCase()
      return query.trim().toLowerCase().split(/\s+/).every((term) => searchable.includes(term))
    })
    const result = cheapestOffer(choices)
    return result && (!range || range.matches(result.total)) ? [result] : []
  })
  const pageSize = 12
  const pages = Math.max(1, Math.ceil(results.length / pageSize))
  const page = Math.min(pages, Math.max(1, Number.parseInt(filters.get('page'), 10) || 1))

  return (
    <div className="container inner-page lobby">
      <PageHeading title="点单大厅" description="按玩法、地图或任务名称找服务。"
        aside={<Link to="/checkout?scope=global" className="button button--primary">全局快速下单 <ArrowRight size={16} /></Link>} />
      <ModeTabs active={mode} onChange={(value) => filters.set('mode', value)} />
      <div className="filter-bar">
        <div className="filter-types" role="group" aria-label="服务类型">
          <SlidersHorizontal size={16} aria-hidden="true" />
          <button className="filter-chip" type="button" aria-pressed={!category} onClick={() => filters.set('category', '')}>全部服务</button>
          {categories.map((item) => (
            <button key={item} type="button" className="filter-chip" aria-pressed={category === item} onClick={() => filters.set('category', item)}>{item}</button>
          ))}
        </div>
        <div className="filter-fields">
          <SelectControl aria-label="套餐起价" value={price} onChange={(event) => filters.set('price', event.target.value)}>
            <option value="">全部套餐起价</option>
            {priceRanges.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </SelectControl>
          <SearchBox title="搜索服务" value={query} onChange={(value) => filters.set('q', value)} />
        </div>
      </div>
      <div className="results-line">
        <span aria-live="polite">共 <strong>{results.length}</strong> 项服务</span>
        {(query || mode || category || price) && <ResetButton onClick={filters.reset} />}
      </div>
      {results.length ? <>
        <div className="service-grid filter-results" key={[query, mode, category, price, page].join('/')}>
          {results.slice((page - 1) * pageSize, page * pageSize).map(({ service, offer }) =>
            <ServiceCard key={service.id} service={service} offer={offer} />)}
        </div>
        <Pager page={page} pages={pages} onChange={(next) => filters.set('page', next > 1 ? String(next) : '')} />
      </> : <EmptyState title="没有匹配的服务" description="换个关键词，或放宽模式和价格范围。" action={<ResetButton onClick={filters.reset} />} />}
    </div>
  )
}

const playerSorts = [
  { id: 'availability', label: '可接单优先', compare: (a: Player, b: Player) => Number(b.status === 'online') - Number(a.status === 'online') },
  { id: 'price', label: '起价从低到高' },
  { id: 'coverage', label: '覆盖玩法较多', compare: (a: Player, b: Player) => b.modes.length - a.modes.length || b.maps.length - a.maps.length },
]

export function PlayersLobby() {
  const filters = useFilters()
  const query = filters.get('q')
  const mode = modes.find((item) => item === filters.get('mode'))
  const status = filters.get('status')
  const requestedSort = filters.get('sort')
  const sort = requestedSort === 'rating' ? 'availability' : requestedSort === 'completed' ? 'coverage' : requestedSort
  const club = clubs.find((item) => item.id === filters.get('club'))
  const results = players.filter((player) => {
    const offers = playerDemandOffers(player)
    const searchable = [player.name, player.handle, player.rank, ...player.maps, ...player.skills, ...offers.map(({ branch }) => branch.name)].join(' ').toLowerCase()
    return (!mode || offers.some(({ service }) => service.mode === mode))
      && (!status || player.status === status)
      && (!club || club.members.some((id) => id === player.id))
      && searchable.includes(query.trim().toLowerCase())
  })
  const sorting = playerSorts.find((item) => item.id === sort)
  if (sort === 'price') {
    const starting = (player: Player) => cheapestOffer(playerDemandOffers(player).filter(({ service }) => !mode || service.mode === mode))?.total ?? Infinity
    const prices = new Map(results.map((player) => [player.id, starting(player)]))
    results.sort((a, b) => prices.get(a.id)! - prices.get(b.id)!)
  }
  else if (sorting?.compare) results.sort(sorting.compare)
  const pageSize = 12
  const lastPage = Math.max(1, Math.ceil(results.length / pageSize))
  const page = Math.min(lastPage, Math.max(1, Number.parseInt(filters.get('page'), 10) || 1))
  const visible = results.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div className="container inner-page lobby lobby-players">
      <PageHeading title="陪玩大厅" description="按擅长玩法、接单状态和套餐起价筛选陪玩。" />
      <ModeTabs active={mode ?? ''} onChange={(value) => filters.set('mode', value)} />
      <div className="filter-bar">
        <div className="filter-types" role="group" aria-label="接单状态">
          <SlidersHorizontal size={16} aria-hidden="true" />
          <button className="filter-chip" type="button" aria-pressed={!status} onClick={() => filters.set('status', '')}>全部状态</button>
          {Object.entries(statusLabels).map(([value, label]) => (
            <button key={value} type="button" className="filter-chip" aria-pressed={status === value} onClick={() => filters.set('status', value)}>{label}</button>
          ))}
        </div>
        <div className="filter-fields">
          <SelectControl aria-label="陪玩排序" value={sort} onChange={(event) => filters.set('sort', event.target.value)}>
            <option value="">推荐排序</option>
            {playerSorts.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </SelectControl>
          <SearchBox title="搜索昵称或擅长打法" value={query} onChange={(value) => filters.set('q', value)} />
        </div>
      </div>
      <div className="results-line">
        <span aria-live="polite">{club && <span className="club-filter">{club.name}</span>}共 <strong>{results.length}</strong> 位陪玩</span>
        {(query || mode || status || sort || club) && <ResetButton onClick={filters.reset} />}
      </div>
      {results.length ? <>
        <div className="player-grid filter-results" key={[query, mode, status, sort, page].join('/')}>
          {visible.map((player) => <PlayerCard key={player.id} player={player} mode={mode} />)}
        </div>
        <Pager page={page} pages={lastPage} onChange={(next) => filters.set('page', next > 1 ? String(next) : '')} />
      </> : <EmptyState title="没有匹配的陪玩" description="试试其他昵称、模式或接单状态。" action={<ResetButton onClick={filters.reset} />} />}
    </div>
  )
}

function Pager({ page, pages, onChange }: { page: number; pages: number; onChange: (next: number) => void }) {
  if (pages < 2) return null
  function go(next: number) {
    onChange(next)
    window.scrollTo(0, 0)
  }
  return <nav className="player-pager" aria-label="列表分页">
    <button type="button" className="button button--quiet" disabled={page <= 1} onClick={() => go(page - 1)}><ChevronLeft size={16} />上一页</button>
    <span>{page} / {pages}</span>
    <button type="button" className="button button--quiet" disabled={page >= pages} onClick={() => go(page + 1)}>下一页<ChevronRight size={16} /></button>
  </nav>
}
