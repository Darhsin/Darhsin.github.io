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

function dayIndex(d) { const t = d || new Date(); const n = Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5); return ((n % S.length) + S.length) % S.length; }
ART.SCENES = S;
ART.scene = i => S[((i % S.length) + S.length) % S.length].draw();
ART.dayScene = dayIndex;
})();
