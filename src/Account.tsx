import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, Check, ClipboardList, Coins, Heart,
  House, Shield, UserRound, Wallet,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { accountLinks, AccountOverview, MemberHero, RankSection, WalletCards } from './AccountOverview'
import { assetPath } from './asset-path'
import { money, players, regions } from './catalog'
import type { Region } from './catalog'
import { useClub } from './club'
import { checkoutOrder, restoreDraft } from './checkout-draft'
import {
  checkoutDraftUrl, COINS_PER_YUAN, coinsFromFen, formatCoins, RECHARGE_MIN_YUAN, RECHARGE_MAX_YUAN,
  RECHARGE_PRESETS, readRechargeFen,
} from './commerce'
import { EmptyState, KeyValues, PlayerCard, SelectControl } from './components'
import { OrderHistory } from './Orders'
import { displayDate, ledgerWithBalances, newDemoId } from './repository'
import type { Profile, WalletEntry } from './repository'
import './account-feedback.css'

const accountTabs = [
  { value: 'home', label: '个人主页', icon: House },
  { value: 'profile', label: '个人资料', icon: UserRound },
  { value: 'wallet', label: '我的钱包', icon: Wallet },
  { value: 'orders', label: '我的订单', icon: ClipboardList },
  { value: 'favorites', label: '收藏陪玩', icon: Heart },
  { value: 'rights', label: '账户权益', icon: Shield },
] as const

const avatars = [
  { src: '', label: '默认图标' },
  ...players.slice(0, 6).map((player) => ({ src: player.portrait, label: player.name + '头像' })),
]

