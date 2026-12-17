import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Plus, Megaphone, Trash2, AlertCircle, Info, AlertTriangle } from 'lucide-react'
import { formatDistanceToNow, parseISO, isValid } from 'date-fns'
import { ar as arLocale } from 'date-fns/locale'
import { useStore } from '../store/useStore.jsx'
import { useLang } from '../lib/i18n.jsx'
import { hasPermission } from '../lib/permissions.js'
import { Card, Btn, Badge, Avatar, Modal, Input, Textarea, Select, EmptyState, ConfirmDialog } from '../components/ui'
import { TEXT_LIMITS } from '../lib/validation.js'

const blank = { title:'', content:'', priority:'normal' }

export default function Announcements() {
  const { isAr, t } = useLang()
  const { announcements, addAnnouncement, deleteAnnouncement, people, currentUser } = useStore()
  const [showAdd,      setShowAdd]      = useState(false)
  const [form,         setForm]         = useState(blank)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const canManage = hasPermission(currentUser,'announcements.manage')
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash.startsWith('#announcement-')) return
    document.getElementById(hash.slice(1))?.focus()
  }, [hash, announcements])

  const PRIORITY_CONFIG = {
    high:   { color:'red',   icon:<AlertCircle size={16}/>,   label: isAr?'عاجل':'Urgent'   },
    normal: { color:'blue',  icon:<Info size={16}/>,           label: isAr?'عادي':'Normal'  },
    low:    { color:'slate', icon:<AlertTriangle size={16}/>,  label: isAr?'منخفض':'Low' },
  }

  const [posting, setPosting] = useState(false)
  const [postError, setPostError] = useState('')
  const canPost = Boolean(form.title.trim() && form.content.trim()) && !posting
  const closeComposer = () => {
    if (posting) return
    setPostError('')
    setShowAdd(false)
  }

  const handleAdd = async () => {
    if (!canPost) return
    setPosting(true)
    setPostError('')
    const retry = isAr ? 'تعذّر نشر الإعلان. راجع الاتصال وحاول مرة أخرى.' : 'Couldn’t post your announcement. Check your connection and try again.'
    try {
      const result = await addAnnouncement(form)
      if (result?.error) {
        setPostError(retry)
        return
      }
      setShowAdd(false)
      setForm(blank)
    } catch {
      setPostError(retry)
    } finally {
      setPosting(false)
    }
  }

  const getAuthor = (a) => {
    if (a.authorName) return { name: a.authorName }
    return people.find(p => p.id === a.author || p.id === a.author_id)
  }

  const formatTime = (dateStr) => {
    if (!dateStr) return ''
    try {
      const d = parseISO(dateStr)
      if (isValid(d)) return formatDistanceToNow(d, { addSuffix:true, locale: isAr ? arLocale : undefined })
    } catch { return dateStr }
    return dateStr
  }

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-slate-500 text-sm">
          {announcements.length} {isAr ? 'إعلان' : 'announcements'}
        </p>
        {canManage && (
          <Btn onClick={() => setShowAdd(true)} icon={<Plus size={16}/>}>{t('newAnnouncement')}</Btn>
        )}
      </div>

      {announcements.length === 0 ? (
        <EmptyState icon={<Megaphone size={28}/>}
          title={t('noAnnouncements')}
          description={!canManage ? (isAr ? 'ستظهر أخبار الفريق هنا.' : 'Team updates will appear here.') : isAr ? 'انشر إعلاناً لإبقاء فريق التسبيح على اطلاع.' : 'Post an announcement to keep the worship team informed.'}
          action={canManage ? <Btn onClick={() => setShowAdd(true)} icon={<Plus size={16}/>}>{t('newAnnouncement')}</Btn> : null}/>
      ) : (
        <div className="space-y-3">
          {announcements.map(a => {
            const config = PRIORITY_CONFIG[a.priority] || PRIORITY_CONFIG.normal
            const author = getAuthor(a)
            return (
              <article id={`announcement-${a.id}`} tabIndex={-1} key={a.id} className="scroll-mt-4">
              <Card className="p-4 sm:p-5 [overflow-wrap:anywhere]">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="mt-0.5 flex-shrink-0">{config.icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <h2 dir="auto" className="min-w-0 font-display font-semibold text-slate-800">{a.title}</h2>
                        <Badge color={config.color} size="xs">{config.label}</Badge>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed mb-3" dir="auto">{a.content}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        {author && (
                          <div className="flex min-w-0 items-center gap-1.5">
                            <Avatar name={author.name} size="xs"/>
                            <span>{author.name}</span>
                          </div>
                        )}
                        <span>{formatTime(a.created_at || a.date)}</span>
                      </div>
                    </div>
                  </div>
                  {canManage && (
                    <button type="button" onClick={() => setDeleteTarget(a.id)}
                      aria-label={isAr ? `حذف الإعلان «${a.title}»` : `Delete announcement “${a.title}”`}
                      className="grid size-11 shrink-0 place-items-center rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950 dark:hover:text-red-200 transition-colors">
                      <Trash2 aria-hidden="true" size={17}/>
                    </button>
                  )}
                </div>
              </Card>
              </article>
            )
          })}
        </div>
      )}

      <Modal open={showAdd} onClose={closeComposer} title={t('newAnnouncement')} size="md"
        footer={<>
          <Btn variant="secondary" onClick={closeComposer} disabled={posting}>{t('cancel')}</Btn>
          <Btn onClick={handleAdd} disabled={!canPost}>{posting ? (isAr ? 'جارٍ النشر…' : 'Posting…') : t('post')}</Btn>
        </>}>
        <fieldset className="min-w-0 space-y-4" disabled={posting} aria-busy={posting}>
          <Input label={t('title')} required maxLength={TEXT_LIMITS.announcementTitle} placeholder={isAr ? 'تغيير موعد البروفة' : 'Practice time change'} value={form.title} onChange={e => setForm(f => ({...f,title:e.target.value}))}/>
          <Textarea label={t('message')} required maxLength={TEXT_LIMITS.announcementContent} placeholder={isAr ? 'اكتب الإعلان هنا...' : 'Write your announcement...'} value={form.content} onChange={e => setForm(f => ({...f,content:e.target.value}))} rows={5}/>
          <Select label={t('priority')} value={form.priority} onChange={e => setForm(f => ({...f,priority:e.target.value}))}>
            <option value="low">{isAr?'منخفض':'Low'}</option>
            <option value="normal">{isAr?'عادي':'Normal'}</option>
            <option value="high">{isAr?'عاجل':'Urgent'}</option>
          </Select>
        </fieldset>
        {postError && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{postError}</p>}
      </Modal>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)}
        onConfirm={async() => { const result=await deleteAnnouncement(deleteTarget); if(!result?.error)setDeleteTarget(null); return result }}
        title={isAr ? 'حذف الإعلان' : 'Delete Announcement'}
        message={isAr ? 'هل أنت متأكد من حذف هذا الإعلان؟' : 'Are you sure you want to delete this announcement?'}/>
    </div>
  )
}
