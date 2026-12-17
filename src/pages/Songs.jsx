import SongTags from '../components/songs/SongTags.jsx'
import { useState } from 'react'
import { Plus, Music2, Edit2, Trash2, ChevronDown, ChevronUp, Globe, BookOpen, LibraryBig } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.jsx'
import { useLang } from '../lib/i18n.jsx'
import { hasPermission } from '../lib/permissions.js'
import { MAJOR_KEYS, MINOR_KEYS, MUSICAL_KEYS } from '../lib/musicKeys.js'
import { songToForm } from '../lib/songLibrary.js'
import { Card, Btn, Badge, SearchInput, Modal, Input, Select, Textarea, TabPanel, Tabs, EmptyState, ConfirmDialog } from '../components/ui'
import BulkSongManager from '../components/songs/BulkSongManager.jsx'

const SEQ_AR = ['مقدمة','مقطع ١','مقطع ٢','مقطع ٣','لازمة','جسر','قبل اللازمة','ختام']
const SEQ_EN = ['Intro','Verse 1','Verse 2','Verse 3','Chorus','Bridge','Pre-Chorus','Outro']
const PART_COLOR = {
  'مقطع ١':'bg-blue-50 text-blue-700','مقطع ٢':'bg-blue-50 text-blue-700','مقطع ٣':'bg-blue-50 text-blue-700',
  'لازمة':'bg-violet-50 text-violet-700','جسر':'bg-amber-50 text-amber-700','قبل اللازمة':'bg-emerald-50 text-emerald-700',
  'مقدمة':'bg-slate-100 text-slate-600','ختام':'bg-slate-100 text-slate-600',
  'Verse 1':'bg-blue-50 text-blue-700','Verse 2':'bg-blue-50 text-blue-700','Chorus':'bg-violet-50 text-violet-700',
  'Bridge':'bg-amber-50 text-amber-700','Intro':'bg-slate-100 text-slate-600','Outro':'bg-slate-100 text-slate-600',
}

