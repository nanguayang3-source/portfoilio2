import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowRight, ChevronRight, Flame, Headset, Layers3, Pause, Play, ShieldCheck, Star, Trophy } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { assetPath } from './asset-path'
import { categories, checkoutUrl, clubs, formatPlan, getClub, getPlayer, serviceListing, services, startingPackage } from './catalog'
import type { Category, Player } from './catalog'
import { FavoriteButton, PackagePrice, SelectControl, ServiceCard } from './components'
import type { FeaturedService } from './components'
import { branches, cheapestOffer, clubDemandOffers, playerDemandOffers, tiers } from './demand-catalog'

const recommended = ['shan-gui', 'ye-lan', 'bei-chen', 'yu-wu', 'lin-yu'].flatMap((id) => getPlayer(id) ?? [])
const featuredServices: Record<string, FeaturedService | undefined> = {
  'extraction-escort': { badge: '撤离护航', tone: 'orange', description: '单陪或双陪 · 路线与撤离协作' },
  'extraction-coach': { badge: '任务挑战', tone: 'gold', description: '零号大坝 · 部门任务与主题挑战' },
  'extraction-squad': { badge: '休闲组队', tone: 'olive', description: '日常开黑 · 新手熟图' },
  'warfare-squad': { badge: '小队攻防', tone: 'sand', description: '据点攻防 · 兵种配合' },
}
const popular = services.filter((service) => featuredServices[service.id])
const starterService = services.find((service) => service.id === 'extraction-squad') ?? services[0]
const starterPackage = serviceListing(starterService)

function QuickOrderStep({ number, icon, label, children }: { number: string; icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <label className="quick-order-step">
      <span className="quick-step-icon" aria-hidden="true">{icon}</span>
      <span className="quick-step-number" aria-hidden="true">{number}</span>
      <span className="quick-step-control"><span>{label}</span>{children}</span>
    </label>
  )
}

function QuickOrder() {
  const [clubId, setClubId] = useState(clubs[0].id)
  const [category, setCategory] = useState<Category>(categories[0])
  const [choiceId, setChoiceId] = useState('')
  const offers = clubDemandOffers(clubId)
  const availableCategories = categories.filter((item) => offers.some(({ service }) => service.category === item))
  const activeCategory = availableCategories.includes(category) ? category : availableCategories[0]
  const choices = offers.filter(({ service }) => service.category === activeCategory).flatMap((offer) =>
    offer.service.plans.map((plan) => ({ offer, plan, id: offer.id + ':' + plan.id })))
  const choice = choices.find(({ id }) => id === choiceId) ?? choices[0]
  const { offer, plan } = choice
  const { rate } = startingPackage([{ ...offer.service, plans: [plan] }])

  return (
    <aside className="quick-order" aria-labelledby="quick-heading">
      <div className="quick-order-heading">
        <h2 id="quick-heading">快速下单</h2>
        <p>先选俱乐部，查看店内报价</p>
      </div>
      <div className="quick-order-body">
        <div className="quick-order-fields">
          <QuickOrderStep number="01" label="俱乐部" icon={<Trophy size={20} />}>
            <SelectControl value={clubId} onChange={(event) => { setClubId(event.target.value); setChoiceId('') }}>
              {clubs.map((club) => <option value={club.id} key={club.id}>{club.name}</option>)}
            </SelectControl>
          </QuickOrderStep>
          <QuickOrderStep number="02" label="订单类型" icon={<Headset size={20} />}>
            <SelectControl value={activeCategory} onChange={(event) => { setCategory(event.target.value as Category); setChoiceId('') }}>
              {availableCategories.map((item) => <option key={item}>{item}</option>)}
            </SelectControl>
          </QuickOrderStep>
          <QuickOrderStep number="03" label="服务套餐" icon={<Layers3 size={20} />}>
            <SelectControl value={choice.id} onChange={(event) => setChoiceId(event.target.value)}>
              {branches.map((branch) => {
                const items = choices.filter(({ offer }) => offer.branch.id === branch.id)
                return items.length > 0 && <optgroup key={branch.id} label={branch.name}>
                  {items.map(({ id, offer, plan }) => <option value={id} key={id}>
                    {offer.service.name}{offer.tier !== 'field' ? ' · ' + tiers[offer.tier] : ''} · {formatPlan(plan)}
                  </option>)}
                </optgroup>
              })}
            </SelectControl>
          </QuickOrderStep>
        </div>
        <div className="quick-order-total" aria-live="polite">
          <span>{offer.service.name}<small>{[offer.branch.kind === '地图' ? offer.branch.name : '', formatPlan(plan)].filter(Boolean).join(' · ')}</small></span>
          <PackagePrice plan={plan} rate={rate} />
        </div>
        <Link className="button button--primary quick-order-action" to={checkoutUrl(offer.service, undefined, plan, getClub(clubId), rate.size, 'global', offer.id)}>立即下单 <ArrowRight size={16} /></Link>
      </div>
    </aside>
  )
}

