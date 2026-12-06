/* eslint-disable react-refresh/only-export-components -- this module is a lookup table of glyph renderers. */
// KDEC musical identity icon family.
// Grid: 64 × 64. Line: 2.2, round caps and joins, `currentColor`.
// Accent (`var(--mi-accent)`) marks only the parts that sound or glow.
// Every animated part carries `mi-a` plus a motion class; frame 0 is the rest
// pose, so a paused icon is a finished drawing.
//
// Signature: the stepped vertical bars of the church's tower reappear as the
// "harmonic bars" used for voices and leadership.

const A = { fill: 'var(--mi-accent)' }
const S = { stroke: 'var(--mi-accent)' }

function HarmonicBars({ x, base, heights, width = 3.2, gap = 5.2, className = 'mi-bar' }) {
  return heights.map((height, index) => <rect key={index} className={`mi-a ${className}`} style={{ '--i': index }}
    x={x + index * gap} y={base - height} width={width} height={height} rx={width / 2} {...A}/>)
}

function Mic({ x = 32, y = 14, scale = 1 }) {
  // Position with an outer group: a CSS animation's transform would replace an SVG transform attribute.
  return <g transform={`translate(${x} ${y}) scale(${scale})`}><g className="mi-a mi-breathe">
    <rect x="-6.5" y="0" width="13" height="19" rx="6.5"/>
    <path d="M-6.5 7h13M-6.5 11.5h13" opacity=".55"/>
    <path d="M-10.5 12.5a10.5 10.5 0 0 0 21 0M0 23v8M-6 31h12"/>
  </g></g>
}

function Waves({ cx, cy, radii, className = 'mi-ring', start = -50, end = 50 }) {
  const arc = r => {
    const a0 = (start * Math.PI) / 180, a1 = (end * Math.PI) / 180
    return `M${(cx + r * Math.cos(a0)).toFixed(1)} ${(cy + r * Math.sin(a0)).toFixed(1)}A${r} ${r} 0 0 1 ${(cx + r * Math.cos(a1)).toFixed(1)} ${(cy + r * Math.sin(a1)).toFixed(1)}`
  }
  return radii.map((r, index) => <path key={r} className={`mi-a ${className}`} style={{ '--i': index }} d={arc(r)} {...S}/>)
}