function SongForm({ value, onChange, isAr }) {
  const {ministry}=useStore()
  const ALL_SEQ = [...SEQ_AR, ...SEQ_EN]
  const toggleSeq = (item) => {
    const cur = value.sequence||[]
    onChange({...value, sequence: cur.includes(item)?cur.filter(s=>s!==item):[...cur,item]})
  }
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label={isAr?'اسم الترنيمة':'Song Title'} required dir="auto" placeholder={isAr?'يا مالئ كوني':'Worthy of It All'}
          value={value.title||''} onChange={e=>onChange({...value,title:e.target.value})}/>
        <Input label={isAr?'العنوان بالإنجليزية (اختياري)':'English Title (optional)'} placeholder="Fill My Being"
          value={value.titleEn||''} onChange={e=>onChange({...value,titleEn:e.target.value})}/>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label={isAr?'المؤلف':'Author'} placeholder="KDEC Worship" value={value.author||''} onChange={e=>onChange({...value,author:e.target.value})}/>
        <Input label="CCLI" placeholder="4348399" value={value.ccliNumber||''} onChange={e=>onChange({...value,ccliNumber:e.target.value})}/>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Select label={isAr?'الطبقة الأصلية':'Original Key'} value={value.key||'G'} onChange={e=>onChange({...value,key:e.target.value})}>
          <optgroup label={isAr?'ماجور':'Major'}>{MAJOR_KEYS.map(k=><option key={k} value={k}>{k} Major</option>)}</optgroup>
          <optgroup label={isAr?'مينور':'Minor'}>{MINOR_KEYS.map(k=><option key={k} value={k}>{k} Minor</option>)}</optgroup>
        </Select>
        <Input label={isAr?'الإيقاع':'BPM'} type="number" min="20" max="300" placeholder="76"
          value={value.bpm||''} onChange={e=>onChange({...value,bpm:Number(e.target.value)||''})}/>
        <Select label={isAr?'الميزان':'Time Sig'} value={value.timeSignature||'4/4'} onChange={e=>onChange({...value,timeSignature:e.target.value})}>
          {['4/4','3/4','6/8','2/4','12/8'].map(t=><option key={t}>{t}</option>)}
        </Select>
      </div>
      <Select label={isAr?'اللغة':'Language'} value={value.language||'ar'} onChange={e=>onChange({...value,language:e.target.value})}>
        <option value="ar">{isAr?'عربي':'Arabic'}</option>
        <option value="en">{isAr?'إنجليزي':'English'}</option>
        <option value="both">{isAr?'الاثنان':'Both'}</option>
      </Select>
      <Input label={isAr?'سنة إصدار الترنيمة الأصلية (اختياري)':'Song origin year (optional)'} type="number" min={1000} max={new Date().getFullYear()+1} step={1} value={value.originYear??''} onChange={e=>onChange({...value,originYear:e.target.value})}/>
      <Input label={isAr?'التصنيفات (اختياري)':'Tags / Categories (optional)'} list="song-tag-suggestions"
        placeholder={isAr?'تسبيح، عبادة، شركة':'Worship, Praise, Communion'}
        value={value.tagsText||''} onChange={e=>onChange({...value,tagsText:e.target.value,themes:undefined})}/>
      <datalist id="song-tag-suggestions">{ministry.tags.filter(tag=>tag.active).map(tag=><option key={tag.id} value={tag.name}/>)}</datalist>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">{isAr?'هيكل الترنيمة':'Song Structure'}</label>
        <div className="flex flex-wrap gap-2">
          {ALL_SEQ.map(s=>(
            <button key={s} type="button" onClick={()=>toggleSeq(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-all ${(value.sequence||[]).includes(s)?'bg-indigo-600 text-white border-indigo-600':'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'}`}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2">
        <Textarea label={isAr?'الكلمات':'Lyrics'} rows={12} dir={value.language==='ar'?'rtl':'auto'}
          placeholder={isAr?'[مقطع 1]\nاكتب أو الصق كلمات الترنيمة هنا...\n\n[قرار]\n...':'[Verse 1]\nType or paste the complete lyrics here...\n\n[Chorus]\n...'}
          value={value.lyrics||''} onChange={e=>onChange({...value,lyrics:e.target.value})}
          style={{unicodeBidi:'plaintext'}}/>
        <p className="text-xs text-slate-400">{isAr?'استخدم عناوين مثل [مقطع 1] و[قرار] و[جسر]. سيتم الحفاظ على الأسطر كما هي.':'Use headings such as [Verse 1], [Chorus], and [Bridge]. Line breaks are preserved exactly.'}</p>
      </div>
      <div className="rounded-xl border border-violet-200 dark:border-violet-500/40 bg-violet-50/40 dark:bg-violet-500/10 p-4 space-y-2">
        <Textarea label={isAr?'Pro Chords / ورقة الكوردات':'Pro Chords / Chord Sheet'} rows={14} dir="ltr"
          placeholder={'[Verse 1]\nG                 C/E\nAmazing grace, how sweet the sound\n\nAm7               F#m\n...'}
          value={value.proChords||''} onChange={e=>onChange({...value,proChords:e.target.value})}
          style={{fontFamily:'ui-monospace, SFMono-Regular, Menlo, monospace',whiteSpace:'pre',overflowX:'auto',unicodeBidi:'plaintext'}}/>
        <p className="text-xs text-slate-400">{isAr?'المسافات ومواقع الكوردات والأسطر محفوظة. امسح النص بالكامل لإزالة الورقة.':'Spacing, chord positions, and line breaks are preserved. Clear all text to remove the sheet.'}</p>
      </div>
      <Textarea label={isAr?'ملاحظات':'Notes'} placeholder={isAr?'كابو ٢ على الجيتار...':'Capo 2 on guitar...'}
        value={value.notes||''} onChange={e=>onChange({...value,notes:e.target.value})}/>
    </div>
  )
}

const BLANK = {title:'',titleEn:'',author:'',key:'G',bpm:'',timeSignature:'4/4',language:'ar',sequence:['مقطع ١','لازمة','مقطع ٢','لازمة','جسر'],notes:'',ccliNumber:'',tagsText:'',lyrics:'',proChords:''}

export default function Songs() {
  const { songs, addSong, updateSong, deleteSong, currentUser, songImportHistory, bulkImportSongs, uploadSongCharts } = useStore()
  const { t, isAr } = useLang()
  const navigate=useNavigate()
  const location=useLocation()
  const requestedEditSong=songs.find(song=>String(song.id)===String(location.state?.editSongId||''))
  const [tagFilter,setTagFilter]=useState('')
  const [yearFilter,setYearFilter]=useState('')
  const [showTags,setShowTags]=useState(false)
  const [search,   setSearch]   = useState('')
  const [filterKey,setFilterKey]= useState('all')
  const [tab,      setTab]      = useState('all')
  const [showAdd,  setShowAdd]  = useState(Boolean(requestedEditSong))
  const [editing,  setEditing]  = useState(requestedEditSong?.id||null)
  const [form,     setForm]     = useState(()=>requestedEditSong?songToForm(requestedEditSong):BLANK)
  const [expanded, setExpanded] = useState(null)
  const [delTarget,setDelTarget]= useState(null)
  const [showEn,   setShowEn]   = useState({})
  const [showManage,setShowManage]=useState(false)
  const [saveError,setSaveError]=useState('')
  const [saving,setSaving]=useState(false)
  const canManage = hasPermission(currentUser,'songs.manage')

  const activeSongs = songs.filter(s => s.status!=='inactive')
  const q = search.trim().toLowerCase()
  const filtered = activeSongs.filter(s => {
    const matchQ = (s.title||'').toLowerCase().includes(q)||(s.titleEn||'').toLowerCase().includes(q)||(s.author||'').toLowerCase().includes(q)
    const matchKey = filterKey==='all'||s.key===filterKey
    const matchTab = tab==='all'||s.language==='both'||(tab==='ar'?s.language==='ar':s.language==='en')
    return (matchQ||(s.themes||s.tags||[]).some(tag=>tag.toLowerCase().includes(q)))&&matchKey&&matchTab&&(!tagFilter||(s.themes||s.tags||[]).includes(tagFilter))&&(!yearFilter||String(s.originYear||'unknown')===yearFilter)
  }).sort((a,b)=>a.title.localeCompare(b.title,'ar'))

  const openAdd  = () => { setEditing(null); setForm(BLANK);setSaveError('');setShowAdd(true) }
  const openEdit = (s) => { setEditing(s.id);setForm(songToForm(s));setSaveError('');setShowAdd(true) }
  const handleSave = async () => {
    if (!form.title?.trim()&&!form.titleEn?.trim()) return
    setSaving(true);setSaveError('')
    const result = editing ? await updateSong(editing, form) : await addSong(form)
    setSaving(false)
    if (!result?.error) { setShowAdd(false); setEditing(null); setForm(BLANK) }
    else setSaveError(result.error)
  }

  const hasFilters = Boolean(search || filterKey !== 'all' || tagFilter || yearFilter || tab !== 'all')
  const resetFilters = () => { setSearch(''); setFilterKey('all'); setTagFilter(''); setYearFilter(''); setTab('all') }

  const LANG_COLOR = {ar:'orange',en:'blue',both:'purple'}
  const LANG_LABEL = isAr
    ? {ar:'عربي',en:'إنجليزي',both:'الاثنان'}
    : {ar:'Arabic',en:'English',both:'Both'}

  return (
    <div className="w-full space-y-5">
      <div className="worship-page-actions">
        <p className="text-sm text-slate-500">{isAr ? `${activeSongs.length} ترنيمة في مكتبة الفريق` : `${activeSongs.length} songs in your team's library`}</p>
        {canManage && <div className="flex flex-wrap gap-2">
          <Btn variant="secondary" onClick={()=>setShowManage(true)} icon={<LibraryBig size={16}/>}>{isAr?'إدارة المكتبة':'Manage Library'}</Btn>
          <Btn onClick={openAdd} icon={<Plus size={16}/>}>{isAr?'إضافة ترنيمة':'Add Song'}</Btn>
        </div>}
      </div>
      <Card className="worship-filter-panel p-4 sm:p-5">
        <div className="worship-filter-heading">
          <h2>{isAr ? 'ابحث عن الترنيمة المناسبة' : 'Find the right song'}</h2>
          {hasFilters && <Btn size="sm" variant="ghost" onClick={resetFilters}>{isAr ? 'مسح الفلاتر' : 'Clear filters'}</Btn>}
        </div>
        <div className="worship-song-filters">
          <div><label htmlFor="song-search" className="block text-sm font-medium text-slate-700 mb-1.5">{isAr ? 'بحث' : 'Search library'}</label>
            <SearchInput id="song-search" value={search} onChange={setSearch} placeholder={isAr?'ابحث بالعربي أو الإنجليزي...':'Title, artist, or tag...'}/>
          </div>
          <Select label={isAr?'الطبقة':'Musical key'} value={filterKey} onChange={e=>setFilterKey(e.target.value)}>
            <option value="all">{isAr?'كل الطبقات':'All keys'}</option>
            {MUSICAL_KEYS.map(k=><option key={k} value={k}>{k}</option>)}
          </Select>
          <Select label={isAr?'التصنيف':'Tag'} value={tagFilter} onChange={e=>setTagFilter(e.target.value)}>
            <option value="">{isAr?'كل التصنيفات':'All tags'}</option>
            {[...new Set(activeSongs.flatMap(song=>song.themes||song.tags||[]))].sort().map(tag=><option key={tag}>{tag}</option>)}
          </Select>
          <Select label={isAr?'سنة الإصدار':'Origin year'} value={yearFilter} onChange={e=>setYearFilter(e.target.value)}>
            <option value="">{isAr?'كل السنوات':'All years'}</option><option value="unknown">{isAr?'غير معروف':'Unknown'}</option>
            {[...new Set(activeSongs.map(song=>song.originYear).filter(Boolean))].sort((a,b)=>b-a).map(year=><option key={year}>{year}</option>)}
          </Select>
        </div>
        <div className="worship-filter-footer">
          <p role="status" className="text-sm text-slate-500">{isAr ? `عرض ${filtered.length} من ${activeSongs.length} ترنيمة` : `Showing ${filtered.length} of ${activeSongs.length} songs`}</p>
          {canManage && <Btn size="sm" variant="ghost" onClick={()=>setShowTags(true)}>{isAr?'إدارة التصنيفات':'Manage tags'}</Btn>}
        </div>
      </Card>
      <Modal open={showTags} onClose={()=>setShowTags(false)} title={isAr?'تصنيفات الترانيم':'Song tags'}><SongTags/></Modal>
      <Tabs group="songs" label={isAr ? 'لغة الترنيمة' : 'Song language'} tabs={[
        { label:t('all'),     value:'all', count:activeSongs.length },
        { label:t('arabic'),  value:'ar',  count:activeSongs.filter(s=>['ar','both'].includes(s.language)).length },
        { label:t('english'), value:'en',  count:activeSongs.filter(s=>['en','both'].includes(s.language)).length },
      ]} active={tab} onChange={setTab}/>

      <TabPanel group="songs" active={tab}>
      {filtered.length===0 ? (
        <EmptyState icon={<Music2 size={28}/>}
          title={isAr?'لا توجد ترانيم':'No songs found'}
          description={hasFilters ? (isAr?'جرّب كلمات بحث أخرى أو امسح الفلاتر.':'Try a different search or clear your filters.') : (isAr?'أضف ترانيم لبناء مكتبة التسبيح.':'Add songs to build your library.')}
          action={hasFilters ? <Btn variant="secondary" onClick={resetFilters}>{isAr?'مسح الفلاتر':'Clear filters'}</Btn> : canManage?<Btn onClick={openAdd} icon={<Plus size={16}/>}>{isAr?'إضافة ترنيمة':'Add Song'}</Btn>:null}/>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-12 px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">
            <span className="col-span-5">{isAr?'الترنيمة':'Song'}</span>
            <span className="col-span-2">{isAr?'الطبقة':'Key'}</span>
            <span className="col-span-2">BPM</span>
            <span className="col-span-2">{isAr?'الاستخدام':'Usage'}</span>
            <span className="col-span-1"/>
          </div>
          {filtered.map(song=>(
            <Card key={song.id} className={expanded===song.id?'ring-2 ring-indigo-200':''}>
              <div className="grid grid-cols-12 px-4 py-3.5 items-center gap-2">
                <div className="col-span-5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button type="button" onClick={()=>navigate(`/songs/${song.id}`)} className="font-semibold text-slate-800 text-start hover:text-indigo-600 cursor-pointer" dir="auto">{song.title}</button>
                    {song.titleEn && (
                      <button onClick={()=>setShowEn(prev=>({...prev,[song.id]:!prev[song.id]}))} aria-pressed={!!showEn[song.id]}
                        aria-label={isAr?'إظهار العنوان الإنجليزي':'Show English title'}
                        className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs font-semibold border cursor-pointer transition-all ${showEn[song.id]?'bg-indigo-600 text-white border-indigo-600':'bg-white text-indigo-400 border-indigo-200 hover:border-indigo-400'}`}>
                        <Globe size={9}/> EN
                      </button>
                    )}
                    <Badge color={LANG_COLOR[song.language]||'slate'} size="xs">{LANG_LABEL[song.language]||song.language}</Badge>
                  </div>
                  {showEn[song.id]&&song.titleEn&&<div className="text-xs text-slate-400 italic mt-0.5">{song.titleEn}</div>}
                  <div className="text-xs text-slate-400">{song.author}{song.originYear?` · ${song.originYear}`:''}</div><div className="flex flex-wrap gap-1 mt-1">{(song.themes||song.tags||[]).map(tag=><Badge key={tag} color="slate" size="xs">{tag}</Badge>)}</div>
                </div>
                <div className="col-span-2"><Badge color="slate">{song.key}</Badge></div>
                <div className="col-span-2 text-sm text-slate-600">{song.bpm||'—'}</div>
                <div className="col-span-2 text-sm text-slate-600">{song.usageCount||0}×</div>
                <div className="col-span-1 flex items-center justify-end gap-1">
                  <button onClick={()=>navigate(`/songs/${song.id}`)} aria-label={isAr?'فتح الترنيمة':'Open song'} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer"><BookOpen size={13}/></button>
                  {canManage&&<button onClick={()=>openEdit(song)} aria-label={isAr?'تعديل الترنيمة':'Edit song'} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer"><Edit2 size={13}/></button>}
                  <button onClick={()=>setExpanded(expanded===song.id?null:song.id)} aria-expanded={expanded===song.id} aria-label={isAr?'عرض تفاصيل الترنيمة':'Show song details'} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded cursor-pointer">
                    {expanded===song.id?<ChevronUp size={13}/>:<ChevronDown size={13}/>}
                  </button>
                </div>
              </div>
              {expanded===song.id && (
                <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-3 animate-slide-up">
                  <div className="flex flex-wrap gap-3 text-sm text-slate-600">
                    <span>{isAr?'الميزان':'Time sig'}: <strong>{song.timeSignature||'4/4'}</strong></span>
                    {song.ccliNumber&&<span>CCLI: <strong>{song.ccliNumber}</strong></span>}
                    {song.lastUsed&&<span>{isAr?'آخر استخدام':'Last used'}: <strong>{song.lastUsed}</strong></span>}
                  </div>
                  {song.sequence?.length>0&&(
                    <div className="flex flex-wrap gap-1.5">
                      {song.sequence.map((p,i)=><span key={i} className={`px-2.5 py-1 rounded text-xs font-medium ${PART_COLOR[p]||'bg-slate-100 text-slate-600'}`}>{p}</span>)}
                    </div>
                  )}
                  {song.notes&&<p className="text-sm text-slate-500 italic">📝 {song.notes}</p>}
                  {canManage&&<div className="flex gap-2 pt-1">
                    <Btn variant="outline" size="xs" onClick={()=>openEdit(song)} icon={<Edit2 size={11}/>}>{t('edit')}</Btn>
                    <Btn variant="ghost" size="xs" onClick={()=>setDelTarget(song.id)} className="text-red-500 hover:bg-red-50" icon={<Trash2 size={11}/>}>{isAr?'أرشفة':'Archive'}</Btn>
                  </div>}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
      </TabPanel>

      <Modal open={canManage&&showAdd} onClose={()=>{if(!saving){setShowAdd(false);setEditing(null)}}}
        title={editing?(isAr?'تعديل الترنيمة':'Edit Song'):(isAr?'إضافة ترنيمة جديدة':'Add New Song')} size="full"
        footer={<><Btn variant="secondary" onClick={()=>setShowAdd(false)} disabled={saving}>{t('cancel')}</Btn><Btn onClick={handleSave} disabled={saving||(!form.title?.trim()&&!form.titleEn?.trim())}>{saving?'…':editing?t('saveChanges'):(isAr?'إضافة':'Add Song')}</Btn></>}>
        <SongForm value={form} onChange={setForm} isAr={isAr}/>
        {saveError&&<p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{saveError}</p>}
      </Modal>

      <BulkSongManager open={canManage&&showManage} onClose={()=>setShowManage(false)} songs={songs} history={songImportHistory}
        isAr={isAr} onImport={bulkImportSongs} onUpload={uploadSongCharts}/>

      <ConfirmDialog open={canManage&&!!delTarget} onClose={()=>setDelTarget(null)}
        onConfirm={async()=>{const result=await deleteSong(delTarget);if(!result?.error)setDelTarget(null);return result}}
        title={isAr?'أرشفة الترنيمة':'Archive Song'}
        confirmLabel={isAr?'أرشفة':'Archive'}
        message={isAr?'سيتم إخفاء الترنيمة مع الحفاظ على سجل استخدامها.':'The song will be hidden while its usage history is preserved.'}/>
    </div>
  )
}
