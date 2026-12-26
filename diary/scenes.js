/* 首頁封面：同一隻原創小貓、不同的場景與季節，每天輪播。全部以程式繪製。 */
(function(){
const PEN = '#5b5552';
const K = (x, y, k, o) => ART.kitten(x, y, k, o);
const svg = (label, defs, body) => `<svg viewBox="0 0 400 240" class="hero-art" role="img" aria-label="${label}"><defs>${ART.pencil('pcA', 3)}${defs || ''}</defs>${body}</svg>`;
const sr = n => { let x = Math.sin(n * 99.13) * 43758.5453; return x - Math.floor(x); };   // 固定的亂數
function fallers(n, seed, draw, dur, cls) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = Math.round(sr(seed + i) * 400), d = (sr(seed + i + 50) * dur).toFixed(2), du = (dur * (0.8 + sr(seed + i + 90) * 0.5)).toFixed(2);
    out += `<g class="${cls || 'fall'}${1 + (i % 3)}" style="animation-delay:-${d}s;animation-duration:${du}s"><g transform="translate(${x} -20)">${draw(i)}</g></g>`;
  }
  return out;
}
const stars = (n, seed, h) => Array.from({length: n}, (_, i) => `<circle class="tw" cx="${Math.round(sr(seed + i) * 400)}" cy="${Math.round(sr(seed + i + 30) * h)}" r="${(0.8 + sr(seed + i + 60) * 1.6).toFixed(1)}" fill="#fff8d6" style="animation-delay:-${(sr(seed + i + 7) * 4).toFixed(2)}s"/>`).join('');
const cloud = (x, y, s, cls) => `<g class="${cls || 'cloud'}" fill="#fff" opacity=".8"><ellipse cx="${x}" cy="${y}" rx="${30 * s}" ry="${9 * s}"/><ellipse cx="${x + 20 * s}" cy="${y - 6 * s}" rx="${18 * s}" ry="${9 * s}"/></g>`;
const birds = (x, y) => `<g class="birds" stroke="${PEN}" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M${x} ${y} q5 -5 10 0 q5 -5 10 0"/><path d="M${x + 26} ${y - 10} q4 -4 8 0 q4 -4 8 0"/><path d="M${x + 12} ${y - 22} q3 -3 6 0 q3 -3 6 0"/></g>`;
const grass = (pts, c) => `<g stroke="${c}" stroke-width="1.6" fill="none" stroke-linecap="round">${pts.map(([x, y]) => `<path d="M${x} ${y} l-3 -8 M${x} ${y} l0 -10 M${x} ${y} l3 -8"/>`).join('')}</g>`;

const S = [];

/* 1 海邊咖啡（原本的封面） */
S.push({name: '海邊的咖啡時光', draw: () => ART.hero()});

/* 2 雨天撐傘 */
S.push({name: '下雨天撐著傘', draw: () => {
  let rain = '';
  for (let c = 0; c < 26; c++) { const x = c * 16 + (c % 2) * 6; for (let k = -1; k < 5; k++) rain += `<path d="M${x} ${k * 60 + (c * 23) % 60} l-4 12"/>`; }
  return svg('下雨天撐著傘的小貓', `<linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8c6d2"/><stop offset="1" stop-color="#e3e8ec"/></linearGradient>`,
  `<rect width="400" height="240" fill="url(#rg)"/>
  <g fill="#cdd6de"><rect x="10" y="80" width="46" height="100"/><rect x="60" y="56" width="38" height="124"/><rect x="300" y="70" width="44" height="110"/><rect x="348" y="94" width="40" height="86"/></g>
  <g fill="#e6ebef">${[[20, 94], [36, 94], [20, 116], [36, 116], [70, 70], [84, 70], [70, 94], [84, 94], [312, 84], [328, 84], [312, 108], [328, 108], [358, 108], [372, 108]].map(([x, y]) => `<rect x="${x}" y="${y}" width="8" height="10"/>`).join('')}</g>
  <path d="M0 178 H400 V240 H0Z" fill="#a9b7c2"/><path d="M0 178 H400" stroke="#8e9ca8" stroke-width="2"/>
  <g class="rain" stroke="#7f95a8" stroke-width="1.5" stroke-linecap="round" opacity=".75">${rain}</g>
  <g fill="none" stroke="#dbe3ea" stroke-width="1.5">${[[80, 214], [300, 222], [190, 230]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="26" ry="5" fill="#c5d0d9" stroke="none"/><ellipse class="ripple" cx="${x}" cy="${y}" rx="10" ry="2.2" style="animation-delay:${i * 0.7}s"/>`).join('')}</g>
  ${K(178, 150, .8)}
  <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2.2" stroke-linejoin="round">
    <path d="M232 96 L232 196 q0 10 -9 10 q-7 0 -7 -7" fill="none" stroke-width="3"/>
    <path d="M142 100 Q150 52 210 46 Q272 52 290 100 Q275 92 262 100 Q248 92 232 100 Q216 92 202 100 Q188 92 172 100 Q158 92 142 100 Z" fill="#e0453a"/>
    <path d="M216 46 l0 -8" stroke-width="3"/>
  </g>
  <g fill="#fff">${[[172, 76, 4], [196, 64, 3.5], [222, 62, 4.5], [248, 72, 3.5], [266, 86, 3], [186, 90, 3], [212, 82, 3], [238, 88, 3.2], [158, 92, 2.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`);
}});

/* 3 夜晚看星星 */
S.push({name: '夜晚數星星', draw: () => svg('夜晚看星星的小貓', `<linearGradient id="ng" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e2a4a"/><stop offset="1" stop-color="#3f527e"/></linearGradient><linearGradient id="ss" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff8d6" stop-opacity="0"/><stop offset="1" stop-color="#fff8d6"/></linearGradient>`,
  `<rect width="400" height="240" fill="url(#ng)"/>${stars(46, 3, 160)}
  <g class="shoot"><path d="M0 0 L60 22" stroke="url(#ss)" stroke-width="2.4" stroke-linecap="round"/></g>
  <circle cx="320" cy="52" r="24" fill="#fbe7a1"/><circle cx="331" cy="45" r="21" fill="#26345a"/>
  <path d="M0 186 Q110 160 220 182 T400 176 V240 H0Z" fill="#2f4a46"/><path d="M0 200 Q120 186 250 204 T400 198 V240 H0Z" fill="#3a5a52"/>
  ${grass([[40, 206], [90, 214], [300, 210], [350, 220], [250, 224]], '#5f8a78')}
  <g class="fly">${[[60, 170], [330, 160], [280, 190]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#f6e27a" style="animation-delay:${i * 1.1}s"/>`).join('')}</g>
  ${K(178, 148, .82)}
  ${ART.cup(268, 184, .72)}`)});

/* 4 櫻花樹下 */
S.push({name: '櫻花樹下', draw: () => svg('櫻花樹下的小貓', `<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe4ea"/><stop offset="1" stop-color="#fff7f2"/></linearGradient>`,
  `<rect width="400" height="240" fill="url(#sk)"/>${cloud(70, 40, 1)}
  <path d="M0 178 Q200 166 400 178 V240 H0Z" fill="#d5e7c4"/>
  <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2" stroke-linejoin="round">
    <path d="M300 240 L306 150 Q296 120 262 100 M306 150 Q318 112 350 92 M304 176 Q326 160 360 150" fill="none" stroke="#7a5a48" stroke-width="10" stroke-linecap="round"/>
  </g>
  <g fill="#f5bccb">${[[262, 92, 30], [300, 70, 36], [345, 82, 32], [372, 120, 26], [326, 112, 28], [282, 122, 22], [238, 108, 20]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
  <g fill="#f8d3dd">${[[270, 84, 16], [310, 62, 18], [350, 74, 16], [330, 100, 14], [372, 112, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
  <g fill="#f3a5b8">${[[40, 214], [120, 224], [230, 218], [360, 222], [80, 232]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.4"/>`).join('')}</g>
  ${fallers(18, 11, i => `<ellipse rx="4" ry="2.6" fill="${i % 2 ? '#f3a5b8' : '#f8c7d3'}"/>`, 9, 'petal')}
  ${K(150, 150, .82)}
  ${ART.cup(228, 186, .66)}`)});

/* 5 書桌寫日記 */
S.push({name: '書桌前寫日記', draw: () => svg('在書桌前寫日記的小貓', `<radialGradient id="lg" cx=".5" cy=".2" r=".8"><stop offset="0" stop-color="#fff2b8" stop-opacity=".85"/><stop offset="1" stop-color="#fff2b8" stop-opacity="0"/></radialGradient>`,
  `<rect width="400" height="240" fill="#f5ece0"/>
  <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2"><rect x="26" y="26" width="96" height="78" rx="6" fill="#cfe3ee"/><path d="M74 26 V104 M26 65 H122" fill="none"/></g>
  ${cloud(48, 52, .5)}
  <g stroke="#5b5552" stroke-width="1.5"><rect x="236" y="42" width="80" height="6" fill="#d9b48a"/><rect x="242" y="18" width="10" height="24" fill="#e0453a"/><rect x="254" y="22" width="9" height="20" fill="#8ab0cf"/><rect x="265" y="14" width="11" height="28" fill="#f4c430"/><rect x="278" y="24" width="8" height="18" fill="#8a9a5b"/></g>
  <path class="glow" d="M300 92 L250 186 L372 186 Z" fill="url(#lg)"/>
  ${K(160, 160, .8)}
  <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2.2" stroke-linejoin="round">
    <rect x="0" y="186" width="400" height="54" fill="#d9b48a"/><path d="M0 186 H400" stroke-width="3"/>
    <ellipse cx="148" cy="190" rx="10" ry="6" fill="#fffaf2"/><ellipse cx="172" cy="190" rx="10" ry="6" fill="#fffaf2"/>
    <path d="M120 200 L160 194 L200 200 L198 222 L160 216 L122 222 Z" fill="#fffdf8"/><path d="M160 194 V216" fill="none"/>
    <path d="M330 186 L326 176 H354 L350 186 Z" fill="#8a9a5b"/><path d="M340 176 L326 112 L300 92" fill="none" stroke-width="3"/>
    <path d="M286 92 Q300 74 316 92 Z" fill="#f6c93f"/>
  </g>
  <g stroke="${PEN}" stroke-width="1" opacity=".55"><path d="M128 204 h26 M128 210 h22 M166 204 h26 M166 210 h18"/></g>
  <g class="write"><path d="M186 212 L206 188" stroke="#e0a32e" stroke-width="4" stroke-linecap="round"/><path d="M186 212 l-2 4" stroke="${PEN}" stroke-width="2"/></g>
  ${ART.cup(262, 200, .6)}`)});

/* 6 雪地 */
S.push({name: '雪地裡的紅圍巾', draw: () => svg('雪地裡圍著紅圍巾的小貓', `<linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6e4ef"/><stop offset="1" stop-color="#f4f8fb"/></linearGradient>`,
  `<rect width="400" height="240" fill="url(#wg)"/>
  <g fill="#aac3b8">${[[40, 170, 30], [80, 176, 24], [330, 168, 34], [372, 178, 22]].map(([x, y, h]) => `<path d="M${x} ${y - h * 2} L${x - h * .8} ${y} H${x + h * .8} Z"/><path d="M${x} ${y - h * 2} L${x - h * .35} ${y - h * 1.1} H${x + h * .35} Z" fill="#fff"/>`).join('')}</g>
  <path d="M0 176 Q120 164 220 178 T400 170 V240 H0Z" fill="#fff"/><path d="M0 200 Q140 192 260 204 T400 200" fill="none" stroke="#dbe7ef" stroke-width="3"/>
  <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2"><circle cx="310" cy="198" r="22" fill="#fff"/><circle cx="310" cy="164" r="15" fill="#fff"/>
  <path d="M296 192 L276 178 M324 192 L344 176" stroke="#7a5a48" stroke-width="2.4" fill="none"/></g>
  <circle cx="305" cy="161" r="1.8" fill="${PEN}"/><circle cx="315" cy="161" r="1.8" fill="${PEN}"/><path d="M310 166 l10 2 l-10 2 z" fill="#f09a4a"/>
  <g fill="${PEN}"><circle cx="310" cy="190" r="1.8"/><circle cx="310" cy="200" r="1.8"/></g>
  ${K(170, 150, .82, {scarf: '#e0453a'})}
  ${fallers(34, 21, i => `<circle r="${1.6 + (i % 3)}" fill="#fff" stroke="#c9d8e4" stroke-width=".6"/>`, 10, 'snow')}`)});

