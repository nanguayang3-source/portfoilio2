import { useId, useRef, useState } from 'react'
import { ArrowRight, Headset, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ARRANGEMENT_NOTICE } from './commerce'
import { BookingLink } from './components'

export function ClubSupport({ name, actionUrl, orderId, label, initialQuestion = 0 }: {
  name: string; actionUrl?: string; orderId?: string; label?: string; initialQuestion?: number
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()
  const [question, setQuestion] = useState(0)
  const answers = [
    {
      label: '下单与修改',
      text: '选择套餐、地图和阵容，再填写游戏昵称与区服。付款前可返回核对页修改需求。',
    },
    {
      label: '陪玩安排',
      text: '可在点单时填写陪玩偏好。' + ARRANGEMENT_NOTICE,
    },
    {
      label: '售后与账单',
      text: (orderId ? '本单编号为 ' + orderId + '。' : '请保留订单编号和交易时间。') +
        '在钱包明细中可按订单编号核对灰域币变动。当前仅提供售后指引，暂无在线退款办理。',
    },
  ]

  function open() {
    setQuestion(orderId ? 2 : initialQuestion)
    dialog.current?.showModal()
  }

  return (
    <>
      <button ref={trigger} className="button button--quiet" type="button" aria-haspopup="dialog"
        aria-controls={id} onClick={open}>
        <Headset size={17} aria-hidden="true" />{label ?? (orderId ? '客服与售后' : '联系客服')}
      </button>
      <dialog className="club-support-dialog" ref={dialog} id={id} aria-labelledby={id + '-title'}
        aria-describedby={id + '-intro'} onClose={() => trigger.current?.focus()}>
        <header className="club-support-header">
          <div className="club-support-icon" aria-hidden="true"><Headset size={22} /></div>
          <div><h2 id={id + '-title'}>{name}客服</h2><p id={id + '-intro'}>当前无人工客服在线，可查看下单与售后指引。</p></div>
          <button className="icon-button" type="button" aria-label="关闭客服" onClick={() => dialog.current?.close()}><X size={18} /></button>
        </header>
        <div className="club-support-choices" role="group" aria-label="常见问题">
          {answers.map((item, index) => (
            <button className="filter-chip" key={item.label} type="button" aria-pressed={question === index}
              aria-controls={id + '-answer'} onClick={() => setQuestion(index)}>{item.label}</button>
          ))}
        </div>
        <p className="club-support-answer" id={id + '-answer'} aria-live="polite">{answers[question].text}</p>
        {actionUrl && (orderId
          ? <Link className="button button--primary button--block" to={actionUrl} onClick={() => dialog.current?.close()}>
              查看钱包明细 <ArrowRight size={17} aria-hidden="true" />
            </Link>
          : <BookingLink className="button button--primary button--block" to={actionUrl} onClick={() => dialog.current?.close()}>
              自助下单 <ArrowRight size={17} aria-hidden="true" />
            </BookingLink>)}
      </dialog>
    </>
  )
}
