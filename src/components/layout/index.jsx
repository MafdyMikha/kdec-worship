import './navigationMotion.css'
import Sidebar from './Sidebar'
import Header from './Header'
import PwaStatus from '../pwa/PwaStatus.jsx'
import MobileNav from './MobileNav'
import { useStore } from '../../store/useStore.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { useLocation } from 'react-router-dom'
import { isAdminUser } from '../../lib/permissions.js'

export default function Layout({ children }) {
  const { currentUser } = useStore()
  const { t, isAr } = useLang()
  const { pathname } = useLocation()
  const isAdmin=isAdminUser(currentUser)

  const PAGE_KEYS = {
    '/':             isAdmin ? 'dashboard' : 'home',
    '/dashboard':    'dashboard',
    '/home':         'home',
    '/services':     'services',
    '/songs':        'songs',
    '/people':       'people',
    '/schedule':     'schedule',
    '/evaluations':  'evaluations',
    '/ratings/settings': 'ratings',
    '/reports':      'reports',
    '/announcements':'announcements',
    '/settings':     'settings',
    '/profile':      'profile',
    '/invitations':  'invitations',
    '/attendance':   'attendance',
    '/checkin':      'attendance',
    '/events':       'events',
    '/requests':     'requests',
    '/whatsapp':     'whatsappBulk',
    '/admin/settings':'adminControl',
  }

  const base  = Object.keys(PAGE_KEYS).find(k => pathname === k || (k !== '/' && k !== '/home' && pathname.startsWith(k)))
  const key   = PAGE_KEYS[base] || 'dashboard'
  const title = key === 'evaluations' ? (isAr ? 'التقييمات' : 'Evaluations')
    : key === 'ratings' ? (isAr ? 'إعدادات التقييم' : 'Rating Settings') : t(key)
  const home = ['/', '/home', '/dashboard'].includes(pathname.replace(/\/$/, '') || '/')
  const introductions = {
    '/songs': isAr ? 'ترانيم نحملها معنا في العبادة.' : 'The songs we carry into worship.',
    '/services': isAr ? 'مساحة للاستعداد والتخطيط والخدمة معًا.' : 'A space to prepare, plan, and serve together.',
    '/people': isAr ? 'مواهب متعددة. فريق واحد.' : 'Many gifts. One team.',
    '/schedule': isAr ? 'خطط الفريق القادمة، في مكان واحد.' : 'Your team’s plans, together in one place.',
    '/attendance': isAr ? 'الحضور والاستعداد للخدمة، في مكان واحد.' : 'Check in, stay connected, and be ready to serve.',
    '/settings': isAr ? 'اضبط تجربتك بالطريقة التي تناسبك.' : 'Make this space work for you.',
    '/profile': isAr ? 'نبذة عنك وعن خدمتك.' : 'A little about you, and how you serve.',
  }

  return (
    <div className={`worship-app flex h-screen h-dvh overflow-hidden bg-slate-50 ${home ? 'worship-dashboard-shell' : ''}`} dir={isAr ? 'rtl' : 'ltr'}>
      <a href="#main-content" className="worship-skip-link">{isAr ? 'انتقل إلى المحتوى' : 'Skip to content'}</a>
      {/* Sidebar — desktop only */}
      <Sidebar compactByDefault={home}/>

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <PwaStatus/>

        {/* Page content — extra bottom padding on mobile for bottom nav */}
        <main data-page={key} id="main-content" tabIndex={-1} className="flex-1 overflow-y-auto">
          <div className={`worship-content p-4 pb-24 md:pb-8 ${home ? 'md:p-5' : 'md:p-8'}`}>
            {!home && <Header>
              {introductions[pathname] ? <div className="worship-page-heading !mb-0 !p-0">
                <div><h1>{title}</h1><p>{introductions[pathname]}</p></div>
              </div> : <h1 className="worship-header-page-title">{title}</h1>}
            </Header>}
            {/* Keyed by route: each page arrives with the shared transition; chrome stays still. */}
            <div className="k-page" key={pathname}>{children}</div>
          </div>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <MobileNav showSignOut={home}/>

    </div>
  )
}