/* 7 山上看日出 */
S.push({name: '山上看日出', draw: () => svg('在山上看日出的小貓', `<linearGradient id="dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3c9b8"/><stop offset=".7" stop-color="#fbe5c8"/><stop offset="1" stop-color="#fff3df"/></linearGradient>`,
  `<rect width="400" height="240" fill="url(#dg)"/>
  <g class="rise"><circle cx="250" cy="126" r="40" fill="#fbd38a" opacity=".45"/><circle cx="250" cy="126" r="28" fill="#f7b55a"/></g>
  <path d="M0 150 L70 104 L130 140 L200 96 L270 136 L340 100 L400 130 V240 H0Z" fill="#c9a7b6"/>
  <path class="mist" d="M-20 150 Q100 140 200 150 T420 146" fill="none" stroke="#fff" stroke-width="8" opacity=".55" stroke-linecap="round"/>
  <path d="M0 172 L90 140 L170 170 L260 146 L400 176 V240 H0Z" fill="#a1879f"/>
  <path d="M0 240 V188 Q90 150 190 182 Q260 200 400 196 V240Z" fill="#7d8f8a"/>
  ${birds(70, 70)}
  ${K(128, 140, .74)}
  ${ART.cup(206, 186, .6)}`)});

/* 8 窗邊看書 */
S.push({name: '窗邊看書', draw: () => svg('在窗邊看書的小貓', '<clipPath id="win"><rect x="197" y="23" width="168" height="138"/></clipPath>',
  `<rect width="400" height="240" fill="#f3ece2"/>
  <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2.2"><rect x="196" y="22" width="170" height="140" rx="6" fill="#cfe3ee"/></g>
  <g clip-path="url(#win)">${cloud(232, 60, .8, 'cloud')}${cloud(300, 96, .6, 'cloud c2')}</g>
  <path d="M281 22 V162 M196 92 H366" stroke="${PEN}" stroke-width="3" fill="none"/>
  <g class="curtain" filter="url(#pcA)" stroke="${PEN}" stroke-width="2"><path d="M188 14 Q200 90 186 170 L214 170 Q206 90 220 14 Z" fill="#f6d6d6"/></g>
  <g class="curtain c2" filter="url(#pcA)" stroke="${PEN}" stroke-width="2"><path d="M374 14 Q362 90 376 170 L348 170 Q356 90 342 14 Z" fill="#f6d6d6"/></g>
  <rect x="184" y="162" width="196" height="10" fill="#e2cfb4" stroke="${PEN}" stroke-width="2"/>
  <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2"><path d="M326 162 L330 140 H352 L356 162 Z" fill="#d99a6c"/></g>
  <g class="plantsway" fill="#8a9a5b" stroke="${PEN}" stroke-width="1.4"><ellipse cx="334" cy="128" rx="6" ry="13" transform="rotate(-25 334 128)"/><ellipse cx="348" cy="126" rx="6" ry="13" transform="rotate(25 348 126)"/><ellipse cx="341" cy="120" rx="5" ry="14"/></g>
  <path d="M0 214 H400 V240 H0Z" fill="#e7d9c6"/>
  <ellipse cx="110" cy="218" rx="74" ry="14" fill="#cfe3ee" stroke="${PEN}" stroke-width="2"/>
  ${K(110, 132, .8, {book: '#e0453a'})}
  ${ART.cup(222, 204, .56)}`)});

