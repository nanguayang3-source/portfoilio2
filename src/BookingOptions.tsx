import { useId } from 'react'
import { formatFormation, formatPlan, formationNames, money, priceBasisUnit, statusLabels } from './catalog'
import type { FormationSize, Plan, Player } from './catalog'
import { SelectControl } from './components'

export function PlanPicker({ plans, value, formation, onChange }: {
  plans: Plan[]; value: string; formation: FormationSize; onChange: (id: string) => void
}) {
  const group = useId()
  if (plans.length === 1) return <div className="field booking-only-plan">
    <span>服务套餐</span><strong className="booking-static-option">{formatPlan(plans[0])}</strong>
  </div>
  return (
    <fieldset className="plan-picker">
      <legend>服务套餐</legend>
      <div className="plan-options">
        {plans.map((plan) => {
          const rate = plan.rates.find(({ size }) => size === formation) ?? plan.rates[0]
          return (
            <label className="plan-option" key={plan.id}>
              <input type="radio" name={group} value={plan.id} checked={value === plan.id} onChange={() => onChange(plan.id)} />
              <span>
                <strong>{formatPlan(plan)}</strong>
                {rate.size !== formation && <span className="plan-name">切换为{formationNames[rate.size]}</span>}
                <span>{money(rate.price)} / {rate.basis === 'per-team' && plan.unit === 'package' ? '整套' : priceBasisUnit(rate.basis)}</span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export function FormationSelect({ plan, value, onChange }: { plan: Plan; value: FormationSize; onChange: (size: FormationSize) => void }) {
  if (plan.rates.length === 1) return <div className="field">
    <span>陪玩阵容</span><strong className="booking-static-option">{formatFormation(plan.rates[0].size)}</strong>
  </div>
  return (
    <label className="field">
      <span>陪玩阵容</span>
      <SelectControl value={value} onChange={(event) => onChange(Number(event.target.value) as FormationSize)}>
        {plan.rates.map(({ size }) => (
          <option key={size} value={size}>{formatFormation(size)}</option>
        ))}
      </SelectControl>
    </label>
  )
}

export function PlayerSelect({ roster, label = '指定陪玩', value, onChange }: {
  roster: Player[]; label?: string; value: string; onChange: (id: string) => void
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <SelectControl value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">暂不指定</option>
        {roster.map((player) => <option key={player.id} value={player.id}>{player.name} · {statusLabels[player.status]}</option>)}
      </SelectControl>
    </label>
  )
}