const glyphs = {
  keyboard: () => <>
    <Waves cx={32} cy={30} radii={[10, 16]} start={-140} end={-40} className="mi-rise"/>
    <rect x="6" y="28" width="52" height="22" rx="3.5"/>
    <path d="M6 34h52M13.5 34v16M21 34v16M28.5 34v16M36 34v16M43.5 34v16M51 34v16"/>
    {[10.5, 18, 32.5, 40, 47.5].map(x => <rect key={x} x={x} y="34" width="5" height="9" rx="1" fill="currentColor" stroke="none"/>)}
    {[[6.8, 0], [21.8, 1], [36.8, 2], [51.8, 3]].map(([x, i]) => <rect key={x} className="mi-a mi-key" style={{ '--i': i }} x={x} y="44" width="5.4" height="4.6" rx="1.2" {...A} stroke="none"/>)}
  </>,
  piano: () => <>
    <Waves cx={44} cy={20} radii={[7, 12, 17]} start={-80} end={10}/>
    <path d="M8 44c0-17 13-26 27-24 9 1.4 13 8 15 14l2 10Z"/>
    <path d="M12 40 34 14" />
    <rect x="8" y="44" width="44" height="7" rx="1.6"/>
    <path d="M15 44v7M22 44v7M29 44v7M36 44v7M43 44v7M14 51v6M48 51v6"/>
    {[0, 1, 2].map(i => <rect key={i} className="mi-a mi-key" style={{ '--i': i }} x={15.6 + i * 14} y="45.4" width="5.8" height="4.3" rx="1" {...A} stroke="none"/>)}
  </>,
  'electric-guitar': () => <>
    <path className="mi-a mi-pulse" d="M50 14l-4 6h5l-4 6" {...S}/>
    <path className="mi-a mi-pulse" style={{ '--i': 1 }} d="M56 24l-3 4h4l-3 4" {...S}/>
    <path d="M40 8l6 2-1 4-18 18"/>
    <path d="M27 32c-5-3-12-1-14 5-1 4 1 6-2 9-3 4 0 9 5 9 4 0 5-3 9-3 6-1 9-5 9-10 0-3-2-5-4-6l1-3Z"/>
    <path d="M18 44h9M17 48h8" opacity=".6"/>
    <g className="mi-a mi-string"><path d="M24 42 44 13M26 43 45.6 14.5" opacity=".75"/></g>
  </>,
  'acoustic-guitar': () => <>
    <Waves cx={24} cy={42} radii={[20, 25]} start={-30} end={40}/>
    <path d="M41 9l5 1-1 5-12 12"/>
    <path d="M30 29c3-4 1-10-5-10-4 0-6 3-6 6-3-1-7 0-9 4-3 5-1 12 4 15 5 4 12 4 16-1 3-3 3-7 2-10 2-1 3-3-2-4Z"/>
    <circle cx="20" cy="35" r="3.6"/>
    <g className="mi-a mi-string"><path d="M14 45 40 13M16 46.5 41.5 15" opacity=".75"/></g>
    <circle cx="20" cy="35" r="1.6" {...A} stroke="none"/>
  </>,
  'bass-guitar': () => <>
    <circle className="mi-a mi-pulse-slow" cx="21" cy="45" r="15" {...S}/>
    <circle className="mi-a mi-pulse-slow" style={{ '--i': 1 }} cx="21" cy="45" r="21" {...S}/>
    <path d="M44 5l6 2-1 4-21 21"/>
    <path d="M28 33c-4-2-10-1-12 4-1 3 0 5-2 7-3 4 0 9 5 9 4 0 5-2 8-3 5-1 8-4 8-9 0-2-1-4-3-5Z"/>
    <g className="mi-a mi-string-slow"><path d="M21 44 46 9M23 45 47.5 10.5" opacity=".75"/></g>
  </>,
  drums: () => <>
    <circle className="mi-a mi-impact" cx="26" cy="38" r="9" {...S}/>
    <g className="mi-a mi-cymbal"><path d="M38 16h18"/><path d="M47 16v8" opacity=".6"/></g>
    <path d="M47 24v30"/>
    <ellipse cx="26" cy="38" rx="13" ry="4.5"/>
    <path d="M13 38v10c0 2.5 6 4.5 13 4.5s13-2 13-4.5V38"/>
    <path d="M16 42.5l5 8M36 42.5l-5 8" opacity=".55"/>
    <g className="mi-a mi-stick" style={{ '--i': 0 }}><path d="M12 14l12 20"/></g>
    <g className="mi-a mi-stick" style={{ '--i': 1 }}><path d="M40 12 29 33"/></g>
    <circle cx="26" cy="38" r="1.6" {...A} stroke="none"/>
  </>,
  percussion: () => <>
    <circle className="mi-a mi-ring-beat" cx="22" cy="18" r="6" {...S}/>
    <circle className="mi-a mi-ring-beat" style={{ '--i': 1 }} cx="42" cy="22" r="6" {...S}/>
    <g className="mi-a mi-bounce"><path d="M14 22h16l-2 30h-12Z"/><ellipse cx="22" cy="22" rx="8" ry="2.6"/></g>
    <g className="mi-a mi-bounce" style={{ '--i': 1 }}><path d="M35 26h14l-2 26h-10Z"/><ellipse cx="42" cy="26" rx="7" ry="2.4"/></g>
    <path d="M16 36h12M37 38h10" opacity=".55"/>
  </>,
  violin: () => <>
    <path className="mi-a mi-flow" d="M44 46c4-3 8-3 12 0M44 52c4-3 8-3 12 0" {...S} strokeDasharray="4 4"/>
    <path d="M26 10h4l1 9"/>
    <path d="M27 19c-5 0-8 4-6 9-4 2-5 6-3 10-4 4-2 12 6 13 3 .4 6-.6 8-2 6 2 12-4 9-10 2-4 1-8-3-10 2-5-2-10-7-10Z"/>
    <path d="M24 34c1 2 1 4 0 6M33 34c-1 2-1 4 0 6" opacity=".6"/>
    <path d="M28.5 20v26" opacity=".6"/>
    <g className="mi-a mi-bow"><path d="M8 40 50 26" {...S}/><path d="M8 43 50 29" opacity=".4"/></g>
  </>,
  cello: () => <>
    <path className="mi-a mi-flow" d="M44 50c4-3 8-3 12 0M44 56c4-3 8-3 12 0" {...S} strokeDasharray="4 4"/>
    <path d="M28 4h4v8"/>
    <path d="M28 12c-6 0-10 5-8 11-5 3-6 8-3 12-5 5-2 14 9 15 3 .2 6-.4 8-2 9 1 13-8 8-13 3-4 2-9-3-12 2-6-2-11-8-11Z"/>
    <path d="M30 51v8M27 59h6"/>
    <g className="mi-a mi-bow"><path d="M6 44 52 28" {...S}/></g>
  </>,
  oud: () => <>
    <Waves cx={22} cy={42} radii={[18, 23]} start={-35} end={35}/>
    <path d="M38 14l10-8 3 3-8 9"/>
    <path d="M38 18c-8-6-26 0-28 15-1 10 6 16 15 14 12-3 19-20 13-29Z"/>
    <circle cx="25" cy="33" r="3.2"/>
    <g className="mi-a mi-string"><path d="M18 40 44 14" opacity=".75"/></g>
  </>,
  saxophone: () => <>
    <path className="mi-a mi-air" d="M8 10h10M6 15h9" {...S} strokeDasharray="3 4"/>
    <path className="mi-a mi-flow" d="M46 46c3-2 6-2 9 0M46 52c3-2 6-2 9 0" {...S} strokeDasharray="4 4"/>
    <path d="M16 12h6l3 3"/>
    <path d="M25 15c4 4 6 9 6 15v14c0 5 3 8 7 8s7-3 7-8v-6"/>
    <path d="M41 38h8l-1 6"/>
    <circle cx="31" cy="26" r="1.4" fill="currentColor" stroke="none"/><circle cx="31" cy="32" r="1.4" fill="currentColor" stroke="none"/><circle cx="31" cy="38" r="1.4" fill="currentColor" stroke="none"/>
  </>,
  winds: () => <>
    <path className="mi-a mi-air" d="M6 26h8M4 32h9M6 38h8" {...S} strokeDasharray="3 4"/>
    <path d="M14 32h22"/>
    <path d="M36 28v8c6 0 10 4 16 9V19c-6 5-10 9-16 9Z"/>
    <path d="M20 28v-5M26 28v-5M32 28v-5"/>
    <Waves cx={50} cy={32} radii={[6, 10]} start={-60} end={60}/>
  </>,
  vocalist: () => <>
    <HarmonicBars x={46} base={34} heights={[6, 12, 8, 14]} gap={4.4} width={2.6}/>
    <HarmonicBars x={6} base={34} heights={[10, 14, 8, 5]} gap={4.4} width={2.6}/>
    <Mic x={32} y={12}/>
  </>,
  soprano: () => <>
    <path className="mi-a mi-flow" d="M4 14q3-5 6 0t6 0 6 0 6 0M40 14q3-5 6 0t6 0 6 0" {...S} strokeDasharray="5 3"/>
    <Mic x={32} y={18} scale={.92}/>
  </>,
  alto: () => <>
    <path className="mi-a mi-flow" d="M4 28q5-8 10 0t10 0M40 28q5-8 10 0t10 0" {...S} strokeDasharray="6 3"/>
    <path className="mi-a mi-flow" style={{ '--i': 1 }} d="M4 34q5-6 10 0t10 0M40 34q5-6 10 0t10 0" {...S} strokeDasharray="6 3" opacity=".5"/>
    <Mic x={32} y={14} scale={.92}/>
  </>,
  tenor: () => <>
    <HarmonicBars x={44} base={40} heights={[5, 9, 13, 18]} gap={4.6} width={2.6} className="mi-bar-rise"/>
    <Mic x={26} y={14} scale={.92}/>
  </>,
  'bass-vocal': () => <>
    <path className="mi-a mi-swell" d="M2 46q10-10 20 0t20 0 20 0" {...S}/>
    <path className="mi-a mi-swell" style={{ '--i': 1 }} d="M2 52q10-6 20 0t20 0 20 0" {...S} opacity=".5"/>
    <Mic x={32} y={6} scale={.9}/>
  </>,
  choir: () => <>
    {[0, 1, 2].map(i => <path key={i} className="mi-a mi-flow" style={{ '--i': i }} d={`M4 ${40 + i * 6}q7-${7 - i * 2} 14 0t14 0 14 0 14 0`} {...S} strokeDasharray="7 3" opacity={1 - i * .25}/>)}
    {[16, 32, 48].map((x, i) => <g key={x} className="mi-a mi-breathe" style={{ '--i': i }}><circle cx={x} cy={i === 1 ? 14 : 18} r="5"/><path d={`M${x - 8} ${i === 1 ? 32 : 34}c0-6 4-9 8-9s8 3 8 9`}/></g>)}
  </>,
  'worship-leader': () => <>
    <circle className="mi-a mi-ring" cx="32" cy="24" r="16" {...S}/>
    <circle className="mi-a mi-ring" style={{ '--i': 1 }} cx="32" cy="24" r="22" {...S}/>
    <circle className="mi-a mi-ring" style={{ '--i': 2 }} cx="32" cy="24" r="28" {...S}/>
    <HarmonicBars x={25.6} base={9} heights={[4, 7, 4]} gap={5} width={2.6} className="mi-crown"/>
    <Mic x={32} y={12}/>
  </>,
  'music-director': () => <>
    <g className="mi-a mi-baton"><path d="M14 50 44 14" {...S}/><circle cx="14" cy="50" r="2.6" fill="currentColor"/></g>
    <path d="M46 34v14"/><ellipse cx="42.5" cy="48.5" rx="4" ry="3" fill="currentColor" stroke="none"/>
    <path d="M54 28v14"/><ellipse cx="50.5" cy="42.5" rx="4" ry="3" fill="currentColor" stroke="none"/>
    <path d="M46 34l8-6"/>
    <Waves cx={44} cy={14} radii={[6, 11]} start={-160} end={-20}/>
  </>,
  'service-leader': () => <>
    <Waves cx={32} cy={20} radii={[12, 18]} start={-150} end={-30}/>
    <path d="M24 26h16l-3 24H27Z"/>
    <path d="M20 26h24M22 56h20M32 50v6"/>
    <path className="mi-a mi-breathe" d="M32 26v-8" {...S}/><circle cx="32" cy="16" r="3" {...A} stroke="none" className="mi-a mi-breathe"/>
  </>,
  'sound-engineer': () => <>
    <HarmonicBars x={14} base={22} heights={[6, 10, 4, 12, 8, 5, 9]} gap={5.6} width={2.8} className="mi-eq"/>
    <rect x="6" y="26" width="52" height="28" rx="4"/>
    {[14, 24, 34, 44, 52].map((x, i) => <g key={x}><path d={`M${x} 31v18`} opacity=".45"/><rect className="mi-a mi-fader" style={{ '--i': i }} x={x - 3} y="37" width="6" height="4" rx="1.2" fill="currentColor" stroke="none"/></g>)}
  </>,
  projection: () => <>
    <rect x="6" y="10" width="52" height="32" rx="3"/>
    <g className="mi-a mi-scroll">
      <path d="M14 20h28M14 26h36M14 32h22" {...S}/>
    </g>
    <path d="M26 42l-4 12M38 42l4 12M18 54h28"/>
  </>,
  lighting: () => <>
    <path className="mi-a mi-beam" d="M26 26 10 58h44L38 26Z" fill="var(--mi-accent)" stroke="none" opacity=".22"/>
    <path d="M22 8h20l-4 18H26Z"/>
    <path d="M18 8h28M32 4v4"/>
    <circle cx="32" cy="18" r="3" {...A} stroke="none"/>
  </>,
  camera: () => <>
    <rect x="6" y="18" width="36" height="26" rx="4"/>
    <path d="M42 26l14-8v28l-14-8"/>
    <circle cx="20" cy="31" r="6"/>
    <circle className="mi-a mi-rec" cx="35" cy="24" r="2.6" fill="#d64545" stroke="none"/>
    <path d="M14 44l-4 12M34 44l4 12" opacity=".6"/>
  </>,
  media: () => <>
    <rect x="8" y="14" width="40" height="30" rx="4"/>
    <path d="M24 22v14l11-7Z" {...A}/>
    <Waves cx={48} cy={14} radii={[6, 11]} start={-80} end={0}/>
    <path d="M20 52h16M28 44v8"/>
  </>,
  aux: () => <>
    <Waves cx={30} cy={30} radii={[18, 24]} start={-60} end={20}/>
    <path d="M22 44V16l20-4v28"/>
    <ellipse cx="18" cy="44" rx="5" ry="4" fill="currentColor" stroke="none"/>
    <ellipse cx="38" cy="40" rx="5" ry="4" fill="currentColor" stroke="none"/>
    <path d="M22 22l20-4" {...S}/>
  </>,
  serving: () => <>
    <Waves cx={32} cy={34} radii={[18, 24]} start={-140} end={-40}/>
    <path d="M14 40c6-2 10 0 14 4h10c3 0 3 4 0 4H28"/>
    <path d="M14 52c8 2 16 2 24-2l14-8c2-2 0-5-3-4l-11 5"/>
    <path className="mi-a mi-breathe" d="M32 20c-3-5-11-3-9 3 1 4 9 9 9 9s8-5 9-9c2-6-6-8-9-3Z" {...A}/>
  </>,
}

export const GLYPH_KEYS = Object.keys(glyphs)
export default glyphs