/* 9 夕陽散步 */
S.push({name: '夕陽下散步', draw: () => svg('夕陽下散步的小貓', `<linearGradient id="og" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9a07c"/><stop offset=".55" stop-color="#f6c58a"/><stop offset="1" stop-color="#fde6bf"/></linearGradient>`,
  `<rect width="400" height="240" fill="url(#og)"/>
  <circle class="sun" cx="290" cy="150" r="34" fill="#f39a5a" opacity=".9"/>
  <path d="M0 150 H400 V240 H0Z" fill="#c98d78"/><path d="M0 150 H400" stroke="#f9d7a8" stroke-width="2"/>
  <g class="wavelines" stroke="#f9d7a8" stroke-width="2" opacity=".8" stroke-linecap="round"><path d="M250 160 h80 M262 170 h56 M274 180 h32"/></g>
  <path d="M0 196 Q200 176 400 200 V240 H0Z" fill="#e6b78e"/>
  ${cloud(80, 48, .9)}${birds(150, 60)}
  <ellipse cx="120" cy="222" rx="70" ry="7" fill="#9c6b5a" opacity=".35"/>
  ${grass([[30, 214], [70, 226], [330, 222], [370, 212], [250, 230]], '#9c7a5a')}
  ${K(160, 146, .82)}`)});