function ProfileForm({ profile, settings }: { profile: Profile; settings: boolean }) {
  const { saveProfile } = useClub()
  const [avatar, setAvatar] = useState(profile.avatar)
  const [displayName, setDisplayName] = useState(profile.displayName)
  const [bio, setBio] = useState(profile.bio)
  const [gameId, setGameId] = useState(profile.gameId)
  const [region, setRegion] = useState(profile.region)
  const [error, setError] = useState('')

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nickname = displayName.trim()
    if (!nickname) {
      setError('请填写显示昵称。')
      return
    }
    setError('')
    try {
      saveProfile({ ...profile, avatar, displayName: nickname, bio: bio.trim(), gameId: gameId.trim(), region })
    } catch {
      setError('资料未保存，请重试。')
    }
  }

  return (
    <div className="account-profile-grid">
      <section className="form-panel profile-panel account-profile-panel" aria-labelledby="profile-heading">
        <h2 id="profile-heading">{settings ? '账户设置' : '个人资料'}</h2>
        <form onSubmit={save}>
          {settings ? <p className="muted">自主点单时会自动填写以下游戏信息。</p> : (
            <>
              <fieldset className="account-avatar-field">
                <legend>头像</legend>
                <div className="account-avatar-options">
                  {avatars.map(({ src, label }) => (
                    <label key={src} className="account-avatar-option" title={label}>
                      <input className="sr-only" type="radio" name="account-avatar" aria-label={label}
                        checked={avatar === src} onChange={() => setAvatar(src)} />
                      <span>
                        {src ? <img src={assetPath(src)} alt="" width="48" height="48" /> : <UserRound size={22} aria-hidden="true" />}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="field"><span>显示昵称 <em>*</em></span>
                <input required value={displayName} maxLength={20} onChange={(event) => setDisplayName(event.target.value)} />
              </label>
              <label className="field"><span>个人简介</span>
                <textarea value={bio} maxLength={120} rows={2} onChange={(event) => setBio(event.target.value)} />
              </label>
            </>
          )}
          <div className="form-grid">
            <label className="field"><span>默认游戏昵称或 ID</span>
              <input value={gameId} maxLength={48} placeholder="下单时自动填写" onChange={(event) => setGameId(event.target.value)} />
            </label>
            <label className="field"><span>默认区服</span>
              <SelectControl value={region} onChange={(event) => setRegion(event.target.value as Region)}>
                {regions.map((item) => <option key={item}>{item}</option>)}
              </SelectControl>
            </label>
          </div>
          {error && <p className="field-error" role="alert">{error}</p>}
          <button type="submit" className="button button--primary">{settings ? '保存设置' : '保存资料'} <Check size={17} aria-hidden="true" /></button>
        </form>
      </section>
      <aside className="form-panel account-profile-info" aria-labelledby="account-info-heading">
        <h2 id="account-info-heading">账号信息</h2>
        <KeyValues rows={[
          ['用户 ID', profile.id],
          ['默认游戏昵称或 ID', profile.gameId || '未填写'],
          ['默认区服', profile.region],
        ]} />
      </aside>
    </div>
  )
}

function WalletHistory({ jumpToHistory }: { jumpToHistory: boolean }) {
  const { ledger } = useClub()
  const [kind, setKind] = useState<'all' | WalletEntry['kind']>('all')
  const history = useRef<HTMLElement>(null)
  const entries = ledgerWithBalances(ledger).filter((entry) => kind === 'all' || kind === entry.kind)

  useEffect(() => {
    if (!jumpToHistory) return
    const frame = requestAnimationFrame(() => {
      history.current?.focus({ preventScroll: true })
      history.current?.scrollIntoView({ block: 'start' })
    })
    return () => cancelAnimationFrame(frame)
  }, [jumpToHistory])

  return (
    <section aria-labelledby="account-wallet-title">
      <div className="account-section-heading"><h2 id="account-wallet-title">我的钱包</h2></div>
      <WalletCards wide />
      <section ref={history} className="account-history" tabIndex={-1} aria-labelledby="wallet-history-heading">
        <div className="account-section-heading"><h2 id="wallet-history-heading">钱包明细</h2><span aria-live="polite">{entries.length} 笔交易</span></div>
        <div className="ledger-filters" role="group" aria-label="交易类型筛选">
          {([['all', '全部交易'], ['recharge', '充值'], ['payment', '消费']] as const).map(([value, label]) => (
            <button key={value} type="button" className="filter-chip" aria-pressed={kind === value} onClick={() => setKind(value)}>{label}</button>
          ))}
        </div>
        {entries.length ? (
          <div className="wallet-table-wrap">
            <table className="wallet-table">
              <caption className="sr-only">灰域币交易记录</caption>
              <thead><tr>{['交易类型', '交易时间', '关联订单', '计价金额', '灰域币变动', '交易后余额', '状态'].map((label) =>
                <th key={label} scope="col">{label}</th>)}</tr></thead>
              <tbody>
                {entries.map((entry) => {
                  const isRecharge = entry.kind === 'recharge'
                  const Icon = isRecharge ? ArrowDownLeft : ArrowUpRight
                  return <tr key={entry.id}>
                    <td data-label="交易类型">
                      <span className="ledger-type"><span className="account-ledger-icon" data-kind={entry.kind}><Icon size={16} aria-hidden="true" /></span>
                        <span><strong>{isRecharge ? '灰域币充值' : '消费'}</strong>{!isRecharge && <small>{entry.label}</small>}</span>
                      </span>
                    </td>
                    <td data-label="交易时间"><time dateTime={entry.createdAt}>{displayDate(entry.createdAt)}</time></td>
                    <td data-label="关联订单">{entry.orderId ? <Link to={'/orders/' + encodeURIComponent(entry.orderId)}>{entry.orderId}</Link> : '—'}</td>
                    <td data-label="计价金额">{money(entry.fen)}</td>
                    <td data-label="灰域币变动"><strong className="ledger-delta" data-kind={entry.kind}>
                      {(isRecharge ? '+' : '−') + formatCoins(Math.abs(entry.delta))}
                    </strong></td>
                    <td data-label="交易后余额"><strong>{formatCoins(entry.balance)}</strong></td>
                    <td data-label="状态"><span className="ledger-status">{isRecharge ? '已到账' : '已扣币'}</span></td>
                  </tr>
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title={kind === 'recharge' ? '暂无充值记录' : kind === 'payment' ? '暂无消费记录' : '暂无钱包交易'}
            description={kind === 'payment' ? '使用灰域币支付后，可查看消费明细。' : '充值或支付完成后，可查看灰域币变动和余额。'}
            icon={<Wallet size={23} />}
            action={<Link className="button button--quiet" to={kind === 'payment' ? '/services' : accountLinks.recharge}>
              {kind === 'payment' ? '去点单' : '充值灰域币'} <ArrowRight size={16} />
            </Link>} />
        )}
      </section>
    </section>
  )
}

function RechargePanel() {
  const [params, setParams] = useSearchParams()
  const { ledger, recharge, wallet } = useClub()
  const [preset, setPreset] = useState<number | null>(RECHARGE_PRESETS[0])
  const [custom, setCustom] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)
  const attempt = useRef<{ fen: number; id: string } | null>(null)
  const mounted = useRef(false)
  const receiptPanel = useRef<HTMLElement>(null)
  const activeDraft = restoreDraft(params.get('draft'))?.draft
  const draftId = activeDraft?.id
  const returnTo = draftId ? checkoutDraftUrl(draftId) : ''
  const shortfall = activeDraft?.stage === 2 ? Math.max(0, checkoutOrder(activeDraft).coins - wallet.balance) : 0
  const receiptId = params.get('receipt')
  const receipt = ledger.find((entry) => entry.id === receiptId && entry.kind === 'recharge')
  const amountFen = readRechargeFen(preset === null ? custom : String(preset))
  const invalidCustom = preset === null && custom !== '' && amountFen === undefined

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    receiptPanel.current?.focus()
  }, [receipt?.id])

  function rechargeParams() {
    const next = new URLSearchParams({ tab: 'recharge' })
    if (draftId) next.set('draft', draftId)
    return next
  }

  async function submitRecharge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (amountFen === undefined || submitting.current || receipt) return
    submitting.current = true
    setPending(true)
    setError('')
    try {
      const id = attempt.current?.fen === amountFen ? attempt.current.id : newDemoId('R')
      attempt.current = { fen: amountFen, id }
      const entry = await recharge(amountFen, id)
      if (mounted.current) {
        const next = rechargeParams()
        next.set('receipt', entry.id)
        setParams(next, { replace: true })
      }
    } catch {
      submitting.current = false
      if (mounted.current) {
        setPending(false)
        setError('充值未完成，请重试。')
      }
    }
  }

  if (receipt) {
    return (
      <section ref={receiptPanel} tabIndex={-1} className="form-panel account-recharge-receipt" aria-labelledby="recharge-receipt-heading">
        <div className="account-receipt-mark"><Check size={27} aria-hidden="true" /></div>
        <div className="account-receipt-body">
          <h2 id="recharge-receipt-heading">充值成功</h2>
          <p>已到账 <strong>{formatCoins(receipt.coins)}</strong>，当前余额 <strong>{formatCoins(wallet.balance)}</strong>。实付 ¥0。</p>
          <div className="account-receipt-actions">
            {returnTo && <Link to={returnTo} className="button button--primary">返回原订单 <ArrowRight size={16} aria-hidden="true" /></Link>}
            <Link to={accountLinks.history} className={'button ' + (returnTo ? 'button--quiet' : 'button--primary')}>查看钱包明细</Link>
            <button type="button" className="button button--quiet" onClick={() => setParams(rechargeParams(), { replace: true })}>再充一笔</button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="form-panel account-recharge" aria-labelledby="recharge-heading">
      <div className="account-recharge-head">
        <div>
          <h2 id="recharge-heading"><Coins size={21} aria-hidden="true" />充值灰域币</h2>
          <p>1 元对应 {formatCoins(COINS_PER_YUAN)}。</p>
        </div>
        <Link to={returnTo || accountLinks.wallet} className="text-link"><ArrowLeft size={16} aria-hidden="true" />{returnTo ? '返回原订单' : '返回钱包'}</Link>
      </div>
      <form className="account-recharge-grid" aria-busy={pending} onSubmit={submitRecharge}>
        <div className="account-recharge-picker">
          <fieldset disabled={pending}>
            <legend>充值档位</legend>
            <div className="account-recharge-options">
              {RECHARGE_PRESETS.map((yuan) => (
                <label key={yuan} className="account-recharge-option">
                  <input className="sr-only" type="radio" name="recharge-amount" checked={preset === yuan} onChange={() => setPreset(yuan)} />
                  <span>{money(yuan * 100)}</span>
                </label>
              ))}
              <label className="account-recharge-option">
                <input className="sr-only" type="radio" name="recharge-amount" checked={preset === null} onChange={() => setPreset(null)} />
                <span>自定义</span>
              </label>
            </div>
          </fieldset>
          {preset === null && (
            <label className="field account-recharge-custom"><span>自定义金额（元）</span>
              <input disabled={pending} type="text" inputMode="numeric" value={custom} placeholder={`${RECHARGE_MIN_YUAN} 至 ${RECHARGE_MAX_YUAN} 的整数`}
                aria-invalid={invalidCustom || undefined} aria-describedby={invalidCustom ? 'custom-recharge-error' : undefined}
                onChange={(event) => setCustom(event.target.value)} />
            </label>
          )}
          {invalidCustom && <p id="custom-recharge-error" className="field-error">请输入 {RECHARGE_MIN_YUAN} 至 {RECHARGE_MAX_YUAN} 元之间的整数。</p>}
          {error && <p className="field-error" role="alert">{error}</p>}
        </div>
        <div className="account-recharge-quote">
          <p>可用余额 <strong>{formatCoins(wallet.balance)}</strong></p>
          {shortfall > 0 && <p className="recharge-gap">原订单还差 <strong>{formatCoins(shortfall)}</strong></p>}
          <output>
            <span>预计到账</span>
            <strong>{amountFen === undefined ? '—' : formatCoins(coinsFromFen(amountFen))}</strong>
          </output>
          <button type="submit" className="button button--primary button--block" aria-describedby="recharge-cost-notice"
            disabled={pending || amountFen === undefined}>
            {pending ? '正在充值…' : '确认充值'}
          </button>
          <small id="recharge-cost-notice" className="recharge-cost-notice">本次仅增加灰域币，实付 ¥0。</small>
        </div>
      </form>
    </section>
  )
}

export function AccountPage() {
  const [params] = useSearchParams()
  const { profile, orders, favorites } = useClub()
  const requested = params.get('tab')
  const tab = requested === 'recharge' ? requested : accountTabs.find((item) => item.value === requested)?.value ?? 'home'
  const view = params.get('view')
  const receipt = params.get('receipt')
  const settings = tab === 'profile' && view === 'settings'
  const jumpToHistory = tab === 'wallet' && view === 'history'
  const saved = players.filter((player) => favorites.includes(player.id))

  useEffect(() => {
    if (!jumpToHistory && !(tab === 'recharge' && receipt)) window.scrollTo(0, 0)
  }, [tab, view, jumpToHistory, receipt])

  return (
    <div className="container inner-page account-page">
      <h1 className="sr-only">个人中心</h1>
      <MemberHero profile={profile} favoriteCount={saved.length} />
      <nav className="account-navigation" aria-label="个人中心">
        {accountTabs.map(({ value, label, icon: Icon }) => (
          <Link key={value} to={accountLinks[value]}
            aria-current={tab === value ? 'page' : tab === 'recharge' && value === 'wallet' ? 'location' : undefined}>
            <Icon size={18} aria-hidden="true" />{label}
          </Link>
        ))}
      </nav>
      <div className={'member-view member-view-motion member-view--' + tab} key={tab}>
        {tab === 'home' && <AccountOverview saved={saved} />}
        {tab === 'profile' && <ProfileForm key={JSON.stringify([profile, settings])} profile={profile} settings={settings} />}
        {tab === 'wallet' && <WalletHistory jumpToHistory={jumpToHistory} />}
        {tab === 'recharge' && <RechargePanel key={JSON.stringify([params.get('draft'), receipt])} />}
        {tab === 'orders' && <OrderHistory orders={orders} />}
        {tab === 'rights' && <RankSection detailed />}
        {tab === 'favorites' && (
          <section aria-labelledby="favorite-heading">
            <div className="account-section-heading"><h2 id="favorite-heading">收藏陪玩</h2><span>{saved.length} 位陪玩</span></div>
            {saved.length ? <div className="player-grid saved-grid">{saved.map((player) => <PlayerCard key={player.id} player={player} />)}</div> :
              <EmptyState icon={<Heart size={24} />} title="暂无收藏" description="在陪玩卡片或个人档案上点击爱心，下次就能快速找到。"
                action={<Link to="/players" className="button button--primary">浏览陪玩 <ArrowRight size={17} /></Link>} />}
          </section>
        )}
      </div>
    </div>
  )
}

