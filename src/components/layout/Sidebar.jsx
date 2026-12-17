import { NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, Calendar, Music2, Users, MessageSquare, BarChart3, ChevronLeft, ChevronRight, Settings, UserPlus, QrCode,  Home, MessageCircle, ClipboardList, ClipboardCheck, ShieldCog } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { useStore } from '../../store/useStore.jsx'
import { useLang } from '../../lib/i18n.jsx'
import BrandLogo from '../BrandLogo.jsx'
import { initialsOf } from '../../lib/initials.js'
import { Badge } from '../ui'
import { canAccessAdminControl, canManageWorship, hasPermission, isAdminUser } from '../../lib/permissions.js'

const WaIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
)

export default function Sidebar({ compactByDefault = false }) {
  const [collapsed, setCollapsed] = useState(true)
  const railRef = useRef(null)
  const markerRef = useRef(null)
  const { pathname } = useLocation()
  const homePath = compactByDefault && ['/home', '/dashboard'].includes(pathname) ? pathname : '/'
  const { currentUser, announcements } = useStore()
  const { t, isAr } = useLang()
  const isAdmin = isAdminUser(currentUser)
  const isManager = canManageWorship(currentUser)

  const adminNav = [
    { to:homePath,         icon:<LayoutDashboard size={20}/>, key:'dashboard'    },
    { to:'/songs',         icon:<Music2 size={20}/>,          key:'songs'        },
    { to:'/people',        icon:<Users size={20}/>,           key:'people', permission:'users.view' },
    { to:'/schedule',      icon:<Calendar size={20}/>,        key:'schedule'     },
    { to:'/attendance',    icon:<QrCode size={20}/>,          key:'attendance'   },
    { to:'/requests',      icon:<ClipboardList size={20}/>,   key:'requests'     },
    { to:'/whatsapp',      icon:<WaIcon/>,                    key:'whatsappBulk', permission:'users.view' },
    { to:'/reports',       icon:<BarChart3 size={20}/>,       key:'reports', permission:'reports.view', ownReports:true },
    { to:'/announcements', icon:<MessageSquare size={20}/>,   key:'announcements', badge: announcements.length },
  ]

  const memberNav = [
    { to:homePath,         icon:<Home size={20}/>,            key:'home'         },
    { to:'/schedule',      icon:<Calendar size={20}/>,        key:'schedule'     },
    { to:'/songs',         icon:<Music2 size={20}/>,          key:'songs'        },
    { to:'/attendance',    icon:<QrCode size={20}/>,          key:'checkIn'      },
    { to:'/requests',      icon:<ClipboardList size={20}/>,   key:'requests'     },
    { to:'/announcements', icon:<MessageSquare size={20}/>,   key:'announcements', badge: announcements.length },
  ]

  const managerNav = [
    memberNav[0],
    ...memberNav.slice(1),
  ]

  const baseNav = isAdmin ? adminNav : isManager ? managerNav : memberNav
  const permissionNav = [
    { to:'/evaluations', icon:<ClipboardCheck size={20}/>, key:'evaluations', permission:'evaluations.manage' },
    { to:'/people', icon:<Users size={20}/>, key:'people', permission:'users.view' },
    { to:'/whatsapp', icon:<WaIcon/>, key:'whatsappBulk', permission:'users.view' },
    { to:'/reports', icon:<BarChart3 size={20}/>, key:'reports', permission:'reports.view', ownReports:true },
  ]
  const nav = [
    ...baseNav.filter(item=>!item.permission||(hasPermission(currentUser,item.permission)||(item.ownReports&&hasPermission(currentUser,'reports.own')))),
    ...permissionNav.filter(item=>(hasPermission(currentUser,item.permission)||(item.ownReports&&hasPermission(currentUser,'reports.own')))&&!baseNav.some(base=>base.to===item.to)),
  ]

  useLayoutEffect(() => {
    const rail = railRef.current
    const marker = markerRef.current
    const nav = rail.querySelector('nav')
    const active = rail.querySelector('a[aria-current="page"]')

    function align(immediate = false) {
      if (!collapsed || !active || !rail.offsetWidth) {
        marker.style.visibility = 'hidden'
        return
      }
      const bounds = rail.getBoundingClientRect()
      const target = active.getBoundingClientRect()
      const clip = (nav.contains(active) ? nav : rail).getBoundingClientRect()
      const visibleTop = Math.max(0, clip.top - target.top)
      const visibleBottom = Math.max(0, target.bottom - clip.bottom)
      marker.style.visibility = visibleTop + visibleBottom < target.height ? 'visible' : 'hidden'
      marker.style.transitionDuration = immediate ? '0ms' : ''
      marker.style.width = `${target.width}px`
      marker.style.height = `${target.height}px`
      marker.style.clipPath = `inset(${visibleTop}px 0 ${visibleBottom}px 0)`
      marker.style.transform = `translate(${target.left - bounds.left - rail.clientLeft}px, ${target.top - bounds.top - rail.clientTop}px)`
    }

    align()
    const followScroll = () => align(true)
    const observer = new ResizeObserver(() => align())
    observer.observe(rail)
    observer.observe(nav)
    if (active) observer.observe(active)
    nav.addEventListener('scroll', followScroll, { passive: true })
    return () => {
      observer.disconnect()
      nav.removeEventListener('scroll', followScroll)
    }
  })

  return (
    <aside ref={railRef} className={`worship-sidebar ${collapsed ? 'w-16' : 'w-60'} flex-shrink-0 flex-col relative hidden md:flex`}>
      <span ref={markerRef} className="worship-nav-indicator" aria-hidden="true"/>
      {/* Theme-aware clean lockup; tower only in the compact sidebar. */}
      <div className={`worship-sidebar-brand ${collapsed ? 'is-collapsed' : ''}`}>
        {collapsed ? <BrandLogo compact sizes="40px" eager/> : <BrandLogo variant="lockup" sizes="48px" eager/>}
        {!collapsed && <p className="worship-brand-caption">
          {isAr ? 'جيل يسعى إلى محضره' : 'A generation pursuing His presence.'}
        </p>}
      </div>

      {/* Nav */}
      <nav aria-label={isAr ? 'التنقل الرئيسي' : 'Main navigation'} className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto" style={{ scrollbarWidth:'none' }}>
        {nav.map(item => (
          <NavLink key={item.to} to={item.to} end={item.to === homePath}
            title={collapsed ? t(item.key) : undefined}
            aria-label={collapsed ? (item.key === 'evaluations' ? (isAr ? 'التقييمات' : 'Evaluations') : t(item.key)) : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                isActive ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}>
            <span className="flex-shrink-0">{item.icon}</span>
            {!collapsed && <span className="flex-1">{(item.key==='evaluations'?(isAr?'التقييمات':'Evaluations'):t(item.key))}</span>}
            {!collapsed && item.badge > 0 && <Badge color="indigo" size="xs">{item.badge}</Badge>}
          </NavLink>
        ))}

        {hasPermission(currentUser,'invitations.manage') && (
          <NavLink to="/invitations"
            aria-label={t('invitations')}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                isActive ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}>
            <UserPlus size={20}/>
            {!collapsed && <span>{t('invitations')}</span>}
          </NavLink>
        )}
        {canAccessAdminControl(currentUser) && (
          <NavLink to="/admin/settings" aria-label={t('adminControl')}
            className={({isActive})=>`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${isActive?'bg-indigo-600 text-white':'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}>
            <ShieldCog size={20}/>{!collapsed&&<span>{t('adminControl')}</span>}
          </NavLink>
        )}
      </nav>

      {/* Settings */}
      <div className="px-2 py-3 border-t border-slate-800">
        <NavLink to="/profile" className="worship-sidebar-profile flex items-center gap-3 px-3 py-3 rounded-lg">
          <span className="worship-initials">{initialsOf(currentUser?.name, 'K')}</span>
          {collapsed && <span className="sr-only">{t('profile')}</span>}
          {!collapsed && <span className="min-w-0"><span className="block text-sm font-medium truncate" dir="auto">{currentUser?.name}</span><span className="text-xs text-slate-500">{t('profile')}</span></span>}
        </NavLink>
        <NavLink to="/settings"
          aria-label={t('settings')}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
              isActive ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}>
          <Settings size={20}/>
          {!collapsed && <span>{t('settings')}</span>}
        </NavLink>
      </div>

      {/* Collapse toggle */}
      <button onClick={() => setCollapsed(!collapsed)}
        aria-expanded={!collapsed}
        aria-label={collapsed ? (isAr ? 'توسيع القائمة' : 'Expand sidebar') : (isAr ? 'طي القائمة' : 'Collapse sidebar')}
        className={`worship-sidebar-toggle absolute top-20 w-6 h-6 flex items-center justify-center cursor-pointer z-10 ${isAr ? '-left-3' : '-right-3'}`}>
        {(collapsed ? isAr : !collapsed) ? <ChevronLeft size={12}/> : <ChevronRight size={12}/>}
      </button>
    </aside>
  )
}