/* 10 草地野餐 */
S.push({name: '草地上野餐', draw: () => svg('在草地上野餐的小貓', `<pattern id="gh" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#fff"/><rect width="7" height="14" fill="#f3b3ad" opacity=".8"/><rect width="14" height="7" fill="#f3b3ad" opacity=".8"/></pattern>`,
  `<rect width="400" height="240" fill="#d6ecf6"/>${cloud(60, 40, 1)}${cloud(250, 30, .7, 'cloud c2')}
  <path d="M0 140 Q200 120 400 140 V240 H0Z" fill="#c4e2a8"/>
  <g>${[[30, 160], [70, 190], [350, 156], [380, 200], [300, 228], [20, 226]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3.4" fill="${['#f4c430', '#fff', '#f3a5b8'][i % 3]}"/>`).join('')}</g>
  <path d="M60 236 L110 176 L330 176 L370 236 Z" fill="url(#gh)" stroke="${PEN}" stroke-width="2"/>
  <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2.2" stroke-linejoin="round">
    <path d="M262 196 L270 222 H322 L330 196 Z" fill="#d6a46a"/><path d="M270 196 Q296 160 322 196" fill="none" stroke-width="3"/>
    <path d="M262 196 H330" fill="none"/><circle cx="96" cy="214" r="9" fill="#e0453a"/>
  </g>
  <path d="M96 205 q2 -6 6 -6" stroke="#6b8a3a" stroke-width="2" fill="none"/>
  <g class="bfly" style="animation-delay:-1s"><g class="wing"><path d="M0 0 q-10 -12 -14 -2 q4 8 14 2 M0 0 q10 -12 14 -2 q-4 8 -14 2" fill="#f4c430" stroke="${PEN}" stroke-width="1"/></g></g>
  <g class="bfly b2"><g class="wing"><path d="M0 0 q-10 -12 -14 -2 q4 8 14 2 M0 0 q10 -12 14 -2 q-4 8 -14 2" fill="#f3a5b8" stroke="${PEN}" stroke-width="1"/></g></g>
  ${K(190, 140, .78)}`)});

/* 11 秋天落葉 */
S.push({name: '秋天的落葉', draw: () => svg('秋天落葉裡的小貓', '',
  `<rect width="400" height="240" fill="#f6e8cf"/>${cloud(300, 40, .8)}
  <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2"><path d="M60 240 V120" stroke="#7a5a48" stroke-width="9" fill="none"/><path d="M350 240 V130" stroke="#7a5a48" stroke-width="8" fill="none"/></g>
  <g>${[[60, 96, 44, '#e8964a'], [40, 120, 30, '#d9663c'], [88, 116, 30, '#f0b14e'], [350, 104, 40, '#d9663c'], [372, 128, 26, '#e8964a'], [326, 128, 26, '#f0b14e']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('')}</g>
  <path d="M0 182 Q200 170 400 182 V240 H0Z" fill="#e9c896"/>
  <g>${[[110, 220, '#d9663c'], [240, 214, '#e8964a'], [270, 226, '#f0b14e'], [300, 218, '#d9663c'], [130, 230, '#f0b14e'], [90, 214, '#e8964a']].map(([x, y, c], i) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="3.6" fill="${c}" transform="rotate(${i * 30} ${x} ${y})"/>`).join('')}</g>
  ${fallers(14, 41, i => `<path d="M0 -6 Q6 0 0 6 Q-6 0 0 -6 Z" fill="${['#d9663c', '#e8964a', '#f0b14e'][i % 3]}"/>`, 9, 'leaf')}
  ${K(190, 150, .82, {scarf: '#d9a441'})}
  ${ART.cup(270, 186, .66)}`)});


/* ---------- 更多天氣場景（奈良風） ---------- */
/* 12 陰天放風箏 */
S.push({name: '陰天放風箏', draw: () => svg('陰天放風箏的小貓', `<linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dee3"/><stop offset="1" stop-color="#eef0f1"/></linearGradient>`,
  `<rect width="400" height="240" fill="url(#cg)"/>
  ${cloud(40, 50, 1.3)}${cloud(220, 34, 1.1, 'cloud c2')}${cloud(330, 70, 1)}
  <path d="M0 170 Q120 140 240 166 T400 156 V240 H0Z" fill="#b9d3a6"/><path d="M0 200 Q160 184 400 204 V240 H0Z" fill="#a6c793"/>
  ${grass([[30, 214], [120, 226], [300, 220], [360, 230]], '#7f9f6c')}
  <g class="kite"><path d="M300 40 L322 64 L300 92 L278 64 Z" fill="#e0453a" stroke="${PEN}" stroke-width="2"/><g fill="#fff"><circle cx="300" cy="56" r="3"/><circle cx="292" cy="68" r="2.4"/><circle cx="308" cy="70" r="2.6"/><circle cx="300" cy="80" r="2.2"/></g>
  <path d="M300 92 q-8 12 0 22 q8 10 -2 22" fill="none" stroke="${PEN}" stroke-width="1.5"/><g fill="#f4c430"><path d="M298 104 l-6 -3 l1 6z"/><path d="M302 118 l6 -3 l-1 6z"/></g></g>
  <path class="kline" d="M300 92 Q260 140 214 186" fill="none" stroke="${PEN}" stroke-width="1.2"/>
  ${K(180, 150, .8, {scarf: '#8ab0cf'})}`)});

/* 13 打雷的晚上在屋裡 */
S.push({name: '打雷的晚上待在家', draw: () => {
  let rain = ''; for (let c = 0; c < 12; c++) { const x = 214 + c * 13; for (let k = -1; k < 4; k++) rain += `<path d="M${x} ${k * 60 + (c * 19) % 60} l-3 10"/>`; }
  return svg('打雷的晚上待在家的小貓', `<clipPath id="tw"><rect x="206" y="26" width="160" height="120"/></clipPath><radialGradient id="lamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>`,
  `<rect width="400" height="240" fill="#5d5a6e"/>
  <g clip-path="url(#tw)"><rect x="206" y="26" width="160" height="120" fill="#28304a"/><rect class="flash" x="206" y="26" width="160" height="120" fill="#e8ecff"/>
  <path class="bolt" d="M300 30 L284 74 H298 L282 120 L316 64 H300 L314 30 Z" fill="#f6e27a"/>
  <g class="rain" stroke="#9fb3d1" stroke-width="1.4" opacity=".8">${rain}</g></g>
  <g filter="url(#pcA)" stroke="${PEN}" stroke-width="3" fill="none"><rect x="206" y="26" width="160" height="120" rx="4" stroke="#e8dccb"/><path d="M286 26 V146 M206 86 H366" stroke="#e8dccb"/></g>
  <circle class="glow" cx="70" cy="120" r="80" fill="url(#lamp)"/>
  <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2"><path d="M60 200 V120" fill="none" stroke-width="3"/><path d="M40 120 Q60 88 80 120 Z" fill="#f6c93f"/></g>
  <path d="M0 200 H400 V240 H0Z" fill="#7a6f80"/><ellipse cx="170" cy="214" rx="90" ry="14" fill="#c98d78" stroke="${PEN}" stroke-width="2"/>
  ${K(170, 140, .8, {scarf: '#f6d6d6'})}
  ${ART.cup(266, 198, .62)}`);
}});

/* 14 起霧的早晨 */
S.push({name: '起霧的早晨', draw: () => svg('起霧早晨裡的小貓', `<linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4e1ea"/><stop offset="1" stop-color="#f4f2f5"/></linearGradient>`,
  `<rect width="400" height="240" fill="url(#fg)"/>
  <g fill="#c4c9cf" opacity=".7">${[[40, 150, 34], [90, 156, 26], [330, 148, 36], [372, 156, 24]].map(([x, y, h]) => `<path d="M${x} ${y - h * 2} L${x - h * .7} ${y} H${x + h * .7} Z"/>`).join('')}</g>
  <path class="fogband" d="M-40 120 Q100 108 220 122 T440 116 V140 Q300 132 200 142 T-40 138 Z" fill="#fff" opacity=".7"/>
  <path d="M0 176 Q200 166 400 176 V240 H0Z" fill="#d7dccf"/>
  <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2"><path d="M300 200 V96" fill="none" stroke-width="3"/><path d="M288 96 H312 L306 82 H294 Z" fill="#f6e2a0"/></g>
  <circle class="glow" cx="300" cy="90" r="22" fill="#fff3c4" opacity=".6"/>
  <path class="fogband f2" d="M-40 170 Q120 158 240 172 T440 166 V196 Q300 186 200 196 T-40 192 Z" fill="#fff" opacity=".65"/>
  ${K(160, 150, .8, {scarf: '#d77a7a'})}
  ${ART.cup(234, 190, .6)}`)});

/* ---------- 草間彌生風（圓點） ---------- */
S.push({name: '草間風・圓點海邊', style: '草間彌生風', draw: () => ART.heroDots()});
S.push({name: '草間風・圓點的雨', style: '草間彌生風', draw: () => svg('圓點雨中的小貓', '',
  `<rect width="400" height="240" fill="#e0453a"/>
  <g fill="#fff" opacity=".35">${Array.from({length: 60}, (_, i) => `<circle cx="${(i * 37) % 400}" cy="${(i * 53) % 180}" r="${2 + (i % 3)}"/>`).join('')}</g>
  <path d="M0 184 H400 V240 H0Z" fill="#1c1c1c"/>
  <g fill="#fff">${Array.from({length: 40}, (_, i) => `<circle class="kd" cx="${(i * 41) % 400 + 6}" cy="${192 + (i * 13) % 44}" r="${2.5 + (i % 3) * 1.5}" style="animation-delay:${(i * 0.2).toFixed(1)}s"/>`).join('')}</g>
  ${fallers(30, 61, i => `<circle r="${2.5 + (i % 3)}" fill="#fff"/>`, 5, 'snow')}
  ${K(178, 150, .8, {dots: true})}
  <g filter="url(#pcA)" stroke="#1c1c1c" stroke-width="2.4" stroke-linejoin="round">
    <path d="M232 96 L232 196 q0 10 -9 10 q-7 0 -7 -7" fill="none" stroke-width="3"/>
    <path d="M142 100 Q150 52 210 46 Q272 52 290 100 Q275 92 262 100 Q248 92 232 100 Q216 92 202 100 Q188 92 172 100 Q158 92 142 100 Z" fill="#f6c628"/>
  </g>
  <g fill="#1c1c1c">${[[172, 76, 5], [196, 64, 4], [222, 62, 5.5], [248, 72, 4], [266, 86, 3.5], [186, 90, 3.5], [212, 82, 4], [238, 88, 3.6], [158, 92, 3]].map(([x, y, r]) => `<circle class="kd" cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`)});
S.push({name: '草間風・圓點的夜', style: '草間彌生風', draw: () => svg('圓點夜空下的小貓', '',
  `<rect width="400" height="240" fill="#1c1c1c"/>
  <g fill="#f6c628">${Array.from({length: 70}, (_, i) => `<circle class="kd" cx="${(i * 47) % 400 + 4}" cy="${(i * 29) % 150 + 6}" r="${1.6 + (i % 4)}" style="animation-delay:${((i * 0.17) % 3).toFixed(2)}s"/>`).join('')}</g>
  <circle cx="320" cy="50" r="24" fill="#f6c628"/><g fill="#1c1c1c"><circle cx="312" cy="44" r="4"/><circle cx="328" cy="56" r="3"/><circle cx="322" cy="40" r="2.5"/></g>
  <path d="M0 176 Q200 160 400 176 V240 H0Z" fill="#f6c628"/>
  <g fill="#1c1c1c">${Array.from({length: 34}, (_, i) => `<circle class="kd" cx="${(i * 43) % 400 + 8}" cy="${186 + (i * 11) % 50}" r="${2.5 + (i % 3) * 1.6}" style="animation-delay:${(i * 0.23).toFixed(2)}s"/>`).join('')}</g>
  ${K(180, 148, .82, {dots: true})}`)});

/* ---------- 梵谷風（短筆觸） ---------- */
function vgField(rows, y0, y1, cols, cls) {
  let o = '';
  for (let y = y0, r = 0; y <= y1; y += 9, r++) {
    let p = ''; for (let x = -16 + (r % 2) * 7; x <= 416; x += 15) { const c = cols[(x * 7 + r * 3) % cols.length]; p += `<path d="M${x} ${y} q4 -${3 + (x + r) % 3} 9 0" stroke="${c}"/>`; }
    o += `<g class="${cls ? cls + (r % 2 ? ' b' : '') : ''}" stroke-width="3.2" stroke-linecap="round" fill="none">${p}</g>`;
  }
  return o;
}
S.push({name: '梵谷風・陽光麥田', style: '梵谷風', draw: () => svg('梵谷筆觸的麥田與小貓', '',
  `<rect width="400" height="240" fill="#4d79b8"/>
  ${vgField(0, 6, 132, ['#3b6aa8', '#6f9bd1', '#a9c8e8', '#5a86c4', '#cfe0ef'], 'vgsky')}
  <g class="vgsun"><circle cx="318" cy="52" r="34" fill="none" stroke="#f4a261" stroke-width="5" stroke-dasharray="7 5"/><circle cx="318" cy="52" r="25" fill="none" stroke="#f6c628" stroke-width="5" stroke-dasharray="6 4"/><circle cx="318" cy="52" r="16" fill="#f6d55c"/></g>
  <rect y="138" width="400" height="102" fill="#d9a441"/>
  ${vgField(0, 142, 238, ['#e9c46a', '#d9a441', '#f1dca7', '#b8862f', '#8a9a5b'], 'vgfield')}
  <path d="M0 138 Q200 128 400 140" fill="none" stroke="#2f5d3a" stroke-width="6" stroke-dasharray="10 4"/>
  ${K(170, 148, .82, {vg: true})}`)});
S.push({name: '梵谷風・雨中的小路', style: '梵谷風', draw: () => {
  let rain = ''; for (let c = 0; c < 26; c++) { const x = c * 16; for (let k = -1; k < 5; k++) rain += `<path d="M${x} ${k * 60 + (c * 23) % 60} l-5 14"/>`; }
  return svg('梵谷筆觸雨中小路上的小貓', '',
  `<rect width="400" height="240" fill="#2d4a6b"/>
  ${vgField(0, 6, 120, ['#2d4a6b', '#476b94', '#7f9cc0', '#22384f'], 'vgsky')}
  <rect y="124" width="400" height="116" fill="#3f5f45"/>
  ${vgField(0, 128, 238, ['#3f5f45', '#5f8a5a', '#8aa86a', '#2f4a36'], 'vgfield')}
  <path d="M170 240 L200 126 L216 126 L290 240 Z" fill="#c9a76a"/>
  <g stroke-width="3" stroke-linecap="round" fill="none">${Array.from({length: 18}, (_, i) => `<path d="M${200 + (i % 5) * 16 - i * 1.5} ${130 + i * 6} q4 -3 9 0" stroke="${['#f1dca7', '#e9c46a', '#d9a441'][i % 3]}"/>`).join('')}</g>
  <g class="rain" stroke="#cfe0ef" stroke-width="2.2" stroke-linecap="round" opacity=".7">${rain}</g>
  ${K(150, 150, .8, {vg: true})}
  <g filter="url(#pcA)" stroke="${PEN}" stroke-width="2.2" stroke-linejoin="round">
    <path d="M204 96 L204 196 q0 10 -9 10 q-7 0 -7 -7" fill="none" stroke-width="3"/>
    <path d="M114 100 Q122 52 182 46 Q244 52 262 100 Q247 92 234 100 Q220 92 204 100 Q188 92 174 100 Q160 92 144 100 Q130 92 114 100 Z" fill="#f6c628"/>
  </g>
  <g stroke-width="2.6" stroke-linecap="round" fill="none">${Array.from({length: 14}, (_, i) => `<path d="M${130 + (i % 7) * 18} ${64 + Math.floor(i / 7) * 16 + (i % 2) * 4} q4 -3 9 0" stroke="${['#e9a23b', '#f1dca7'][i % 2]}"/>`).join('')}</g>`);
}});

/* ---------- 畢卡索風（立體派） ---------- */
function cubistKitten(x, y, k, pal) {
  const p = pal || ['#d9a441', '#2f5d9e', '#efe4cf', '#d77a7a'];
  return `<g transform="translate(${x} ${y}) scale(${k})">
    <polygon class="ck-tail" points="26,40 62,14 70,24 34,56" fill="${p[1]}" stroke="#1c1c1c" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="-34,20 32,18 40,74 -40,78" fill="${p[0]}" stroke="#1c1c1c" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="0,18 32,18 40,74 6,76" fill="${p[3]}" stroke="#1c1c1c" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="-34,70 -14,70 -16,84 -38,84" fill="${p[2]}" stroke="#1c1c1c" stroke-width="2.6"/><polygon points="12,70 34,70 36,84 12,84" fill="${p[2]}" stroke="#1c1c1c" stroke-width="2.6"/>
    <g class="ck-head" transform="translate(-50 -78)">${ART.cubistCat(4, 100)}</g>
  </g>`;
}
S.push({name: '畢卡索風・幾何海邊', style: '畢卡索風', draw: () => svg('立體派風格海邊的小貓', '',
  `<polygon points="0,0 160,0 120,110 0,96" fill="#8ab0cf"/><polygon points="160,0 400,0 400,70 230,104 120,110" fill="#efe4cf"/>
  <g class="pc-sun"><circle cx="320" cy="44" r="28" fill="#f4c430" stroke="#1c1c1c" stroke-width="3"/><path d="M320 16 V72 M292 44 H348" stroke="#1c1c1c" stroke-width="2.4"/><path d="M320 16 A28 28 0 0 1 348 44 H320 Z" fill="#e0453a"/></g>
  <polygon points="0,96 120,110 230,104 400,70 400,150 0,160" fill="#2f5d9e"/>
  <polygon class="pc-wave" points="40,124 110,112 150,140 70,150" fill="#6f9bd1" stroke="#1c1c1c" stroke-width="2.4"/>
  <polygon class="pc-wave w2" points="230,112 330,100 360,128 260,138" fill="#a9c8e8" stroke="#1c1c1c" stroke-width="2.4"/>
  <polygon points="0,160 400,150 400,240 0,240" fill="#e6c48a"/><polygon points="0,200 160,182 260,240 0,240" fill="#d9a441"/>
  <g stroke="#1c1c1c" stroke-width="3" fill="none"><polyline points="0,96 120,110 230,104 400,70"/><polyline points="0,160 400,150"/><polyline points="160,0 120,110"/></g>
  ${cubistKitten(180, 132, .84)}
  <g transform="translate(270 172)"><polygon points="-18,-6 18,-6 12,22 -12,22" fill="#fff" stroke="#1c1c1c" stroke-width="2.6"/><polygon points="-18,-6 18,-6 0,0" fill="#7a4a2a"/><g class="steam" stroke="#1c1c1c" stroke-width="2" fill="none"><polyline class="s1" points="-6,-10 -1,-18 -6,-26"/><polyline class="s2" points="6,-10 11,-18 6,-26"/></g></g>`)});
S.push({name: '畢卡索風・雨中的城市', style: '畢卡索風', draw: () => {
  let rain = ''; for (let c = 0; c < 22; c++) { const x = c * 19; for (let k = -1; k < 5; k++) rain += `<path d="M${x} ${k * 60 + (c * 17) % 60} l-6 14"/>`; }
  return svg('立體派風格雨中城市的小貓', '',
  `<rect width="400" height="240" fill="#9aa7ad"/>
  <polygon points="0,30 60,10 70,180 0,180" fill="#5b7fa8" stroke="#1c1c1c" stroke-width="3"/><polygon points="60,10 120,40 110,180 70,180" fill="#c7cfc9" stroke="#1c1c1c" stroke-width="3"/>
  <polygon points="290,40 350,20 360,180 300,180" fill="#d9a441" stroke="#1c1c1c" stroke-width="3"/><polygon points="350,20 400,50 400,180 360,180" fill="#2f4f8c" stroke="#1c1c1c" stroke-width="3"/>
  <g fill="#1c1c1c">${[[18, 60], [36, 56], [18, 92], [36, 88], [80, 70], [94, 76], [306, 70], [326, 64], [306, 104], [326, 100], [370, 80], [382, 86]].map(([x, y]) => `<polygon points="${x},${y} ${x + 9},${y - 2} ${x + 10},${y + 10} ${x + 1},${y + 12}"/>`).join('')}</g>
  <polygon points="0,180 400,180 400,240 0,240" fill="#6d6aa8"/><polygon points="120,180 280,180 330,240 70,240" fill="#93b0cf"/>
  <g class="rain" stroke="#1c1c1c" stroke-width="2.2" stroke-linecap="round" opacity=".55">${rain}</g>
  ${cubistKitten(190, 144, .8, ['#c7cfc9', '#2f5d9e', '#efe4cf', '#93b0cf'])}
  <g transform="translate(206 60)"><polygon points="-78,42 0,-14 78,42" fill="#e0453a" stroke="#1c1c1c" stroke-width="3"/><polygon points="0,-14 -26,42 26,42" fill="#f4c430" stroke="#1c1c1c" stroke-width="2.4"/><path d="M40 42 V150" stroke="#1c1c1c" stroke-width="3.4"/></g>`);
}});
S.push({name: '畢卡索風・月亮的夜', style: '畢卡索風', draw: () => svg('立體派風格月夜下的小貓', '',
  `<polygon points="0,0 220,0 180,150 0,140" fill="#1f2a44"/><polygon points="220,0 400,0 400,130 180,150" fill="#2f4f8c"/>
  <polygon points="300,24 340,40 330,86 290,70" fill="#f4c430" stroke="#1c1c1c" stroke-width="3"/><polygon points="300,24 316,56 290,70" fill="#2f4f8c" stroke="#1c1c1c" stroke-width="2.4"/>
  <g fill="#f2d38a">${[[40, 30], [96, 60], [150, 24], [240, 50], [370, 104], [60, 100], [200, 110]].map(([x, y], i) => `<polygon class="tw" points="${x},${y - 6} ${x + 4},${y} ${x},${y + 6} ${x - 4},${y}" style="animation-delay:-${i * 0.6}s"/>`).join('')}</g>
  <polygon points="0,140 180,150 400,130 400,240 0,240" fill="#6d6aa8"/><polygon points="0,190 220,170 400,200 400,240 0,240" fill="#8a9a5b"/>
  <g stroke="#1c1c1c" stroke-width="3" fill="none"><polyline points="0,140 180,150 400,130"/><polyline points="220,0 180,150"/><polyline points="0,190 220,170 400,200"/></g>
  ${cubistKitten(170, 140, .84, ['#d77a7a', '#2f5d9e', '#efe4cf', '#d9a441'])}`)});


/* ---------- 現代日系插畫風（只取整體感覺的原創畫面） ---------- */
/* 線條小貓：極簡黑線、留白 */
function lineCat(x, y, k, c, fill) {
  c = c || '#1c1c1c';
  return `<g transform="translate(${x} ${y}) scale(${k})" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="${fill || '#fff'}">
    <path class="lc-tail" d="M30 70 q34 -6 30 -40" fill="none"/>
    <path d="M-30 40 q-6 40 4 44 h52 q10 -4 4 -44"/>
    <path d="M-40 6 q-4 -30 2 -44 l20 16 q18 -6 36 0 l20 -16 q6 14 2 44 q-4 30 -40 32 q-36 -2 -40 -32 z"/>
    <g class="k-eyes" fill="${c}" stroke="none"><circle cx="-14" cy="8" r="2.8"/><circle cx="14" cy="8" r="2.8"/></g>
    <path d="M-4 18 q4 4 8 0" fill="none"/>
  </g>`;
}
S.push({name: '光影風・逆光的黃昏', style: '光影動漫風', w: ['clear', 'cloudy'], t: ['dusk', 'day'], draw: () => svg('逆光黃昏裡的小貓', `<linearGradient id="ly" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3f7a"/><stop offset=".55" stop-color="#e98a6b"/><stop offset="1" stop-color="#ffd69a"/></linearGradient><radialGradient id="lsun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff8e0"/><stop offset=".35" stop-color="#ffd98a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb070" stop-opacity="0"/></radialGradient><linearGradient id="lray" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff2c8" stop-opacity="0"/><stop offset=".5" stop-color="#fff2c8" stop-opacity=".45"/><stop offset="1" stop-color="#fff2c8" stop-opacity="0"/></linearGradient>`,
  `<rect width="400" height="240" fill="url(#ly)"/>
  <circle class="glow" cx="250" cy="150" r="120" fill="url(#lsun)"/>
  <g class="rays" opacity=".8">${[-40, -20, 0, 20, 40].map((a, i) => `<rect x="130" y="146" width="240" height="${6 + i % 2 * 4}" fill="url(#lray)" transform="rotate(${a} 250 150)"/>`).join('')}</g>
  <path d="M0 196 Q120 186 220 194 T400 190 V240 H0Z" fill="#3b2c4a"/>
  <g fill="#3b2c4a"><rect x="300" y="90" width="5" height="106"/><path d="M286 92 H320 M290 104 H316" stroke="#3b2c4a" stroke-width="3"/></g>
  <path d="M286 92 Q200 70 0 84" fill="none" stroke="#3b2c4a" stroke-width="1.5"/>
  ${K(200, 146, .8, {scarf: '#3b5ca8'})}
  <path d="M160 116 q-6 30 4 76 M240 116 q6 30 -4 76" fill="none" stroke="#fff6d8" stroke-width="3" opacity=".7" stroke-linecap="round"/>
  ${fallers(18, 71, i => `<circle r="${1 + (i % 3) * .8}" fill="#fff6d8" opacity=".9"/>`, 9, 'snow')}`)});

S.push({name: '極簡線條風・一杯咖啡', style: '極簡線條風', w: ['clear', 'cloudy', 'rain', 'fog', 'thunder', 'snow'], t: ['day', 'night', 'dawn', 'dusk'], draw: () => svg('極簡線條的小貓與咖啡', '',
  `<rect width="400" height="240" fill="#fbfaf7"/>
  <path d="M40 196 H360" stroke="#1c1c1c" stroke-width="2.4" stroke-linecap="round"/>
  ${lineCat(170, 126, .9)}
  <g stroke="#1c1c1c" stroke-width="2.4" fill="#fff" stroke-linecap="round" stroke-linejoin="round"><path d="M236 166 h34 l-4 30 h-26 z"/><path d="M270 172 q12 2 8 14 q-3 6 -10 4" fill="none"/>
  <g class="steam" fill="none"><path class="s1" d="M246 156 q-6 -8 0 -16 q6 -8 0 -16"/><path class="s2" d="M258 156 q-6 -8 0 -16 q6 -8 0 -16"/></g></g>
  <circle cx="330" cy="60" r="18" fill="#e0453a"/>`)});

S.push({name: '復古平面風・電車的窗邊', style: '復古平面風', w: ['clear', 'cloudy', 'rain'], t: ['day', 'dusk'], draw: () => svg('復古平面風電車窗邊的小貓', `<clipPath id="tw1"><rect x="40" y="30" width="150" height="104" rx="14"/></clipPath><clipPath id="tw2"><rect x="210" y="30" width="150" height="104" rx="14"/></clipPath>`,
  `<rect width="400" height="240" fill="#e8d3a8"/>
  ${[['tw1', 40], ['tw2', 210]].map(([id, x0]) => `<g clip-path="url(#${id})"><rect x="${x0}" y="30" width="150" height="104" fill="#7fc4c0"/><g class="slide"><circle cx="${x0 + 40}" cy="60" r="16" fill="#f4c430"/><path d="M${x0 - 160} 134 L${x0 - 100} 92 L${x0 - 50} 120 L${x0} 84 L${x0 + 60} 118 L${x0 + 110} 90 L${x0 + 170} 124 L${x0 + 230} 96 L${x0 + 300} 134 Z" fill="#3e8a6e"/><path d="M${x0 - 160} 134 L${x0 + 320} 134 L${x0 + 320} 116 Q${x0 + 80} 108 ${x0 - 160} 120 Z" fill="#e8786a"/></g></g>`).join('')}
  <g fill="none" stroke="#1c1c1c" stroke-width="4"><rect x="40" y="30" width="150" height="104" rx="14"/><rect x="210" y="30" width="150" height="104" rx="14"/></g>
  <rect x="0" y="140" width="400" height="16" fill="#b8423a"/><g fill="#e8d3a8">${Array.from({length: 20}, (_, i) => `<rect x="${i * 20 + 4}" y="145" width="10" height="6"/>`).join('')}</g>
  <rect x="0" y="156" width="400" height="84" fill="#2f5d7c"/><g stroke="#e8d3a8" stroke-width="2" opacity=".5">${Array.from({length: 14}, (_, i) => `<path d="M${i * 30} 160 l20 20 M${i * 30 + 20} 160 l-20 20"/>`).join('')}</g>
  <g fill="#1c1c1c">${[60, 130, 270, 340].map(x => `<g class="strap" style="transform-origin:${x}px 0px"><path d="M${x} 0 V14" stroke="#1c1c1c" stroke-width="3"/><circle cx="${x}" cy="22" r="8" fill="none" stroke="#1c1c1c" stroke-width="3"/></g>`).join('')}</g>
  ${K(200, 148, .78, {scarf: '#b8423a', book: '#f4c430'})}`)});

S.push({name: '昭和懷舊風・暖桌與橘子', style: '昭和懷舊風', w: ['clear', 'cloudy', 'rain', 'fog', 'thunder', 'snow'], t: ['night', 'dusk'], draw: () => svg('昭和懷舊暖桌旁的小貓', '',
  `<rect width="400" height="240" fill="#e6d6b8"/>
  <g stroke="#8a6a48" stroke-width="2" opacity=".5">${Array.from({length: 9}, (_, i) => `<path d="M${i * 46 + 10} 0 V150"/>`).join('')}</g>
  <rect x="24" y="24" width="96" height="78" fill="#2e3b4e"/><g fill="#f2d38a"><circle cx="50" cy="44" r="1.4"/><circle cx="92" cy="58" r="1.2"/><circle cx="70" cy="36" r="1"/></g><circle cx="96" cy="40" r="9" fill="#f6e7b0"/>
  <g fill="none" stroke="#5b4636" stroke-width="5"><rect x="24" y="24" width="96" height="78"/><path d="M72 24 V102 M24 63 H120"/></g>
  <g transform="translate(300 64)"><rect x="-40" y="-30" width="80" height="62" rx="10" fill="#9b6b43" stroke="#3a2a1c" stroke-width="3"/><rect x="-32" y="-22" width="52" height="44" rx="8" fill="#a7c4b0" stroke="#3a2a1c" stroke-width="2"/><rect class="tvflick" x="-32" y="-22" width="52" height="44" rx="8" fill="#f2fff4" opacity=".25"/><circle cx="30" cy="-10" r="4" fill="#3a2a1c"/><circle cx="30" cy="6" r="4" fill="#3a2a1c"/><path d="M-10 -30 l-14 -22 M10 -30 l14 -22" stroke="#3a2a1c" stroke-width="2"/><path d="M-30 32 l-6 12 M30 32 l6 12" stroke="#3a2a1c" stroke-width="3"/></g>
  <rect y="150" width="400" height="90" fill="#c9b27a"/><g stroke="#a8915a" stroke-width="2">${Array.from({length: 6}, (_, i) => `<path d="M${i * 80} 150 V240"/>`).join('')}</g>
  ${K(150, 132, .74, {scarf: '#5f8a6a'})}
  <path d="M60 176 Q200 160 340 176 L360 236 H40 Z" fill="#d1544b" stroke="#5b2a24" stroke-width="2.4"/><g fill="#f2d0a0" opacity=".7">${Array.from({length: 10}, (_, i) => `<circle cx="${80 + i * 26}" cy="${200 + (i % 2) * 14}" r="5"/>`).join('')}</g>
  <rect x="70" y="166" width="260" height="12" rx="3" fill="#8a5a36" stroke="#3a2a1c" stroke-width="2"/>
  <g stroke="#3a2a1c" stroke-width="1.6">${[[236, 156], [252, 158], [244, 148]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#f2922c"/><path d="M${x} ${y - 8} l2 -3" />`).join('')}</g>
  ${ART.cup(284, 160, .5)}`)});

S.push({name: '極簡風景風・遠山與小路', style: '極簡風景風', w: ['clear', 'cloudy', 'fog'], t: ['day', 'dawn'], draw: () => svg('極簡風景裡的小貓', '',
  `<rect width="400" height="240" fill="#f1ede4"/>
  <circle cx="300" cy="64" r="22" fill="#f2b36a"/>
  <g class="cloud"><rect x="60" y="50" width="70" height="10" rx="5" fill="#fff"/></g>
  <path d="M0 140 L90 96 L150 128 L230 84 L320 130 L400 108 V240 H0Z" fill="#9fb4b0"/>
  <path d="M0 168 Q140 150 260 166 T400 160 V240 H0Z" fill="#c7d2a8"/>
  <path d="M190 240 Q210 200 250 182 Q270 172 300 166" fill="none" stroke="#efe6d2" stroke-width="12" stroke-linecap="round"/>
  <g fill="#5f7a5a">${[[60, 170], [80, 176], [330, 166]].map(([x, y]) => `<path d="M${x} ${y} l-7 16 h14 z"/><rect x="${x - 1}" y="${y + 16}" width="2" height="5"/>`).join('')}</g>
  ${K(250, 160, .34, {scarf: '#e0453a'})}
  <g class="birds" stroke="#5b5552" stroke-width="1.2" fill="none"><path d="M120 80 q4 -4 8 0 q4 -4 8 0"/></g>`)});

S.push({name: '鮮豔時尚風・粉紅與青藍', style: '鮮豔時尚風', w: ['clear', 'cloudy'], t: ['day', 'night'], draw: () => svg('鮮豔時尚風的小貓', '',
  `<rect width="400" height="240" fill="#ff5fa2"/>
  <path d="M0 0 H180 L120 240 H0Z" fill="#22c3d6"/><path d="M300 0 H400 V240 H250Z" fill="#ffd23f"/>
  <g class="pop" fill="none" stroke="#fff" stroke-width="4">${[[60, 60, 20], [340, 180, 26], [330, 50, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
  <g fill="#1c1c1c">${Array.from({length: 24}, (_, i) => `<circle cx="${270 + (i % 6) * 18}" cy="${90 + Math.floor(i / 6) * 18}" r="3"/>`).join('')}</g>
  <g stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M30 200 l40 -10 M40 214 l40 -10"/></g>
  ${K(200, 128, .9, {scarf: '#1c1c1c'})}
  <g transform="translate(200 104)"><rect x="-50" y="-6" width="40" height="16" rx="8" fill="#1c1c1c"/><rect x="10" y="-6" width="40" height="16" rx="8" fill="#1c1c1c"/><path d="M-10 0 H10" stroke="#1c1c1c" stroke-width="4"/><path d="M-44 -2 l10 0" stroke="#22c3d6" stroke-width="3"/><path d="M16 -2 l10 0" stroke="#22c3d6" stroke-width="3"/></g>`)});

S.push({name: '清透電影風・夏天的大雲', style: '清透電影風', w: ['clear'], t: ['day'], draw: () => svg('夏天大雲下的小貓', `<linearGradient id="cs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f8fe0"/><stop offset=".7" stop-color="#a9dcf7"/><stop offset="1" stop-color="#e8f7ff"/></linearGradient><radialGradient id="flare" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`,
  `<rect width="400" height="240" fill="url(#cs)"/>
  <g class="cloud c2" fill="#fff">${[[120, 130, 60], [170, 100, 50], [220, 90, 56], [270, 110, 48], [310, 130, 44], [200, 128, 70]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
  <g fill="#d6ebf7">${[[150, 150, 50], [230, 152, 60], [300, 150, 40]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
  <circle class="glow" cx="60" cy="40" r="60" fill="url(#flare)"/><g fill="#fff" opacity=".35"><circle cx="120" cy="80" r="10"/><circle cx="160" cy="104" r="5"/><circle cx="210" cy="134" r="14"/></g>
  <path d="M0 176 Q200 168 400 180 V240 H0Z" fill="#3aa37a"/><path d="M0 200 Q200 192 400 204 V240 H0Z" fill="#2c8a63"/>
  <g stroke="#7fd3a6" stroke-width="1.4">${Array.from({length: 40}, (_, i) => `<path class="gsway" d="M${i * 10 + 4} 240 l${i % 2 ? 3 : -3} -${10 + i % 4 * 3}"/>`).join('')}</g>
  <path d="M330 180 V120" stroke="#5b5552" stroke-width="3"/><path d="M318 122 H342" stroke="#5b5552" stroke-width="3"/>
  ${K(170, 150, .66, {scarf: '#ffffff'})}
  ${ART.cup(240, 200, .5)}`)});

S.push({name: '未來科技風・霓虹城市', style: '未來科技風', w: ['clear', 'cloudy', 'rain'], t: ['night'], draw: () => svg('霓虹未來城市裡的小貓', `<linearGradient id="nc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0f2a"/><stop offset="1" stop-color="#2a1050"/></linearGradient>`,
  `<rect width="400" height="240" fill="url(#nc)"/>
  <g fill="#141a3e" stroke="#2ee6ff" stroke-width="1.2">${[[10, 60, 40], [56, 30, 34], [96, 80, 30], [290, 40, 36], [330, 70, 30], [364, 24, 34]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${180 - y}"/>`).join('')}</g>
  <g fill="#2ee6ff" opacity=".8">${Array.from({length: 30}, (_, i) => `<rect class="tw" x="${[16, 62, 102, 296, 336, 370][i % 6] + (i % 3) * 8}" y="${[70, 40, 90, 50, 80, 34][i % 6] + Math.floor(i / 6) * 18}" width="4" height="6" style="animation-delay:-${(i * .37).toFixed(2)}s"/>`).join('')}</g>
  <g class="holo"><circle cx="200" cy="64" r="34" fill="none" stroke="#ff4fd8" stroke-width="2" stroke-dasharray="6 4"/><circle cx="200" cy="64" r="22" fill="none" stroke="#2ee6ff" stroke-width="1.5"/><path d="M178 64 H222 M200 42 V86" stroke="#2ee6ff" stroke-width="1"/></g>
  <path d="M0 180 H400 V240 H0Z" fill="#120a2a"/>
  <g stroke="#ff4fd8" stroke-width="1" opacity=".6">${Array.from({length: 11}, (_, i) => `<path d="M200 180 L${i * 40} 240"/>`).join('')}<path d="M0 196 H400 M0 214 H400"/></g>
  <path d="M120 180 H280" stroke="#2ee6ff" stroke-width="3"/>
  ${K(200, 140, .74, {scarf: '#2ee6ff'})}
  <ellipse cx="200" cy="208" rx="56" ry="6" fill="#2ee6ff" opacity=".35"/>`)});

S.push({name: '繽紛可愛風・森林的朋友', style: '繽紛可愛風', w: ['clear', 'cloudy'], t: ['day'], draw: () => {
  const bunny = (x, y) => `<g transform="translate(${x} ${y})" stroke="#5b5552" stroke-width="2"><ellipse cx="-7" cy="-34" rx="6" ry="16" fill="#fff"/><ellipse cx="7" cy="-34" rx="6" ry="16" fill="#fff"/><ellipse cx="0" cy="0" rx="20" ry="18" fill="#fff"/><circle cx="-6" cy="-2" r="2" fill="#5b5552"/><circle cx="6" cy="-2" r="2" fill="#5b5552"/><circle cx="-12" cy="4" r="3" fill="#ffb3c7" stroke="none"/><circle cx="12" cy="4" r="3" fill="#ffb3c7" stroke="none"/></g>`;
  const bear = (x, y) => `<g transform="translate(${x} ${y})" stroke="#5b5552" stroke-width="2"><circle cx="-16" cy="-16" r="8" fill="#c98a5a"/><circle cx="16" cy="-16" r="8" fill="#c98a5a"/><circle cx="0" cy="0" r="22" fill="#c98a5a"/><ellipse cx="0" cy="8" rx="9" ry="7" fill="#f3d7b8"/><circle cx="-8" cy="-4" r="2" fill="#5b5552"/><circle cx="8" cy="-4" r="2" fill="#5b5552"/><circle cx="0" cy="5" r="2.5" fill="#5b5552"/></g>`;
  return svg('和森林朋友在一起的小貓', '',
  `<rect width="400" height="240" fill="#fff4f8"/>
  <g>${Array.from({length: 26}, (_, i) => `<circle cx="${Math.round(sr(300 + i) * 400)}" cy="${Math.round(sr(340 + i) * 150)}" r="${3 + (i % 3) * 2}" fill="${['#ffb3c7', '#a7d8f0', '#ffe08a', '#b8e6b0', '#d6c2ff'][i % 5]}" opacity=".8" class="tw" style="animation-delay:-${(i * .3).toFixed(1)}s"/>`).join('')}</g>
  <path d="M0 170 Q200 150 400 170 V240 H0Z" fill="#b8e6b0"/>
  <g>${Array.from({length: 12}, (_, i) => { const x = 20 + i * 34, y = 196 + (i % 3) * 12; return `<g class="bfly" transform="translate(${x} ${y})"><circle r="5" fill="${['#ff7aa2', '#ffd23f', '#7ab8ff', '#c08aff'][i % 4]}"/><circle r="2" fill="#fff"/></g>`; }).join('')}</g>
  ${bunny(90, 176)}${bear(316, 178)}
  ${K(200, 140, .8, {scarf: '#ff7aa2'})}
  <g transform="translate(250 60)" class="fly"><path d="M0 0 q-10 -12 -20 0 q10 6 20 0 q10 -12 20 0 q-10 6 -20 0" fill="#7ab8ff" stroke="#5b5552" stroke-width="1.6"/></g>
  <g stroke="#5b5552" stroke-width="1.6"><circle cx="146" cy="196" r="9" fill="#ffd23f"/><circle cx="146" cy="196" r="3.5" fill="#ff7aa2"/><circle cx="262" cy="200" r="8" fill="#ff7aa2"/><circle cx="262" cy="200" r="3" fill="#fff"/></g>`);
}});

/* 每張封面適合的天氣、時段與月份 */
const TAGS = [
  [['clear', 'cloudy'], ['day']], [['rain', 'thunder'], ['day', 'night']], [['clear', 'cloudy'], ['night']], [['clear', 'cloudy'], ['day'], [2, 3, 4]],
  [['clear', 'cloudy', 'rain', 'fog', 'thunder'], ['night']], [['snow'], ['day', 'night']], [['clear', 'cloudy'], ['dawn']], [['cloudy', 'rain', 'fog'], ['day']],
  [['clear', 'cloudy'], ['dusk']], [['clear'], ['day']], [['clear', 'cloudy'], ['day'], [9, 10, 11]], [['cloudy'], ['day']],
  [['thunder', 'rain'], ['night', 'day']], [['fog', 'cloudy'], ['dawn', 'day']], [['clear'], ['day']], [['rain'], ['day', 'night']],
  [['clear', 'cloudy'], ['night']], [['clear', 'cloudy'], ['day']], [['rain'], ['day', 'night']], [['clear'], ['day']],
  [['rain', 'thunder'], ['day']], [['clear', 'cloudy', 'fog'], ['night']]
];
S.forEach((sc, i) => { if (sc.w) return; const t = TAGS[i] || [['clear', 'cloudy'], ['day']]; sc.w = t[0]; sc.t = t[1]; sc.m = t[2] || null; });
function wxCat(code) { if (code == null) return null; if (code >= 95) return 'thunder'; if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'; if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain'; if (code === 45 || code === 48) return 'fog'; if (code >= 2) return 'cloudy'; return 'clear'; }
/* 依天氣、時段和月份挑一張；同樣的條件在同一天會挑到同一張 */
function pickScene(ctx) {
  const now = new Date(); const h = now.getHours(); const month = now.getMonth() + 1;
  const cat = ctx && ctx.cat; const night = ctx && ctx.isDay != null ? !ctx.isDay : (h < 5 || h >= 18);
  const phase = night ? 'night' : h < 8 ? 'dawn' : h >= 16 ? 'dusk' : 'day';
  const okTime = sc => phase === 'night' ? sc.t.includes('night') : (sc.t.includes(phase) || sc.t.includes('day'));
  const okSeason = sc => !sc.m || sc.m.includes(month);
  let pool = S.map((sc, i) => i).filter(i => okTime(S[i]) && okSeason(S[i]));
  if (cat) { const w = pool.filter(i => S[i].w.includes(cat)); if (w.length) pool = w; else if (cat === 'snow') pool = [5]; }
  else pool = pool.filter(i => S[i].w.includes('clear'));
  if (!pool.length) return dayIndex();
  const exact = pool.filter(i => S[i].t.includes(phase)); const weighted = pool.concat(exact);
  if (ctx && ctx.roll != null) return weighted[Math.floor(ctx.roll * weighted.length) % weighted.length];
  const n = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  return weighted[n % weighted.length];
}
ART.wxCat = wxCat;
ART.pickScene = pickScene;
function dayIndex(d) { const t = d || new Date(); const n = Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5); return ((n % S.length) + S.length) % S.length; }
ART.SCENES = S;
ART.scene = i => S[((i % S.length) + S.length) % S.length].draw();
ART.dayScene = dayIndex;
})();
