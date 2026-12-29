{
const $ = s => document.querySelector(s), root = document.documentElement;
const t = (en, r) => `<span lang="en">${en}</span><span lang="ru">${r}</span>`;

/* language */
function setLang(l) {
  root.lang = l;
  for (const b of document.querySelectorAll('[data-l]')) b.setAttribute('aria-pressed', b.dataset.l === l);
  for (const i of document.querySelectorAll('img[data-ru]')) { i.dataset.en ??= i.alt; i.alt = i.dataset[l]; }
  try { localStorage.setItem('pik-lang', l); } catch {}
}
$('.langs').onclick = e => { const b = e.target.closest('[data-l]'); if (b) setLang(b.dataset.l); };

/* views: each <main> holds its own anchors; home is the default */
const views = [...document.querySelectorAll('main')];
function route() {
  const el = /^#[\w-]+$/.test(location.hash) ? $(location.hash) : null, view = views.find(v => el && v.contains(el)) || views[0];
  for (const v of views) v.hidden = v !== view;
  if (!el || ['about', 'home', 'premium'].includes(el.id)) scrollTo({top: 0, behavior: 'instant'}); else el.scrollIntoView();
}
addEventListener('hashchange', route);

/* certificates: wording follows the documents */
const done = ['completed course', 'пройден курс'], cert = ['certified', 'сертификация'];
const CERTS = [
  ['nasm-yes', 'Youth Exercise Specialist (YES)', 'National Academy of Sports Medicine (NASM)', cert],
  ['issa-brain-fitness', 'Brain Fitness Coach', 'International Sports Sciences Association (ISSA)', cert],
  ['harvard-cognitive-fitness', 'Cognitive Fitness', 'Harvard Health Publishing', ['completed online course', 'пройден онлайн-курс']],
  ['neuropsychology', 'Neuropsychology Certification', 'CPD-accredited', ['completed online course', 'пройден онлайн-курс']],
  ['fpa-youth-fitness-v2', 'Youth Fitness Instructor', 'Fitness Professional Association', done],
  ['fpa-personal-trainer-v2', 'Personal Fitness Trainer', 'Fitness Professional Association', done],
];
$('#certlist').innerHTML = CERTS.map(([f, n, o, s], i) => `<button type="button" data-i="${i}"><span class="im"><img src="img/cert-${f}-s.jpg" alt="" loading="lazy"></span><b>${n}</b>${o}, ${t(...s)}</button>`).join('');
$('#certlist').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const [f, n, o] = CERTS[b.dataset.i];
  open(`<h2 id="dt" tabindex="-1">${n}</h2>${o}<img src="img/cert-${f}.jpg" alt="${n}, ${o}">`, true);
};

/* dialog */
const dlg = $('#dlg'), body = $('#dbody'); let timer;
function show(html) { body.innerHTML = html; dlg.scrollTop = 0; $('#dt')?.focus(); }
function open(html, big) { dlg.classList.toggle('big', !!big); if (!dlg.open) dlg.showModal(); show(html); }
dlg.addEventListener('close', () => clearInterval(timer));
dlg.onclick = e => { if (e.target === dlg || e.target.closest('.x,[data-close]')) dlg.close(); };

/* coins: play money, live only until the page is closed */
let coins = 0;
function earn(n) { coins += n; $('#coins').textContent = coins; const p = $('.purse'); p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }
function finish(n, en, r, more) {
  earn(n);
  show(`<h2 id="dt" tabindex="-1">${t(`You earned ${n} Pump It Coins`, `У тебя +${n} Pump It Coins`)}</h2><p class="lead">${t(en, r)}</p><div class="levels">${more ? `<button type="button" class="btn" id="more">${t(more[1], more[2])}</button>` : ''}<button type="button" class="btn${more ? ' line' : ''}" data-close>${t('Back to the games', 'Назад к играм')}</button></div>`);
  if (more) $('#more').onclick = more[0];
}
const nextBtn = `<button type="button" class="btn" id="next">${t('Next', 'Дальше')}</button>`;

/* rounds: every finished game moves on to the next set, and this device remembers the place (only a number, nothing about the child) */
const mem = {};
const round = g => { try { mem[g] ??= +localStorage.getItem('pik-' + g) || 0; } catch {} return mem[g] ||= 0; };
const nextRound = g => { mem[g] = round(g) + 1; try { localStorage.setItem('pik-' + g, mem[g]); } catch {} };

