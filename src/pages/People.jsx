import MinistryMemberPanel, { GuestMembers, MinistryStatus } from '../components/MinistryMemberPanel.jsx'
import { MEMBER_CATEGORIES, SERVING_STATUSES } from '../lib/ministry.js'
import { useState, useMemo } from 'react'
import { Edit2, Trash2, Mail, Phone, Users, UserPlus, Grid3X3, List, Printer, Check, History } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.jsx'
import { useLang } from '../lib/i18n.jsx'
import { Card, Btn, Badge, SearchInput, Modal, Input, Select, Textarea, TabPanel, Tabs, EmptyState, ConfirmDialog, StatusDot } from '../components/ui'
import MemberAttendanceHistory from '../components/attendance/MemberAttendanceHistory.jsx'
import { getAccessLevelLabel, hasPermission } from '../lib/permissions.js'
import { IdentityBadge, MemberAvatar } from '../components/identity/index.jsx'
import { identityForPerson, resolveIdentity } from '../lib/musicalIdentity.js'
import { TEXT_LIMITS } from '../lib/validation.js'

// A person may have `roles` (array, new) or just `role` (string, legacy) — always normalize to an array
const getRoles = (person) =>
  (Array.isArray(person?.roles) && person.roles.length > 0)
    ? person.roles
    : (person?.role ? [person.role] : [])

// ── Person Card ─────────────────────────────────────────────
function PersonCard({ person, isAdmin, currentUserId, onEdit, onDelete, onAttendance, t, isAr }) {
  const phone     = person.whatsapp || person.phone
  const [details,setDetails]=useState(false)
  const roles     = getRoles(person)
  const accessLabel = getAccessLevelLabel(person, isAr ? 'ar' : 'en')
  const { worshipRoles } = useStore()
  const identity = identityForPerson(person, worshipRoles)

  return (
    <Card className="k-person-card mi-host p-4 group">
      <div className="flex items-start gap-3 mb-3">
        <MemberAvatar person={person} identity={identity.primary.key} size="lg" intensity="subtle"/>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <button type="button" disabled={!onAttendance} onClick={()=>onAttendance?.(person)} className="font-semibold text-slate-800 truncate text-start disabled:cursor-default" dir="auto">{person.name}</button>
            <span aria-hidden="true"><StatusDot status={person.status}/></span>
            <span className="sr-only">{person.status === 'active' ? t('active') : person.status === 'inactive' ? t('inactive') : t('onLeave')}</span>
          </div>
          <div className="text-xs font-medium text-slate-500">{accessLabel}</div>
        </div>
        {isAdmin && (
          <div className="flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
            <button type="button" onClick={() => onEdit(person)} aria-label={`${t('edit')} ${person.name}`}
              className="w-9 h-9 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer"><Edit2 size={14} aria-hidden="true"/></button>
            {person.id!==currentUserId && <button type="button" onClick={() => onDelete(person.id)} aria-label={`${t('delete')} ${person.name}`}
              className="w-9 h-9 inline-flex items-center justify-center text-slate-500 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"><Trash2 size={14} aria-hidden="true"/></button>}
          </div>
        )}
      </div>

      {/* Primary musical identity, then every other role this person serves in */}
      <div className="k-person-roles">
        {roles.length > 0
          ? <>
            <IdentityBadge identity={identity.primary.key} roleName={identity.primary.roleName} size="sm" showLabel className="k-person-primary"/>
            {identity.secondary.map(entry => <IdentityBadge key={entry.roleName} identity={entry.key} roleName={entry.roleName} size="xs" showLabel/>)}
          </>
          : <Badge color="slate" size="sm">—</Badge>}
      </div>

      {person.leaderQuote&&roles.includes('Worship Leader')&&<blockquote className="mt-3 text-xs text-slate-600 italic" dir="auto">{person.leaderQuote}</blockquote>}
      <div className="mt-3 space-y-1">
        {person.email && <div className="flex items-center gap-2 text-xs text-slate-500"><Mail size={11}/><span className="truncate">{person.email}</span></div>}
        {phone && <div className="flex items-center gap-2 text-xs text-slate-500" dir="ltr"><Phone size={11}/>{phone}</div>}
      </div>
      <div className="mt-2 flex flex-wrap gap-1"><Badge color="slate">{MEMBER_CATEGORIES[person.category||'member']?.[isAr?'ar':'en']}</Badge><Badge color="slate">{SERVING_STATUSES[person.servingStatus||'active']?.[isAr?'ar':'en']}</Badge></div>
      <Btn variant="secondary" size="sm" className="mt-3 w-full" onClick={()=>setDetails(true)}>{isAr?'الحالة والتقييمات':'Status & ratings'}</Btn>
      <Modal open={details} onClose={()=>setDetails(false)} title={person.name} size="lg">{details&&<MinistryMemberPanel key={person.id} person={person}/>}</Modal>
      {onAttendance && (
        <button type="button" onClick={() => onAttendance(person)} aria-label={`${isAr?'سجل حضور':'Attendance history'} ${person.name}`}
          className="mt-3 w-full min-h-9 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-50 text-xs font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer transition-colors">
          <History size={14} aria-hidden="true"/>{isAr?'سجل الحضور':'Attendance history'}
        </button>
      )}
    </Card>
  )
}

