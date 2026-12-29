/* Brain + body moves. list: what to do and what to say, easy and harder; draw(): the figure that shows the move.
   The figure works like a mirror: your right hand is on the right of the screen. Right = red, left = blue, as in the book. */
const MOVES = (() => {
const NAVY = '#1F2A4A', SKIN = '#F6CDA9', GOLD = '#D99A1E', SIDE = {r: [1, '#E2614B'], l: [-1, '#3F7FC1']}, PI = Math.PI;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), f1 = n => (+n).toFixed(1);
/* x is given for the right side of the screen and flipped for the left one */
const X = (s, [x, y]) => [150 + SIDE[s][0] * (x - 150), y], other = s => s === 'r' ? 'l' : 'r';
const line = (pts, w, col) => { const d = 'M' + pts.map(p => p.map(f1)).join('L'); return `<path d="${d}" stroke="${NAVY}" stroke-width="${w + 7}"/><path d="${d}" stroke="${col}" stroke-width="${w}"/>`; };
const ball = ([x, y], r, col) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${col}" stroke="${NAVY}" stroke-width="3.5"/>`;
const joint = (a, b, len, sign) => { const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, d = Math.min(n, len * 2 - .1), h = Math.sqrt(len * len - d * d / 4) * sign; return [a[0] + dx / n * d / 2 + dy / n * h, a[1] + dy / n * d / 2 - dx / n * h]; };

/* hands: plain, or a shape with fingers */
const FAN = [-28, -10, 8, 26].map(a => a * PI / 180);
function hand(s, p, shape, k = 0) {
  const o = SIDE[s][0], fing = (a, l, col = SKIN) => line([p, [p[0] + Math.sin(a) * l * o, p[1] - Math.cos(a) * l]], 5, col);
  if (shape === 'palm') return FAN.map(a => fing(a, 25)).join('') + fing(-1.25, 20) + ball(p, 12, SKIN);
  if (shape === 'thumb') return fing(-.1, 25) + ball(p, 12, SKIN);
  if (shape === 'v') return fing(-.3, 27) + fing(.3, 27) + ball(p, 12, SKIN);
  if (shape === 'count') { /* the thumb touches finger k, 0 = index, next to the thumb */
    const tip = a => [p[0] + Math.sin(a) * 34 * o, p[1] - Math.cos(a) * 34], a = FAN[k] * 1.25;
    return FAN.map((b, i) => line([p, tip(b * 1.25)], 6, i === k ? '#F7CB5C' : SKIN)).join('') + ball(p, 14, SKIN) + line([[p[0] - 12 * o, p[1]], [p[0] - 20 * o, p[1] - 14], tip(a)], 5, SKIN);
  }
  return ball(p, 11, SKIN);
}
function arm(s, p) {
  const a = X(s, [175, 130]), h = p.hand[s], e = p.elbow?.[s] || joint(a, h, 48, SIDE[s][0] * (p.flip?.[s] ? -1 : 1));
  return line([a, e, h], 15, SIDE[s][1]) + hand(s, h, p.shape?.[s], p.finger?.[s]);
}
function leg(s, p) {
  const o = p.off || [0, 0], up = p.up?.[s] || 0, hip = X(s, [164, 206]); hip[0] += o[0]; hip[1] += o[1];
  const own = p.foot?.[s], foot = own || X(s, mix([168, 292], [169, 238], up)), low = own || o[0] || o[1];
  const knee = p.knee?.[s] || (low && !up ? joint(hip, foot, 43.2, SIDE[s][0]) : X(s, mix([166, 249], [170, 192], up)));
  return line([hip, knee, foot], 19, '#7E93B8') + `<ellipse cx="${f1(foot[0] + SIDE[s][0] * 4)}" cy="${f1(foot[1] + 3)}" rx="${p.tip ? 12 : 16}" ry="${p.tip ? 12 : 10}" fill="${SIDE[s][1]}" stroke="${NAVY}" stroke-width="3.5"/>`;
}

/* lines a hand or a foot draws in the air: u goes 0..1 */
const poly = pts => u => { const n = pts.length, k = ((u % 1) + 1) % 1 * n, i = Math.floor(k); return mix(pts[i], pts[(i + 1) % n], k - i); };
const PATHS = {
  circle: u => [Math.cos(u * 2 * PI - PI / 2), Math.sin(u * 2 * PI - PI / 2)],
  square: poly([[-.85, -.85], [.85, -.85], [.85, .85], [-.85, .85]]), triangle: poly([[0, -1], [.95, .8], [-.95, .8]]),
  tall8: u => [.55 * Math.sin(u * 4 * PI), -Math.cos(u * 2 * PI)], wide8: u => [Math.sin(u * 2 * PI), .55 * Math.sin(u * 4 * PI)], updown: u => [0, -Math.cos(u * 2 * PI)],
};
/* returns the point and the dashed trace; x is mirrored for the left side, so "out" is out for both */
function trace(s, kind, c, r, u) {
  const at = v => { const [x, y] = PATHS[kind](v); return X(s, [c[0] + x * r, c[1] + y * r]); };
  return [at(u), `<path d="M${Array.from({length: 61}, (_, i) => at(i / 60).map(f1)).join('L')}" stroke="${GOLD}" stroke-width="4" stroke-dasharray="7 9"/>`];
}
const REST = () => ({l: X('l', [198, 206]), r: [198, 206]}), OUT = () => ({l: X('l', [240, 184]), r: [240, 184]});
const AIR = [229, 112], pulse = x => Math.max(0, Math.sin(PI * (x % 1)));
/* steps on the spot: k is how high, T is seconds per step */
function march(t, T, h = .62) { const s = Math.floor(t / T) % 2 ? 'l' : 'r', k = Math.min(1, 1.5 * pulse(t / T)), p = {up: {[s]: h * k}, hand: REST()}; p.hand[other(s)] = mix(p.hand[other(s)], X(other(s), [190, 168]), k); return p; }
/* two hands draw two lines */
function two(t, a, b, back) { const [r, x] = trace('r', a, AIR, 31, t / 3), [l, y] = trace('l', b, AIR, 31, back ? -t / 3 : t / 3); return {hand: {r, l}, flip: {r: 1, l: 1}, front: x + y}; }
const toy = `<g stroke="${NAVY}" stroke-width="3" fill="#C98F5B"><circle cx="138" cy="9" r="6"/><circle cx="162" cy="9" r="6"/><ellipse cx="150" cy="32" rx="19" ry="11"/><circle cx="150" cy="17" r="13"/></g><circle cx="145" cy="15" r="2" fill="${NAVY}"/><circle cx="155" cy="15" r="2" fill="${NAVY}"/><circle cx="150" cy="20" r="2.5" fill="${NAVY}"/>`;
const theBall = (x, y) => ball([x, y], 16, '#F08A4B') + `<path d="M${f1(x - 15)} ${f1(y)}h30M${f1(x)} ${f1(y - 15)}v30" stroke="${NAVY}" stroke-width="2"/>`;

/* poses: seconds, harder?, exercise running? */
const POSE = {
  foot: () => ({up: {l: .62}, hand: OUT()}),
  tiptoe: t => { const k = Math.min(1, 1.6 * pulse(t / 4)); return {off: [0, -11 * k], foot: {l: X('l', [168, 292 - 7 * k]), r: [168, 292 - 7 * k]}, tip: k > .5, hand: OUT()}; },
  footdraw: (t, hard) => { const [f, x] = trace('l', hard ? 'wide8' : 'circle', [205, 258], 20, t / 3); return {foot: {l: f}, hand: OUT(), front: x}; },
  walk: t => { const n = Math.floor(t / 1.4), k = Math.min(1, (t / 1.4 % 1) * 1.5), s = n % 2 ? 'l' : 'r', B = [150, 278], F = [150, 302]; return {foot: {[s]: [150 + SIDE[s][0] * 30 * Math.sin(PI * k), B[1] + (F[1] - B[1]) * k - 6 * Math.sin(PI * k)], [other(s)]: mix(F, B, k)}, first: other(s), hand: OUT(), back: `<path d="M150 262V318" stroke="${GOLD}" stroke-width="5" stroke-dasharray="9 8"/>`}; },
  look: t => ({up: {l: .62}, hand: OUT(), turn: Math.sin(t * 2 * PI / 4)}),
  toy: t => ({hand: OUT(), front: toy, up: {[Math.floor(t / 2) % 2 ? 'l' : 'r']: .12 * pulse(t / 2)}}),
  circleline: t => two(t, 'circle', 'updown'),
  belly: t => { const a = t * 2 * PI / 2; return {hand: {r: [152 + 15 * Math.cos(a), 176 + 11 * Math.sin(a)], l: X('l', [180, 45 - 15 * pulse(t / .6)])}, flip: {l: 1}}; },
  squarecircle: t => two(t, 'square', 'circle'),
  fistpalm: t => { const a = Math.floor(t / 1.2) % 2; return {hand: {l: X('l', [214, 118]), r: [214, 118]}, flip: {l: 1, r: 1}, shape: {r: a ? 'palm' : '', l: a ? '' : 'palm'}}; },
  thumbv: t => { const a = Math.floor(t / 1.4) % 2; return {hand: {l: X('l', [214, 118]), r: [214, 118]}, flip: {l: 1, r: 1}, shape: {r: a ? 'v' : 'thumb', l: a ? 'thumb' : 'v'}}; },
  eights: t => two(t, 'tall8', 'wide8'),
  table: t => { const c = t % 2, tap = (a, b) => c > a && c < b ? pulse((c - a) / (b - a)) : 0; return {hand: {r: [200, 196 - 30 * Math.max(tap(0, .5), tap(.5, 1))], l: X('l', [200, 196 - 30 * tap(1.1, 1.8)])}, mid: `<path d="M74 214V300M226 214V300" stroke="${NAVY}" stroke-width="9"/><rect x="56" y="205" width="188" height="16" rx="7" fill="#E9B97F" stroke="${NAVY}" stroke-width="3.5"/>`}; },
  triangle: t => { const [r, x] = trace('r', 'triangle', [229, 78], 31, t / 3); return {off: [0, 34], knee: {l: X('l', [178, 246]), r: [178, 246]}, foot: {l: X('l', [178, 292]), r: [178, 292]}, hand: {r, l: X('l', [184, 201 - 22 * pulse(t / .7)])}, flip: {r: 1}, back: `<path d="M106 262V300M194 262V300" stroke="${NAVY}" stroke-width="8"/><rect x="92" y="246" width="116" height="15" rx="7" fill="#E9B97F" stroke="${NAVY}" stroke-width="3.5"/>`, frontOff: x}; },
  march: t => march(t, .8),
  elbow: t => { const T = 1.7, s = Math.floor(t / T) % 2 ? 'l' : 'r', o = other(s), k = Math.min(1, 1.5 * pulse(t / T)), e = q => X(q, [222, 118]), h = q => X(q, [194, 88]); return {off: [0, 14 * k], up: {[o]: k}, hand: {[s]: mix(h(s), X(s, [172, 122]), k), [o]: h(o)}, elbow: {[s]: mix(e(s), X(s, [140, 170]), k), [o]: e(o)}}; },
  squat: t => { const k = (1 - Math.cos(t * 2 * PI / 2.6)) / 2; return {off: [0, 40 * k], foot: {l: X('l', [178, 292]), r: [178, 292]}, hand: {l: mix(X('l', [198, 206]), X('l', [206, 146]), k), r: mix([198, 206], [206, 146], k)}}; },
  jack: t => { const k = (1 - Math.cos(t * 2 * PI / 1.5)) / 2, a = (75 - 145 * k) * PI / 180, h = [175 + 94 * Math.cos(a), 130 + 94 * Math.sin(a)], j = -12 * Math.sin(PI * k), f = [168 + 34 * k, 290 + j * .8]; return {off: [0, j + 8 * k], foot: {l: X('l', f), r: f}, hand: {l: X('l', h), r: h}}; },
  sides: t => side(t, 1.8, 20), shuffle: t => side(t, 1.1, 30),
  clap3: t => { const n = Math.floor(t / .8) % 3, p = march(t, .8, .5); if (n === 2) { const k = pulse(t / .8); p.hand = {r: mix([198, 170], [157, 158], k), l: X('l', mix([198, 170], [157, 158], k))}; if (k > .8) p.front = `<path d="M150 134v-13M128 142l-9-9M172 142l9-9" stroke="${GOLD}" stroke-width="5"/>`; } return p; },
  knees: t => march(t, 1, 1),
  toss: t => { const u = t / 1.5 % 1, y = 162 - 4 * 150 * u * (1 - u), d = u < .15 || u > .85 ? 0 : 6; return {hand: {l: X('l', [172, 178 + d]), r: [172, 178 + d]}, front: theBall(150, y)}; },
  pass: t => { const n = Math.floor(t / 1.1), u = t / 1.1 % 1, x = (n % 2 ? 1 : -1) * (u * 2 - 1); return {hand: {l: X('l', [212, 172]), r: [212, 172]}, front: theBall(150 - x * 62, 150 - 4 * 38 * u * (1 - u))}; },
  dribble: t => { const u = t / .9 % 1, k = Math.abs(1 - 2 * u), [l, x] = trace('l', 'circle', AIR, 31, t / 3); return {hand: {r: [222, 196 - 14 * k], l}, flip: {l: 1}, front: x + theBall(226, 290 - 72 * k * (2 - k))}; },
  waist: t => { const a = t * 2 * PI / 2.6, b = [150 + 60 * Math.cos(a), 186 + 13 * Math.sin(a)], near = s => { const q = X(s, [214, 182]), k = Math.max(0, Math.min(1, .5 + SIDE[s][0] * (b[0] - 150) / 50)); return mix(q, [b[0] + SIDE[s][0] * 8, b[1]], k); }; return {hand: {l: near('l'), r: near('r')}, [Math.sin(a) < 0 ? 'back' : 'front']: theBall(...b)}; },
  opposite: (t, hard, go) => { const p = march(t, .8, .45), up = !(Math.floor(t / 2.5) % 2) !== !!hard; if (!go) { const e = Math.min(1, (t % 2.5) / .5), a = (up ? 75 - 150 * e : -75 + 150 * e) * PI / 180, h = [175 + 94 * Math.cos(a), 130 + 94 * Math.sin(a)]; p.hand = {l: X('l', h), r: h}; } return p; },
  fingers: (t, hard) => { const k = Math.floor(t / 1.1) % 4; return {hand: {l: X('l', [222, 128]), r: [222, 128]}, flip: {l: 1, r: 1}, shape: {l: 'count', r: 'count'}, finger: {r: k, l: hard ? 3 - k : k}}; },
  cross: (t, slow) => { const T = slow ? 3.6 : 1.5, h = Math.floor(t / T) % 2 ? 'l' : 'r', f = other(h), k = Math.min(1, 1.5 * pulse(t / T)), p = {up: {[f]: k}, hand: REST()}; p.hand[h] = mix(p.hand[h], X(f, [166, 184]), k); return p; },
  bigcircle: (t, sw) => { const h = sw ? 'l' : 'r', f = other(h), [q, x] = trace(h, 'circle', [205, 118], 62, t / 2.8); return {up: {[f]: .62}, hand: {[h]: q, [f]: X(f, [254, 116])}, back: x}; },
  /* for the home page: wondering with a question mark, and speaking up with a bubble */
  wonder: t => ({hand: {r: [190, 108], l: X('l', [196, 186])}, elbow: {r: [212, 156], l: X('l', [214, 156])}, front: `<g transform="translate(236 ${f1(34 + 5 * Math.sin(t * 2))})"><circle r="38" fill="#fff" stroke="${NAVY}" stroke-width="3.5"/><path d="M-12 -10c0-18 26-17 25-1-1 10-13 10-13 19M0 21v.5" stroke="#E2614B" stroke-width="8"/></g>`}),
  speak: t => ({hand: {r: [226, 150 + 6 * Math.sin(t * 2.4)], l: X('l', [196, 186])}, flip: {r: 1}, elbow: {l: X('l', [214, 156])}, shape: {r: 'palm'}, front: `<path d="M206 -6h78q12 0 12 12v42q0 12-12 12h-52l-26 20 4-20h-4q-12 0-12-12V6q0-12 12-12Z" fill="#fff" stroke="${NAVY}" stroke-width="3.5"/><path d="M214 18h${f1(34 + 26 * Math.abs(Math.sin(t * 1.6)))}M214 37h38" stroke="#3F7FC1" stroke-width="7"/>`}),
  circles: (t, hard) => { const p = two(t, 'circle', 'circle', !hard); return p; },
};
function side(t, T, w) { const n = Math.floor(t / T), u = t / T % 1, d = n % 2 ? 1 : -1, x = d * w * (1 - 2 * u), lead = d > 0 ? 'l' : 'r', a = Math.min(1, u * 2), b = Math.max(0, u * 2 - 1), from = d * w, to = -d * w, fx = (s, k) => [150 + SIDE[s][0] * 18 + from + (to - from) * k, 292 - 10 * Math.sin(PI * k)]; return {off: [x, 0], foot: {[lead]: fx(lead, a), [other(lead)]: fx(other(lead), b)}, hand: OUT()}; }

function draw(pose, t, hard, go, word) {
  const p = {hand: REST(), ...POSE[pose](t, hard, go)}, o = (p.off || [0, 0]).map(f1), up = p.up || {}, face = (p.turn || 0) * 17;
  const first = p.first || ((up.l || 0) > (up.r || 0) ? 'r' : 'l'), g = s => `<g transform="translate(${o})">${s}</g>`;
  return `<ellipse cx="150" cy="306" rx="70" ry="7" fill="${NAVY}" opacity=".12"/>${p.back || ''}` +
  g(`<path d="M128 118h44q14 0 14 16l-4 76h-64l-4-76q0-16 14-16Z" fill="#F7CB5C" stroke="${NAVY}" stroke-width="3.5"/>`) + leg(first, p) + leg(other(first), p) + (p.mid || '') +
  g(`<circle cx="150" cy="74" r="35" fill="${SKIN}" stroke="${NAVY}" stroke-width="3.5"/><path d="M116 70c-4-44 72-46 68 0-12-3-20-9-25-17-9 11-25 17-43 17Z" fill="#7A4A2B" stroke="${NAVY}" stroke-width="3.5"/>
  <g transform="translate(${f1(face)})"><circle cx="138" cy="79" r="3.5" fill="${NAVY}"/><circle cx="162" cy="79" r="3.5" fill="${NAVY}"/><path d="M140 91q10 9 20 0" stroke="${NAVY}" stroke-width="3.5"/></g>${p.frontOff || ''}${arm('l', p)}${arm('r', p)}`) + (p.front || '') +
  (word ? `<text x="150" y="16" text-anchor="middle" font-size="30" font-weight="900" fill="${NAVY}" font-family="Nunito,sans-serif">${word}</text>` : '');
}

/* words shown above the figure while it moves: a new one every `every` seconds */
const rnd = n => Math.floor(Math.random() * n), mixUp = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const sums = hard => Array.from({length: 9}, () => { const a = 1 + rnd(hard ? 9 : 5), b = 1 + rnd(hard ? 9 : 4), s = hard && Math.random() < .5 ? `${a + b} − ${b}` : `${a} + ${b}`; return [s, s]; });
const OPP = [[['big', 'большой'], ['day', 'день'], ['hot', 'горячий'], ['fast', 'быстрый'], ['up', 'вверх'], ['wet', 'мокрый'], ['happy', 'весёлый'], ['open', 'открытый'], ['long', 'длинный'], ['new', 'новый']],
  [['loud', 'громкий'], ['brave', 'смелый'], ['empty', 'пустой'], ['early', 'рано'], ['heavy', 'тяжёлый'], ['deep', 'глубокий'], ['sharp', 'острый'], ['begin', 'начинать'], ['smooth', 'гладкий'], ['always', 'всегда']]];
const math = {every: 4, make: sums}, opposites = {every: 3.5, make: h => mixUp(OPP[h ? 1 : 0])}, updown = {every: 2.5, make: () => Array.from({length: 20}, (_, i) => i % 2 ? ['DOWN', 'ВНИЗ'] : ['UP', 'ВВЕРХ'])};
const SOCKS = ['No ball? Roll up a pair of socks.', 'Нет мяча? Сверни пару носков.'];

/* [pose, do, say (easy), say (harder), {words, note, hardDo}] */
const list = [
  ['foot', ['Stand on one foot', 'Стой на одной ноге'], ['Spell your name out loud', 'Назови своё имя по буквам'], ['Spell your name backward', 'Назови своё имя по буквам с конца']],
  ['foot', ['Stand on one foot', 'Стой на одной ноге'], ['Count down from 10 to 0', 'Считай от 10 до 0'], ['Count down from 30. How far can you get?', 'Считай от 30 назад. До какого числа успеешь?']],
  ['foot', ['Stand on one foot', 'Стой на одной ноге'], ['Name any animals', 'Называй любых животных'], ['Name animals that start with B', 'Называй животных на букву К']],
  ['tiptoe', ['Stand on your toes', 'Стой на носочках'], ['Say the months in order', 'Называй месяцы по порядку'], ['Say the months backward, from December', 'Называй месяцы с конца, с декабря']],
  ['footdraw', ['Stand on one foot and draw a circle with the other', 'Стой на одной ноге, другой рисуй круг'], ['Name the colors of the rainbow', 'Называй цвета радуги'], ['Name the rainbow backward, from violet', 'Называй цвета радуги с конца, с фиолетового'], {hardDo: ['Stand on one foot and draw a sideways 8 with the other', 'Стой на одной ноге, другой рисуй лежащую восьмёрку']}],
  ['walk', ['Walk a line, heel to toe', 'Иди по линии, пятка к носку'], ['Say the answers', 'Говори ответы'], ['Say the answers', 'Говори ответы'], {words: math}],
  ['look', ['Stand on one foot and slowly turn your head', 'Стой на одной ноге и медленно поворачивай голову'], ['Name fruits', 'Называй фрукты'], ['Name a fruit, then a vegetable, then a fruit', 'Называй по очереди: фрукт, овощ, фрукт']],
  ['toy', ['Keep a soft toy on your head', 'Держи мягкую игрушку на голове'], ['Name things you see around you', 'Называй всё, что видишь вокруг'], ['Word chain: start each word with the last letter of the one before', 'Каждое новое слово начинай с последней буквы прошлого']],
  ['circleline', ['Right hand draws a circle, left hand goes up and down', 'Правая рука рисует круг, левая ходит вверх-вниз'], ['Say the answers', 'Говори ответы'], ['Say the answers', 'Говори ответы'], {words: math}],
  ['belly', ['Rub your belly with one hand and pat your head with the other', 'Одной рукой гладь живот, другой похлопывай по голове'], ['Count: 1, 2, 3…', 'Считай: 1, 2, 3…'], ['Count by twos: 2, 4, 6…', 'Считай через два: 2, 4, 6…']],
  ['squarecircle', ['Right hand draws a square, left hand draws a circle', 'Правая рука рисует квадрат, левая — круг'], ['Say the days of the week', 'Называй дни недели'], ['Say the days of the week backward', 'Называй дни недели с конца']],
  ['fistpalm', ['One hand is a fist, the other is open. Switch!', 'Одна рука — кулак, другая раскрыта. Меняй!'], ['Count to 20', 'Считай до 20'], ['Say the alphabet', 'Говори алфавит']],
  ['thumbv', ['One hand shows a thumb, the other a V. Switch!', 'Одна рука показывает большой палец, другая — V. Меняй!'], ['Name vegetables', 'Называй овощи'], ['Name a vegetable, then a fruit, then a vegetable', 'Называй по очереди: овощ, фрукт, овощ']],
  ['eights', ['Right hand draws a standing 8, left hand a sleeping 8', 'Правая рука рисует стоячую восьмёрку, левая — лежачую'], ['Count from 1 to 20', 'Считай от 1 до 20'], ['Count from 20 to 1', 'Считай от 20 до 1']],
  ['table', ['Tap the table: right hand twice, left hand once', 'Стучи по столу: правой два раза, левой один'], ['Say your friends’ names', 'Называй имена друзей'], ['Say a friend’s name, then how many letters it has', 'Назови имя друга, а потом сколько в нём букв']],
  ['triangle', ['Right hand draws a triangle, left hand taps your knee', 'Правая рука рисует треугольник, левая стучит по колену'], ['Say the opposite word', 'Скажи противоположное слово'], ['Say the opposite word', 'Скажи противоположное слово'], {words: opposites}],
  ['march', ['March in place', 'Маршируй на месте'], ['Even numbers only: 2, 4, 6…', 'Называй только чётные числа: 2, 4, 6…'], ['Even numbers backward: 20, 18, 16…', 'Чётные числа назад: 20, 18, 16…']],
  ['elbow', ['Touch your elbow to the opposite knee', 'Касайся локтем противоположного колена'], ['Name countries', 'Называй страны'], ['Name countries that start with C', 'Называй страны на букву А']],
  ['squat', ['Do squats', 'Приседай'], ['Say words that start with M', 'Называй слова на букву М'], ['Take turns: a word with M, a word with S', 'По очереди: слово на М, слово на С']],
  ['jack', ['Jump: feet together, feet apart', 'Прыгай: ноги вместе, ноги врозь'], ['Count down from 10', 'Считай от 10 назад'], ['Count down from 30', 'Считай от 30 назад']],
  ['sides', ['Step right, step left', 'Шагай вправо и влево'], ['Say your name backward, letter by letter', 'Говори своё имя задом наперёд, по буквам'], ['Now do it with the name of someone in your family', 'А теперь так же имя кого-нибудь из семьи']],
  ['clap3', ['March and clap on every third step', 'Маршируй и хлопай на каждый третий шаг'], ['Name animals', 'Называй животных'], ['Take turns: a farm animal, a wild animal', 'По очереди: домашнее животное, дикое животное']],
  ['knees', ['Lift your knees high, one at a time', 'Поднимай колени по очереди'], ['Name a fruit each time', 'На каждое колено — фрукт'], ['Take turns: a fruit, an animal', 'По очереди: фрукт, животное']],
  ['shuffle', ['Slide to the side and back', 'Двигайся приставными шагами в сторону и обратно'], ['Start at 20 and take away 2 each time', 'Начни с 20 и отнимай по 2'], ['Start at 50 and take away 3 each time', 'Начни с 50 и отнимай по 3']],
  ['toss', ['Throw the ball up and catch it', 'Подбрасывай мяч и лови'], ['A new word with each throw', 'На каждый бросок — новое слово'], ['Each word starts with P', 'Каждое слово — на букву П'], {note: SOCKS}],
  ['pass', ['Toss the ball from hand to hand', 'Перебрасывай мяч из руки в руку'], ['Say the answers', 'Говори ответы'], ['Say the answers', 'Говори ответы'], {words: math, note: SOCKS}],
  ['dribble', ['Bounce the ball with one hand, draw a circle with the other', 'Одной рукой отбивай мяч, другой рисуй круг'], ['Count the bounces', 'Считай удары'], ['Count down from 20', 'Считай от 20 назад'], {note: ['No ball? Pretend you have one.', 'Нет мяча? Отбивай понарошку.']}],
  ['waist', ['Pass the ball around your waist', 'Передавай мяч вокруг талии'], ['Say the months in order', 'Называй месяцы по порядку'], ['Say the months backward', 'Называй месяцы с конца'], {note: SOCKS}],
  ['opposite', ['March. Move your arms the way the word says', 'Маршируй. Руки туда, куда говорит слово'], ['Say the word out loud', 'Говори это слово вслух'], ['And keep counting out loud', 'И при этом считай вслух'], {words: updown, hardDo: ['March. Do the opposite: UP means arms down', 'Маршируй. Делай наоборот: «ВВЕРХ» — руки вниз']}],
  ['fingers', ['Touch your thumb to each finger, both hands the same', 'Большой палец касается остальных по очереди, руки одинаково'], ['Count to 20', 'Считай до 20'], ['Count to 30, but say “Boom!” for 3, 6, 9…', 'Считай до 30, а вместо 3, 6, 9… говори «Бум!»'], {hardDo: ['Touch your thumb to each finger. One hand starts at the index finger, the other at the pinky', 'Большой палец касается остальных. Одна рука начинает с указательного, другая с мизинца']}],
  ['cross', ['Right hand to left knee, then left hand to right knee', 'Правая рука к левому колену, потом левая к правому'], ['Count your touches', 'Считай касания'], ['Say one word for each touch, very slowly', 'На каждое касание очень медленно говори одно слово'], {hardDo: ['Right hand to left knee, then switch. In slow motion', 'Правая рука к левому колену, потом наоборот. Как в замедленном кино']}],
  ['bigcircle', ['Stand on one foot and draw a big circle with your right hand', 'Стой на одной ноге, правой рукой рисуй большой круг'], ['Count the circles', 'Считай круги'], ['Say a new word on each circle', 'На каждый круг говори новое слово'], {hardDo: ['Use the other foot, and draw the circle with your left hand', 'Поменяй ногу и рисуй круг левой рукой']}],
  ['circles', ['Both hands draw circles the same way', 'Обе руки рисуют круги в одну сторону'], ['Count to 10', 'Считай до 10'], ['Count down from 10', 'Считай от 10 назад'], {hardDo: ['Right hand circles to the right, left hand to the left', 'Правая рука рисует круг вправо, левая — влево']}],
  ['foot', ['Stand on one foot', 'Стой на одной ноге'], ['Say: 1 + 1, 2 + 2, 3 + 3… and the answers', 'Говори: 1 + 1, 2 + 2, 3 + 3… и ответы'], ['Say the times table for 2, up to 2 × 5', 'Говори таблицу умножения на 2, до 2 × 5']],
];
return {list, draw};
})();