/* quiz: three questions a round from questions.js */
const PER_ROUND = 3;
const nextQuestions = () => Array.from({length: PER_ROUND}, (_, k) => QUESTIONS[(round('quiz') * PER_ROUND + k) % QUESTIONS.length]);
let QUIZ;
function quiz(i = 0) {
  if (!i) QUIZ = nextQuestions();
  if (i === QUIZ.length) { nextRound('quiz'); return finish(5, 'Now ask someone in your family the same questions.', 'А теперь задай эти вопросы кому-нибудь из семьи.', [() => quiz(), '3 more questions', 'Ещё 3 вопроса']); }
  const [q, answers, fact] = QUIZ[i], a = answers.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]), right = a.indexOf(answers[0]);
  open(`<h2 id="dt" tabindex="-1">${t(...q)}</h2><div class="opts">${a.map((x, k) => `<button type="button" data-k="${k}">${t(...x)}</button>`).join('')}</div><div id="fb" aria-live="polite"></div>`);
  body.querySelector('.opts').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const all = [...body.querySelectorAll('.opts button')], ok = +b.dataset.k === right;
    all.forEach(x => x.disabled = true); all[right].classList.add('yes'); if (!ok) b.classList.add('no');
    $('#fb').innerHTML = `<p><b>${ok ? t('Yes!', 'Верно!') : t('Not this time.', 'В этот раз нет.')}</b> ${t(...fact)}</p>${nextBtn}`;
    $('#next').onclick = () => quiz(i + 1); $('#next').focus();
  };
}

/* movement break: four moves a round from moves.js (34 in all). Every move is a preview first, then the exercise (seconds) */
const LOOK = 8, DO = 20, A_ROUND = 4;
const still = matchMedia('(prefers-reduced-motion:reduce)');
const figure = '<svg class="fig" viewBox="6 -12 288 330" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg>';
/* step 13 through the list mixes balance, hands, whole body and ball in every round */
const nextMoves = () => Array.from({length: A_ROUND}, (_, k) => MOVES.list[(round('move') * A_ROUND + k) * 13 % MOVES.list.length]);
function animate(pose, hard, state = {}, words, every) {
  const el = body.querySelector('.fig'), t0 = performance.now(); let last = -1, was;
  const step = now => {
    if (!el.isConnected || !dlg.open) return;
    let s = (now - t0) / 1000; if (still.matches) s = Math.floor(s / .75) * .75 + .75;
    const go = !!state.go;
    if (s !== last || go !== was) { last = Math.max(0, s); was = go; const w = words && words[Math.floor(last / every) % words.length]; el.innerHTML = MOVES.draw(pose, last, hard, go, w && w[root.lang === 'ru' ? 1 : 0]); }
    requestAnimationFrame(step);
  };
  step(t0);
}
function move() {
  open(`<h2 id="dt" tabindex="-1">${t('Stand up and make some space', 'Встань и освободи немного места')}</h2><p class="lead">${t('Four moves. Watch first, then do it. On one foot, stay near a wall.', 'Четыре движения. Сначала смотри, потом повторяй. На одной ноге стой у стены.')}</p><div class="intro">${figure}</div><p class="mirror">${t('Copy it like a mirror: red is right, blue is left.', 'Повторяй как в зеркале: красная рука правая, синяя левая.')}</p><div class="levels"><button type="button" class="btn line" data-lv="0">${t('Easy', 'Легко')}</button><button type="button" class="btn" data-lv="1">${t('Harder', 'Сложнее')}</button></div>`);
  animate('cross');
  body.querySelector('.levels').onclick = e => { const b = e.target.closest('button'); if (b) workout(+b.dataset.lv); };
}
function workout(hard) {
  const day = nextMoves(); let i = 0, s, state, done = 0;
  const phase = () => {
    const p = body.querySelector('.phase'), c = body.querySelector('.count');
    p.innerHTML = state.go ? t('Go! Your turn', 'Старт! Повторяй') : t('Watch! Start in…', 'Смотри! Старт через…');
    p.classList.toggle('go', state.go); c.classList.toggle('go', state.go); c.textContent = s;
  };
  const card = () => {
    const [pose, act, easy, harder, o = {}] = day[i]; s = LOOK; state = {go: false};
    show(`<h2 id="dt" tabindex="-1">${t(`Move ${i + 1} of ${day.length}`, `Движение ${i + 1} из ${day.length}`)}</h2>${figure}<p class="movet">${t(...(hard && o.hardDo || act))}</p><p class="task">${t(...(hard ? harder : easy))}</p>${o.note ? `<p class="mirror">${t(...o.note)}</p>` : ''}<div class="clock"><p class="phase" aria-live="polite"></p><p class="count"></p></div><div class="acts"><button type="button" class="btn" id="now">${t('Start now', 'Начать сейчас')}</button><button type="button" class="skip" id="skip">${t('Skip this one', 'Пропустить')} →</button></div>`);
    $('#skip').onclick = next; $('#now').onclick = go; clearInterval(timer); timer = setInterval(tick, 1000); phase(); animate(pose, !!hard, state, o.words?.make(hard), o.words?.every);
  };
  const go = () => { state.go = true; s = DO; $('#now').remove(); clearInterval(timer); timer = setInterval(tick, 1000); phase(); };
  const next = () => {
    if (++i < day.length) return card();
    clearInterval(timer); nextRound('move');
    const more = [() => workout(hard), '4 more moves', 'Ещё 4 упражнения'];
    if (done) finish(5, 'Shake out your hands and take a slow breath.', 'Встряхни руками и медленно вдохни.', more); else move();
  };
  const tick = () => {
    if (--s) { body.querySelector('.count').textContent = s; return; }
    if (state.go) { done++; next(); } else go();
  };
  card();
}

