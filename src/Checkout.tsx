import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  ArrowRight, Check, ChevronLeft, CircleDollarSign, ClipboardList, Gamepad2, Layers3, Minus, Plus, ShieldCheck, X,
} from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { assetPath } from './asset-path'
import { FormationSelect, PlanPicker, PlayerSelect } from './BookingOptions'
import { clubs, formatDuration, formatFormation, formatPlan, money, priceBasisUnit, regions, statusLabels } from './catalog'
import type { Difficulty, Region } from './catalog'
import {
  bookingOptions, bookingReviewKey, checkoutOrder, createDraft, normalizeDraft, restoreDraft, saveDraft,
} from './checkout-draft'
import type { Draft, Stage, VoicePreference } from './checkout-draft'
import { useClub } from './club'
import { Breadcrumb, EmptyState, KeyValues, PageHeading, SelectControl } from './components'
import {
  ARRANGEMENT_NOTICE, COIN_NAME, formatCoins, MAX_EXTRA_YUAN, maximumCopies, orderPriceRows, readExtraFen, rechargeUrl,
} from './commerce'
import { DemandPicker } from './DemandPicker'
import { offerPath } from './demand-catalog'
import type { Offer } from './demand-catalog'
import { ClubSupport } from './Support'
import './checkout-feedback.css'

const titles = { global: '全局快速下单', club: '自助下单', player: '指定陪玩下单' }
const stageNames = ['选择需求', '核对订单', '灰域币支付'] as const

export function CheckoutPage() {
  const [params] = useSearchParams()
  const entryParams = new URLSearchParams(params)
  entryParams.delete('draft')
  return <CheckoutEntry key={entryParams.toString()} search={params} />
}

function CheckoutEntry({ search }: { search: URLSearchParams }) {
  const { profile, orders } = useClub()
  const id = search.get('draft')
  const [initial] = useState(() => restoreDraft(id) ?? (
    id && search.size === 1 ? undefined : { draft: createDraft(search, profile), needsReview: false }
  ))
  const paid = orders.find((order) => order.id === id)
  if (paid) return <Navigate to={'/order-success/' + paid.id} replace />
  if (!initial?.draft) return <div className="container inner-page">
    <EmptyState title="这笔订单暂不可打开" description="可回到点单大厅重新选购，或前往我的订单查询。"
      action={<Link className="button button--primary" to="/services">返回点单大厅 <ArrowRight size={16} /></Link>} />
  </div>
  return <Checkout search={search} initial={initial.draft} needsReview={initial.needsReview} />
}

function BookingDialog({ title, backTo, busy, action, children }: {
  title: string; backTo: string; busy: boolean; action: ReactNode; children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const [closing, setClosing] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
      element?.close()
    }
  }, [])

  function close() {
    if (busy || closing) return
    setClosing(true)
    const finish = () => {
      dialog.current?.close()
      if (location.state?.bookingFrom) navigate(-1)
      else navigate(backTo, { replace: true })
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) finish()
    else timer.current = window.setTimeout(finish, 155)
  }

  return (
    <dialog ref={dialog} className="booking-dialog" aria-labelledby="booking-dialog-title" data-closing={closing}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        close()
      }}>
      <header className="booking-dialog-header">
        <h1 id="booking-dialog-title">{title}</h1>
        <button type="button" className="icon-button" aria-label="关闭点单" disabled={busy} onClick={close}><X size={22} /></button>
      </header>
      <div className="booking-dialog-scroll">{children}</div>
      <footer className="booking-dialog-footer">{action}</footer>
    </dialog>
  )
}

function OrderRules({ offer }: { offer: Offer }) {
  return (
    <details className="order-rules">
      <summary><ClipboardList size={16} />下单须知与玩法规则</summary>
      <dl>
        <div><dt>下单须知</dt><dd>{offer.rules.notice}</dd></div>
        <div><dt>玩法规则</dt><dd>{offer.rules.play}</dd></div>
        <div><dt>结算条件</dt><dd>{offer.rules.settlement}</dd></div>
      </dl>
    </details>
  )
}

