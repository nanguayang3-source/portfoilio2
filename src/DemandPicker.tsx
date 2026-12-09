import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, ChevronDown, ChevronRight, Crosshair, Search } from 'lucide-react'
import { categories, money } from './catalog'
import type { Category } from './catalog'
import { branches, cheapestOffer, offerPath, offerUnit, tierOrder, tiers } from './demand-catalog'
import type { Offer } from './demand-catalog'

const matches = (value: string, query: string) =>
  query.trim().toLowerCase().split(/\s+/).every((word) => value.toLowerCase().includes(word))

function DemandColumn({ title, query, setQuery, children }: {
  title: string; query: string; setQuery: (value: string) => void; children: ReactNode
}) {
  return (
    <section className="demand-column" aria-label={title}>
      <h3>{title}</h3>
      <label className="demand-search"><Search size={15} aria-hidden="true" />
        <input type="search" aria-label={'搜索' + title} placeholder={'搜索' + title} value={query}
          onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className="demand-items">{children}</div>
    </section>
  )
}

export function DemandPicker({ offers, selected, onChange }: {
  offers: Offer[]; selected: Offer; onChange: (offer: Offer) => void
}) {
  const [open, setOpen] = useState(false)
  const [category, setCategory] = useState<Category | ''>('')
  const [branchId, setBranchId] = useState<string>('')
  const [tierId, setTierId] = useState<string>('')
  const [branchQuery, setBranchQuery] = useState('')
  const [tierQuery, setTierQuery] = useState('')
  const [serviceQuery, setServiceQuery] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const visible = category ? offers.filter(({ service }) => service.category === category) : offers
  const availableBranches = branches.filter((branch) => visible.some((offer) => offer.branch.id === branch.id) &&
    matches(branch.name + ' ' + branch.aliases, branchQuery))
  const branchOffers = visible.filter((offer) => offer.branch.id === branchId)
  const availableTiers = tierOrder.filter((tier) => branchOffers.some((offer) => offer.tier === tier) && matches(tiers[tier], tierQuery))
  const services = branchOffers.filter(({ tier, service }) =>
    tier === tierId && matches(service.name + ' ' + service.summary, serviceQuery))

  function close(restoreFocus = false) {
    setOpen(false)
    if (restoreFocus) trigger.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open])

  function toggle() {
    if (open) return close()
    setCategory('')
    setBranchId(selected.branch.id)
    setTierId(selected.tier)
    setBranchQuery('')
    setTierQuery('')
    setServiceQuery('')
    setOpen(true)
  }

  return (
    <div ref={root} className="demand-picker" onKeyDown={(event) => {
      if (open && event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        close(true)
      }
    }}>
      <button ref={trigger} type="button" className="demand-trigger" aria-expanded={open} aria-controls={menuId}
        aria-label="选择游戏需求" onClick={toggle}>
        <Crosshair size={19} aria-hidden="true" />
        <span><small>游戏需求</small><strong>{offerPath(selected).join(' / ')}</strong></span>
        <ChevronDown size={17} className="demand-chevron" aria-hidden="true" />
      </button>
      <div id={menuId} className="demand-slider" data-open={open} aria-hidden={!open} inert={!open}>
        <div className="demand-slider-content">
          <div className="demand-panel" aria-label="三级需求菜单">
            <div className="demand-filter" role="group" aria-label="需求分类">
              {(['', ...categories] as const).map((item) => (
                <button key={item} className="filter-chip" type="button" aria-pressed={category === item} onClick={() => {
                  setCategory(item); setBranchId(''); setTierId(''); setBranchQuery(''); setTierQuery(''); setServiceQuery('')
                }}>{item || '全部需求'}</button>
              ))}
            </div>
            <div className="demand-columns">
              <DemandColumn title="游戏模式" query={branchQuery} setQuery={setBranchQuery}>
                {(['玩法', '地图'] as const).map((kind) => {
                  const group = availableBranches.filter((branch) => branch.kind === kind)
                  return group.length ? <div key={kind} className="demand-group">
                    <p>{kind === '玩法' ? '任务与玩法' : '烽火地图'}</p>
                    {group.map((branch) => <button type="button" key={branch.id} aria-pressed={branchId === branch.id}
                      onClick={() => { setBranchId(branch.id); setTierId(''); setTierQuery(''); setServiceQuery('') }}>
                      <span>{branch.name}</span><ChevronRight size={15} aria-hidden="true" />
                    </button>)}
                  </div> : null
                })}
                {!availableBranches.length && <p className="demand-empty">没有符合条件的模式。</p>}
              </DemandColumn>
              <DemandColumn title="等级" query={tierQuery} setQuery={setTierQuery}>
                {availableTiers.map((tier) => <button type="button" key={tier} aria-pressed={tierId === tier}
                  onClick={() => { setTierId(tier); setServiceQuery('') }}>
                  <span>{tiers[tier]}</span><ChevronRight size={15} aria-hidden="true" />
                </button>)}
                {!availableTiers.length && <p className="demand-empty">{branchId ? '没有符合条件的等级。' : '先选择游戏模式。'}</p>}
              </DemandColumn>
              <DemandColumn title="服务类型" query={serviceQuery} setQuery={setServiceQuery}>
                {services.map((offer) => {
                  const quote = cheapestOffer([offer])
                  return <button key={offer.id} type="button" aria-pressed={offer.id === selected.id} onClick={() => {
                    onChange(offer)
                    close(true)
                  }}>
                    <span>{offer.service.name}<small>{money(quote.total)} 起 · {offerUnit(quote.plan.unit)}</small></span>
                    {offer.id === selected.id ? <Check size={15} aria-hidden="true" /> : <ChevronRight size={15} aria-hidden="true" />}
                  </button>
                })}
                {!services.length && <p className="demand-empty">{tierId ? '没有符合条件的服务。' : '先选择等级。'}</p>}
              </DemandColumn>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