// ── Role Group View — a person appears under EVERY role they hold ──
function ByRoleView({ people, isAdmin, currentUserId, onEdit, onDelete, onAttendance, t, isAr, ROLES }) {
  const grouped = useMemo(() => {
    const map = {}
    ROLES.forEach(r => { map[r] = people.filter(p => getRoles(p).includes(r)) })
    return map
  }, [people, ROLES])
  const { worshipRoles } = useStore()

  return (
    <div className="space-y-6">
      {ROLES.map(role => {
        const members = grouped[role] || []
        if (members.length === 0) return null
        return (
          <div key={role}>
            <div className="flex items-center gap-3 mb-3">
              <IdentityBadge identity={resolveIdentity(worshipRoles.find(entry => entry.name === role) || role)} roleName={role} size="md" showLabel/>
              <span className="text-sm text-slate-400">{members.length} {t('membersLabel')}</span>
              <div className="flex-1 h-px bg-slate-100"/>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {members.map(p => (
                <PersonCard key={p.id} person={p} isAdmin={isAdmin} currentUserId={currentUserId} onEdit={onEdit} onDelete={onDelete} onAttendance={onAttendance} t={t} isAr={isAr}/>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Roster (Printable Table) ────────────────────────────────
function RosterView({ people, t, isAr }) {
  const { worshipRoles } = useStore()
  const STATUS_LABEL = {
    active:    isAr ? 'نشط' : 'Active',
    inactive:  isAr ? 'غير نشط' : 'Inactive',
    'on-leave':isAr ? 'إجازة' : 'On Leave',
  }
  return (
    <div>
      <div className="flex justify-end mb-4">
        <Btn variant="secondary" size="sm" onClick={() => window.print()} icon={<Printer size={14}/>}>{t('print')}</Btn>
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <caption className="sr-only">{isAr ? 'قائمة أعضاء فريق التسبيح' : 'Worship team member roster'}</caption>
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th scope="col" className="px-4 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">#</th>
                <th scope="col" className="px-4 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('name')}</th>
                <th scope="col" className="px-4 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('role')}</th>
                <th scope="col" className="px-4 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{isAr ? 'صلاحية النظام' : 'System access'}</th>
                <th scope="col" className="px-4 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('phone')}</th>
                <th scope="col" className="px-4 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('email')}</th>
                <th scope="col" className="px-4 py-3 text-start text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('active')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {people.map((p, i) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-400 text-xs">{i + 1}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <MemberAvatar person={p} worshipRoles={worshipRoles} size="xs"/>
                      <span className="font-medium text-slate-800" dir="auto">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {getRoles(p).map(r => <IdentityBadge key={r} identity={resolveIdentity(worshipRoles.find(entry => entry.name === r) || r)} roleName={r} size="xs" showLabel/>)}
                      {getRoles(p).length === 0 && '—'}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{getAccessLevelLabel(p, isAr ? 'ar' : 'en')}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs" dir="ltr">{p.whatsapp || p.phone || '—'}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs truncate max-w-[150px]">{p.email || '—'}</td>
                  <td className="px-4 py-3"><StatusDot status={p.status}/> <span className="text-xs text-slate-500">{STATUS_LABEL[p.status] || p.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 text-xs text-slate-400">
          {people.length} {t('membersLabel')} · KDEC Worship Platform
        </div>
      </Card>
    </div>
  )
}

// ── Multi-select role picker (pill grid, same pattern as availability days) ──
function RolesPicker({ selected,onChange,ROLES,isAr,primaryRole,onPrimaryChange }) {
  const toggle = (role) => {
    const has = selected.includes(role)
    onChange(has ? selected.filter(r => r !== role) : [...selected, role])
  }
  return (
    <fieldset>
      <legend className="block text-sm font-medium text-slate-700 mb-2">
        {isAr ? 'الأدوار' : 'Roles'} <span className="text-red-500">*</span>
        <span className="text-xs text-slate-400 font-normal ms-1.5">
          ({isAr ? 'يمكن اختيار أكثر من دور' : 'select one or more'})
        </span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {ROLES.map(role => {
          const on = selected.includes(role)
          return (
            <button key={role} type="button" onClick={() => toggle(role)} aria-pressed={on}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-all select-none ${
                on
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'border-slate-200 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50'
              }`}>
              {on && <Check size={11}/>}
              {role}
            </button>
          )
        })}
      </div>
      {selected.length === 0 && (
        <p className="text-xs text-amber-700 mt-1.5" role="alert">{isAr ? 'اختر دوراً واحداً على الأقل' : 'Select at least one role'}</p>
      )}
      {selected.length>0&&<Select className="mt-3" label={isAr?'الدور الأساسي':'Primary role'} value={primaryRole||selected[0]} onChange={event=>onPrimaryChange(event.target.value)}>{selected.map(role=><option key={role} value={role}>{role}</option>)}</Select>}
    </fieldset>
  )
}

// ── Edit Form ───────────────────────────────────────────────
function EditForm({ value,onChange,ROLES,t,isAr,protectAuthorization=false,canAssignAdmin=false,worshipRoles=[] }) {
  const POSITION_LABEL = {
    super_admin:isAr?'مسؤول أعلى':'Super Admin',admin:isAr?'مسؤول':'Admin',leader:isAr?'قائد':'Leader',member:isAr?'عضو':'Member',
  }
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label={t('fullName')} required maxLength={TEXT_LIMITS.personName} value={value.name || ''} onChange={e => onChange({ ...value, name: e.target.value })}
          placeholder={isAr ? 'الاسم الكامل' : 'Full name'} dir="auto" autoComplete="name"/>
        <Input label={t('email')} type="email" value={value.email || ''} readOnly
          title={isAr?'يُدار بريد تسجيل الدخول من Supabase Authentication':'Sign-in email is managed in Supabase Authentication'} dir="ltr" className="bg-slate-50 text-slate-500"/>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label={t('phone')} type="tel" maxLength={TEXT_LIMITS.phone} value={value.phone || ''} onChange={e => onChange({ ...value, phone: e.target.value })}
          placeholder="+20 100 000 0000" dir="ltr" autoComplete="tel" inputMode="tel"/>
        <Input label={t('whatsapp')} type="tel" maxLength={TEXT_LIMITS.phone} value={value.whatsapp || ''} onChange={e => onChange({ ...value, whatsapp: e.target.value })}
          placeholder="+20 100 000 0000" dir="ltr" inputMode="tel"/>
      </div>

      {/* Multi-select roles */}
      <RolesPicker selected={value.roles||[]} onChange={roles=>onChange({...value,roles,primaryRole:roles.includes(value.primaryRole)?value.primaryRole:(roles[0]||''),primaryRoleId:roles.includes(value.primaryRole)?value.primaryRoleId:(worshipRoles.find(role=>role.name===roles[0])?.id||'')})} ROLES={ROLES} isAr={isAr} primaryRole={value.primaryRole||value.role} onPrimaryChange={primaryRole=>onChange({...value,primaryRole,primaryRoleId:worshipRoles.find(role=>role.name===primaryRole)?.id||''})}/>

      <Select label={isAr?'صلاحية النظام':'System access'} value={value.accessLevel||'member'} disabled={protectAuthorization}
        title={protectAuthorization ? (isAr?'لا يمكنك تغيير صلاحيات حسابك أثناء تسجيل الدخول':'You cannot change your signed-in authorization') : undefined}
        onChange={e=>onChange({...value,accessLevel:e.target.value})}>
        {(canAssignAdmin?['super_admin','admin','leader','member']:['leader','member']).map(level=><option key={level} value={level}>{POSITION_LABEL[level]}</option>)}
      </Select>
      <Select label={t('active')} value={value.status || 'active'} disabled={protectAuthorization}
        title={protectAuthorization ? (isAr?'لا يمكنك تعطيل حسابك أثناء تسجيل الدخول':'You cannot deactivate your signed-in account') : undefined}
        onChange={e => onChange({ ...value, status: e.target.value })}>
        <option value="active">{t('active')}</option>
        <option value="inactive">{t('inactive')}</option>
        <option value="on-leave">{t('onLeave')}</option>
      </Select>
      <Textarea label={t('notes')} maxLength={TEXT_LIMITS.notes} placeholder={isAr ? 'أي ملاحظات...' : 'Any notes...'} value={value.notes || ''} onChange={e => onChange({ ...value, notes: e.target.value })}/>
    </div>
  )
}

// ── Main Page ───────────────────────────────────────────────
const blank={name:'',email:'',phone:'',whatsapp:'',roles:[],primaryRole:'',primaryRoleId:'',accessLevel:'member',status:'active',notes:'',availability:{}}

export default function People() {
  const {people,updatePerson,deletePerson,currentUser,ROLES,worshipRoles}=useStore()
  const { isAr, t } = useLang()
  const navigate = useNavigate()
  const canViewHistory=hasPermission(currentUser,'reports.view')
  const isAdmin=hasPermission(currentUser,'users.edit')

  const [search,       setSearch]       = useState('')
  const [categoryFilter,setCategoryFilter]=useState('')
  const [servingFilter,setServingFilter]=useState('')
  const [filterRole,   setFilterRole]   = useState('all')
  const [viewMode,     setViewMode]     = useState('grid')  // grid | list (for All tab)
  const [subTab,       setSubTab]       = useState('all')   // all | byRole | roster | availability
  const [statusFilter, setStatusFilter] = useState('active')
  const [showForm,     setShowForm]     = useState(false)
  const [editing,      setEditing]      = useState(null)
  const [form,         setForm]         = useState(blank)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [historyPerson, setHistoryPerson] = useState(null)

  const allFiltered = useMemo(() => {
    const q = search.toLowerCase()
    return people.filter(p => {
      const roles       = getRoles(p)
      const matchQ      = !q || p.name?.toLowerCase().includes(q) || p.email?.toLowerCase().includes(q) || roles.some(r => r.toLowerCase().includes(q))
      const matchRole   = filterRole === 'all' || roles.includes(filterRole)
      const matchStatus = statusFilter === 'all' || p.status === statusFilter
      return matchQ && matchRole && matchStatus && (!categoryFilter||p.category===categoryFilter)&&(!servingFilter||p.servingStatus===servingFilter)
    }).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'en'))
  }, [people, search, filterRole, statusFilter,categoryFilter,servingFilter])

  const activeCount   = people.filter(p => p.status === 'active').length
  const inactiveCount = people.filter(p => p.status === 'inactive').length
  const openEdit=p=>{setEditing(p.id);setForm({...p,roles:getRoles(p),primaryRole:p.primaryRole||p.role,accessLevel:p.accessLevel||'member'});setShowForm(true)}
  const closeEdit = () => { setShowForm(false); setEditing(null); setForm(blank) }

  const handleSave = async () => {
    if (!form.name?.trim() || !editing) return
    if (!form.roles || form.roles.length === 0) return
    if (editing===currentUser?.id && form.status!=='active') return
    const result = await updatePerson(editing, { ...form, name: form.name.trim() })
    if (!result?.error) closeEdit()
  }

  const SUB_TABS = [
    { label: t('all'),          value: 'all'          },
    { label: t('byRole'),       value: 'byRole'        },
    { label: t('roster'),       value: 'roster'        },
    { label: isAr?'مشاركون من الخارج':'Guest contributors', value:'guests' },
  ]

  return (
    <div className="max-w-7xl space-y-5 animate-fade-in">

      <MinistryStatus/>
      {hasPermission(currentUser,'ratings.configure')&&<Btn variant="secondary" onClick={()=>navigate('/ratings/settings')}>{isAr?'تخصيص معايير التقييم':'Customize rating criteria'}</Btn>}
      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {[
          { label: t('totalMembers'),  value: people.length,        color: 'bg-indigo-50 text-indigo-700'  },
          { label: t('activeMembers'), value: activeCount,           color: 'bg-emerald-50 text-emerald-700'},
          { label: t('inactive'),      value: inactiveCount,         color: 'bg-slate-50 text-slate-600'   },
        ].map(({ label, value, color }) => (
          <Card key={label} className={`p-4 ${color} border-0`}>
            <div className="text-2xl font-display font-bold">{value}</div>
            <div className="text-xs font-medium mt-0.5">{label}</div>
          </Card>
        ))}
      </div>

      {/* Sub-page tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="min-w-0 max-w-full">
          <Tabs group="people" label={isAr ? 'طرق عرض الفريق' : 'Team views'} tabs={SUB_TABS} active={subTab} onChange={setSubTab}/>
        </div>
        {isAdmin && (
          <Btn onClick={() => navigate('/invitations')} icon={<UserPlus size={16}/>}>{t('inviteMember')}</Btn>
        )}
      </div>

      <TabPanel group="people" active={subTab}>
      {/* Filters bar (shown for All and ByRole tabs) */}
      {(subTab === 'all' || subTab === 'byRole') && (
        <div className="flex items-center gap-3 flex-wrap">
          <SearchInput value={search} onChange={setSearch}
            placeholder={isAr ? 'ابحث في الأعضاء...' : 'Search members...'} className="w-full sm:w-60"/>
          <label htmlFor="people-role-filter" className="sr-only">{t('allRoles')}</label>
          <select id="people-role-filter" value={filterRole} onChange={e => setFilterRole(e.target.value)}
            className="w-full sm:w-auto px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="all">{t('allRoles')}</option>
            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <label htmlFor="people-status-filter" className="sr-only">{isAr ? 'تصفية حسب الحالة' : 'Filter by status'}</label>
          <select id="people-status-filter" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="active">{t('active')}</option>
            <option value="inactive">{t('inactive')}</option>
            <option value="on-leave">{t('onLeave')}</option>
            <option value="all">{t('all')}</option>
          </select>
          <Select label={isAr?'فئة المشاركة':'Participation category'} value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="">{isAr?'الكل':'All'}</option>{Object.entries(MEMBER_CATEGORIES).filter(([key])=>key!=='outsider').map(([key,label])=><option key={key} value={key}>{label[isAr?'ar':'en']}</option>)}</Select>
          <Select label={isAr?'حالة الخدمة':'Serving status'} value={servingFilter} onChange={e=>setServingFilter(e.target.value)}><option value="">{isAr?'الكل':'All'}</option>{Object.entries(SERVING_STATUSES).map(([key,label])=><option key={key} value={key}>{label[isAr?'ar':'en']}</option>)}</Select>
          {subTab === 'all' && (
            <div className="flex gap-1 p-0.5 bg-slate-100 rounded-lg sm:ms-auto" role="group" aria-label={isAr ? 'طريقة العرض' : 'View mode'}>
              <button type="button" onClick={() => setViewMode('grid')} aria-pressed={viewMode === 'grid'}
                aria-label={isAr ? 'عرض شبكي' : 'Grid view'}
                className={`w-9 h-9 inline-flex items-center justify-center rounded cursor-pointer transition-all ${viewMode === 'grid' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}><Grid3X3 size={15} aria-hidden="true"/></button>
              <button type="button" onClick={() => setViewMode('list')} aria-pressed={viewMode === 'list'}
                aria-label={isAr ? 'عرض قائمة' : 'List view'}
                className={`w-9 h-9 inline-flex items-center justify-center rounded cursor-pointer transition-all ${viewMode === 'list' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}><List size={15} aria-hidden="true"/></button>
            </div>
          )}
        </div>
      )}

      {/* ── Sub-page content ── */}

      {/* ALL — grid or list */}
      {subTab === 'all' && (
        <>
          {allFiltered.length === 0 ? (
            <EmptyState icon={<Users size={28}/>} title={t('noPeople')}
              action={isAdmin && <Btn onClick={() => navigate('/invitations')} icon={<UserPlus size={16}/>}>{t('inviteMember')}</Btn>}/>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {allFiltered.map(p => (
                <PersonCard key={p.id} person={p} isAdmin={isAdmin} currentUserId={currentUser?.id} onEdit={openEdit} onDelete={setDeleteTarget} onAttendance={canViewHistory?setHistoryPerson:undefined} t={t} isAr={isAr}/>
              ))}
            </div>
          ) : (
            <RosterView people={allFiltered} t={t} isAr={isAr}/>
          )}
        </>
      )}

      {/* BY ROLE */}
      {subTab === 'byRole' && (
        <ByRoleView people={allFiltered} isAdmin={isAdmin} currentUserId={currentUser?.id} onEdit={openEdit} onDelete={setDeleteTarget} onAttendance={canViewHistory?setHistoryPerson:undefined} t={t} isAr={isAr} ROLES={ROLES}/>
      )}

      {/* ROSTER — printable */}
      {subTab === 'roster' && (
        <RosterView people={people.filter(p => p.status === 'active')} t={t} isAr={isAr}/>
      )}

      {subTab==='guests'&&<GuestMembers/>}
      </TabPanel>

      {/* Edit modal */}
      <Modal open={showForm} onClose={closeEdit}
        title={t('edit')} size="lg"
        footer={<>
          <Btn variant="secondary" onClick={closeEdit}>{t('cancel')}</Btn>
          <Btn onClick={handleSave} disabled={!form.name?.trim() || !form.roles || form.roles.length === 0}>{t('saveChanges')}</Btn>
        </>}>
        <EditForm value={form} onChange={setForm} ROLES={ROLES} t={t} isAr={isAr} worshipRoles={worshipRoles}
          canAssignAdmin={currentUser?.accessLevel==='super_admin'} protectAuthorization={editing===currentUser?.id&&isAdmin}/>
      </Modal>

      <Modal open={canViewHistory && !!historyPerson} onClose={()=>setHistoryPerson(null)} title={`${isAr?'سجل حضور':'Attendance history'} — ${historyPerson?.name || ''}`} size="xl">
        {historyPerson&&<MemberAttendanceHistory key={historyPerson.id} person={historyPerson}/>}
      </Modal>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)}
        onConfirm={async() => { const result=await deletePerson(deleteTarget); if(!result?.error)setDeleteTarget(null); return result }}
        title={isAr ? 'تعطيل العضو' : 'Deactivate Member'}
        message={isAr ? 'سيتم تغيير حالة العضو إلى غير نشط.' : 'Member status will be set to inactive.'}/>
    </div>
  )
}
