import { useState } from 'react'
import { Layers } from 'lucide-react'
import { useLang } from '../../lib/i18n.jsx'
import { Card } from '../ui'
import { useMotion } from '../../motion'

const MOTION_CHOICES = [
  { id: 'auto', en: 'Automatic', ar: 'تلقائي', hintEn: 'Follow this device', hintAr: 'حسب إعداد الجهاز' },
  { id: 'full', en: 'Full', ar: 'كاملة', hintEn: 'Reveals, instruments and transitions', hintAr: 'ظهور تدريجي وآلات وانتقالات' },
  { id: 'reduced', en: 'Reduced', ar: 'مخففة', hintEn: 'Quick fades, no decorative loops', hintAr: 'تلاشٍ سريع بلا حركة زخرفية متكررة' },
  { id: 'minimal', en: 'Minimal', ar: 'بلا حركة', hintEn: 'Content appears at once', hintAr: 'يظهر المحتوى فورًا' },
]

export default function AppearanceSettings() {
  const {isAr}=useLang()
  const motion=useMotion()
  const [reduced,setReduced]=useState(()=>document.documentElement.dataset.reduceTransparency==='true')
  const [error,setError]=useState(false)
  const change=value=>{
    document.documentElement.dataset.reduceTransparency=String(value)
    setReduced(value);setError(false)
    try{localStorage.setItem('kdec_reduce_transparency',String(value))}catch{setError(true)}
  }
  return <Card className="p-5 space-y-3">
    <h2 className="flex items-center gap-2 text-xl font-display font-semibold"><Layers size={19} aria-hidden="true"/>{isAr?'المظهر وسهولة القراءة':'Appearance & readability'}</h2>
    <label className="flex items-center gap-3 cursor-pointer min-h-11"><input type="checkbox" checked={reduced} onChange={event=>change(event.target.checked)}/><span className="font-medium text-sm">{isAr?'تقليل الشفافية':'Reduce transparency'}</span></label>
    <p className="text-sm text-slate-500">{isAr?'استخدم خلفيات صلبة لأشرطة التنقل. إعدادات الجهاز لتقليل الحركة وزيادة التباين مدعومة أيضاً.':'Use solid navigation surfaces. Your device’s reduced-motion and increased-contrast preferences are also respected.'}</p>
    <fieldset className="k-motion-choice">
      <legend className="font-medium text-sm">{isAr?'الحركة':'Motion'}</legend>
      <div role="radiogroup" aria-label={isAr?'مستوى الحركة':'Motion level'}>
        {MOTION_CHOICES.map(choice=><label key={choice.id} data-active={motion.preference===choice.id||undefined}>
          <input type="radio" name="kdec-motion" value={choice.id} checked={motion.preference===choice.id} onChange={()=>motion.setPreference(choice.id)}/>
          <span><strong>{isAr?choice.ar:choice.en}</strong><small>{isAr?choice.hintAr:choice.hintEn}</small></span>
        </label>)}
      </div>
      {motion.systemReduced&&<p className="text-xs text-slate-500">{isAr?'جهازك يطلب حركة أقل، لذلك لن تتجاوز الحركة المستوى المخفف.':'Your device asks for less motion, so motion stays at Reduced or below.'}</p>}
    </fieldset>
    {error&&<p role="status" className="text-sm text-amber-700">{isAr?'تم تطبيق الاختيار لهذه الجلسة، لكن تعذر حفظه على الجهاز.':'Applied for this session, but the preference could not be saved on this device.'}</p>}
  </Card>
}