function ClubsSection() {
  return (
    <section className="home-section clubs-section" id="clubs" aria-labelledby="clubs-heading" data-reveal>
      <div className="section-heading">
        <div className="section-title">
          <h2 id="clubs-heading"><Trophy size={22} strokeWidth={1.8} />电竞俱乐部</h2>
          <p>按擅长玩法查看队伍</p>
        </div>
        <Link to="/clubs" className="text-link">查看全部俱乐部 <ChevronRight size={15} /></Link>
      </div>
      <div className="club-grid">
        {clubs.slice(0, 6).map((club) => (
          <Link to={'/clubs/' + club.id} className="club-card" key={club.id} data-club={club.id} aria-label={'进入' + club.name}>
            <img src={assetPath(club.cover)} alt="" loading="lazy" width="760" height="520" />
            <div className="club-emblem" aria-hidden="true">
              <svg className="club-mark" width="59" height="59" viewBox="0 0 42 42" fill="currentColor"><path fillRule="evenodd" d={club.mark} /></svg>
            </div>
            <div className="club-card-copy">
              <div><h3>{club.name}</h3><p>{club.description}</p></div>
              <span className="club-entry" aria-hidden="true">进入俱乐部 <ArrowRight size={13} /></span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

function ExpertCard({ player }: { player: Player }) {
  const choice = cheapestOffer(playerDemandOffers(player))
  return (
    <article className="expert-card">
      <Link to={'/players/' + player.id} className="expert-info" aria-label={'查看' + player.name + '的档案'}>
        <img src={assetPath(player.portrait)} alt="" width="54" height="54" loading="lazy" />
        <div>
          <h3>{player.name}</h3>
          <span className="expert-rank">{player.rank}</span>
          <p>
            {choice && <PackagePrice plan={choice.plan} rate={choice.rate} from />}
          </p>
        </div>
      </Link>
      <FavoriteButton player={player} />
    </article>
  )
}

const heroSlides = [
  { image: '/media/field-banner.webp', scene: '天际港', lead: '找队友，一起进图', detail: '烽火地带 · 全面战场' },
  { image: '/media/account-field.webp', scene: '潮汐监狱', lead: '进潮汐监狱，找熟图队友', detail: '烽火地带 · 组队护航' },
]

function HomeHero() {
  const [active, setActive] = useState(0)
  const [manualPause, setManualPause] = useState(false)
  const [hovering, setHovering] = useState(false)
  const [focused, setFocused] = useState(false)
  const slide = heroSlides[active]
  useEffect(() => {
    if (manualPause || hovering || focused) return
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const interval = window.setInterval(() => {
      if (!preference.matches && !document.hidden) setActive((previous) => (previous + 1) % heroSlides.length)
    }, 9000)
    return () => window.clearInterval(interval)
  }, [manualPause, hovering, focused])

  return (
    <section className="hero" aria-labelledby="hero-title" onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}
      onFocusCapture={() => setFocused(true)} onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}>
      {heroSlides.map((item, index) => <img className="hero-image" key={item.image} src={assetPath(item.image)} alt=""
        data-active={index === active} data-slide={index} fetchPriority={index === 0 ? 'high' : 'low'} />)}
      <div className="hero-shade" aria-hidden="true" />
      <div className="container home-shell hero-inner">
        <span className="hero-mark" aria-hidden="true" />
        <div className="hero-copy">
          <div className="hero-kicker">灰域俱乐部 · 三角洲陪玩</div>
          <h1 id="hero-title">三角洲行动</h1>
          <div className="hero-slide-copy" key={slide.scene}>
            <p className="hero-lead">{slide.lead}</p>
            <p className="hero-description">{slide.detail}</p>
          </div>
        </div>
        <Link to="/services" className="button hero-cta">浏览服务 <ChevronRight size={17} /></Link>
      </div>
      <div className="hero-controls" role="group" aria-label="首页横幅">
        {heroSlides.map((item, index) => <button type="button" className="hero-dot" key={item.scene}
          aria-label={'显示' + item.scene} aria-pressed={index === active} onClick={() => setActive(index)} />)}
        <button type="button" className="hero-pause" aria-label={manualPause ? '播放轮播' : '暂停轮播'} onClick={() => setManualPause(!manualPause)}>
          {manualPause ? <Play size={14} /> : <Pause size={14} />}
        </button>
      </div>
    </section>
  )
}

export function Home() {
  const [params] = useSearchParams()
  const section = params.get('section')

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (section === 'clubs') document.getElementById('clubs')?.scrollIntoView()
      else window.scrollTo(0, 0)
    })
    return () => cancelAnimationFrame(frame)
  }, [section])

  useEffect(() => {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-visible', '')
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.12 })
    document.querySelectorAll('[data-reveal]').forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <HomeHero />
      <div className="container home-shell home-content">
        <div className="home-order-grid">
          <section aria-labelledby="popular-heading">
            <div className="section-heading popular-heading">
              <div className="section-title">
                <h2 id="popular-heading">热门推荐 <Flame size={17} fill="currentColor" /></h2>
                <p>护航、趣味挑战与休闲开黑</p>
              </div>
              <Link to="/services" className="text-link">查看全部 <ChevronRight size={15} /></Link>
            </div>
            <div className="service-grid home-services">
              {popular.map((service) => <ServiceCard key={service.id} service={service} featured={featuredServices[service.id]} />)}
            </div>
          </section>
          <QuickOrder />
        </div>
        <ClubsSection />
        <div className="home-section home-expert-strip" data-reveal>
          <section className="experts-section" aria-labelledby="experts-heading">
            <div className="section-heading">
              <div className="section-title">
                <h2 id="experts-heading"><Star size={22} fill="currentColor" />推荐大神</h2>
                <p>按擅长打法找队友</p>
              </div>
              <Link to="/players" className="text-link">查看全部 <ChevronRight size={15} /></Link>
            </div>
            <div className="expert-grid">
              {recommended.map((player) => <ExpertCard key={player.id} player={player} />)}
            </div>
          </section>
          <aside className="newcomer-card" aria-labelledby="newcomer-heading">
            <img src={assetPath('/media/newcomer.webp')} alt="" width="640" height="360" loading="lazy" />
            <div className="newcomer-copy">
              <h2 id="newcomer-heading">新手组队入口</h2>
              <p>烽火休闲开黑 <PackagePrice plan={starterPackage.plan} rate={starterPackage.rate} from /></p>
              <Link to={'/services/' + starterService.id} className="button">查看新手套餐 <ArrowRight size={15} /></Link>
            </div>
          </aside>
        </div>
        <div className="home-assurance"><ShieldCheck size={18} /><strong>点单须知</strong><span>先选套餐和阵容</span><span>付款前核对费用</span><span>订单与消费记录可查询</span></div>
      </div>
    </>
  )
}
