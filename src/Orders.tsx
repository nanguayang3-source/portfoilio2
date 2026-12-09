import { useState } from 'react'
import { ArrowRight, Check, ClipboardList, Clock3 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { accountLinks } from './AccountOverview'
import { assetPath } from './asset-path'
import { formatDuration, getClub, money } from './catalog'
import { orderRecords } from './checkout-draft'
import { useClub } from './club'
import { ARRANGEMENT_NOTICE, checkoutDraftUrl, formatCoins, orderPriceRows } from './commerce'
import { Breadcrumb, EmptyState, KeyValues, PageHeading, SelectControl } from './components'
import { MissingPage } from './Details'
import { displayDate } from './repository'
import type { Order } from './repository'
import { ClubSupport } from './Support'

const paymentLabels = { all: '全部付款状态', paid: '已支付', due: '待支付' }
const serviceLabels = { all: '全部服务状态', waiting: '待安排', unarranged: '未安排' }
const orderUrl = (id: string) => '/orders/' + encodeURIComponent(id)

function OrderStatuses({ paid }: { paid: boolean }) {
  return (
    <div className="order-states" aria-label="付款及服务状态">
      <span className="order-status order-payment" data-paid={paid}>{paid ? <Check size={13} /> : <Clock3 size={13} />}
        {paid ? paymentLabels.paid : paymentLabels.due}
      </span>
      <span className="order-status"><Clock3 size={13} />{paid ? serviceLabels.waiting : serviceLabels.unarranged}</span>
    </div>
  )
}

export function OrderHistory({ orders }: { orders: Order[] }) {
  const [payment, setPayment] = useState('all')
  const [service, setService] = useState('all')
  const records = orderRecords(orders)
  const visible = records.filter(({ paid }) => (payment === 'all' || payment === (paid ? 'paid' : 'due')) &&
    (service === 'all' || service === (paid ? 'waiting' : 'unarranged')))

  return (
    <section className="account-orders" aria-labelledby="order-history-heading">
      <div className="account-section-heading">
        <h2 id="order-history-heading">我的订单</h2>
        <span aria-live="polite">{visible.length} / {records.length} 笔订单</span>
      </div>
      <div className="order-filters">
        <SelectControl aria-label="筛选付款状态" value={payment} onChange={(event) => setPayment(event.target.value)}>
          {Object.entries(paymentLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </SelectControl>
        <SelectControl aria-label="筛选服务状态" value={service} onChange={(event) => setService(event.target.value)}>
          {Object.entries(serviceLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </SelectControl>
        {(payment !== 'all' || service !== 'all') && <button type="button" className="text-link"
          onClick={() => { setPayment('all'); setService('all') }}>清除筛选</button>}
      </div>
      {visible.length ? (
        <div className="order-list">
          {visible.map(({ order, paid }) => (
            <article key={order.id} className="order-row">
              <img src={assetPath(order.cover)} alt="" width="64" height="52" />
              <div className="order-row-service">
                <h3>{order.serviceName}</h3>
                <p>{[order.clubName, order.category, formatDuration(order.unit, order.amount * order.quantity)].filter(Boolean).join(' · ')}</p>
                <p className="order-list-id"><time dateTime={order.createdAt}>{displayDate(order.createdAt)}</time><span>{order.id}</span></p>
              </div>
              <OrderStatuses paid={paid} />
              <div className="account-order-total">
                <strong className="price">{money(order.total)}</strong>
                {order.coins > 0 && <small>{formatCoins(order.coins)}</small>}
              </div>
              <Link className="text-link" to={orderUrl(order.id)} aria-label={'查看订单 ' + order.id}>
                订单详情 <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      ) : records.length ? (
        <EmptyState icon={<ClipboardList size={24} />} title="没有符合筛选条件的订单" description="可切换付款状态或服务状态重新查看。" />
      ) : (
        <EmptyState icon={<ClipboardList size={24} />} title="暂无订单" description="选好套餐并确认费用后，待支付订单会显示在这里。"
          action={<Link to="/services" className="button button--primary">去点单 <ArrowRight size={17} /></Link>} />
      )}
    </section>
  )
}

export function OrderDetailPage() {
  const { id } = useParams()
  const record = orderRecords(useClub().orders).find(({ order }) => order.id === id)
  if (!record) return <MissingPage title="未找到这笔订单" to={accountLinks.orders} action="查看我的订单" />
  const { order, paid } = record
  const club = getClub(order.clubId)
  const rows: Array<[string, string]> = [
    ['订单类型', order.category || '未记录'], ['所属俱乐部', order.clubName || '未记录'], ['游戏模式', order.mode],
  ]
  if (order.demandPath?.length) rows.push(['完整需求', order.demandPath.join(' / ')])
  if (order.map || order.gameplay) rows.push([order.gameplay ? '地图偏好' : '游戏地图', order.map || '无偏好'])
  if (order.difficulty) rows.push(['地图难度', order.difficulty])
  if (order.gameplay) rows.push(['游戏玩法', order.gameplay])
  if (order.goal) rows.push(['挑战目标', order.goal])
  rows.push(
    [order.priceBasis ? '指定陪玩' : '陪玩记录', order.playerName || '未指定'],
    ['陪玩人数', order.playerCount + ' 位'], ['服务套餐', order.planLabel],
    ['游戏昵称或 ID', order.gameId], ['游戏区服', order.region],
  )
  if (order.voice) rows.push(['试音偏好', order.voice])
  rows.push(['订单备注', order.note || '无'])
  return (
    <div className="container inner-page detail-page account-order-detail">
      <Breadcrumb to={accountLinks.orders} parent="我的订单" current="订单详情" />
      <PageHeading title="订单详情" description={order.id + ' · ' + displayDate(order.createdAt)} aside={<OrderStatuses paid={paid} />} />
      <div className="detail-grid">
        <div className="order-detail-content">
          <section className="form-panel order-detail-main">
            <div className="summary-service">
              <img src={assetPath(order.cover)} alt="" width="80" height="60" />
              <div><h2>{order.serviceName}</h2><span>{order.clubName} · {order.category || order.mode}</span></div>
            </div>
            <KeyValues rows={rows} />
          </section>
          <section className="form-panel order-help">
            <div>
              <h2>服务安排与售后</h2>
              <p>{ARRANGEMENT_NOTICE} 如需核对费用，可凭订单编号查询钱包明细。</p>
            </div>
            <ClubSupport name={club?.name ?? order.clubName} orderId={order.id} actionUrl={accountLinks.history} />
          </section>
        </div>
        <aside className="booking-panel">
          <h2>{paid ? '支付记录' : '费用明细'}</h2>
          <KeyValues rows={[
            ...orderPriceRows(order),
            ['订单合计', money(order.total)],
            ['付款状态', paid ? paymentLabels.paid : paymentLabels.due],
            ['服务状态', paid ? serviceLabels.waiting : serviceLabels.unarranged],
            ...(paid ? [['支付方式', order.coins > 0 ? '灰域币' : '未记录'] as const] : []),
            ['实付金额', money(0)],
          ]} />
          <div className="summary-total">
            <span>{paid ? '钱包已扣除' : '待支付'}</span><strong className="price">{formatCoins(order.coins)}</strong>
          </div>
          {paid
            ? <Link className="button button--quiet button--block" to={accountLinks.orders}>返回我的订单</Link>
            : <Link className="button button--primary button--block" to={checkoutDraftUrl(order.id)}>继续支付 <ArrowRight size={16} /></Link>}
        </aside>
      </div>
    </div>
  )
}

export function OrderSuccessPage() {
  const { id } = useParams()
  const order = useClub().orders.find((item) => item.id === id)
  if (!order) return <MissingPage title="未找到这笔订单" to={accountLinks.orders} action="查看我的订单" />
  return (
    <div className="container inner-page success-page">
      <div className="success-card">
        <div className="success-icon"><Check size={37} strokeWidth={1.7} aria-hidden="true" /></div>
        <h1>下单成功</h1>
        <p>订单已保存，实付 ¥0。{ARRANGEMENT_NOTICE}</p>
        <KeyValues rows={[
          ['订单编号', order.id], ['所属俱乐部', order.clubName || '未记录'],
          ['服务', order.demandPath?.join(' / ') || order.serviceName], ['指定陪玩', order.playerName || '未指定'],
          ['服务量', formatDuration(order.unit, order.amount * order.quantity)],
          ['订单合计', money(order.total)], ['已扣灰域币', formatCoins(order.coins)],
        ]} />
        <div className="success-actions">
          <Link to={orderUrl(order.id)} className="button button--primary">查看订单 <ArrowRight size={18} /></Link>
          <Link to={accountLinks.history} className="button button--quiet">查看消费明细</Link>
          <Link to="/services" className="button button--quiet">返回大厅</Link>
        </div>
      </div>
    </div>
  )
}