function Checkout({ search, initial, needsReview }: { search: URLSearchParams; initial: Draft; needsReview: boolean }) {
  const { wallet, placeOrder } = useClub()
  const navigate = useNavigate()
  const location = useLocation()
  const draftId = search.get('draft')
  const [draft, setDraft] = useState(initial)
  const [adjustment, setAdjustment] = useState(needsReview ? '套餐信息有变，请重新核对。' : '')
  const [error, setError] = useState('')
  const [paying, setPaying] = useState(false)
  const [draftReady, setDraftReady] = useState(true)
  const [extraInput, setExtraInput] = useState<string | null>(initial.extra ? String(initial.extra / 100) : null)
  const paymentGuard = useRef(false)
  const gameIdInput = useRef<HTMLInputElement>(null)
  const noteInput = useRef<HTMLTextAreaElement>(null)
  const sectionTitle = useRef<HTMLHeadingElement>(null)
  const { club, offers, offer, service, plan, rate, maps, map, difficulties, roster, lockedPlayer } = bookingOptions(draft)
  const order = checkoutOrder(draft)
  const title = titles[draft.scope]
  const global = draft.scope === 'global'
  const extraAllowed = Boolean(lockedPlayer && offer.allowsExtra && plan.unit === 'hour')
  const extraInvalid = extraAllowed && extraInput !== null && readExtraFen(extraInput) === undefined
  const shortfall = Math.max(0, order.coins - wallet.balance)
  const maxCopies = maximumCopies(service, plan)
  const hasQuantityControl = maxCopies > 1
  const availableCount = roster.filter((player) => player.status === 'online').length
  const preferred = roster.find(({ id }) => id === draft.playerId)
  const noteRequired = draft.goal === '自定挑战' || service.id === 'mission-stage-6'
  const backTo = lockedPlayer ? '/players/' + lockedPlayer.id : '/clubs/' + club.id
  const confirmed = [
    ...(maps.length === 1 && map && offer.branch.name !== map.name ? [['地图', map.name]] : []),
    ...(difficulties.length === 1 ? [['难度', difficulties[0]]] : []),
    ...(service.goals?.length === 1 ? [['目标', service.goals[0]]] : []),
  ]

  useEffect(() => {
    if (draftId && draftId !== draft.id) {
      const saved = restoreDraft(draftId)
      if (saved) {
        setDraft(saved.draft)
        setExtraInput(saved.draft.extra ? String(saved.draft.extra / 100) : null)
        setAdjustment(saved.needsReview ? '套餐信息有变，请重新核对。' : '')
        setError('')
        return
      }
    }
    try {
      saveDraft(draft)
      setDraftReady(true)
    } catch {
      setDraftReady(false)
      return
    }
    if (draftId !== draft.id) {
      const next = new URLSearchParams(search)
      next.set('draft', draft.id)
      navigate('/checkout?' + next.toString(), { replace: true, state: location.state })
    }
  }, [draft, draftId, navigate, search, location.state])

  function update(fields: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...fields }))
    setError('')
  }

  function changeOptions(fields: Partial<Draft>) {
    const requested = { ...draft, ...fields }
    const next = normalizeDraft(requested)
    const adjusted = [
      requested.playerCount !== next.playerCount && '陪玩阵容',
      requested.quantity !== next.quantity && '购买份数',
      requested.map && requested.map !== next.map && '地图',
      requested.difficulty && requested.difficulty !== next.difficulty && '难度',
      requested.playerId !== next.playerId && '陪玩偏好',
    ].filter(Boolean)
    setDraft(next)
    setError('')
    setAdjustment(adjusted.length ? '已按新套餐更新' + adjusted.join('、') + '，请核对。' : '')
  }

  function chooseOffer(next: Offer) {
    if (next.id === offer.id && next.clubId === offer.clubId) return
    setExtraInput(null)
    changeOptions({
      offerId: next.id, serviceId: next.service.id, planId: next.service.plans[0].id, quantity: 1,
      goal: '', extra: 0,
    })
  }

  function switchClub(clubId: string) {
    if (!global || clubId === club.id) return
    setExtraInput(null)
    changeOptions({ clubId, planId: '', quantity: 1, playerId: '', map: '', difficulty: '', goal: '', extra: 0 })
  }

  function goTo(stage: Stage) {
    update({
      stage,
      reviewKey: stage > 0 ? bookingReviewKey(draft) : undefined,
      submittedAt: stage === 2 ? draft.submittedAt ?? new Date().toISOString() : undefined,
    })
    setAdjustment('')
    requestAnimationFrame(() => {
      const heading = sectionTitle.current
      if (global) window.scrollTo(0, 0)
      else heading?.closest('.booking-dialog-scroll')?.scrollTo(0, 0)
      heading?.focus({ preventScroll: true })
    })
  }

  function confirmOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (extraInvalid) return
    if (!draft.gameId.trim()) {
      setError('请填写游戏昵称或 ID。')
      gameIdInput.current?.focus()
      return
    }
    if (noteRequired && !draft.note.trim()) {
      setError('请在备注中说明这次的挑战要求。')
      noteInput.current?.focus()
      return
    }
    goTo(1)
  }

  async function pay() {
    if (paymentGuard.current || draft.stage !== 2) return
    paymentGuard.current = true
    setPaying(true)
    setError('')
    try {
      const result = await placeOrder(order)
      if (result.status === 'paid') {
        navigate('/order-success/' + result.order.id, { replace: true })
        return
      }
      setError('余额不足，充值后可以继续支付此订单。')
    } catch {
      setError('付款未完成，请核对余额后重试。')
    } finally {
      paymentGuard.current = false
      setPaying(false)
    }
  }

  const primaryAction = draft.stage === 0
    ? <button className="button button--primary button--block" form="checkout-form" type="submit" disabled={extraInvalid}>
        {draft.scope === 'club' ? '发布订单' : lockedPlayer ? '确认下单' : '核对费用'} <ArrowRight size={17} />
      </button>
    : draft.stage === 1
      ? <button className="button button--primary button--block" type="button" onClick={() => goTo(2)}>前往支付 <ArrowRight size={17} /></button>
      : shortfall > 0
        ? draftReady ? <Link to={rechargeUrl(draft.id)} className="button button--primary button--block">去充值 <ArrowRight size={17} /></Link>
          : <p className="field-error">订单暂无法保存。请重开点单页面后重试。</p>
        : <button className="button button--primary button--block" type="button" disabled={paying} onClick={pay}>
            {paying ? '正在支付' : '确认支付'} <Check size={17} />
          </button>

  const content = (
    <div className={'booking-content self-checkout booking-content--' + draft.scope}>
      {!global && <div className="booking-identity">
        {lockedPlayer ? <img src={assetPath(lockedPlayer.portrait)} width="56" height="56" alt="" /> :
          <span className="booking-club-mark"><svg width="34" height="34" viewBox="0 0 42 42" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d={club.mark} /></svg></span>}
        <div><strong>{lockedPlayer?.name ?? club.name}</strong>
          <small>三角洲行动 · {lockedPlayer ? club.name + ' · ' + statusLabels[lockedPlayer.status] : '俱乐部专属报价'}</small>
        </div>
        {lockedPlayer && <ClubSupport name={club.name} label="沟通指引" />}
      </div>}
      <ol className="checkout-steps" aria-label="点单进度">
        {stageNames.map((name, index) => (
          <li key={name} className={index < draft.stage ? 'step-complete' : undefined}
            aria-current={index === draft.stage ? 'step' : undefined}>
            <span>{index < draft.stage ? <Check size={15} /> : index + 1}</span>{name}
          </li>
        ))}
      </ol>
      <div className="detail-grid checkout-grid">
        <div className="checkout-main">
          {draft.stage === 0 && (
            <form id="checkout-form" onSubmit={confirmOrder} className="checkout-form">
              <section className="form-panel">
                <h2 ref={sectionTitle} tabIndex={-1}><Layers3 size={20} />选择游戏需求</h2>
                {global && <div className="booking-game-row">
                  <label className="field"><span>所属俱乐部</span>
                    <SelectControl value={club.id} onChange={(event) => switchClub(event.target.value)}>
                      {clubs.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </SelectControl>
                  </label>
                  <div className="booking-game"><Gamepad2 size={18} /><span><small>游戏名称</small><strong>三角洲行动</strong></span></div>
                </div>}
                <DemandPicker key={club.id + ':' + (lockedPlayer?.id ?? '')} offers={offers} selected={offer} onChange={chooseOffer} />
                {confirmed.length > 0 && <dl className="booking-confirmed" aria-label="已确定的游戏条件">
                  {confirmed.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>}
                <PlanPicker plans={service.plans} value={plan.id} formation={rate.size}
                  onChange={(planId) => changeOptions({ planId, quantity: 1 })} />
                <div className="form-grid selection-grid">
                  {maps.length > 1 && <label className="field"><span>{service.mode === '烽火地带' ? '游戏地图' : '地图偏好'}</span>
                    <SelectControl value={draft.map} onChange={(event) => changeOptions({ map: event.target.value })}>
                      {service.mode !== '烽火地带' && <option value="">无偏好</option>}
                      {maps.map(({ name }) => <option key={name}>{name}</option>)}
                    </SelectControl>
                  </label>}
                  {difficulties.length > 1 && <label className="field"><span>地图难度</span>
                    <SelectControl value={draft.difficulty} onChange={(event) => update({ difficulty: event.target.value as Difficulty })}>
                      {difficulties.map((item) => <option key={item}>{item}</option>)}
                    </SelectControl>
                  </label>}
                  {service.goals && service.goals.length > 1 && <label className="field"><span>挑战目标</span>
                    <SelectControl value={draft.goal} onChange={(event) => update({ goal: event.target.value })}>
                      {service.goals.map((goal) => <option key={goal}>{goal}</option>)}
                    </SelectControl>
                  </label>}
                  <FormationSelect plan={plan} value={rate.size} onChange={(playerCount) => changeOptions({ playerCount })} />
                  {!lockedPlayer && roster.length > 0 && <PlayerSelect roster={roster} value={draft.playerId}
                    label={rate.size > 1 ? '指定首位陪玩（选填）' : '指定陪玩（选填）'} onChange={(playerId) => update({ playerId })} />}
                  {hasQuantityControl && <div className="field">
                    <span id="quantity-label">购买份数</span>
                    <div className="booking-quantity">
                      <div className="quantity-control" role="group" aria-labelledby="quantity-label">
                        <button type="button" aria-label="减少购买份数" onClick={() => changeOptions({ quantity: draft.quantity - 1 })} disabled={draft.quantity <= 1}><Minus size={17} /></button>
                        <output>{draft.quantity} 份</output>
                        <button type="button" aria-label="增加购买份数" onClick={() => changeOptions({ quantity: draft.quantity + 1 })} disabled={draft.quantity >= maxCopies}><Plus size={17} /></button>
                      </div>
                      <span>共 {formatDuration(plan.unit, plan.amount * draft.quantity)}</span>
                    </div>
                  </div>}
                </div>
                {adjustment && <p className="booking-adjustment" role="status">{adjustment}</p>}
                {!lockedPlayer && availableCount < rate.size && <p className="field-hint booking-availability" role="status">
                  当前可接单人数少于所选阵容，仍可保留需求，服务状态为待安排。
                </p>}
                <OrderRules offer={offer} />
              </section>
              <section className="form-panel">
                <h2><Gamepad2 size={20} />游戏资料与备注</h2>
                <div className="form-grid selection-grid">
                  <label className="field">
                    <span>游戏昵称或 ID <em>*</em></span>
                    <input ref={gameIdInput} value={draft.gameId} required maxLength={48} autoComplete="off" placeholder="填写游戏内昵称"
                      onChange={(event) => update({ gameId: event.target.value })} />
                  </label>
                  <label className="field"><span>游戏区服</span>
                    <SelectControl value={draft.region} onChange={(event) => update({ region: event.target.value as Region })}>
                      {regions.map((item) => <option key={item}>{item}</option>)}
                    </SelectControl>
                  </label>
                </div>
                <label className="field notes-field">
                  <span>订单备注 {noteRequired ? <em>*</em> : <small>选填</small>}</span>
                  <textarea ref={noteInput} rows={noteRequired ? 2 : 1} maxLength={200} value={draft.note}
                    required={noteRequired} placeholder="例如任务进度、地图或开麦偏好"
                    onChange={(event) => update({ note: event.target.value })} />
                </label>
                <fieldset className="voice-options">
                  <legend>试音偏好</legend>
                  {(['无需试音', '希望试音'] as VoicePreference[]).map((voice) => <label key={voice}>
                    <input type="radio" name="voice" value={voice} checked={draft.voice === voice} onChange={() => update({ voice })} />{voice}
                  </label>)}
                </fieldset>
                {extraAllowed && <div className="booking-extra">
                  <button type="button" className="button button--quiet" aria-expanded={extraInput !== null} onClick={() => {
                    if (extraInput === null) setExtraInput('')
                    else { setExtraInput(null); update({ extra: 0 }) }
                  }}><Plus size={15} />{extraInput === null ? '加价' : '取消加价'}</button>
                  {extraInput !== null && <label className="field"><span>一次性加价（元）</span>
                    <input inputMode="numeric" maxLength={4} placeholder={'0–' + MAX_EXTRA_YUAN + ' 元'} value={extraInput}
                      aria-invalid={extraInvalid || undefined} onChange={(event) => {
                        const value = event.target.value
                        setExtraInput(value)
                        const extra = readExtraFen(value)
                        if (extra !== undefined) update({ extra })
                      }} />
                  </label>}
                </div>}
                {extraInvalid && <p className="field-error" role="alert">请输入 0 至 {MAX_EXTRA_YUAN} 元的整数。</p>}
                {error && <p className="field-error" role="alert">{error}</p>}
              </section>
            </form>
          )}

          {draft.stage === 1 && <section className="form-panel review-panel">
            <h2 ref={sectionTitle} tabIndex={-1}><Gamepad2 size={20} />核对订单</h2>
            <KeyValues rows={[
              ['所属俱乐部', club.name], ['完整需求', offerPath(offer).join(' / ')], ['服务套餐', formatPlan(plan)],
              ...(draft.map ? [['地图', draft.map + (draft.difficulty ? ' · ' + draft.difficulty : '')] as const] : []),
              ...(draft.goal ? [['挑战目标', draft.goal] as const] : []),
              ['陪玩阵容', formatFormation(rate.size)], ['指定陪玩', (lockedPlayer ?? preferred)?.name ?? '未指定'],
              ['游戏昵称或 ID', order.gameId], ['游戏区服', draft.region], ['试音偏好', draft.voice], ['订单备注', order.note || '无'],
            ]} />
            <p className="booking-adjustment">{ARRANGEMENT_NOTICE}</p>
            <button type="button" className="text-link" onClick={() => goTo(0)}><ChevronLeft size={16} />返回修改</button>
          </section>}

          {draft.stage === 2 && <section className="form-panel payment-panel">
            <div className="payment-icon"><CircleDollarSign size={31} strokeWidth={1.5} /></div>
            <h2 ref={sectionTitle} tabIndex={-1}>使用{COIN_NAME}支付</h2>
            <p>本次仅扣除灰域币，实付 ¥0。</p>
            <div className="payment-amount"><span>本单需支付</span><strong className="price">{formatCoins(order.coins)}</strong></div>
            {shortfall > 0 && <p className="wallet-shortfall" role="status">余额不足，还需 {formatCoins(shortfall)}。</p>}
            <div className="payment-actions">
              <button type="button" className="text-link" disabled={paying} onClick={() => goTo(1)}><ChevronLeft size={16} />返回核对</button>
              {!paying && draftReady && <Link to="/account?tab=orders" className="text-link">稍后支付</Link>}
            </div>
            {error && <p className="field-error" role="alert">{error}</p>}
          </section>}
        </div>

        <aside className="booking-panel checkout-summary" aria-label="费用明细">
          <h2>费用明细</h2>
          <div className="summary-service">
            <img src={assetPath(service.cover)} alt="" width="80" height="60" />
            <div><strong>{service.name}</strong><span>{club.name} · {service.category}</span></div>
          </div>
          {lockedPlayer && plan.unit === 'hour' && <p className="booking-base-rate">
            折合 {money(rate.price / plan.amount)} / {priceBasisUnit(rate.basis)} · 小时
          </p>}
          <KeyValues rows={orderPriceRows(order)} />
          <div className="summary-total" aria-live="polite">
            <span>合计费用</span><strong className="price price-updated" key={order.total}>{money(order.total)}</strong>
          </div>
          <div className="coin-quote">
            <div><span>应付灰域币</span><strong>{formatCoins(order.coins)}</strong></div>
            <div><span>可用余额</span><strong>{formatCoins(wallet.balance)}</strong></div>
          </div>
          {global && <>{primaryAction}<p className="summary-caption"><ShieldCheck size={15} />仅使用灰域币 · 实付 ¥0</p></>}
        </aside>
      </div>
    </div>
  )

  return global ? <div className="container inner-page checkout-page self-checkout">
    <Breadcrumb to="/services" parent="点单大厅" current={title} />
    <PageHeading title={title} description="选好俱乐部与游戏需求，再核对费用。" />
    {content}
  </div> : <BookingDialog title={title} backTo={backTo} busy={paying} action={<>
    <p className="booking-action-note"><ShieldCheck size={16} />{draft.stage === 0 && draft.scope === 'club'
      ? '仅记录需求，暂不安排组队 · 实付 ¥0' : '仅使用灰域币 · 实付 ¥0'}</p>
    <div className="booking-action-primary">
      <span>合计 <strong className="price">{money(order.total)}</strong></span>
      {primaryAction}
    </div>
  </>}>{content}</BookingDialog>
}
