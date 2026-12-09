import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, parsePath, Route, Routes, useLocation } from 'react-router-dom'
import type { Location } from 'react-router-dom'
import { AccountPage } from './Account'
import { BrandIntro } from './BrandIntro'
import { getClub, getPlayer } from './catalog'
import { CheckoutPage } from './Checkout'
import { restoreDraft } from './checkout-draft'
import { ClubProvider } from './club'
import { ClubDetailPage, ClubsLobby } from './Clubs'
import { Footer, Header } from './components'
import { MissingPage, PlayerDetailPage, ServiceDetailPage } from './Details'
import { Home } from './Home'
import { PlayersLobby, ServicesLobby } from './Lobbies'
import { OrderDetailPage, OrderSuccessPage } from './Orders'
import './styles.css'
import './commerce.css'
import './home.css'
import './booking-layout.css'
import './motion.css'

function bookingBackground(location: Location) {
  if (location.pathname !== '/checkout') return
  const params = new URLSearchParams(location.search)
  const saved = restoreDraft(params.get('draft'))?.draft
  const scope = saved?.scope ?? params.get('scope')
  if (scope !== 'club' && scope !== 'player') return
  const previous = location.state?.bookingFrom
  if (typeof previous === 'string' && /^\/(clubs|players|services)(?:[/?]|$)/.test(previous)) return previous
  if (scope === 'player') {
    const player = getPlayer(saved?.playerId ?? params.get('player'))
    if (player) return '/players/' + player.id
  } else {
    const club = getClub(saved?.clubId ?? params.get('club'))
    if (club) return '/clubs/' + club.id
  }
}

function App() {
  const location = useLocation()
  const background = bookingBackground(location)
  const visibleRoute = background ? parsePath(background) : location
  const visiblePath = visibleRoute.pathname ?? location.pathname
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [visiblePath])

  return (
    <div className="site">
      <Header route={visibleRoute} />
      <main id="main-content" tabIndex={-1}>
        <Routes location={background || location}>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<ServicesLobby />} />
          <Route path="/services/:id" element={<ServiceDetailPage />} />
          <Route path="/clubs" element={<ClubsLobby />} />
          <Route path="/clubs/:id" element={<ClubDetailPage />} />
          <Route path="/players" element={<PlayersLobby />} />
          <Route path="/players/:id" element={<PlayerDetailPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/order-success/:id" element={<OrderSuccessPage />} />
          <Route path="*" element={<MissingPage title="未找到页面" to="/" action="返回首页" />} />
        </Routes>
      </main>
      <Footer />
      {background && <CheckoutPage />}
      <BrandIntro />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter useTransitions={false}>
      <ClubProvider><App /></ClubProvider>
    </HashRouter>
  </StrictMode>,
)
