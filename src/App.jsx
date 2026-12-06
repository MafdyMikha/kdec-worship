import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import { AppProvider, useStore } from './store/useStore.jsx'
import { ADMIN_CONTROL_PERMISSIONS, hasAnyPermission, hasPermission, isAdminUser } from './lib/permissions.js'
import { reconcilePushAccount } from './lib/pushClient.js'
import Layout from './components/layout'
import { Notifications } from './components/ui'
import BrandLogo from './components/BrandLogo.jsx'
const Login = lazy(() => import('./pages/Login'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const MemberHome = lazy(() => import('./pages/MemberHome'))
const ServiceDetail = lazy(() => import('./pages/ServiceDetail'))
const Songs = lazy(() => import('./pages/Songs'))
const SongDetail = lazy(() => import('./pages/SongDetail'))
const People = lazy(() => import('./pages/People'))
const Schedule = lazy(() => import('./pages/Schedule'))
const RatingSettings = lazy(() => import('./pages/Evaluations').then(module=>({default:module.RatingSettings})))
const Evaluations = lazy(() => import('./pages/Evaluations'))
const Reports = lazy(() => import('./pages/Reports'))
const Announcements = lazy(() => import('./pages/Announcements'))
const Settings = lazy(() => import('./pages/Settings'))
const Profile = lazy(() => import('./pages/Profile'))
const Invitations = lazy(() => import('./pages/Invitations'))
const Attendance = lazy(() => import('./pages/Attendance'))
const WhatsAppBulk = lazy(() => import('./pages/WhatsAppBulk'))
const Requests = lazy(() => import('./pages/Requests'))
const AdminControl = lazy(() => import('./pages/AdminControl'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))

// Signature loader: the official mark stays intact while harmonic rings move around it.
// Shown only while real work is pending (auth, data, a lazy route); never on a timer.
function Spinner({ inline = false }) {
  const isAr = document.documentElement.lang === 'ar'
  return (
    <div className={`k-loader ${inline ? 'k-loader-inline' : ''}`} role="status">
      <div className="k-loader-stage" aria-hidden="true">
        <span className="k-loader-ring"/><span className="k-loader-ring"/><span className="k-loader-ring"/>
        <BrandLogo eager sizes="56px" label=""/>
      </div>
      <p>{isAr ? 'جاري تحميل مساحة الفريق…' : 'Loading your team workspace…'}</p>
    </div>
  )
}

function ConfigurationError() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-white flex items-center justify-center">
      <section className="w-full max-w-lg rounded-2xl border border-red-400/30 bg-slate-900 p-8 shadow-2xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-red-300">Configuration required</p>
        <h1 className="mt-2 text-2xl font-bold">KDEC Worship cannot start safely.</h1>
        <p className="mt-3 text-sm leading-6 text-slate-300">
          Configure valid <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> values,
          then restart the application to connect to the live database.
        </p>
      </section>
    </main>
  )
}

function AdminOnly({ children }) {
  const { currentUser } = useStore()
  return isAdminUser(currentUser) ? children : <Navigate to="/" replace />
}

function PermissionOnly({ permission, children }) {
  const { currentUser } = useStore()
  return hasPermission(currentUser,permission) ? children : <Navigate to="/" replace />
}

function PermissionOnlyAny({ permissions, children }) {
  const { currentUser } = useStore()
  return hasAnyPermission(currentUser,permissions) ? children : <Navigate to="/" replace />
}

function AuthGate() {
  const { currentUser, authLoading, configurationError, isPasswordRecovery, notifications, ministry } = useStore()
  useEffect(() => {
    if (!authLoading && !configurationError) void reconcilePushAccount(currentUser?.id || null).catch(() => {})
  }, [authLoading, configurationError, currentUser?.id])
  const inviteCode = new URLSearchParams(window.location.search).get('invite')

  let content
  if (authLoading || (currentUser && ministry.loading && !ministry.ready)) content = <Spinner/>
  else if (configurationError) content = <ConfigurationError/>

  // Password recovery link clicked — show "set new password" screen
  // regardless of whether Supabase created a temporary session
  else if (isPasswordRecovery) content = <Suspense fallback={<Spinner/>}><ResetPassword/></Suspense>
  else if (!currentUser) content = <Suspense fallback={<Spinner/>}><Login inviteCode={inviteCode}/></Suspense>
  else {
    const isAdmin = isAdminUser(currentUser)
    content = (
      <Layout>
        <Suspense fallback={<Spinner inline/>}><Routes>
          <Route path="/"              element={isAdmin ? <Dashboard/> : <MemberHome/>}/>
          <Route path="/dashboard"     element={<AdminOnly><Dashboard/></AdminOnly>}/>
          <Route path="/home"          element={<MemberHome/>}/>
          <Route path="/services"      element={<Navigate to="/schedule" replace/>}/>
          <Route path="/services/youth" element={<Navigate to="/services" replace/>}/>
          <Route path="/services/:id"  element={<ServiceDetail/>}/>
          <Route path="/songs"         element={<Songs/>}/>
          <Route path="/songs/:id"     element={<SongDetail/>}/>
          <Route path="/people"        element={<PermissionOnly permission="users.view"><People/></PermissionOnly>}/>
          <Route path="/schedule"      element={<Schedule/>}/>
          <Route path="/reports"       element={<PermissionOnlyAny permissions={['reports.view','reports.own']}><Reports/></PermissionOnlyAny>}/>
          <Route path="/ratings/settings" element={<PermissionOnly permission="ratings.configure"><RatingSettings/></PermissionOnly>}/>
          <Route path="/evaluations" element={<PermissionOnly permission="evaluations.manage"><Evaluations/></PermissionOnly>}/>
          <Route path="/announcements" element={<Announcements/>}/>
          <Route path="/attendance"    element={<Attendance/>}/>
          <Route path="/checkin/:token" element={<Attendance/>}/>
          <Route path="/events"        element={<Navigate to="/schedule" replace/>}/>
          <Route path="/requests"      element={<Requests/>}/>
          <Route path="/settings"      element={<Settings/>}/>
          <Route path="/profile"       element={<Profile/>}/>
          <Route path="/invitations"   element={<PermissionOnly permission="invitations.manage"><Invitations/></PermissionOnly>}/>
          <Route path="/whatsapp"      element={<PermissionOnly permission="users.view"><WhatsAppBulk/></PermissionOnly>}/>
          <Route path="/admin/settings" element={<PermissionOnlyAny permissions={ADMIN_CONTROL_PERMISSIONS}><AdminControl/></PermissionOnlyAny>}/>
          <Route path="*"              element={<Navigate to="/" replace/>}/>
        </Routes></Suspense>
      </Layout>
    )
  }

  return <>{content}<Notifications items={notifications}/></>
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AuthGate/>
      </BrowserRouter>
    </AppProvider>
  )
}
