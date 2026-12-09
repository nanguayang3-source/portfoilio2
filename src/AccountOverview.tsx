import { useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowRight, ArrowUpRight, ChartNoAxesColumnIncreasing, Check, ChevronLeft, ChevronRight,
  ChevronsUp, ClipboardList, Compass, Crown, Heart, Pencil, Plus, Settings2, Shield, Star, UserRound, Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { assetPath } from './asset-path'
import type { Player } from './catalog'
import { orderRecords } from './checkout-draft'
import { useClub } from './club'
import { COIN_NAME, formatCoins } from './commerce'
import { displayDate } from './repository'
import type { Profile } from './repository'
import './account-overview.css'

export const accountLinks = {
  home: '/account',
  profile: '/account?tab=profile',
  settings: '/account?tab=profile&view=settings',
  wallet: '/account?tab=wallet',
  history: '/account?tab=wallet&view=history',
  recharge: '/account?tab=recharge',
  orders: '/account?tab=orders',
  favorites: '/account?tab=favorites',
  rights: '/account?tab=rights',
}

const ranks = [
  { id: 'recruit', name: '新兵', icon: Shield, badge: '盾形徽章' },
  { id: 'elite', name: '精英', icon: ChevronsUp, badge: '双箭徽章' },
  { id: 'vanguard', name: '先锋', icon: Compass, badge: '罗盘徽章' },
  { id: 'ace', name: '王牌', icon: Star, badge: '战星徽章' },
  { id: 'command', name: '战术指挥官', icon: Crown, badge: '指挥官徽章' },
]

const accountBenefits = [
  ['灰域币钱包', '充值灰域币，查看余额和交易明细。'],
  ['自主点单', '选套餐和陪玩，核对费用与订单状态。'],
  ['收藏陪玩', '保存常一起玩的陪玩，在个人中心查看。'],
] as const

const currentRankIndex = 0
const currentRank = ranks[currentRankIndex]
const formatNumber = new Intl.NumberFormat('zh-CN')

export function MemberHero({ profile, favoriteCount }: { profile: Profile; favoriteCount: number }) {
  const RankIcon = currentRank.icon
  return (
    <section className="member-hero" aria-labelledby="member-name">
      <img className="member-hero-cover" src={assetPath('/media/account-field.webp')} alt="" fetchPriority="high" />
      <div className="member-identity">
        <div className="member-avatar" aria-hidden="true">
          {profile.avatar ? <img src={assetPath(profile.avatar)} alt="" width="96" height="96" /> : <UserRound size={42} />}
        </div>
        <div className="member-identity-copy">
          <div className="member-name-line">
            <h2 id="member-name">{profile.displayName}</h2>
            <span className="member-rank"><RankIcon size={13} aria-hidden="true" />{currentRank.name}</span>
          </div>
          <p className="member-id">用户 ID <strong>{profile.id}</strong></p>
          {profile.bio && <p className="member-bio">{profile.bio}</p>}
        </div>
      </div>
      <div className="member-hero-side">
        <Link className="member-favorites" to={accountLinks.favorites}>
          <Heart size={17} aria-hidden="true" /><span>收藏陪玩</span><strong>{favoriteCount}</strong>
        </Link>
        <div className="member-hero-actions">
          <Link className="member-edit button" to={accountLinks.profile}><Pencil size={15} aria-hidden="true" />编辑资料</Link>
          <Link className="member-settings button" to={accountLinks.settings}><Settings2 size={16} aria-hidden="true" />账户设置</Link>
        </div>
      </div>
    </section>
  )
}

export function WalletCards({ wide = false }: { wide?: boolean }) {
  const { wallet, ledger } = useClub()
  const payments = ledger.filter((entry) => entry.kind === 'payment').length
  return (
    <div className={'member-wallet-cards' + (wide ? ' member-wallet-cards--wide' : '')}>
      <article className="member-wallet-card member-balance-card" aria-labelledby="member-balance-heading">
        <span className="member-coin" aria-hidden="true">
          <span className="member-coin-rim" />
          <span className="member-coin-face"><span className="member-coin-mark" /></span>
        </span>
        <div className="member-balance-copy">
          <h3 id="member-balance-heading"><Wallet size={18} aria-hidden="true" />灰域币账户</h3>
          <dl className="member-balance">
            <dt>可用余额</dt>
            <dd aria-live="polite"><strong className="price-updated" key={wallet.balance}>{formatNumber.format(wallet.balance)}</strong>{' '}<span>{COIN_NAME}</span></dd>
          </dl>
        </div>
        <div className="member-balance-actions">
          <Link to={accountLinks.recharge} className="button member-recharge-link"><Plus size={15} aria-hidden="true" />充值灰域币</Link>
          <Link to={accountLinks.history} className="member-balance-history">查看明细 <ArrowRight size={14} aria-hidden="true" /></Link>
        </div>
      </article>
      <article className="member-wallet-card member-stats-card" aria-labelledby="member-stats-heading">
        <div className="member-stats-heading">
          <h3 id="member-stats-heading"><ChartNoAxesColumnIncreasing size={17} aria-hidden="true" />账户消费统计</h3>
          <Link to={accountLinks.history} className="text-link">查看交易记录 <ArrowRight size={14} aria-hidden="true" /></Link>
        </div>
        <dl className="member-stats">
          {[
            { label: '累计充值', value: wallet.totalRecharged, unit: COIN_NAME },
            { label: '累计消费', value: wallet.totalSpent, unit: COIN_NAME },
            { label: '消费订单', value: payments, unit: '笔' },
          ].map(({ label, value, unit }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd><strong>{formatNumber.format(value)}</strong>{' '}<span>{unit}</span></dd>
            </div>
          ))}
        </dl>
      </article>
    </div>
  )
}

type Rank = typeof ranks[number]

function RankEmblem({ rank }: { rank: Rank }) {
  const Icon = rank.icon
  return <span className="member-emblem" aria-hidden="true"><span className="member-emblem-inset"><Icon size={48} strokeWidth={1.75} /></span></span>
}

export function RankSection({ detailed = false }: { detailed?: boolean }) {
  const [index, setIndex] = useState(currentRankIndex)
  const rank = ranks[index]
  const active = index === currentRankIndex
  const previous = (index + ranks.length - 1) % ranks.length
  const next = (index + 1) % ranks.length
  return (
    <section className="member-ranks" aria-labelledby="member-ranks-heading">
      <div className="member-section-title">
        <h2 id="member-ranks-heading"><Shield size={19} aria-hidden="true" />账户权益</h2>
        {!detailed && <Link to={accountLinks.rights} className="text-link">查看权益 <ArrowRight size={14} aria-hidden="true" /></Link>}
      </div>
      <div className="member-rank-panel">
        <div className="member-rank-toolbar">
          <p>当前等级 <strong>{currentRank.name}</strong></p>
          <div className="member-rank-directions">
            <button type="button" aria-label="上一等级" onClick={() => setIndex(previous)}><ChevronLeft size={18} aria-hidden="true" /></button>
            <button type="button" aria-label="下一等级" onClick={() => setIndex(next)}><ChevronRight size={18} aria-hidden="true" /></button>
          </div>
        </div>
        <div className="member-rank-deck" onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
          event.preventDefault()
          setIndex(event.key === 'ArrowLeft' ? previous : next)
        }}>
          {([['previous', previous], ['next', next]] as const).map(([position, preview]) => (
            <button type="button" key={position} className={'member-rank-preview member-rank-preview--' + position}
              data-rank={ranks[preview].id} aria-label={'查看' + ranks[preview].name + '等级'} onClick={() => setIndex(preview)}>
              <span className="member-rank-preview-label"><RankEmblem rank={ranks[preview]} /><strong>{ranks[preview].name}</strong></span>
            </button>
          ))}
          <article className="member-rank-card" key={rank.id} data-rank={rank.id} aria-live="polite">
            <div className="member-rank-card-text">
              <span className="member-rank-state" data-current={active}>{active ? '当前等级' : '第 ' + (index + 1) + ' 阶'}</span>
              <h3>{rank.name}</h3>
              <p>{rank.badge}</p>
            </div>
            <RankEmblem rank={rank} />
          </article>
        </div>
        <div className="member-rank-dots" role="group" aria-label="选择账户等级">
          {ranks.map((item, position) => (
            <button type="button" key={item.id} aria-label={'选择' + item.name} aria-current={index === position || undefined}
              onClick={() => setIndex(position)}><span /></button>
          ))}
        </div>
        <div className="member-rank-benefits">
          <p>当前账户可用服务</p>
          <ul>
            {accountBenefits.map(([label, description]) => (
              <li key={label}><Check size={14} aria-hidden="true" /><div><strong>{label}</strong>{detailed && <small>{description}</small>}</div></li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function ActivityPanel({ title, action, to, children }: { title: string; action: string; to: string; children: ReactNode }) {
  return (
    <section className="member-activity">
      <div className="member-activity-heading">
        <h2>{title}</h2><Link className="text-link" to={to}>{action}<ArrowRight size={14} aria-hidden="true" /></Link>
      </div>
      {children}
    </section>
  )
}

function ActivityEmpty({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  return <div className="member-activity-empty">{icon}<div><strong>{title}</strong><p>{description}</p></div>{action}</div>
}

const shortcuts = [
  { to: accountLinks.recharge, label: '充值灰域币', icon: Plus },
  { to: accountLinks.orders, label: '我的订单', icon: ClipboardList },
  { to: '/players', label: '陪玩大厅', icon: UserRound },
  { to: accountLinks.settings, label: '账户设置', icon: Settings2 },
]

export function AccountOverview({ saved }: { saved: Player[] }) {
  const { orders, ledger } = useClub()
  const recent = orderRecords(orders).slice(0, 2)
  const payments = ledger.filter((entry) => entry.kind === 'payment').slice(0, 2)
  return (
    <div className="member-overview">
      <div className="member-feature-grid">
        <section aria-labelledby="member-wallet-heading">
          <div className="member-section-title"><h2 id="member-wallet-heading"><Wallet size={19} aria-hidden="true" />我的钱包</h2></div>
          <WalletCards />
        </section>
        <RankSection />
      </div>
      <div className="member-activity-grid">
        <ActivityPanel title="最近订单" action="全部订单" to={accountLinks.orders}>
          {recent.length ? (
            <ul className="member-activity-list">
              {recent.map(({ order, paid }) => (
                <li key={order.id}>
                  <Link to={'/orders/' + encodeURIComponent(order.id)}>
                    <img src={assetPath(order.cover)} alt="" width="42" height="36" loading="lazy" />
                    <span className="member-activity-copy"><strong>{order.serviceName}</strong><time dateTime={order.createdAt}>{displayDate(order.createdAt)}</time></span>
                    <span className="member-activity-status">{paid ? '待安排' : '待支付'}</span><ChevronRight size={15} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <ActivityEmpty icon={<ClipboardList size={24} aria-hidden="true" />} title="暂无订单" description="下单后可在这里查看付款和安排状态。"
              action={<Link className="text-link" to="/services">去点单 <ArrowRight size={14} aria-hidden="true" /></Link>} />
          )}
        </ActivityPanel>
        <ActivityPanel title="最近消费" action="钱包明细" to={accountLinks.history}>
          {payments.length ? (
            <ul className="member-activity-list">
              {payments.map((entry) => (
                <li key={entry.id}>
                  <Link to={entry.orderId ? '/orders/' + encodeURIComponent(entry.orderId) : accountLinks.history}>
                    <span className="member-payment-icon"><ArrowUpRight size={18} aria-hidden="true" /></span>
                    <span className="member-activity-copy"><strong>{entry.label}</strong><time dateTime={entry.createdAt}>{displayDate(entry.createdAt)}</time></span>
                    <strong className="member-payment-amount">−{formatCoins(entry.coins)}</strong>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <ActivityEmpty icon={<Wallet size={24} aria-hidden="true" />} title="暂无消费" description="使用灰域币点单后，扣款记录将显示在这里。" />
          )}
        </ActivityPanel>
        <ActivityPanel title="收藏陪玩" action="查看收藏" to={accountLinks.favorites}>
          {saved.length ? (
            <ul className="member-activity-list member-saved-list">
              {saved.slice(0, 3).map((player) => (
                <li key={player.id}>
                  <Link to={'/players/' + player.id}>
                    <img src={assetPath(player.portrait)} alt="" width="38" height="38" loading="lazy" />
                    <span className="member-activity-copy"><strong>{player.name}</strong><small>{player.rank}</small></span><ChevronRight size={15} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <ActivityEmpty icon={<Heart size={24} aria-hidden="true" />} title="暂无收藏" description="收藏喜欢的陪玩，下次组队更方便。"
              action={<Link className="text-link" to="/players">找队友 <ArrowRight size={14} aria-hidden="true" /></Link>} />
          )}
        </ActivityPanel>
        <section className="member-activity">
          <div className="member-activity-heading"><h2>快捷入口</h2></div>
          <div className="member-shortcuts">
            {shortcuts.map(({ to, label, icon: Icon }) => (
              <Link to={to} key={to}><Icon size={16} aria-hidden="true" />{label}<ArrowUpRight size={14} aria-hidden="true" /></Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