/* speaking up */
const SAY = [
  [['“Yours is even worse!”', '«А у тебя ещё хуже!»'], ['That can start a fight. Look for words that are about you, not about them.', 'Так может начаться ссора. Поищи слова о себе, а не о другом.']],
  [['“I like my drawing. Please don’t talk to me like that.”', '«Мне нравится мой рисунок. Не говори со мной так».'], null],
  [['Say nothing and hide the drawing', 'Промолчать и спрятать рисунок'], ['Walking away is okay too. You can also say one calm sentence first. Want to find it?', 'Уйти тоже можно. А можно сначала сказать одну спокойную фразу. Найдёшь её?']],
];
function talk() {
  open(`<h2 id="dt" tabindex="-1">${t('What could you say?', 'Что можно ответить?')}</h2><p class="quote">${t('A classmate looks at your picture and laughs: “That’s a silly drawing!”', 'Одноклассник смотрит на твой рисунок и смеётся: «Какой дурацкий рисунок!»')}</p><div class="opts">${SAY.map(([x], k) => `<button type="button" data-k="${k}">${t(...x)}</button>`).join('')}</div><div id="fb" aria-live="polite"></div>`);
  body.querySelector('.opts').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const why = SAY[b.dataset.k][1];
    if (why) { b.disabled = true; $('#fb').innerHTML = `<p>${t(...why)}</p>`; return; }
    body.querySelectorAll('.opts button').forEach(x => x.disabled = true); b.classList.add('yes');
    $('#fb').innerHTML = `<p><b>${t('Calm and clear.', 'Спокойно и понятно.')}</b> ${t('Now stand tall and say it out loud.', 'Теперь выпрямись и скажи это вслух.')}</p><button type="button" class="btn" id="next">${t('I said it', 'Сказано')}</button>`;
    $('#next').onclick = () => finish(5, 'If the teasing doesn’t stop, tell a grown-up you trust. That’s brave too.', 'Если дразнить не перестают, расскажи взрослому, которому доверяешь. Это тоже смело.');
    $('#next').focus();
  };
}
const GAMES = {quiz, move, talk};
document.addEventListener('click', e => { const b = e.target.closest('[data-game]'); if (b) GAMES[b.dataset.game](); });

/* the drawn child on the home page: moves only while it is on the screen and no game is open */
const WHO = {quiz: 'wonder', move: 'jack', talk: 'speak', demo: 'circleline'}, seen = new Set();
const paint = (el, s) => { el.firstChild.innerHTML = MOVES.draw(WHO[el.dataset.who], s); };
const eyes = new IntersectionObserver(es => es.forEach(x => seen[x.isIntersecting ? 'add' : 'delete'](x.target)));
for (const el of document.querySelectorAll('.who')) { el.innerHTML = '<svg viewBox="0 -14 306 332" fill="none" stroke-linecap="round" stroke-linejoin="round"></svg>'; paint(el, .4); eyes.observe(el); }
const alive = now => { if (!still.matches && !dlg.open) seen.forEach(el => paint(el, now / 1000)); requestAnimationFrame(alive); };
requestAnimationFrame(alive);

let saved; try { saved = localStorage.getItem('pik-lang'); } catch {}
setLang(saved === 'ru' ? 'ru' : 'en');
route();
}
