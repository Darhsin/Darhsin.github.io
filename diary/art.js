/* 原創插圖：海邊的小貓、咖啡杯、腳印、立體派貓臉。全部以程式繪製。 */
(function(){
const PEN = '#5b5552';
const pencil = (id, s) => `<filter id="${id}" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="${s||3}"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter>`;

function dots(list, r, color){
  return list.map(([x,y,rr]) => `<circle cx="${x}" cy="${y}" r="${rr||r}" fill="${color}"/>`).join('');
}

function cup(x, y, k){
  k = k || 1;
  return `<g transform="translate(${x} ${y}) scale(${k})">
    <g class="steam" stroke="#a3adb3" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".75">
      <path class="s1" d="M-9 -12 c-6 -8 6 -12 0 -20 c-6 -8 6 -12 0 -18"/>
      <path class="s2" d="M2 -14 c-6 -8 6 -12 0 -20 c-6 -8 6 -12 0 -18"/>
      <path class="s3" d="M12 -12 c-6 -8 6 -12 0 -20 c-6 -8 6 -12 0 -18"/>
    </g>
    <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2" stroke-linejoin="round">
      <ellipse cx="0" cy="30" rx="36" ry="8.5" fill="#f6c93f"/>
      <path d="M22 2 c16 -3 17 20 -1 19" fill="none" stroke-width="4" stroke="${PEN}"/>
      <path d="M22 2 c16 -3 17 20 -1 19" fill="none" stroke-width="2" stroke="#fffdf8"/>
      <path d="M-23 -6 L-19 24 Q0 33 19 24 L23 -6 Z" fill="#fffdf8"/>
      <ellipse cx="0" cy="-6" rx="23" ry="5.5" fill="#86593b"/>
    </g>
    ${dots([[-12,6,3.4],[-2,16,3],[9,4,3.6],[14,18,2.6],[-15,19,2.4],[2,-1,2.2],[-29,30,2.2],[-12,33,2.4],[8,33,2.2],[25,30,2.4]],3,'#e0453a')}
  </g>`;
}

function kitten(x, y, k, opts){
  opts = opts || {};
  k = k || 1;
  const cid = 'kc' + Math.random().toString(36).slice(2, 7);
  const bodyDots = opts.dots ? `<defs><clipPath id="${cid}b"><ellipse cx="0" cy="52" rx="35.5" ry="31.5"/></clipPath><clipPath id="${cid}h"><ellipse cx="0" cy="0" rx="51.5" ry="44.5"/></clipPath></defs>
    <g clip-path="url(#${cid}b)" fill="#e0453a">${[[-22,34,5],[-6,30,4],[12,32,5.5],[26,42,4],[-28,52,4.5],[-12,48,6],[6,50,4],[22,58,6],[-20,66,5],[0,66,5.5],[14,74,4],[-6,80,3.5]].map(([x,y,r],i)=>`<circle class="kd" cx="${x}" cy="${y}" r="${r}" style="animation-delay:${(i*0.23).toFixed(2)}s"/>`).join('')}</g>` : '';
  const vgStroke = (pts, cid2, delay) => `<g clip-path="url(#${cid2})" stroke-width="2.2" stroke-linecap="round" fill="none">${pts.map(([x, y, c], i) => `<path d="M${x} ${y} q3 -2.5 7 0" stroke="${c}"/>`).join('')}</g>`;
  const vgPts = (x0, x1, y0, y1, cols) => { const o = []; let i = 0; for (let y = y0; y <= y1; y += 6) for (let x = x0 + ((y / 6) % 2) * 4; x <= x1; x += 9) { o.push([x, y, cols[i % cols.length]]); i++; } return o; };
  const vgBody = opts.vg ? `<defs><clipPath id="${cid}vb"><ellipse cx="0" cy="52" rx="35.5" ry="31.5"/></clipPath><clipPath id="${cid}vh"><ellipse cx="0" cy="0" rx="51.5" ry="44.5"/></clipPath></defs>${vgStroke(vgPts(-36, 36, 22, 84, ['#e9c46a', '#f1dca7', '#9cc0e0', '#f4b183']), cid + 'vb')}` : '';
  const vgHead = opts.vg ? `<g opacity=".9">${vgStroke(vgPts(-52, 52, -44, 44, ['#f1dca7', '#e9c46a', '#cfe0ef', '#f4b183']).filter(([x, y]) => !(Math.abs(x) < 34 && y > -14 && y < 28)), cid + 'vh')}</g>` : '';
  const headDots = opts.dots ? `<g clip-path="url(#${cid}h)" fill="#e0453a">${[[-30,-30,6],[-12,-38,5],[6,-40,4],[-42,-12,5],[40,-14,4.5],[-46,8,3.5],[46,6,4],[-22,-24,3.5],[28,-30,3],[0,-28,3.2],[-38,30,4],[38,30,4]].map(([x,y,r],i)=>`<circle class="kd" cx="${x}" cy="${y}" r="${r}" style="animation-delay:${(i*0.19+0.4).toFixed(2)}s"/>`).join('')}</g>` : '';
  const eyes = opts.sleep
    ? `<path d="M-25 3 q7 6 14 0 M11 3 q7 6 14 0" stroke="${PEN}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    : `<g class="k-eyes"><ellipse cx="-18" cy="2" rx="5.8" ry="8" fill="#3b3433"/><ellipse cx="18" cy="2" rx="5.8" ry="8" fill="#3b3433"/>
       <circle cx="-16" cy="-1" r="2" fill="#fff"/><circle cx="20" cy="-1" r="2" fill="#fff"/></g>`;
  return `<g transform="translate(${x} ${y}) scale(${k})">
    <g class="k-tail" filter="url(#pcA)" stroke="${PEN}" stroke-width="2.2" stroke-linejoin="round"><path d="M26 66 C64 70 76 36 58 24 C52 20 46 26 52 30 C62 38 52 58 26 56 Z" fill="#fffaf2"/></g>
    <g class="k-body" filter="url(#pcA)" stroke="${PEN}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="0" cy="52" rx="37" ry="33" fill="#fffaf2"/>
      <path d="M-20 40 q-4 18 0 34 M20 40 q4 18 0 34" fill="none" stroke-width="1.4" opacity=".55"/>
      <ellipse cx="-14" cy="82" rx="11" ry="6.5" fill="#fffaf2"/>
      <ellipse cx="14" cy="82" rx="11" ry="6.5" fill="#fffaf2"/>
    </g>
    ${bodyDots}${vgBody}
    ${opts.scarf ? `<g filter="url(#pcA)" stroke="${PEN}" stroke-width="2"><path d="M-34 36 Q0 52 34 36 L34 46 Q0 62 -34 46 Z" fill="${opts.scarf}"/><path d="M14 46 L22 74 L32 70 L26 44 Z" fill="${opts.scarf}"/></g><g fill="#fff" opacity=".8"><circle cx="-18" cy="45" r="2.2"/><circle cx="0" cy="49" r="2.2"/><circle cx="18" cy="45" r="2.2"/><circle cx="25" cy="62" r="1.8"/></g>` : ''}
    <g class="k-head">
    <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-46 -14 L-42 -62 L-12 -40 Z" fill="#fffaf2"/>
      <path d="M46 -14 L42 -62 L12 -40 Z" fill="#d8d2cc"/>
      <path d="M-40 -22 L-38 -50 L-22 -38 Z" fill="#f4c7c3" stroke="none"/>
      <ellipse cx="0" cy="0" rx="53" ry="46" fill="#fffaf2"/>
      <path d="M20 -44 C40 -40 52 -24 52 -4 C40 -10 28 -22 20 -44 Z" fill="#d8d2cc" stroke="none"/>
    </g>
    ${headDots}${vgHead}
    <ellipse cx="-31" cy="16" rx="8" ry="5" fill="#f4b6b0" opacity=".6"/>
    <ellipse cx="31" cy="16" rx="8" ry="5" fill="#f4b6b0" opacity=".6"/>
    ${eyes}
    <path d="M-4 12 L4 12 L0 17 Z" fill="#e8908a"/>
    <path d="M-7 20 Q-3.5 25 0 20 Q3.5 25 7 20" stroke="${PEN}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <g stroke="${PEN}" stroke-width="1.3" opacity=".7" stroke-linecap="round">
      <path d="M-34 8 L-60 3 M-34 13 L-60 14 M-34 18 L-58 25"/>
      <path d="M34 8 L60 3 M34 13 L60 14 M34 18 L58 25"/>
    </g>
    </g>
    ${opts.book ? `<g class="k-book" filter="url(#pcA)" stroke="${PEN}" stroke-width="2" stroke-linejoin="round"><path d="M0 70 Q-20 62 -42 66 L-42 92 Q-20 88 0 96 Z" fill="#fffdf8"/><path d="M0 70 Q20 62 42 66 L42 92 Q20 88 0 96 Z" fill="#fffdf8"/><path d="M-34 72 q14 -3 28 2 M-34 79 q14 -3 28 2 M8 74 q14 -5 28 -2 M8 81 q14 -5 28 -2" fill="none" stroke-width="1.2" opacity=".6"/><path d="M-44 92 Q-20 88 0 98 Q20 88 44 92" fill="none" stroke="${opts.book}" stroke-width="4"/></g>` : ''}
  </g>`;
}

function paw(color){
  color = color || '#e0453a';
  return `<svg viewBox="0 0 40 40" class="paw" aria-hidden="true"><g fill="${color}"><ellipse cx="20" cy="27" rx="9" ry="7.5"/><ellipse cx="9" cy="16" rx="4" ry="5"/><ellipse cx="16" cy="9" rx="4" ry="5.2"/><ellipse cx="24" cy="9" rx="4" ry="5.2"/><ellipse cx="31" cy="16" rx="4" ry="5"/></g></svg>`;
}

function hero(){
  return `<svg viewBox="0 0 400 240" class="hero-art" role="img" aria-label="海邊的小貓和一杯熱咖啡">
  <defs>${pencil('pcA',3)}
    <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe3ee"/><stop offset="1" stop-color="#f8efe3"/></linearGradient>
  </defs>
  <rect width="400" height="240" fill="url(#skyG)"/>
  <circle class="sun" cx="334" cy="46" r="22" fill="#fbe2ad" opacity=".85"/>
  <g fill="#fff" opacity=".75"><g class="cloud c1"><ellipse cx="70" cy="42" rx="30" ry="9"/><ellipse cx="92" cy="36" rx="18" ry="9"/></g><g class="cloud c2"><ellipse cx="228" cy="30" rx="24" ry="7"/></g></g>
  <g class="floaty">${[[40,96,6,'#e0453a',0],[118,84,5,'#f4c430',2.2],[205,98,5.5,'#e0453a',4.1],[300,88,5,'#f4c430',1.3],[368,100,6.5,'#e0453a',3.3],[150,70,4,'#e0453a',5.2],[260,104,4.5,'#f4c430',6.1],[90,108,4,'#e0453a',3.8]].map(([x,y,r,c,dl])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" style="animation-delay:${dl}s"/>`).join('')}</g>
  <path d="M0 112 Q100 104 200 112 T400 110 V172 H0Z" fill="#a8cbdf"/>
  <path class="sea2" d="M-20 132 Q90 124 200 132 T420 130 V172 H-20Z" fill="#c3dbe8"/>
  <g class="wavelines" stroke="#fff" stroke-width="1.6" fill="none" opacity=".8" stroke-linecap="round">
    <path d="M30 124 q10 -5 20 0 q10 5 20 0"/><path d="M250 120 q10 -5 20 0 q10 5 20 0"/><path d="M330 140 q8 -4 16 0 q8 4 16 0"/>
  </g>
  <path d="M0 160 Q120 148 230 160 T400 154 V240 H0Z" fill="#f2dfc2"/>
  <path class="foam" d="M0 160 Q120 148 230 160 T400 154" fill="none" stroke="#fffaf2" stroke-width="3" opacity=".8"/>
  <g fill="#dfc49c" opacity=".8">${[[30,200],[60,222],[96,190],[318,214],[352,196],[380,226],[200,230],[240,214],[130,232]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="1.6"/>`).join('')}</g>
  <g opacity=".45" transform="translate(40 206) rotate(-20)">${[0,1,2].map(i=>`<g transform="translate(${i*26} ${i%2?6:-4}) scale(.35)"><g fill="#c9a77a"><ellipse cx="20" cy="27" rx="9" ry="7.5"/><ellipse cx="9" cy="16" rx="4" ry="5"/><ellipse cx="16" cy="9" rx="4" ry="5.2"/><ellipse cx="24" cy="9" rx="4" ry="5.2"/><ellipse cx="31" cy="16" rx="4" ry="5"/></g></g>`).join('')}</g>
  <path d="M352 182 l8 -10 l8 10 z" fill="#f4c7c3" stroke="${PEN}" stroke-width="1"/>
  ${kitten(168, 148, .82)}
  ${cup(268, 174, .9)}
  </svg>`;
}

function heroDots(){
  const sky = [];
  let i = 0;
  for (let y = 10; y <= 104; y += 15) for (let x = (y / 15) % 2 ? 4 : 12; x <= 400; x += 17) { const r = [2.4, 3.6, 4.6][(i * 7 + x) % 3]; sky.push(`<circle class="kd" cx="${x}" cy="${y}" r="${r}" style="animation-delay:${((x + y) / 140).toFixed(2)}s"/>`); i++; }
  const seaRow = (y, r, gap, cls) => { let c = ''; for (let x = -gap * 2; x <= 400 + gap * 2; x += gap) c += `<circle cx="${x}" cy="${y}" r="${r}"/>`; return `<g class="${cls}" fill="#fff">${c}</g>`; };
  const sand = []; i = 0;
  for (let y = 172; y <= 236; y += 13) for (let x = (y % 2 ? 6 : 16); x <= 400; x += 21) { const r = [3, 5, 7, 4][(i * 5 + y) % 4]; sand.push(`<circle class="kd" cx="${x}" cy="${y}" r="${r}" style="animation-delay:${((x * 0.7 + y) / 120).toFixed(2)}s"/>`); i++; }
  return `<svg viewBox="0 0 400 240" class="hero-art kusama" role="img" aria-label="滿是圓點的海邊，小貓和一杯熱咖啡">
  <defs>${pencil('pcA',3)}<clipPath id="kSea"><path d="M0 108 Q100 100 200 108 T400 106 V166 H0Z"/></clipPath></defs>
  <rect width="400" height="240" fill="#f6c628"/>
  <g fill="#1c1c1c">${sky.join('')}</g>
  <g class="kring-wrap">${[0, 1, 2].map(n => `<circle class="kring" cx="330" cy="46" r="30" fill="none" stroke="#e0453a" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 11" style="animation-delay:${n * 1.6}s"/>`).join('')}</g>
  <g class="ksun"><circle cx="330" cy="46" r="27" fill="#e0453a" stroke="#1c1c1c" stroke-width="2"/>${[[330, 46, 5], [318, 36, 3.5], [343, 37, 4], [318, 56, 4], [342, 57, 3.5], [330, 29, 3], [330, 63, 3], [313, 46, 3], [347, 46, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('')}</g>
  <path d="M0 108 Q100 100 200 108 T400 106 V166 H0Z" fill="#e0453a"/>
  <g clip-path="url(#kSea)">${seaRow(116, 3.2, 18, 'krow r1')}${seaRow(130, 4.6, 22, 'krow r2')}${seaRow(146, 3.6, 18, 'krow r1')}${seaRow(160, 5.2, 24, 'krow r2')}</g>
  <path class="foam" d="M0 160 Q120 148 230 160 T400 154 V240 H0Z" fill="#fff7e6"/>
  <path d="M0 160 Q120 148 230 160 T400 154" fill="none" stroke="#1c1c1c" stroke-width="2.5"/>
  <g fill="#e0453a">${sand.join('')}</g>
  ${kitten(168, 146, .82, {dots: true})}
  ${cup(268, 174, .9)}
  </svg>`;
}

function sleepy(){
  return `<svg viewBox="0 0 300 200" class="sleep-art" role="img" aria-label="睡著的小貓">
  <defs>${pencil('pcA',5)}</defs>
  <ellipse cx="160" cy="176" rx="120" ry="14" fill="#f2dfc2"/>
  ${kitten(130, 104, .78, {sleep:true})}
  <g class="zzz" fill="${PEN}" font-family="Georgia,serif" font-style="italic" opacity=".6"><text x="168" y="70" font-size="20">z</text><text x="184" y="52" font-size="15">z</text><text x="196" y="38" font-size="11">z</text></g>
  ${cup(225, 150, .62)}
  </svg>`;
}

/* 立體派貓臉（心情）：1 難過 … 5 超開心 */
const MOODS = [
  null,
  {name:'難過', a:'#2f4f8c', b:'#6d6aa8', c:'#93b0cf', d:'#1f2a44'},
  {name:'低落', a:'#5b7fa8', b:'#9aa7ad', c:'#c7cfc9', d:'#2b2b2b'},
  {name:'普通', a:'#c99a4b', b:'#8a9a5b', c:'#e6d3a8', d:'#2b2b2b'},
  {name:'開心', a:'#e09a3e', b:'#d77a7a', c:'#f2d38a', d:'#2b2b2b'},
  {name:'超開心', a:'#e0453a', b:'#f4c430', c:'#f2a08a', d:'#2b2b2b'}
];
function cubistCat(m, size){
  const c = MOODS[m] || MOODS[3];
  const id = 'cf' + m + Math.random().toString(36).slice(2,6);
  const mouth = {
    5: '<path d="M38 70 Q52 86 66 68" stroke="#1c1c1c" stroke-width="3.2" fill="#c2412f"/>',
    4: '<path d="M40 70 Q52 79 64 69" stroke="#1c1c1c" stroke-width="3" fill="none"/>',
    3: '<path d="M40 72 L64 70" stroke="#1c1c1c" stroke-width="3" fill="none"/>',
    2: '<path d="M40 75 Q52 68 64 74" stroke="#1c1c1c" stroke-width="3" fill="none"/>',
    1: '<path d="M38 78 Q52 64 66 77" stroke="#1c1c1c" stroke-width="3.2" fill="none"/><path d="M30 54 q-4 8 0 11 q4 -3 0 -11z" fill="#7fb2e5" stroke="#1c1c1c" stroke-width="1.2"/>'
  }[m] || '';
  const eyeL = m >= 4 ? '<path d="M24 46 Q32 38 40 46" stroke="#1c1c1c" stroke-width="3" fill="none"/>' : '<path d="M23 46 L32 39 L41 46 L32 52 Z" fill="#fff" stroke="#1c1c1c" stroke-width="2"/><circle cx="32" cy="46" r="3.6" fill="#1c1c1c"/>';
  const eyeR = m >= 5 ? '<path d="M60 38 Q68 30 76 38" stroke="#1c1c1c" stroke-width="3" fill="none"/>' : '<path d="M60 40 L78 34 L72 46 Z" fill="#fff" stroke="#1c1c1c" stroke-width="2"/><circle cx="71" cy="40" r="3.2" fill="#1c1c1c"/>';
  return `<svg viewBox="0 0 100 100" class="cubist" width="${size||56}" height="${size||56}" role="img" aria-label="${c.name}">
   <defs><clipPath id="${id}"><polygon points="16,34 26,6 46,26 60,6 84,30 90,62 72,92 30,94 10,64"/></clipPath></defs>
   <g clip-path="url(#${id})">
    <rect width="100" height="100" fill="${c.c}"/>
    <polygon points="0,0 56,0 44,100 0,100" fill="${c.a}"/>
    <polygon points="56,0 100,0 100,56 60,48" fill="${c.b}"/>
    <polygon points="44,100 60,48 100,56 100,100" fill="${c.c}"/>
    <polygon points="0,58 30,62 22,100 0,100" fill="${c.b}" opacity=".7"/>
   </g>
   <polygon points="16,34 26,6 46,26 60,6 84,30 90,62 72,92 30,94 10,64" fill="none" stroke="#1c1c1c" stroke-width="3" stroke-linejoin="round"/>
   ${eyeL}${eyeR}
   <path d="M52 44 L60 60 L49 62" fill="${c.c}" stroke="#1c1c1c" stroke-width="2.4" stroke-linejoin="round"/>
   ${mouth}
   <g stroke="#1c1c1c" stroke-width="2"><path d="M8 58 L28 62 M6 68 L28 66 M74 62 L96 56 M74 66 L96 70"/></g>
  </svg>`;
}

function cubistBanner(){
  return `<svg viewBox="0 0 400 120" class="cubist-banner" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
   <rect width="400" height="120" fill="#efe4cf"/>
   <polygon points="0,0 120,0 80,120 0,120" fill="#2f5d9e"/>
   <polygon points="120,0 230,0 200,70 90,90" fill="#d9a441"/>
   <polygon points="230,0 400,0 400,50 260,80" fill="#d77a7a"/>
   <polygon points="80,120 90,90 200,70 220,120" fill="#8a9a5b"/>
   <polygon points="220,120 260,80 400,50 400,120" fill="#2b2b2b"/>
   <polygon points="200,70 260,80 220,120" fill="#f4c430"/>
   <circle cx="330" cy="30" r="14" fill="#efe4cf"/>
   <g stroke="#1c1c1c" stroke-width="2.4" fill="none"><polyline points="0,0 120,0 80,120"/><polyline points="120,0 90,90 200,70 230,0"/><polyline points="200,70 260,80 400,50"/><polyline points="260,80 220,120"/></g>
  </svg>`;
}

function weatherIcon(code){
  const sun = '<circle cx="20" cy="20" r="7" fill="#f6c93f" stroke="#5b5552" stroke-width="1.5"/><g stroke="#e0a32e" stroke-width="2" stroke-linecap="round"><path d="M20 5v4M20 31v4M5 20h4M31 20h4M9 9l3 3M28 28l3 3M31 9l-3 3M12 28l-3 3"/></g>';
  const cloud = (x,y,f) => `<path transform="translate(${x} ${y})" d="M8 26 a7 7 0 0 1 1 -14 a9 9 0 0 1 17 -2 a7 7 0 0 1 4 16 z" fill="${f||'#fff'}" stroke="#5b5552" stroke-width="1.5"/>`;
  let g;
  if (code === 0) g = sun;
  else if (code <= 2) g = '<g transform="translate(-5 -5) scale(.8)">' + sun + '</g>' + cloud(6,8);
  else if (code === 3) g = cloud(2,4,'#e8ecef');
  else if (code === 45 || code === 48) g = cloud(2,0,'#eef0f1') + '<g stroke="#9aa6ad" stroke-width="2" stroke-linecap="round"><path d="M6 32h26M10 37h20"/></g>';
  else if ((code >= 71 && code <= 77) || code === 85 || code === 86) g = cloud(2,0,'#eef3f8') + '<g fill="#9bbbe0"><circle cx="12" cy="33" r="2"/><circle cx="20" cy="36" r="2"/><circle cx="28" cy="33" r="2"/></g>';
  else if (code >= 95) g = cloud(2,0,'#d9dde2') + '<path d="M20 27 l-5 7 h5 l-3 6" stroke="#e0a32e" stroke-width="2.2" fill="none"/>';
  else g = cloud(2,0,'#e3e9ee') + '<g stroke="#6f9fd8" stroke-width="2" stroke-linecap="round"><path d="M12 31l-2 5M20 31l-2 5M28 31l-2 5"/></g>';
  return `<svg viewBox="0 0 40 40" class="wx" aria-hidden="true">${g}</svg>`;
}

function icon(name){
  const p = {
    mic:'<rect x="15" y="5" width="10" height="18" rx="5"/><path d="M9 19a11 11 0 0 0 22 0M20 30v6M14 36h12"/>',
    cal:'<rect x="6" y="9" width="28" height="25" rx="4"/><path d="M6 16h28M13 5v7M27 5v7"/>',
    search:'<circle cx="17" cy="17" r="10"/><path d="M25 25l9 9"/>',
    map:'<path d="M5 10l9-4 12 4 9-4v24l-9 4-12-4-9 4z"/><path d="M14 6v24M26 10v24"/>',
    mood:'<circle cx="20" cy="20" r="14"/><path d="M14 23q6 6 12 0"/><path d="M14 15h.1M26 15h.1" stroke-width="4"/>',
    more:'<circle cx="10" cy="20" r="2.5"/><circle cx="20" cy="20" r="2.5"/><circle cx="30" cy="20" r="2.5"/>',
    photo:'<rect x="5" y="9" width="30" height="23" rx="4"/><circle cx="20" cy="20" r="6"/><path d="M14 9l2-4h8l2 4"/>',
    video:'<rect x="4" y="10" width="22" height="20" rx="4"/><path d="M26 17l10-5v16l-10-5z"/>',
    rec:'<circle cx="20" cy="20" r="13"/><circle cx="20" cy="20" r="6" fill="currentColor"/>',
    pin:'<path d="M20 36s-11-11-11-19a11 11 0 0 1 22 0c0 8-11 19-11 19z"/><circle cx="20" cy="17" r="4"/>',
    lock:'<rect x="8" y="18" width="24" height="17" rx="4"/><path d="M13 18v-5a7 7 0 0 1 14 0v5"/>',
    back:'<path d="M24 8L12 20l12 12"/>',
    plus:'<path d="M20 8v24M8 20h24"/>',
    trash:'<path d="M8 11h24M15 11V7h10v4M11 11l2 22h14l2-22"/>',
    face:'<path d="M6 13V8a2 2 0 0 1 2-2h5M27 6h5a2 2 0 0 1 2 2v5M34 27v5a2 2 0 0 1-2 2h-5M13 34H8a2 2 0 0 1-2-2v-5"/><path d="M14 15v3M26 15v3M20 15v7h-2M15 27q5 4 10 0"/>',
    tag:'<path d="M6 6h13l15 15-13 13L6 19z"/><circle cx="13" cy="13" r="2.4"/>',
    book:'<path d="M20 10c-4-3-10-3-14-2v24c4-1 10-1 14 2 4-3 10-3 14-2V8c-4-1-10-1-14 2z"/><path d="M20 10v24"/>',
    stop:'<rect x="11" y="11" width="18" height="18" rx="3" fill="currentColor"/>',
    edit:'<path d="M8 32l2-8L26 8l6 6-16 16z"/><path d="M23 11l6 6"/>',
    cloud:'<path d="M11 31a8 8 0 0 1-1-16 11 11 0 0 1 21-2 8 8 0 0 1 1 18z"/>',
    chev:'<path d="M15 8l12 12-12 12"/>'
  }[name] || '';
  return `<svg viewBox="0 0 40 40" class="ic" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
}

window.ART = { pencil, hero, heroDots, sleepy, paw, cubistCat, cubistBanner, weatherIcon, icon, MOODS, kitten, cup };
})();
