// หน้าจอ ปุ่มบังคับ และวงรอบเกม
import { Sim, CONE, CONES, TWIN, TWALK, TABZ, DT, TASKS, AUTO, PHASES, LOW, SPEED, recall, calm } from './sim.js';
import { megaInfo, megaPinInfo, crossInfo, crossReady } from './mega.js';
import { View } from './view.js';
import { CARDS, D } from './field.js';
import { SLOTS, PAINTS, RANK, COST, PRIZE, WALLET, redeem, paintOf, roll, swatch } from './paint.js';
import { VERSION, NAME, LOG, ver } from './version.js';
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
const PH = { ready: 'เตรียมตัว', auto: 'อัตโนมัติ', exchange: 'แลกโบนัส', pre1: 'เตรียมบังคับเอง', manual: 'บังคับเอง', modify: 'ปรับแต่งหุ่น', pre2: 'เตรียมรอบสุดท้าย', final: 'รอบสุดท้าย', settle: 'นับคะแนน', done: 'จบแมตช์', practice: 'ซ้อมอิสระ' };
const MIS = [['ball', 'ขว้างแม่นยำ (ลูกละ 10)'], ['letter', 'ลูกบาศก์ตัวอักษร (30)'], ['make', 'เรียง MAKE (ด้านละ 50)'], ['pin', 'หมุด (10 / 20 / 30)'], ['cone', 'กรวย (30)'], ['x', 'เครื่องหมาย X (30)'], ['flag', 'ธงทีม (50)'], ['home', 'เข้า start area (ตัวละ 50)'], ['pen', 'โทษ']];
// เบราว์เซอร์หยิบ index.html เก่าจากแคชมาใช้กับไฟล์ใหม่: เปิดหน้าใหม่ด้วยเลขเวอร์ชันหนึ่งครั้ง
if (!$('vchip') && !location.search.includes('v=' + VERSION)) { location.replace(location.pathname + '?v=' + VERSION); await new Promise(() => { }) }
// ปุ่มบังคับ: ตัวแรกคือรหัสคำสั่ง (ปุ่มเดิม) ผู้เล่นเปลี่ยนปุ่มจริงได้ เก็บใน localStorage
const KEYS = [['KeyW', 'เดินหน้า (แบบ 3 หลังปรับแต่ง: เข้าชั้นหมุดหรือแท่นวาง หุ่นจัดแนว ตัก และตั้งหมุดให้เอง)'], ['KeyS', 'ถอยหลัง'], ['KeyA', 'สไลด์ซ้าย'], ['KeyD', 'สไลด์ขวา'], ['KeyQ', 'หมุนซ้าย'], ['KeyE', 'หมุนขวา'], ['ShiftLeft', 'กดค้าง: ช้าลง เล็งละเอียด (ถือของ: ช้ามาก)'], ['Space', 'กดครั้งเดียว บอลพุ่งออกหมดตัวตามทิศที่หุ่นหัน'], ['KeyG', 'หุบก้ามคีบ / ปล่อยของ (แบบ 2: คีบกรวยซ้อนได้ 2 ใบ รูตรงเสาแล้วกด = พ่นลงพร้อมกัน / แบบ 3: วางกรวยที่ดูดไว้ลงพื้น)'], ['KeyY', 'ฟีดกรวย (แบบ 2): เก็บกรวยเข้าถาดได้ 2 ใบ / ส่งจากถาดกลับไปที่ชุดพ่น'], ['KeyK', 'ปิดเปิดดูดบล็อก (ปกติดูดเองตลอด แบบ 1 ข้างซ้าย / แบบ 2 ด้านหน้า ทั้งจากพื้น โต๊ะ และป้อม / แบบ 3 ด้านหน้า ดูดกรวยด้านหลัง และหลังปรับแต่งหุ่นปุ่มนี้ปิดเปิดการตักหมุดด้วย)'], ['KeyH', 'กดค้าง: ปล่อยบล็อกออก (แบบ 1 ลดที่กั้น ออกข้างขวา / แบบ 2 พ่นออกข้างหน้า / แบบ 3 พ่นออกหน้าหุ่นทีละ 2 ก้อน ส่วนที่ช่อง MAKE ปล่อยให้เอง)'], ['KeyU', 'กดค้าง: พ่นบล็อกเต็มแรงข้ามไปฝั่งตรงข้าม จ่อตรงช่อง MAKE แล้วกด ก้อนที่ขวางในช่องถูกดันออกไปด้วย'], ['KeyL', 'กดค้าง: ยกหุ่นข้ามโต๊ะกลางไปฝั่งตรงข้าม (แบบ 3 หลังปรับแต่งหุ่น) หันหน้าเข้าโต๊ะช่องที่ไม่มีของแล้วค้างไว้ หุ่นจัดแนวและยกให้เอง ปล่อย = หยุดค้าง ถอย = ย้อนกลับ'], ['KeyJ', 'กดค้าง: ลดที่ปัดบนลงปัดของ (แบบ 2 ลดหัวดูดดึงบล็อกจากโต๊ะหรือป้อมลงเข้าตัว) กดค้างพร้อมเดินหน้าเข้าโต๊ะกลาง = ไล่ปัดทั้งแถว (แบบ 3 ปัดทีละ 3 ก้อนเข้าตู้)'], ['KeyX', 'ลาก / ปล่อยป้อมฝั่งเรา'], ['KeyB', 'ปล่อยบอลจากชั้นทรัพยากร'], ['KeyR', 'ยกก้าม (แบบ 3: ยกลูกกลิ้งหน้า)'], ['KeyF', 'ลดก้าม (ถือกรวย: กดเสียบลงเสา / กรวยล้ม: กดทับแล้วถอยให้ตั้ง / แบบ 3: ลดลูกกลิ้งหน้า)'], ['KeyC', 'เปิดปิดล็อกเป้ายิง (ปิด = เล็งเองระยะตายตัว)'], ['KeyT', 'สลับเป้ายิง: ตะกร้า / X / บล็อก'], ['Tab', 'สลับหุ่นในทีม'], ['KeyZ', 'กดค้าง: กล้องหันมองทางหัวยิง (แบบ 1 ข้างขวา / แบบ 2 ยิงออกหน้าอยู่แล้ว)'], ['KeyV', 'เปลี่ยนมุมกล้อง'], ['ArrowLeft', 'กดค้าง: หันกล้องไปทางซ้าย'], ['ArrowRight', 'กดค้าง: หันกล้องไปทางขวา'], ['ArrowUp', 'กดค้าง: ยกกล้องสูงขึ้น'], ['ArrowDown', 'กดค้าง: ลดกล้องลงต่ำ'], ['Equal', 'กดค้าง: ซูมเข้า'], ['Minus', 'กดค้าง: ซูมออก'], ['Digit0', 'กล้องกลับที่เดิม'], ['KeyN', 'ข้ามช่วงเตรียมตัว']];
let bind = {}, wait = null; const defBind = () => Object.fromEntries(KEYS.map(([k]) => [k, k]));
{ bind = defBind(); let o = {}; try { o = JSON.parse(localStorage.getItem('sb3d-keys') || '{}') || {} } catch { } for (const [k] of KEYS) if (typeof o[k] === 'string') bind[k] = o[k]; for (const [k] of KEYS) if (!o[k] && KEYS.some(([j]) => j !== k && bind[j] === k)) bind[k] = ['KeyK', 'KeyL', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'KeyY', 'BracketLeft', 'BracketRight', 'Semicolon', 'Quote', 'Comma', 'Period', 'Slash', ...'123456789'].map(c => c.length > 1 ? c : 'Digit' + c).find(c => !Object.values(bind).includes(c)) || k;   // คำสั่งใหม่ที่ผู้เล่นเก่ายังไม่มี ถ้าปุ่มตั้งต้นถูกใช้ไปแล้วหาปุ่มว่างให้
  if (new Set(Object.values(bind)).size < KEYS.length) bind = defBind() }
// คำสั่งที่ต้องกดค้าง ผู้เล่นเลือกเป็น toggle ได้: กดครั้งเดียวเปิด กดอีกครั้งปิด (tog = ที่ตั้งไว้, latch = ที่เปิดค้างอยู่ตอนนี้)
const HOLD = [['KeyH', 'ปล่อยบล็อกออก'], ['KeyU', 'พ่นบล็อกข้ามฝั่ง'], ['KeyL', 'ยกหุ่นข้ามฝั่ง'], ['Space', 'ยิงลูกบอล'], ['KeyJ', 'ปัดของด้วยที่ปัดบน'], ['ShiftLeft', 'เดินช้า เล็งละเอียด'], ['KeyZ', 'กล้องมองทางหัวยิง']], latch = new Set(); let tog = new Set();
try { tog = new Set(JSON.parse(localStorage.getItem('sb3d-toggle') || '[]').filter(k => HOLD.some(([h]) => h === k))) } catch { }
const showLatch = () => document.querySelectorAll('#btns button').forEach(b => { if (tog.has(b.dataset.k)) b.classList.toggle('on', latch.has(b.dataset.k)); if (b.dataset.k === 'KeyK') b.classList.toggle('on', sucks) }), unlatch = () => { latch.clear(); showLatch() };
const flip = k => { const on = !latch.has(k); if (on) latch.add(k); else latch.delete(k); showLatch(); toast(HOLD.find(([h]) => h === k)[1] + ': ' + (on ? 'เปิด' : 'ปิด')) };
const drawTog = () => { $('togs').innerHTML = HOLD.map(([k, t]) => `<div><span>${t}</span><div class="seg">${[['', 'กดค้าง'], ['1', 'Toggle']].map(([v, n]) => `<label><input type="radio" name="t${k}" value="${v}" ${tog.has(k) === !!v ? 'checked' : ''}>${n}</label>`).join('')}</div></div>`).join('') };
const act = code => KEYS.find(([k]) => bind[k] === code)?.[0];
const kn = k => { const c = bind[k]; return { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'Shift ซ้าย', ShiftRight: 'Shift ขวา', AltLeft: 'Alt ซ้าย', AltRight: 'Alt ขวา', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\' }[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ') };
const drawKeys = (msg = 'คลิกปุ่มที่อยากเปลี่ยน แล้วกดปุ่มใหม่บนคีย์บอร์ด') => { $('keys').innerHTML = KEYS.map(([k, t]) => `<button type="button" data-a="${k}" class="${wait === k ? 'w' : ''}"><b>${wait === k ? 'กดปุ่มใหม่…' : esc(kn(k))}</b><span>${t}</span></button>`).join(''); $('kmsg').textContent = msg };
const saveKeys = () => { try { localStorage.setItem('sb3d-keys', JSON.stringify(bind)) } catch { } };
$('keys').onclick = e => { const b = e.target.closest('button'); if (!b) return; wait = wait === b.dataset.a ? null : b.dataset.a; drawKeys(wait ? 'กดปุ่มใหม่สำหรับ “' + KEYS.find(([k]) => k === wait)[1] + '” หรือกด Esc เพื่อยกเลิก' : undefined); $('keys').querySelector(`[data-a="${b.dataset.a}"]`).focus() };
$('togs').addEventListener('change', e => { const k = e.target.name.slice(1); if (e.target.value) tog.add(k); else tog.delete(k); unlatch(); document.querySelectorAll('#btns button').forEach(b => b.classList.remove('on')); try { localStorage.setItem('sb3d-toggle', JSON.stringify([...tog])) } catch { } });
$('kreset').onclick = () => { wait = null; bind = defBind(); tog.clear(); unlatch(); drawTog(); try { localStorage.removeItem('sb3d-toggle') } catch { } saveKeys(); drawKeys('คืนค่าปุ่มเริ่มต้นแล้ว') };
function capture(e) { // รับปุ่มใหม่ ถ้าซ้ำกับคำสั่งอื่นให้สลับกัน
  e.preventDefault(); e.stopImmediatePropagation(); const k = wait, c = e.code; if (e.repeat) return;
  if (c === 'Escape') { wait = null; drawKeys('ยกเลิกแล้ว'); return } if (!c || /^(Control|Meta|OS|F\d)/.test(c)) { drawKeys('ใช้ปุ่มนี้ไม่ได้ ลองปุ่มอื่น'); return }
  const o = act(c); let m = 'บันทึกแล้ว'; if (o && o !== k) { bind[o] = bind[k]; m = `ปุ่มซ้ำ จึงสลับให้ “${KEYS.find(([x]) => x === o)[1]}” ไปใช้ ${kn(o)}` } bind[k] = c; wait = null; saveKeys(); drawKeys(m); $('keys').querySelector(`[data-a="${k}"]`).focus();
}
drawKeys(); drawTog();
$('cards').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => `<label><input type="radio" name="card" value="${i}" ${i ? '' : 'checked'}>${i || 'สุ่ม'}</label>`).join('');
// งานของหุ่นเราช่วง auto: null = แนะนำตามการ์ด อีกคันในทีมทำงานที่เหลือ
const PRE = [['แนะนำ', null], ['ปัดบล็อก', ['mid']], ['ดูดบอล', ['ball']]], same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
$('apre').innerHTML = PRE.map(([n], i) => `<label><input type="radio" name="apre" value="${i}">${n}</label>`).join('');
let cfg = { mode: 'match', side: -1, card: 0, opp: 'normal', ally: true, learn: true, assist: true, lock: false, lk: 0, hint: true, bot: 0, no: '', team: '', auto: { ...AUTO } }, played = false;
try { const o = JSON.parse(localStorage.getItem('sb3d') || 'null'); if (o) { cfg = { ...cfg, ...o }; played = true } } catch { }
if (cfg.lk !== 2) { cfg.lk = 2; cfg.lock = false } delete cfg.prog; if (!['off', 'normal', 'hard', 'max'].includes(cfg.opp)) cfg.opp = 'normal'; cfg.bot = [0, 1, 2].includes(+cfg.bot) ? +cfg.bot : 0; cfg.auto = { ...AUTO, ...cfg.auto }; delete cfg.auto.first; delete cfg.auto.balls; if (!PRE.some(p => same(p[1], cfg.auto.seq))) cfg.auto.seq = null;   // แผนหลายขั้นจากเวอร์ชันก่อน 1.5 เลิกใช้
const pickR = (n, v) => { const e = document.querySelector(`[name=${n}][value="${v}"]`); if (e) e.checked = true }, getR = n => document.querySelector(`[name=${n}]:checked`).value;
const digits = v => String(v || '').replace(/\D/g, '').slice(0, 4);   // เลขทีม: พิมพ์ CH001 หรือ 1 ก็ได้ เก็บเฉพาะตัวเลข
for (const n of ['side', 'card', 'opp', 'bot']) pickR(n, cfg[n]); for (const n of ['ally', 'learn', 'assist', 'lock', 'hint']) $(n).checked = cfg[n] !== false; $('tno').value = digits(cfg.no); $('team').value = String(cfg.team || '').slice(0, 14); pickR('half', cfg.auto.half); pickR('at', cfg.auto.at); $('tblock').value = cfg.auto.block;
const tagOf = () => ['CH' + (cfg.no || '1').padStart(3, '0'), cfg.team || 'TEAM1'];   // เว้นว่าง = CH001 TEAM1
const readCfg = () => cfg = { mode: cfg.mode, side: +getR('side'), card: +getR('card'), opp: getR('opp'), ally: $('ally').checked, learn: $('learn').checked, assist: $('assist').checked, lock: $('lock').checked, lk: 2, hint: $('hint').checked, bot: +getR('bot'), no: digits($('tno').value), team: $('team').value.trim(), auto: { half: +getR('half'), at: +getR('at'), seq: cfg.auto.seq, block: +$('tblock').value } };
const save = () => { try { localStorage.setItem('sb3d', JSON.stringify(cfg)) } catch { } };
const OPPN = { off: 'ไม่มีคู่แข่ง', normal: 'ง่าย', hard: 'ปกติ', max: 'ยาก' }, MODE = { match: 'แข่งเต็มแมตช์', practice: 'ซ้อมอิสระ' }, SIDE = s => s < 0 ? 'แดง' : 'น้ำเงิน';
const seqTxt = () => (cfg.auto.seq ? TASKS[cfg.auto.seq[0]] : 'แนะนำตามการ์ด') + ' · ปัด' + ({ '-1': 'คู่ซ้าย', 1: 'คู่ขวา' }[cfg.auto.at] || 'ตรงกลาง');
const menuSync = () => {
  readCfg(); cfg.tag = tagOf(); $('tblocko').textContent = (+$('tblock').value).toFixed(1) + ' วิ'; mindBox();
  $('sh').textContent = MODE[cfg.mode]; $('aplan').hidden = cfg.mode !== 'match'; $('atxt').textContent = seqTxt(); $('quick').hidden = !played; $('qtxt').textContent = [MODE[cfg.mode], cfg.opp === 'off' ? OPPN.off : 'คู่แข่ง' + OPPN[cfg.opp], 'ฝั่ง' + SIDE(cfg.side)].join(' · ');
  const c = CARDS[cfg.card - 1]; $('prev').innerHTML = (c || Array(8).fill('?')).map((v, i) => (i === 4 ? '<i class="g"></i>' : '') + `<i class="${v === 'c' ? 'c' : ''}">${v === 'c' ? 'กรวย' : v === '?' ? '?' : '×' + v}</i>`).join('');
  document.querySelectorAll('[name=apre]').forEach((e, i) => e.checked = same(PRE[i][1], cfg.auto.seq)); $('tdef').disabled = cfg.auto.block === AUTO.block;
};
const padOk = {}; let sim, acc = 0, paused = false, sound = null; const view = new View($('c')), keys = new Set(), touch = { x: 0, y: 0 };
const CAMS = { chase: 'ตามหุ่น', driver: 'ผู้ขับข้างสนาม', top: 'ด้านบน', orbit: 'หมุนอิสระ' };
const MAC = /Mac|iP(hone|ad|od)/.test(navigator.platform || navigator.userAgent), wake = () => { if (sound && sound.state !== 'running' && sound.resume) sound.resume().catch(() => { }) };   // iOS พักเสียงเมื่อสลับแอป
let tipped = 0, keyT = -9e9; const TIP = () => document.body.classList.contains('touch') ? 'ลากนิ้วบนสนาม = หันกล้อง, กางสองนิ้ว = ซูม, แตะสองครั้ง = กล้องกลับที่เดิม' : (MAC ? 'ปัดสองนิ้วบนแทร็กแพด' : 'ลากเมาส์') + ` หรือกด ${kn('ArrowLeft')} ${kn('ArrowRight')} = หันกล้อง, ${kn('Digit0')} = กล้องกลับที่เดิม`;
const beep = (f, d = .12, v = .05) => { if (!sound) return; const o = sound.createOscillator(), g = sound.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(v, sound.currentTime); g.gain.exponentialRampToValueAtTime(.0001, sound.currentTime + d); o.connect(g).connect(sound.destination); o.start(); o.stop(sound.currentTime + d) };
const toast = (txt, c = '') => { const p = document.createElement('p'); p.textContent = txt; p.className = c; $('toast').append(p); while ($('toast').children.length > 3) $('toast').firstChild.remove(); setTimeout(() => p.remove(), c === 'w' ? 4200 : 2200) };
const rot = (dx, dy) => { if (view.mode === 'orbit') { view.orb[0] -= dx * .006; view.orb[1] = Math.max(.08, Math.min(1.5, view.orb[1] + dy * .006)) } else { view.yaw -= dx * .006; view.pit = Math.max(-.7, Math.min(1.5, view.pit + dy * .006)) } }, setZoom = z => view.zoom = Math.max(.4, Math.min(2.2, z));
const camHome = () => { if (view.demo) return; view.yaw = view.pit = 0; view.zoom = 1; if (view.mode === 'orbit') view.orb = [-.9, .75, 6.2] };
const setCam = m => { view.mode = m; view.yaw = view.pit = 0; view.zoom = 1 };
/* คู่แข่งเรียนรู้จากผู้เล่น: ความจำอยู่ในเบราว์เซอร์เครื่องนี้เท่านั้น */
let mind = null, armed = 0; try { mind = JSON.parse(localStorage.getItem('sb3d-mind')) } catch { } if (!mind || mind.v !== 1 || !recall(mind).n) mind = null;
const keep = () => { const m = sim && !view.demo && sim.mind && sim.learn(); if (!m) return false; mind = m; try { localStorage.setItem('sb3d-mind', JSON.stringify(m)) } catch { } return true };
const pc = v => Math.round(v * 100) + '%', sum = a => a.reduce((x, y) => x + y, 0);
function habits(m) { // [นิสัยผู้เล่น, สิ่งที่คู่แข่งจะทำ]
  const o = [], S = {}, N = sum(m.spots.map(p => p[2])), T = sum(m.man) ? sum(m.tow) / sum(m.man) : 0, F = sum(m.fire);
  for (const [a, b, n, h] of m.spots) { const k = (a < 1 ? 'ใกล้หอกลาง' : a < 1.5 ? 'กลางฝั่ง' : 'ท้ายสนาม') + (b < -.4 ? ' ด้านซ้าย' : b > .4 ? ' ด้านขวา' : ' แนวกลาง'), q = S[k] ||= [0, 0]; q[0] += n; q[1] += h } const top = Object.entries(S).sort((a, b) => b[1][0] - a[1][0])[0];
  if (N >= 4 && top) o.push([`ชอบยิงจาก${top[0]} (${pc(top[1][0] / N)} ของลูกที่ยิง เข้า ${pc(top[1][1] / top[1][0])})`, 'เลี่ยงไม่เอาตะกร้าไปอยู่ในระยะยิงจากจุดนั้น']);
  if (m.waits >= 2) o.push([`เล็งราว ${(m.wait / m.waits).toFixed(1)} วิก่อนยิง`, 'ขยับตะกร้าหนีก่อนลูกออก']);
  if (F >= 4 && m.fire[0] + m.fire[1] > .1 * F) o.push([`ยิง ${pc((m.fire[0] + m.fire[1]) / F)} ในช่วง 20 วิสุดท้าย`, 'ลากหลบนานขึ้นก่อนกลับ start area']);
  const [L, q] = calm(m); if (T < .1) o.push(['แทบไม่ลากตะกร้าหนี', 'ยิงใส่ทันทีที่มีบอล']); else o.push([`ลากตะกร้า ${pc(T)} ของเวลา`, 'จำทางที่เคยลากหนีไว้ยิงดัก']); if (T >= .1 && q < T * .7) o.push([`ตะกร้ามักนิ่งช่วงเหลือ ${L - 9}–${L} วิ`, 'เก็บลูกไว้รัวตอนนั้น']); return o;
}
const mindBox = () => { const on = $('learn').checked; $('mbox').hidden = !on; $('mclr').hidden = !mind; $('mclr').textContent = 'ล้างความจำคู่แข่ง'; armed = 0; $('mtxt').textContent = mind ? `คู่แข่งจำคุณได้จาก ${mind.n} แมตช์: ${habits(mind).map(h => h[0]).join(', ')}` : 'ยังไม่มีความจำ เล่นจบช่วงบังคับเองหนึ่งครั้ง คู่แข่งจะเริ่มจำวิธีเล่นของคุณ' };
$('mclr').onclick = () => { if (!armed) { armed = 1; $('mclr').textContent = 'กดอีกครั้งเพื่อล้าง'; return } mind = null; try { localStorage.removeItem('sb3d-mind') } catch { } mindBox() };
/* เหรียญ สีหุ่น และกล่องสุ่ม: เก็บในเบราว์เซอร์เครื่องนี้ เหรียญได้จากการชนะและโค้ด */
let bag = { coins: 0, own: [], paint: {}, codes: [] }, slot = 'plate', trying = null, fresh = null; try { const o = JSON.parse(localStorage.getItem('sb3d-bag')); if (o) bag = { coins: Math.max(0, Math.min(WALLET, o.coins | 0)), codes: (Array.isArray(o.codes) ? o.codes : []).filter(k => typeof k === 'string').slice(0, 50), own: (Array.isArray(o.own) ? o.own : []).filter((k, i, a) => PAINTS.some(p => p.id === k && p.q >= 0) && a.indexOf(k) === i), paint: Object.fromEntries(SLOTS.map(([k]) => [k, o.paint && o.paint[k]]).filter(([, v]) => PAINTS.some(p => p.id === v))) } } catch { }
const has = id => paintOf(id).q < 0 || bag.own.includes(id), ALL = PAINTS.filter(p => p.q >= 0), keepBag = () => { try { localStorage.setItem('sb3d-bag', JSON.stringify(bag)) } catch { } drawBag() };
for (const [k] of SLOTS) if (bag.paint[k] && !has(bag.paint[k])) delete bag.paint[k]; view.dress(bag.paint);
$('slots').innerHTML = SLOTS.map(([k, n]) => `<label><input type="radio" name="slot" value="${k}" ${k === slot ? 'checked' : ''}>${n}</label>`).join('');
function drawBag() {
  document.querySelectorAll('.coins').forEach(e => e.textContent = bag.coins.toLocaleString('en-US')); const cur = trying || bag.paint[slot] || 'org', p = paintOf(cur), left = ALL.length - bag.own.length;
  $('sws').innerHTML = [...PAINTS].sort((a, b) => has(b.id) - has(a.id) || a.q - b.q).map(p => `<button type="button" data-p="${p.id}" class="${has(p.id) ? '' : 'no'}${p.id === cur ? ' on' : ''}" style="--c:${swatch(p)}" title="${p.n}" aria-label="${p.n}${has(p.id) ? '' : ' ยังไม่มี'}" aria-pressed="${p.id === cur}"></button>`).join('');
  $('swn').innerHTML = `<b>${p.n}</b>` + (p.q < 0 ? '' : `<i class="rk" style="--q:${RANK[p.q][2]}"></i>${RANK[p.q][0]}`) + (has(cur) ? '' : ' · ลองดูได้ แต่ต้องได้จากกล่องก่อน'); $('gtxt').textContent = `เก็บได้ ${bag.own.length} จาก ${ALL.length} สกิน`;
  $('bopen').textContent = left ? `เปิดกล่อง ${COST} เหรียญ` : 'เก็บครบทุกสกินแล้ว'; $('bopen').disabled = !left || bag.coins < COST; $('bmsg').textContent = !left ? '' : bag.coins < COST ? `ขาดอีก ${COST - bag.coins} เหรียญ ชนะแมตช์แล้วกลับมาเปิดได้` : 'ได้สกินใหม่ทุกครั้ง ไม่ออกซ้ำ';
  $('odds').innerHTML = RANK.map(([n, k, c], q) => { const a = ALL.filter(p => p.q === q); return `<tr><td><i class="rk" style="--q:${c}"></i>${n}<td>${Math.round(k * 100)}%<td>${a.filter(p => has(p.id)).length}/${a.length}</tr>` }).join('');
}
function room(s) { trying = null; view.dress(bag.paint); view.orb = [.75, .28, 1.42]; view.zoom = 1; view.mode = 'orbit'; if (!view.stage) { view.snap = 1; view.room(1) } view.stage.shut(); view.stage.idle = s === 'box' ? .001 : 0; drawBag() }
// เปลี่ยนแบบหุ่น: สร้างหุ่นบนแท่นใหม่ทันที
for (const e of document.querySelectorAll('[name=bot]')) e.addEventListener('change', () => { readCfg(); save(); bg(); view.room(1); room('garage'); beep(520, .05) });
$('sws').onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.p; if (has(id)) { trying = null; bag.paint[slot] = id; keepBag() } else { trying = id; drawBag() } view.dress({ ...bag.paint, ...(trying && { [slot]: trying }) }); beep(520, .05) };
const CUE = { drop: () => beep(90, .12, .09), shake0: () => beep(220, .08), shake1: () => beep(294, .08), shake2: () => beep(392, .1), open: q => { beep(70, .3, .1); [0, 4, 7, 12, 16, 19].slice(0, 3 + q).forEach((n, i) => setTimeout(() => beep(523 * 2 ** (n / 12), .16), 60 + i * 85)) }, show: () => showPrize() };
function openBox() { if (bag.coins < COST) return; const p = roll(bag.own); if (!p) return; try { sound = sound || new (window.AudioContext || window.webkitAudioContext)() } catch { } wake(); bag.coins -= COST; bag.own.push(p.id); fresh = p; keepBag(); $('prize').hidden = true; document.body.classList.add('show'); view.stage.open(p, (k, q) => CUE[k] && CUE[k](q)); if (still) view.stage.skip() }
function showPrize() { const p = fresh; $('prize').style.setProperty('--q', RANK[p.q][2]); $('pq').textContent = RANK[p.q][0]; $('pn').textContent = p.n; $('pwear').textContent = `ใส่ที่${SLOTS.find(([k]) => k === slot)[1]}`; $('pmore').hidden = bag.coins < COST || bag.own.length >= ALL.length; $('pmore').textContent = `เปิดอีกกล่อง (มี ${bag.coins.toLocaleString('en-US')} เหรียญ)`; $('prize').hidden = false; $('pwear').focus({ preventScroll: true }) }
const useCode = async () => {
  const E = $('code'), M = $('cmsg'); if (!E.value.trim()) { M.textContent = 'พิมพ์โค้ดก่อน'; E.focus(); return } const o = await redeem(E.value, bag.codes);
  if (bag.codes.includes(o.id)) return; if (o.no) { M.textContent = o.no === 'used' ? 'เครื่องนี้ใช้โค้ดนี้ไปแล้ว' : 'ไม่มีโค้ดนี้ ลองเช็กตัวสะกดอีกที'; E.select(); return }
  bag.codes.push(o.id); bag.coins = Math.min(WALLET, bag.coins + o.n); keepBag(); E.value = ''; E.blur(); M.textContent = `ได้ ${o.n.toLocaleString('en-US')} เหรียญแล้ว`; beep(784, .1); setTimeout(() => beep(1047, .16), 90);
};
$('cgo').onclick = useCode; $('code').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); useCode() } };
const endBox = s => { $('prize').hidden = true; document.body.classList.remove('show'); go(s) };
$('bopen').onclick = $('pmore').onclick = openBox; $('pkeep').onclick = () => endBox('box'); $('pwear').onclick = () => { bag.paint[slot] = fresh.id; keepBag(); endBox('garage') };
/* เมนูทีละหน้า: หน้าแรก > โหมด > ตั้งค่าแมตช์ > แผน auto */
const UPTO = { mode: 'home', setup: 'mode', auto: 'setup', opts: 'home', garage: 'home', box: 'garage' }, ROOM = ['garage', 'box']; let scr = 'home';
function go(s, key) {
  const was = scr; scr = s; $('menu').dataset.s = s; for (const e of $('menu').querySelectorAll('section')) e.hidden = e.dataset.s !== s; $('menu').scrollTop = 0; menuSync(); if (s === 'auto') preview(); else if (was === 'auto') bg(); if (ROOM.includes(s)) room(s); else if (view.stage) { view.room(0); view.dress(bag.paint); bg() }
  if (key) $('menu').querySelector('section:not([hidden]) :is(button,input):not([hidden])')?.focus({ preventScroll: true });
}
const back = key => { if (UPTO[scr]) go(UPTO[scr], key) };
const HUDS = ['bar', 'tools'], POPS = ['end', 'help', 'ver', 'pause'];
function clean() { for (const i of ['fr', 'fb', 'toast', 'call']) $(i).innerHTML = ''; $('tip').hidden = true }
function bg() { // ฉากหลังเมนู: บอตเล่นกันเอง
  if (keep()) mindBox(); pv = null; view.show = 0; view.foc = null; view.glide = 0;
  sim = new Sim({ ...cfg, mode: 'practice', opp: 'normal', ally: true, card: cfg.card || 2 }); sim.me.human = false; view.demo = true; view.load(sim); setCam('orbit'); view.orb = [-.75, .66, 6.7];
}
function home(s = 'home') { paused = false; bg(); document.body.classList.remove('play'); for (const i of [...HUDS, ...POPS]) $(i).hidden = true; clean(); $('menu').hidden = false; go(s) }
/* ดูแผน auto เป็นภาพ 3 มิติ: หุ่นวิ่งโปรแกรมจริงในสนามจริง เร็วสองเท่า จบแล้ววนใหม่ (การ์ดสุ่ม = เปลี่ยนการ์ดทุกรอบ) */
let pv = null; function preview(next) {
  const card = cfg.card || (next && pv ? pv.card % 6 + 1 : pv ? pv.card : 1), first = !pv; sim = new Sim({ ...cfg, mode: 'match', opp: 'off', card, learn: false }); sim.me.human = false; sim.skip(); pv = { card, end: 0, t: 0 }; view.demo = true; view.show = 1; view.load(sim); if (first) { view.snap = 1; setCam('orbit'); view.orb = [cfg.side * 1.3, .92, 3.5]; view.glide = 1 } view.foc = [cfg.side * .45, .12, sim.me.t * .42];
}
// ลำดับงานจริงในโปรแกรมที่หุ่นเขียนไว้: [งาน, ขั้นที่]
const jobs = P => P.map((p, i) => [{ sweep: 'mid', feed: 'ball', hook: 'drag' }[p.q[0]], i]).filter(j => j[0]);
function pvTick(dt) {
  const r = sim.me, P = r.prog; if (!P) return; const over = r.pc >= P.length || sim.phase !== 'auto', J = jobs(P), at = J.findIndex(([, i]) => i >= r.pc), t = r.t; if (!over) pv.t = 30 - sim.left;
  let c = 0; view.marks(J.map(([k, i], n) => [...(k === 'mid' ? [0, .34, P[i].c ?? sim.spot(r), .3, .16, .4] : k === 'ball' ? [0, .36, 0, .28, .6, .6] : [cfg.side * D.exch.x, .05, t * D.exch.z, D.exch.w, .1, D.exch.d]), k === 'drag' ? '×' + P[i].txt.match(/\d+/)[0] : ++c, over || i < r.pc ? 2 : n === at ? 1 : 0]));
  const got = sim.items.find(i => sim.inEx(i, r.s, t));
  const p = P[Math.min(r.pc, P.length - 1)], tx = over ? r.pc < P.length ? 'ทำไม่ทันใน 30 วิ' : got ? `จบแผน ได้โบนัส ×${got.val}` : 'จบแผน' : p.txt; $('ast').innerHTML = `<b>${pv.t.toFixed(1)}</b> / 30 วิ · การ์ด ${pv.card}<br>${tx}`;
  if (over && (pv.end += dt) > 2.2) preview(1);
}
const replan = () => { menuSync(); save(); preview() };
$('tdef').onclick = () => { $('tblock').value = AUTO.block; replan() };
function start() {
  readCfg(); cfg.tag = tagOf(); $('tno').value = cfg.no && cfg.tag[0].slice(2); { const { tag, ...o } = cfg; try { localStorage.setItem('sb3d', JSON.stringify(o)) } catch { } } played = true; try { sound = sound || new (window.AudioContext || window.webkitAudioContext)() } catch { }
  keep(); pv = null; view.show = 0; view.foc = null; view.glide = 0; sim = new Sim({ ...cfg, mind }); lockUi(); view.demo = false; view.load(sim); view.snap = 1; setCam('chase'); paused = false; keys.clear(); unlatch(); clean(); hold = null; was = null; document.body.classList.add('play');
  for (const i of ['menu', ...POPS]) $(i).hidden = true; for (const i of HUDS) $(i).hidden = false; const us = cfg.tag.join(' '), them = OPPN[cfg.opp] === OPPN.off ? OPPN.off : 'คู่แข่ง' + OPPN[cfg.opp]; $('nr').textContent = cfg.side < 0 ? us : them; $('nb').textContent = cfg.side > 0 ? us : them;
  document.activeElement.blur(); window.sim = sim; if (!tipped) { tipped = 1; toast(TIP()) } if (sim.mind && sim.mind.n) toast(`คู่แข่งจำวิธีเล่นของคุณได้จาก ${sim.mind.n} แมตช์`);
}
// พักเกม
const pause = on => { if (sim.phase === 'done' || view.demo) return; letGo(); $('pause').hidden = !on; paused = on; if (on) $('presume').focus() };
// เวอร์ชัน: เลขที่เล่นอยู่ รายการแก้ไข และเช็กกับเว็บว่ามีตัวใหม่กว่าหรือยัง (vnew = ข้อมูลตัวใหม่, vmsg = ผลเช็กล่าสุด)
let vnew = null, vmsg = 'กำลังเช็กเวอร์ชันใหม่…', vtold = 0, vlast = 0, vseen = 0; try { vseen = +localStorage.getItem('sb3d-seen') || 0 } catch { }
const vday = d => new Date(d + 'T12:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
function drawVer() {
  $('vchip').innerHTML = `<b>v${NAME}</b><span>${esc(LOG[0].t)}</span>${vseen < VERSION ? '<i>ใหม่</i>' : ''}`; $('vup').hidden = !vnew; if (vnew) $('vup').textContent = `อัปเดตเป็น v${ver(vnew.LOG[0])}: ${vnew.LOG[0].t}`;
  $('vtag').textContent = 'v' + NAME + (vnew ? ` · มี v${ver(vnew.LOG[0])} ใหม่ อัปเดตที่หน้าแรก` : ''); $('vtag').className = vnew ? 'w' : ''; $('vst').textContent = vmsg; $('vchk').textContent = vnew ? `อัปเดตเป็น v${ver(vnew.LOG[0])}` : 'เช็กเวอร์ชันใหม่';
}
const drawLog = () => { $('vlog').innerHTML = (vnew ? vnew.LOG : LOG).map((e, i) => `<details${i < 3 ? ' open' : ''}${e.v === VERSION ? ' class="cur"' : ''}><summary><b>${esc(ver(e))}</b><span>${esc(e.t)}${e.v === VERSION ? ' (กำลังเล่น)' : ''}</span><time datetime="${esc(e.d)}">${vday(e.d)}</time></summary><ul>${e.n.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>`).join('') };
async function checkVer() {
  vlast = Date.now(); const had = vnew && vnew.VERSION; try { const m = await import('./version.js?t=' + vlast); vnew = m.VERSION > VERSION ? m : null; vmsg = vnew ? `คุณเล่น v${NAME} อยู่ มี v${ver(m.LOG[0])} แล้ว` : `v${NAME} เป็นตัวล่าสุดแล้ว` } catch { vmsg = `คุณเล่น v${NAME} อยู่ (เช็กตัวใหม่ไม่ได้ ลองดูอินเทอร์เน็ต)` }
  drawVer(); if ((vnew && vnew.VERSION) !== had) drawLog(); if (vnew && vtold !== vnew.VERSION && !view.demo) { vtold = vnew.VERSION; toast(`มี v${ver(vnew.LOG[0])} แล้ว กลับหน้าแรกเพื่ออัปเดต`, 'w') }
}
// โหลดไฟล์ชุดใหม่ทับแคชก่อน แล้วค่อยเปิดหน้าใหม่ จึงไม่ต้องล้างแคชเอง
async function update() {
  const n = vnew.VERSION, q = '?v=' + n; for (const i of ['vup', 'vchk']) { $(i).disabled = true; $(i).textContent = 'กำลังอัปเดต…' }
  await Promise.race([Promise.all(['./', './' + q, ...['main', 'version', 'sim', 'view', 'field', 'parts', 'cad', 'paint', 'garage'].map(f => f + '.js' + q)].map(u => fetch(u, { cache: 'reload' }).catch(() => { }))), new Promise(r => setTimeout(r, 12000))]); location.replace(location.pathname + q);
}
$('vup').onclick = update; $('vchk').onclick = () => { if (vnew) return update(); vmsg = 'กำลังเช็กเวอร์ชันใหม่…'; drawVer(); checkVer() };
$('vchip').onclick = () => { drawLog(); $('ver').hidden = false; $('ver').scrollTop = 0; $('vclose').focus({ preventScroll: true }) }; $('vclose').onclick = () => { $('ver').hidden = true; vseen = VERSION; try { localStorage.setItem('sb3d-seen', VERSION) } catch { } drawVer(); $('vchip').focus() };
drawVer(); setInterval(() => { if (!document.hidden) checkVer() }, 6e5); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - vlast > 6e4) checkVer() });
const lockUi = () => document.body.classList.toggle('lock', sim.cfg.lock);
const mis = v => { $('mis').hidden = !v; $('bmis').setAttribute('aria-expanded', v) };
const table = s => `<table><tr><th>ภารกิจ<th>แดง<th>น้ำเงิน</tr>${MIS.map(([k, n]) => `<tr><td>${n}<td>${s[-1][k]}<td>${s[1][k]}</tr>`).join('')}</table>`;
const AIMS = { fort: 'ตะกร้าคู่แข่ง', x: 'เครื่องหมาย X', cube: 'บล็อกในช่อง MAKE' };
let sucks = true, spitT = 0;   // ดูดบล็อกเองตลอด กด K เพื่อหยุดหรือดูดต่อ
function press(k) {
  const r = sim.me; if (view.demo) return; if (r.mega && ['KeyG', 'KeyY', 'KeyX', 'Tab'].includes(k)) { if (r.mega.X) { toast('กำลังยกข้ามโต๊ะ — ข้ามให้เสร็จหรือถอยกลับก่อน'); return } if (k === 'Tab' && r.x * r.s < 0) { toast('หุ่นอยู่ฝั่งตรงข้าม — ยกข้ามกลับมาก่อนแล้วค่อยสลับ'); return } }
  if (k === 'Digit0') camHome(); if (k === 'KeyG') sim.phase === 'auto' || sim.grip(r); if (k === 'KeyY') sim.phase === 'auto' || sim.feed(r); if (k === 'KeyT') { { const A = Object.keys(AIMS); r.aim = A[(A.indexOf(r.aim) + 1) % 3]; toast((sim.cfg.lock ? 'เป้ายิง: ' : 'เล็ง: ') + AIMS[r.aim]); if (r.ammo) aimT = 2.5 } } if (k === 'KeyX') sim.phase === 'auto' || sim.towGrab(r);
  if (k === 'KeyB') { const t = Math.sign(r.z) || 1; if (!['manual', 'final', 'practice'].includes(sim.phase)) toast('ปล่อยลูกบอลได้หลังช่วงอัตโนมัติ'); else if (!sim.gate(r.s, t) && !sim.gate(r.s, -t)) toast('ดึงแผงกั้นครบทั้งสองจุดแล้ว') }
  if (k === 'KeyC') { sim.cfg.lock = !sim.cfg.lock; lockUi(); toast('ล็อกเป้ายิง: ' + (sim.cfg.lock ? 'เปิด' : 'ปิด')) } if (k === 'KeyN') sim.skip(); if (k === 'KeyK' && sim.phase !== 'auto') { sucks = !sucks; showLatch(); toast('ดูดบล็อกเอง: ' + (sucks ? 'เปิด' : 'ปิด')) }
  if (k === 'KeyV') { const a = Object.keys(CAMS); setCam(a[(a.indexOf(view.mode) + 1) % 4]); toast('กล้อง: ' + CAMS[view.mode]) }
  if (k === 'Tab') { unlatch(); const o = sim.robots.find(o => o.s === r.s && o !== r); if (o) { r.human = false; r.gen = null; o.human = true; o.gen = sim.phase === 'auto' ? o.gen : null; sim.me = o; toast('ขับหุ่น ' + (o.n + 1)) } else toast('ไม่มีหุ่นเพื่อนร่วมทีม') }
}
let padWas = [], turn = 0, aimT = 0;   // aimT: เวลาที่กล้องยังหันมองทางหัวยิง (แบบ 1 ข้างขวา แบบ 2 ด้านหน้า)
function input() {
  const r = sim.me, K = k => keys.has(k) || latch.has(k) ? 1 : 0; if (view.demo || sim.phase === 'auto' || !sim.running) return;
  let f = K('KeyW') - K('KeyS') - touch.y, l = K('KeyD') - K('KeyA') + touch.x, w = K('KeyQ') - K('KeyE'), fire = K('Space'), farK = K('KeyU'), upK = K('KeyL'), spitK = K('KeyH') || farK;
  turn = w ? Math.min(1, turn + DT / .4) : 0; if (!sim.cfg.lock) w *= .2 + .8 * turn; if (K('ShiftLeft')) w *= .3;   // แตะสั้นหมุนทีละนิดเพื่อเล็ง
  let gp = null; try { gp = [...navigator.getGamepads()].find(Boolean) } catch { } if (gp) { const z = i => { const v = gp.axes[i] || 0; if (Math.abs(v) < .12) { padOk[gp.id + i] = 1; return 0 } return padOk[gp.id + i] ? v : 0 }; f -= z(1); l += z(0); w -= z(2);   // แกนที่ค้างตั้งแต่ต่อจอย (ไม่เคยอยู่กลาง) ไม่นับ
    const B = gp.buttons.map(b => b.pressed);['KeyG', 'KeyB', 'KeyX', 'KeyT'].forEach((k, i) => { if (B[i] && !padWas[i]) press(k) }); if (B[15] && !padWas[15]) press('KeyH'); if (B[14] && !padWas[14]) press('KeyY'); const G = (i, k) => { if (!tog.has(k)) return B[i]; if (B[i] && !padWas[i]) flip(k); return false }; if (G(15, 'KeyH')) spitK = 1; if (G(11, 'KeyU')) farK = spitK = 1; if (G(10, 'KeyL')) upK = 1; if (B[5] && !padWas[5]) press('KeyK'); if (G(4, 'KeyJ')) { r.sweep = Math.max(r.sweep, r.sweep > 0 ? .15 : .5); r.jk = sim.t + .15 }; if (G(7, 'Space')) fire = 1; if (G(6, 'KeyZ')) aimT = .1; padWas = B }
  r.xf = f; const L = Math.max(1, Math.hypot(f, l)), v = SPEED.run * (K('ShiftLeft') ? (r.held || r.top ? .16 : .4) : 1); let a = view.mode === 'chase' ? r.h : Math.atan2(-(view.l.z - view.p.z), view.l.x - view.p.x); if (view.mode === 'top') a = Math.PI / 2;
  const c = Math.cos(a), n = Math.sin(a); f = f / L * v; l = l / L * v; sim.drive(r, f * c + l * n, -f * n + l * c, w * SPEED.turn);
  // เดินหน้าเข้าหอกลางโดยเยื้องเล็กน้อย: เลื่อนข้างเข้าแนวให้ที่ปัดกับก้ามข้างซ้ายสอดระหว่างเสา (เฉพาะตอนผู้เล่นไม่ได้สั่งสไลด์เอง)
  if (sim.cfg.assist && !r.twin && !r.mega && !r.held && f > .2 && Math.abs(l) < .05 && !w && view.mode === 'chase') { const x = r.b.position.x, g = Math.cos(r.h) > 0 ? 1 : -1, e = r.b.position.z * g, d = e > .085 ? e - .085 : e < .012 ? e - .012 : 0; if (d && Math.abs(d) < .25 && Math.abs(x) < .9 && Math.cos(r.h) * -Math.sign(x) > .97) r.cmd.vz -= g * Math.sign(d) * Math.min(.6, (Math.abs(d) + .01) * 6) }
  // หุ่นแบบ 2: เดินหน้าเข้าโต๊ะ เลื่อนข้างให้บล็อกในท้องตรงช่อง MAKE ที่ใกล้สุด (ไม่มีบล็อก = แค่หลบเสาหัวท้ายโต๊ะ) สไลด์ขวาเข้าหอกลาง เลื่อนให้ที่ปัดอยู่ระหว่างเสาหอ
  if (sim.cfg.assist && r.twin && !r.held && !r.row && !w && view.mode === 'chase') {
    const x = r.b.position.x, z = r.b.position.z, C = Math.cos(r.h), g = C > 0 ? 1 : -1; let d = 0;
    if (f > .1 && Math.abs(l) < .05 && C * -Math.sign(x) > .97 && Math.abs(x) < .75 && Math.abs(z) > .38 && Math.abs(z) < 1.24) { d = TABZ(z, g, true) - z; if (r.bay.length && !K('KeyJ')) { const o = [-1.13, -.91, -.69, -.47, .47, .69, .91, 1.13].map(q => TABZ(q - g * TWIN.lane, g, true) - z).sort((a, b) => Math.abs(a) - Math.abs(b))[0]; if (Math.abs(o) < .08) d = o } }
    else if (l > .1 && Math.abs(f) < .05 && Math.sin(r.h) * -Math.sign(x) > .97 && Math.abs(x) < .75 && Math.abs(z) < .30) { const k = Math.sign(x), v = z * k; d = (Math.max(TWALK[0], Math.min(TWALK[1], v)) - v) * k }
    if (Math.abs(d) > .0008 && Math.abs(d) < .18) r.cmd.vz += Math.sign(d) * Math.min(.45, Math.abs(d) * 7 + .004);
  }
  // ลิฟต์: กดค้าง = มอเตอร์เดินทันทีด้วยความเร็วคงที่ ปล่อย = หยุดตรงนั้นเลย ไม่ไหลต่อ
  const jog = K('KeyR') - K('KeyF');
  if (r.mega) r.mega.man = jog; else if (jog) { r.manualLift = 2; r.jog = 1; r.want = jog > 0 ? r.max : LOW } else if (r.jog) { r.jog = 0; r.want = r.lift }
  // ล้อดูดหมุนเองตลอด ไม่ต้องกด (K ปิดเปิดได้) H ค้าง = ปล่อยบล็อกออก แล้วพักดูดหนึ่งวิจะได้ไม่ดูดก้อนเดิมกลับ
  if (spitK) spitT = sim.t + 1; r.suck = sucks && !spitK && !(spitT > sim.t && spitT - sim.t <= 1); r.pass = !!spitK; r.far = !!farK; r.xk = !!upK; if (upK && !r.mega && !r.xt) toast('ขายกหุ่นข้ามฝั่งมีเฉพาะหุ่นแบบ 3'); r.xt = upK; if (r.push > 0 && r.out) sim.halt(r);
  if (K('KeyZ')) aimT = .1; if ((fire || r.trig > 0) && r.ammo) aimT = 1; if (fire) sim.shoot(r); if (K('KeyJ')) { r.sweep = Math.max(r.sweep, r.sweep > 0 ? .15 : .5); r.jk = sim.t + .15 }
}
// ชุดยิงมุมตายตัว 50°: บอกว่าต้องขยับเข้า/ออกเท่าไรจึงได้ระยะเป้า (ล็อกเป้า = ป้อมหรือ X ที่เลือก, ไม่ล็อก = ป้อมคู่แข่ง)
const reach = (r, long) => {
  const q = r.sol, n = AIMS[r.aim] || AIMS.fort; if (!q) return '50°'; if (q.none) return 'ไม่มีบล็อกในช่อง MAKE ให้ยิง'; const cm = Math.max(5, Math.round(Math.abs(q.miss) * 20) * 5), near = Math.abs(q.miss) < (sim.cfg.lock || r.aim !== 'fort' ? .01 : r.aim === 'fort' ? .22 : .07);
  const s = q.ok ? 'ได้ระยะ' : near ? 'หอกลางบัง ถอยออกหรือขยับข้าง' : (q.miss > 0 ? 'เข้าใกล้อีก ' : 'ถอยออก ') + cm + ' ซม.'; return !long ? s : q.ok ? `${n} ได้ระยะแล้ว ${sim.cfg.lock ? '' : Math.abs(q.yaw) > .04 ? `หัน${q.yaw > 0 ? 'ซ้าย' : 'ขวา'}อีก ${Math.max(1, Math.round(Math.abs(q.yaw) * 57.3))}° ` : 'ตรงเป้าแล้ว '}กด ${kn('Space')} ยิง` : `${n}: ${s}`
};
// ถือกรวยใกล้เสา: บอกว่ารูตรงหรือยัง ต้องขยับทางไหนอีกกี่เซนติเมตร (ไม่จัดให้เอง ผู้เล่นต้องเล็งและกดลงเอง)
const postHint = r => {
  const [d, k] = sim.overPost(r), i = r.held || r.top, P = i.ph || {}, p = i.p, c = Math.cos(r.h), n = Math.sin(r.h), x = k.x - p.x, z = k.z - p.z, f = x * c - z * n, l = x * n + z * c, low = p.y - .085, top = .413, cm = v => (Math.abs(v) * 100).toFixed(1);
  const way = [Math.abs(f) > .004 && `${f > 0 ? 'เดินหน้า' : 'ถอยหลัง'} ${cm(f)}`, Math.abs(l) > .004 && `${l > 0 ? 'สไลด์ขวา' : 'สไลด์ซ้าย'} ${cm(l)}`].filter(Boolean).join(' · ');
  if (r.twin && r.rk.q) return r.rk.go > sim.t ? 'กำลังส่งกรวยจากถาดมาต่อ — จอดนิ่งไว้' : 'กำลังส่งกรวยจากถาดไปที่ชุดพ่น'; if (r.twin && r.hd.m) return 'สายพานกำลังเลื่อนกรวย — รอแป๊บ'; if (P.home) return `กรวยลงสุดเสาแล้ว — กด ${kn('KeyG')} ปล่อย`; if (P.stuck) return `กรวยติดหัวเสา รูไม่ตรง — อย่ากดต่อ ค้าง ${kn('KeyR')} ยกขึ้นแล้วขยับ${way ? ': ' + way + ' ซม.' : 'ใหม่'}`; if (P.on && low < .39) return `รูสวมเสาแล้ว — ค้าง ${kn('KeyF')} ลดลงให้สุด`;
  if (low + r.max - r.lift < top) return `คีบกรวยสูงไป ยกไม่พ้นหัวเสา — วางลง ลดก้ามให้สุดแล้วคีบใหม่`; if (low < top) return `ถึงเสาแล้ว — ค้าง ${kn('KeyR')} ยกกรวยให้พ้นหัวเสา`;
  if (r.twin) return d <= CONE.ok ? `รูตรงเสาแล้ว — กด ${kn('KeyG')} พ่นลงเสา${r.held && r.top ? CONES - sim.cones(r.s, Math.sign(k.z)) > 1 ? 'พร้อมกัน 2 ใบ' : ' 1 ใบ (เสานี้เหลือที่ใบเดียว)' : ''}${r.rk.it && !(r.held && r.top && CONES - sim.cones(r.s, Math.sign(k.z)) < 2) ? ' แล้วกรวยในถาดเลื่อนมาต่อเอง' : ''}` : d > .25 ? `ถือกรวย — ${way.replace(/(\d+)\.\d/g, '$1')} ซม.` : `เล็งรูให้ตรงเสา — ${way} ซม.`;
  return d < .007 ? `รูตรงเสาแล้ว — ค้าง ${kn('KeyF')} กดลง` : d > .25 ? `ถือกรวย — ${way.replace(/(\d+)\.\d/g, '$1')} ซม.` : `เล็งรูให้ตรงเสา (ค้าง ${kn('ShiftLeft')} ให้ช้า) — ${way} ซม.`;
};
// กรวยล้มที่อยู่ใกล้หุ่น และวิธีใช้หุ่นตั้งมันขึ้นตามทิศที่ฐานหันอยู่
const fallen = r => { let b = null; for (const i of sim.items) if (sim.lying(i) && i.p.y < .2) { const d = Math.hypot(i.p.x - r.x, i.p.z - r.z); if (d < .62 && (!b || d < b[0])) b = [d, i] } return b && b[1] };
const tipHint = (r, i) => { const [f, l] = sim.loc(r, i.p.x, i.p.z), q = i.b.quaternion, ax = 2 * (q.x * q.y - q.w * q.z), az = 2 * (q.y * q.z + q.w * q.x), c = Math.cos(r.h), n = Math.sin(r.h), af = ax * c - az * n, al = ax * n + az * c, back = af > 0 ? `ถอยหลัง ${kn('KeyS')}` : `เดินหน้า ${kn('KeyW')}`, [gx, gz] = sim.gp(r, r.twin ? TWIN.reach : .29);
  if ((r.pr && r.pr.it === i) || (i.hk && i.hk.side === 3)) return Math.abs(af) > .7 * Math.hypot(ax, az) || i.hk ? `ก้ามทับกรวยแล้ว — ค้าง ${kn('KeyF')} ไว้แล้ว${back} ก้ามจะเกี่ยวขอบฐานพลิกกรวยตั้ง` : 'ก้ามทับกรวยแล้ว แต่กรวยนอนขวาง — ยกก้าม หมุนหุ่นให้ปลายกรวยชี้ไปทางหน้าหรือหลังหุ่นก่อน';
  if (Math.abs(af) > .75 && Math.hypot(i.p.x - gx, i.p.z - gz) < .13) return `กรวยล้มอยู่ใต้ก้าม — ค้าง ${kn('KeyF')} กดก้ามทับ แล้ว${back} กรวยจะพลิกตั้ง`;
  if (r.twin) return `กรวยล้ม — เอาก้ามข้างซ้ายไปทับให้ปลายกรวยชี้ไปทางหน้าหรือหลังหุ่น กด ${kn('KeyF')} ค้างแล้วถอย กรวยจะพลิกตั้ง`;
  if (af > .55) return `กรวยล้ม ฐานหันหาหน้าหุ่น — ${Math.abs(l) > .1 ? 'ขยับให้ตรงแล้ว' : ''}เดินหน้าช้า ๆ ให้ที่ปัดล่างกดขอบฐาน กรวยจะตั้ง`; if (af < -.6) return `กรวยล้ม ปลายหันหาหน้าหุ่น — อ้อมไปทางฐานแล้วเดินหน้าให้ที่ปัดล่างกดขอบฐาน หรือเอาก้ามไปทับ กด ${kn('KeyF')} แล้วถอย`; if (al < -.55 && l < 0) return `กรวยล้ม ฐานหันหาข้างซ้าย — สไลด์ซ้าย ล้อจะดึงฐานลงให้กรวยตั้ง`; return `กรวยล้ม — หันหน้าหุ่นเข้าหาฐานกรวยแล้วใช้ที่ปัดล่างตั้ง หรือเอาก้ามไปทับ กด ${kn('KeyF')} แล้วถอย` };
// หุ่นแบบ 2: บอกว่าบล็อกในช่องหน้าตรงช่อง MAKE หรือยัง บล็อกตรงหน้าดูดได้ไหม และเตือนให้หันข้างขวาเข้าหอตอนเก็บลูก
// หุ่นแบบ 2 ถือกรวยอยู่แต่ยังไม่ถึงเสา: บอกว่ามีกี่ใบ ทำอะไรต่อได้
const pairHint = r => {
  const n = (r.held ? 1 : 0) + (r.top ? 1 : 0), N = r.rk.it ? r.rk.top ? 2 : 1 : 0; if (r.hd.m) return r.hd.m === 'up' ? 'สายพานกำลังดูดกรวยขึ้นชั้นบน' : 'กำลังเลื่อนกรวยลงจากชั้นบน';
  if (n === 2) return N ? `มีกรวย ${n + N} ใบ — ขับไปที่เสา กด ${kn('KeyG')} พ่นลงพร้อมกัน 2 ใบ` : `ซ้อนครบคู่แล้ว — กด ${kn('KeyY')} เก็บคู่นี้เข้าถาดแล้วคีบเพิ่มได้ หรือขับไปพ่นลงเสา`; if (r.held) return `คีบกรวยแล้ว ถอยออกจากของรอบ ๆ ใบนี้จะขึ้นชั้นบนเอง — หรือกด ${kn('KeyY')} เก็บเข้าถาด`;
  return N === 1 ? `กรวยอยู่ชั้นบน 1 ใบ ในถาด 1 ใบ — กด ${kn('KeyY')} รวมเป็นคู่ หรือคีบอีกใบมาซ้อน` : `กรวยอยู่ชั้นบน 1 ใบ${N ? ' ในถาด 2 ใบ' : ''} — ลดก้ามแล้วกด ${kn('KeyG')} คีบอีกใบมาซ้อนข้างใต้`;
};
// กรวยใบริมโต๊ะ: ก้ามเลื่อนไปหาเอง บอกว่าต้องชิดเข้าหรือถอยให้ก้ามเลื่อนผ่านก่อน
const edgeHint = r => { const e = sim.edge(r); return r.sln > 0 ? `ก้ามเลื่อนไปหากรวยใบริมไม่ได้ ติดกรวยอยู่ — ${kn('KeyD')} ถอยออกข้างอีกนิด` : Math.abs(e.v - r.slx) < .024 && e.u < .262 ? `กรวยใบริมอยู่ในก้ามแล้ว — กด ${kn('KeyG')} คีบ` : `ก้ามเลื่อนไปหากรวยใบริมให้แล้ว — ${kn('KeyA')} สไลด์เข้าชิดโต๊ะ แล้วกด ${kn('KeyG')}` };
const twinHint = r => {
  const N = r.bay.length, c = Math.cos(r.h), face = Math.abs(c) > .97 && c * r.x < 0, right = Math.sin(r.h) * r.x < 0;
  if (N && face && Math.abs(r.x) < .36) { const i = r.bay[0], b = i.kind === 'letter' ? [sim.slotAt(r, TWIN.lane), i] : null;
    if (b && Math.abs(b[0]) < .16) return [Math.abs(b[0]) < .045 ? `ตัว ${b[1].ch} ตรงช่อง MAKE แล้ว — ค้าง ${kn('KeyH')} พ่น หรือ ${kn('KeyU')} พ่นข้ามฝั่ง` : `ตัว ${b[1].ch} ยังไม่ตรงช่อง MAKE — ${kn(b[0] * c > 0 ? 'KeyD' : 'KeyA')} สไลด์${b[0] * c > 0 ? 'ขวา' : 'ซ้าย'} ${Math.ceil(Math.abs(b[0]) * 100)} ซม.`] }
  if (!N && face && Math.abs(r.x) < .56 && Math.abs(r.z) < .22) return ['ที่ดูดลูกอยู่ข้างขวา — หันข้างขวาเข้าหอกลาง', 1];
  if (Math.abs(c) < .3 && Math.abs(r.x) < .50 && Math.abs(r.z) < .55 && sim.balls.some(b => b.st === 'dock' && b.p.y < .4 && b.p.x * r.x > 0)) return [right ? `ชิดหอกลางแล้ว ${kn('KeyW')} ${kn('KeyS')} เลียบไปช้า ๆ ที่ปัดข้างขวากวาดลูกขึ้นตะกร้า` : 'ข้างซ้ายเป็นก้าม ดูดลูกไม่ได้ — หมุนกลับหลัง เอาข้างขวาเข้าหอกลาง', 1];
  if (N < 8 && !r.suck && sim.nearIn(r)) return [`บล็อกอยู่หน้าช่องแล้ว แต่ปิดดูดไว้ — กด ${kn('KeyK')} เปิดดูด`, 1]; return N ? [`มีบล็อกในช่องหน้า ${N} ก้อน — ค้าง ${kn('KeyH')} พ่นออกข้างหน้า`, 1] : null;
};
// หุ่นแบบ 3: บอกว่าในตู้มีอะไร คู่ไหนกำลังจะลงช่อง และกรวยในหัวดูดหลัง
const megaHint = r => {
  const V = crossInfo(r); if (V) return [V.bl ? 'มีของหรือหุ่นขวางจุดลง — รอให้พ้นก่อน' : `กำลังยกข้ามโต๊ะ ${Math.round(V.k * 100)}% — ค้าง ${kn('KeyL')} ไปต่อ · ${kn('KeyS')} ย้อนกลับ`, 0]; if (r.xk && crossReady(r)) return ['กำลังจัดแนวชิดโต๊ะเพื่อยกข้าม — ค้างปุ่มไว้', 0]; if (r.x * r.s < 0 && r.mega.pin && !r.tow && !(aimT > 0)) return [`อยู่ฝั่งตรงข้าม — จะกลับ หันหน้าเข้าโต๊ะแล้วค้าง ${kn('KeyL')}`, 1];
  const M = r.mega, I = megaInfo(r), L = I.st.flat(), A = M.rel && M.rel.L.filter(q => q.it.mk === 'port' || q.it.mk === 'go').map(q => IT(q.it)).join(' กับ '); if (M.ins) return ['กำลังเสียบกรวยลงเสา — จอดนิ่งไว้', 0]; const Q = megaPinInfo(sim, r);
  if (Q) {
    if (Q.job) return [Q.job === 'pick' ? Q.st === 'in' ? `ค้าง ${kn('KeyW')} สอดงาเข้าใต้หมุด` : 'กำลังตักหมุด — รอสักครู่' : Q.st === 'up' ? 'ตั้งหมุดแล้ว — กำลังยกงากลับ' : Q.st === 'out' ? `ตั้งหมุดแล้ว — กด ${kn('KeyS')} ถอยให้งาพ้นหมุด` : `กำลังตั้งหมุด ${Q.n} อันพร้อมกัน — จอดนิ่งไว้`, 0]; if (Q.end && Q.n) return [Q.spot ? `ตั้งหมุด ${Q.n} อัน — ${kn('KeyW')} เดินหน้าชิดแท่น จะตั้งให้เอง` : 'แท่นไม่มีที่ว่างพอ — สไลด์ข้างหาที่ว่าง', 0];
    if (Q.shelf && Q.aim) return [r.suck ? `ตักหมุด${Q.two ? 'ทีละคู่' : ''} — หันหน้าเข้าชั้นข้างสนาม ค้าง ${kn('KeyW')} จะจัดแนวและตักให้เอง${Q.n ? ` (มีแล้ว ${Q.n})` : ''}` : `ปิดการตักไว้ — กด ${kn('KeyK')} เปิด`, 1]; if (Q.n && !(aimT > 0)) return [Q.left && Q.n < 8 ? `มีหมุด ${Q.n}/8 อัน — ไปตักที่ชั้นข้างสนามต่อ หรือไปตั้งที่แท่นท้ายสนาม` : `มีหมุด ${Q.n} อัน — ${Q.block ? 'ลากตะกร้าที่ขวางหน้าแท่นออก แล้ว' : ''}หันหน้าเข้าแท่นท้ายสนาม เดินหน้าชิดแท่น`, 1];
  }
  if (A && !M.rel.fl) return [`${A} ตรงช่องแล้ว — ${kn('KeyW')} เดินหน้าชิดโต๊ะ จะปล่อย${M.rel.L.length > 1 ? 'พร้อมกัน' : ''}เอง`, 0]; if (aimT > 0) return r.ammo ? null : ['ไม่มีบอล — เดินหน้าเข้ากลางหอกลาง หรือจอดใต้กล่องบนชั้นเพื่อรับบอล', 0];
  if (I.cones) return [`ดูดกรวยไว้ ${I.cones} ใบ — หันหลังให้เสาแล้วถอย ${kn('KeyS')} จะเสียบ${I.cones > 1 ? 'ทั้งคู่' : ''}ให้เอง`, 1]; if (L.length) return [`ในตู้มี ${L.join(' ')} (${I.n}/8) — ${L.some(c => !/×/.test(c)) ? 'เดินหน้าเข้าโต๊ะตรงช่องที่ว่าง จะปล่อยทีละคู่เอง' : `ค้าง ${kn('KeyH')} พ่นออกหน้าหุ่น`}`, 1];
  if (!r.suck && spitT < sim.t && sim.nearIn && r.ammo < 1) return [`ปิดดูดไว้ — กด ${kn('KeyK')} เปิดดูด`, 1]; return null;
};
const IT = i => i.kind === 'letter' ? 'ตัว ' + i.ch : i.kind === 'bonus' ? 'โบนัส ×' + i.val : i.kind === 'cone' ? 'กรวย' : 'หมุด';
// แถบคะแนน: เลขเด้งตอนได้แต้ม ใต้แถบบอกว่าได้จากอะไร เส้นใต้แถบ = ใครนำอยู่แค่ไหน
let hud = 0, was = null, hold = null; const SHORT = { ball: 'บอลเข้าป้อม', letter: 'บล็อกตัวอักษร', make: 'เรียง MAKE', pin: 'หมุด', cone: 'กรวย', x: 'เครื่องหมาย X', flag: 'ธงทีม', home: 'start area', pen: 'โทษ' }, chips = {};
function chip(s, k, d) { const id = s + k, o = chips[id], now = performance.now(), box = $(s < 0 ? 'fr' : 'fb'); if (o && now - o.t < 1100 && o.p.isConnected) { o.d += d; o.t = now } else { const p = document.createElement('p'); chips[id] = { d, t: now, p }; box.append(p); while (box.children.length > 3) box.firstChild.remove() } const c = chips[id]; c.p.innerHTML = `<b>${c.d > 0 ? '+' : '−'}${Math.abs(c.d)}</b>${SHORT[k]}`; c.p.className = c.d < 0 ? 'm' : ''; clearTimeout(c.x); if (!c.d) c.p.remove(); c.x = setTimeout(() => c.p.remove(), 2400) }
function setScore(s) { for (const [t, i] of [[-1, 'vr'], [1, 'vb']]) { const e = $(i), v = String(s[t].total); if (e.textContent === v) continue; const up = +v > +e.textContent; e.textContent = v; if (up) { e.classList.remove('up'); void e.offsetWidth; e.classList.add('up') } if (was) for (const [k] of MIS) { const d = s[t][k] - was[t][k]; if (d) { chip(t, k, d); if (d > 0 && t === sim.me.s) beep(880, .09) } } } was = { '-1': { ...s[-1] }, 1: { ...s[1] } }; const a = Math.max(0, s[-1].total) + 15, b = Math.max(0, s[1].total) + 15; $('lead').children[0].style.flexGrow = a / (a + b) * 2; $('lead').children[1].style.flexGrow = b / (a + b) * 2 }
let callT = 0; const call = (t, n) => { $('call').className = n ? 'n' : ''; $('call').innerHTML = `<b>${t}</b>`; clearTimeout(callT); callT = setTimeout(() => $('call').innerHTML = '', n ? 850 : 1500) };
const CALL = { auto: 'อัตโนมัติ', manual: 'บังคับเอง', modify: 'ปรับแต่งหุ่น', final: 'รอบสุดท้าย', settle: 'หมดเวลา' };
// คำแนะนำสั้นล่างจอ ขึ้นเฉพาะตอนที่ต้องทำอะไรต่อ (soft = บอกครั้งเดียวแล้วหายเอง)
function tip(a, soft) { if (!cfg.hint) a = ''; const now = performance.now(); if (soft && a) { if (!hold || hold.a !== a) hold = { a, t: now }; if (now - hold.t > 4500) a = '' } else if (!a && hold && now - hold.t > 9000) hold = null; if ($('tip').textContent !== a) $('tip').textContent = a; $('tip').hidden = !a }
function drawHud(dt) {
  for (const e of sim.ev) {
    if (view.demo) continue; if (e.type === 'score' && /แลก/.test(e.txt)) toast(`${SIDE(e.s)}${e.txt}`); if (e.type === 'pen') { toast(e.txt, 'w'); beep(160, .4) } if (e.type === 'info') toast(e.txt, 'w'); if (e.type === 'phase' && e.p === 'modify') keep();
    if (e.type === 'shot' && e.r === sim.me) beep(240, .05, .03); if (e.type === 'grab' && e.r === sim.me) beep(520, .05); if (e.type === 'spit' && e.r === sim.me) beep(330, .09, .04); if (e.type === 'thud') beep(90, .10, .06);
    if (e.type === 'phase') { beep(e.p === 'done' ? 330 : 660, .35); if (CALL[e.p]) call(CALL[e.p]); if (e.p === 'done') finish() }
  } sim.ev = []; if (pv) pvTick(dt); if (view.demo || sim.phase === 'done' || (hud -= dt) > 0) return; hud = .08;
  document.body.classList.toggle('tw2', !!sim.me.twin); document.body.classList.toggle('mg3', !!sim.me.mega); const s = sim.scores, r = sim.me, L = Math.max(0, Math.ceil(sim.left)), P = sim.phase, put = (i, t) => { if ($(i).textContent !== t) $(i).textContent = t }; setScore(s); put('ph', PH[P]); put('clock', P === 'practice' ? Math.floor(sim.t / 60) + ':' + String(Math.floor(sim.t % 60)).padStart(2, '0') : Math.floor(L / 60) + ':' + String(L % 60).padStart(2, '0')); $('clock').className = sim.running && P !== 'practice' && L <= 10 ? 'hot' : '';
  if (L !== drawHud.l) { if (P === 'manual' && L === 15) toast('อีก 15 วินาที ใกล้หมดช่วงบังคับเอง', 'w'); if (['ready', 'pre1', 'pre2'].includes(P) && L && L <= 3) { call(L, 1); beep(440, .08) } if (sim.running && P !== 'practice' && L <= 5 && L) beep(440, .08) } drawHud.l = L;
  if (!$('mis').hidden) $('mis').innerHTML = table(s);
  let a = '', soft = 0; const TW = r.twin && !r.held && !(aimT > 0) && twinHint(r), BAYS = r.bay.filter(b => sim.inBay(b)), at = Math.abs(r.x) < .62 && Math.abs(r.z) < .42 && r.lift > .02 && r.lift < .36 && !r.twin && !r.mega, touchy = document.body.classList.contains('touch');
  if (!sim.running || P === 'auto') { if (P === 'modify') a = touchy ? 'แตะ “ข้าม” เพื่อเริ่มรอบสุดท้ายเลย' : `กด ${kn('KeyN')} เพื่อเริ่มรอบสุดท้ายเลย` }
  else if (r.tow) { a = `กำลังลากป้อม — ${kn('KeyX')} เพื่อปล่อย`; soft = 1 } else if (r.mega) { const h = megaHint(r); if (h) [a, soft] = h; else if (aimT > 0) a = `บอล ${r.ammo} ลูก · ${reach(r, 1)}` } else if (at && !r.held) a = `ก้ามติดชั้นหอกลาง — ${kn('KeyR')} ยกให้พ้นก่อน`;
  else if (Math.abs(r.x) < .62 && Math.abs(r.x) > .3 && Math.abs(r.z) > .4 && Math.abs(r.z) < 1.2 && Math.abs(Math.cos(r.h)) > .97 && Math.cos(r.h) * r.x < 0 && Math.abs(TABZ(r.z, Math.sign(Math.cos(r.h)), r.twin) - r.z) > .015) { const g = Math.sign(Math.cos(r.h)), d = (TABZ(r.z, g, r.twin) - r.z) * g; a = `ชิดโต๊ะไม่สุด ติด${Math.abs(r.z) < .7 ? 'เสาหอกลาง' : 'ขาโต๊ะ'} — ${kn(d > 0 ? 'KeyD' : 'KeyA')} สไลด์${d > 0 ? 'ขวา' : 'ซ้าย'} ${Math.ceil(Math.abs(d) * 100)} ซม.` }
  else if ((r.held ? r.held.kind === 'cone' : r.top) && (sim.overPost(r) || [9])[0] < .6) a = postHint(r);
  else if (r.rk && r.rk.q) { a = r.rk.q === 'stow' ? 'กำลังเก็บกรวยเข้าถาด' : r.rk.go > sim.t ? 'กำลังส่งกรวยจากถาดมาต่อ — จอดนิ่งไว้' : 'กำลังส่งกรวยจากถาดไปที่ชุดพ่น'; soft = 1 } else if (r.rk && r.held && r.held.kind === 'cone') { a = pairHint(r); soft = 1 }
  else if (r.held) { a = `ถือ${IT(r.held)} — ${kn('KeyR')} ${kn('KeyF')} ยก/ลด ${kn('KeyG')} ปล่อย`; soft = 1 } else if (r.twin && (r.slg || r.sln) && sim.edge(r)) a = edgeHint(r); else if (TW) [a, soft = 0] = TW; else if (r.top) { a = pairHint(r); soft = 1 } else if (r.rk && r.rk.it) { a = `มีกรวยในถาด ${r.rk.top ? 2 : 1} ใบ — ถึงเสาแล้วส่งไปที่ชุดพ่นเอง หรือกด ${kn('KeyY')} ส่งเลย`; soft = 1 } else if (r.stuck) a = `ที่กันปิดไม่ได้ มีบล็อกบังอยู่ — ค้าง ${kn('KeyH')} ปล่อยออกต่อ หรือค้าง ${kn('KeyK')} ดูดกลับเข้ามา`;
  else if (!r.held && !BAYS.length && fallen(r)) a = tipHint(r, fallen(r)); else if (r.bay.length > BAYS.length && r.suck && !r.twin && BAYS.length < 3 && r.bay.some(b => !sim.inBay(b) && Math.abs(b.vl) < .03)) a = `บล็อกค้างที่ปากช่อง — สไลด์ซ้ายดันเข้าไปอีกนิด`; else if (!r.twin && !r.suck && BAYS.length < 3 && (r.bay.length > BAYS.length || sim.nearIn(r))) { a = `บล็อกอยู่หน้าปากช่อง แต่ปิดดูดไว้ — กด ${kn('KeyK')} เปิดดูด`; soft = 1 } else if (!r.twin && BAYS.some(b => Math.abs(b.sk || 0) > .1 && Math.abs(b.vl) < .03)) a = `บล็อกเข้าเบี้ยว ลงช่องไม่ได้ — ค้าง ${kn('KeyH')} ปล่อยออก แล้วดูดใหม่`;
  else if (aimT > 0) a = r.ammo ? `บอล ${r.ammo} ลูก · ${reach(r, 1)}` : `ไม่มีบอล — ${r.twin ? 'เอาข้างขวาของหุ่นเลียบ' : 'หน้าหุ่นชน'}หอกลาง หรือจอดใต้กล่องบนชั้นเพื่อรับบอล`; else if (BAYS.length) { a = `มีบล็อกในท้อง ${BAYS.length} ก้อน — ค้าง ${kn('KeyH')} ปล่อยออกข้างขวา`; soft = 1 }
  tip(a, soft);
}
/* ประกาศผล: นับทีละภารกิจให้คะแนนวิ่ง แล้วแถบสีผู้ชนะกวาดเต็มจอ คลิกเพื่อข้ามการนับ */
let tally = null; function finish() {
  const lr = keep(), s = sim.scores, me = sim.me.s, a = s[-1].total, b = s[1].total, w = a === b ? 0 : a > b ? -1 : 1, R = MIS.filter(([k]) => s[-1][k] || s[1][k]), top = Math.max(1, ...R.flatMap(([k]) => [Math.abs(s[-1][k]), Math.abs(s[1][k])])), t = sim.stat[me], E = $('end'); let n = 0, x = 0, y = 0;
  clean(); for (const i of [...HUDS, 'pause', 'help']) $(i).hidden = true; document.body.classList.remove('play'); E.className = 'sheet'; E.dataset.w = w < 0 ? 'r' : w ? 'u' : 'd'; E.hidden = false; $('rows').innerHTML = ''; $('eb').scrollTop = 0; $('et').textContent = 'กำลังนับคะแนน'; $('es').textContent = ''; $('er').textContent = $('eu').textContent = 0;
  $('est').innerHTML = `<span>ยิงเข้าป้อม <b>${t.hit} จาก ${t.shot} ลูก</b></span><span>การ์ด <b>${sim.card}</b></span>` + sim.pen[me].map(p => `<span>โทษ: ${esc(p.txt)} <b>−${p.v}</b></span>`).join('');
  $('elr').innerHTML = lr ? `<details><summary>คู่แข่งเรียนรู้อะไรจากคุณ (${mind.n} แมตช์)</summary><ul class="lr">${habits(mind).map(h => `<li>${h[0]} <span>→ ${h[1]}</span></li>`).join('')}</ul></details>` : '';
  const pay = w === me && cfg.mode === 'match' && PRIZE[cfg.opp] || 0; if (pay) { bag.coins = Math.min(WALLET, bag.coins + pay); keepBag() } $('tobox').hidden = bag.coins < COST || bag.own.length >= ALL.length;
  view.demo = true; view.yaw = view.pit = 0; view.zoom = 1; view.mode = 'orbit'; view.glide = 1; view.snap = 1; view.foc = [0, .2, 0]; view.orb = [w * .5, .62, 5.6]; paused = true;
  const row = () => { const [k, nm] = R[n++], p = s[-1][k], q = s[1][k], li = document.createElement('li'); li.innerHTML = `<b class="num">${p}</b><i style="--p:${Math.abs(p) / top * 100}%"></i><span>${SHORT[k]}</span><i style="--p:${Math.abs(q) / top * 100}%"></i><b class="num">${q}</b>`; li.title = nm; $('rows').append(li); $('er').textContent = x += p; $('eu').textContent = y += q };
  const won = () => {
    E.classList.add('won'); $('er').textContent = a; $('eu').textContent = b; $('et').textContent = w ? SIDE(w) + 'ชนะ' : 'เสมอ'; $('es').textContent = !w ? 'คะแนนเท่ากันพอดี' : cfg.opp === 'off' ? `นำอยู่ ${Math.abs(a - b)} คะแนน` : (w === me ? 'คุณชนะ' : 'คุณแพ้') + ` ห่างกัน ${Math.abs(a - b)} คะแนน`; if (pay) $('est').insertAdjacentHTML('afterbegin', `<span>ได้รับ <b class="num got">+${pay} เหรียญ</b></span>`);
    if (w) { const h = w === me ? sim.me : sim.robots.find(r => r.s === w), g = h ? [h.x, h.z] : [w * 1.4, .6]; view.party(w); view.foc = [g[0], .3, g[1]]; view.orb = [Math.atan2(-g[0], -g[1]) - .5, .42, 1.7] }   // กล้องวนรอบหุ่นผู้ชนะ
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(w === me || !w ? f : 392 - i * 45, .18), i * 130)); tally = null; $('again').focus({ preventScroll: true });
  };
  const step = all => { clearTimeout(tally?.x); if (still || all) { while (n < R.length) row(); won(); return } if (n < R.length) { row(); beep(440 + n * 40, .07); tally = { step, x: setTimeout(step, 420) } } else tally = { step, x: setTimeout(won, 450) } }; tally = { step, x: setTimeout(step, 700) };
}
/* เหตุการณ์ */
$('menu').addEventListener('input', e => { if (e.target.name === 'slot') { slot = e.target.value; trying = null; view.dress(bag.paint); drawBag(); return } if (e.target.name === 'apre') { cfg.auto.seq = PRE[+e.target.value][1]; } menuSync(); save(); if (pv) preview(); if (e.target.id === 'tno' || e.target.id === 'team') { if (e.target.id === 'tno' && /\D/.test(e.target.value)) e.target.value = cfg.no; view.rename(cfg.tag) } if (e.target.name === 'side' || e.target.name === 'card') bg() }); $('menu').addEventListener('submit', e => { e.preventDefault(); if (scr === 'setup') start(); else document.activeElement.blur() });
$('menu').addEventListener('click', e => { const b = e.target.closest('button'), key = !e.detail; if (!b) return; if (b.dataset.go) go(b.dataset.go, key); if (b.dataset.mode) { cfg.mode = b.dataset.mode; go('setup', key) } if ('back' in b.dataset) back(key) }); $('quick').onclick = start;
$('bcam').onclick = () => press('KeyV'); $('brec').onclick = camHome; $('bhelp').onclick = $('mkeys').onclick = () => { $('help').hidden = false }; $('hclose').onclick = () => { wait = null; drawKeys(); $('help').hidden = true }; $('bmenu').onclick = () => pause(true); $('presume').onclick = () => { pause(false); document.activeElement.blur() }; $('phome').onclick = $('tomenu').onclick = () => home(); $('again').onclick = $('pagain').onclick = start; $('tobox').onclick = () => home('box'); $('band').onclick = () => tally && tally.step(1); $('bmis').onclick = () => mis($('mis').hidden);
// กันปุ่มค้าง: บางครั้งเบราว์เซอร์ไม่ส่งสัญญาณปล่อยปุ่มมา (สลับภาษา สลับหน้าต่าง) หุ่นจะเดินเองไม่หยุด
// ปุ่มทิศตรงข้ามที่กดทีหลังชนะและปลดปุ่มเดิม ส่วนปุ่มที่เคยส่งสัญญาณกดซ้ำแล้วเงียบไปถือว่าปล่อยแล้ว
const OPP = { KeyW: 'KeyS', KeyS: 'KeyW', KeyA: 'KeyD', KeyD: 'KeyA', KeyQ: 'KeyE', KeyE: 'KeyQ', ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft', ArrowUp: 'ArrowDown', ArrowDown: 'ArrowUp' }; let lastKey = null;
function letGo() { keys.clear(); unlatch(); lastKey = null; touch.x = touch.y = 0; const i = $('pad').firstChild; if (i && i.style) i.style.transform = '' }
setInterval(() => { if (lastKey && lastKey.n > 2 && performance.now() - lastKey.t > 700) { keys.delete(lastKey.k); lastKey = null } }, 100);
addEventListener('keydown', e => {
  if (wait) return capture(e); if (e.code === 'Escape' && !$('help').hidden) { $('hclose').click(); return } if (e.code === 'Escape' && !$('ver').hidden) { $('vclose').click(); return } if (document.body.classList.contains('show')) { if (/^(Space|Enter|Escape)$/.test(e.code) && $('prize').hidden) { e.preventDefault(); view.stage.skip() } else if (e.code === 'Escape') $('pkeep').click(); return } if (e.code === 'Escape' && !$('menu').hidden) { back(1); return } if (e.code === 'Escape' && document.body.classList.contains('play')) { pause($('pause').hidden); return } if (tally && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); if (!e.repeat) tally.step(1); return } if (e.metaKey || e.ctrlKey || e.altKey) letGo(); if (view.demo || e.metaKey || e.ctrlKey) return;
  const k = act(e.code); if (!k || !$('end').hidden || !$('help').hidden || !$('pause').hidden) return; e.preventDefault(); wake(); document.body.classList.remove('touch'); const t = keyT = performance.now(); lastKey = { k, t, n: e.repeat && lastKey && lastKey.k === k ? lastKey.n + 1 : 0 }; if (tog.has(k)) { if (!e.repeat && !paused) flip(k) } else keys.add(k); keys.delete(OPP[k]); if (!e.repeat && !paused) press(k)
}); addEventListener('keyup', e => { lastKey = null; const k = act(e.code); if (k) keys.delete(k); if (/^(Alt|Meta|Control)/.test(e.code)) letGo() });
for (const n of ['blur', 'pagehide']) addEventListener(n, letGo); addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('#c,#pad,#btns')) e.preventDefault(); else letGo() }); document.addEventListener('visibilitychange', letGo);
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
// iPad ต่อคีย์บอร์ดได้: ปุ่มบนจอหลบเมื่อใช้คีย์บอร์ด และกลับมาเมื่อแตะจอโดยไม่ได้กดคีย์บอร์ดอยู่
addEventListener('pointerdown', e => { wake(); if (e.pointerType === 'touch' && performance.now() - keyT > 4000) document.body.classList.add('touch') }, true);
$('tools').addEventListener('click', e => { if (e.detail) document.activeElement.blur() });   // คลิกแล้วไม่ค้างโฟกัส กด Space ยิงต่อได้เลย
document.querySelectorAll('#btns button').forEach(b => { b.onpointerdown = e => { e.preventDefault(); const k = b.dataset.k; if (tog.has(k)) { if (!paused) flip(k) } else { b.classList.add('on'); keys.add(k) } if (!paused) press(k) }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => { if (tog.has(b.dataset.k)) return; b.classList.remove('on'); keys.delete(b.dataset.k) ; if (b.dataset.k === 'KeyK') showLatch() } });
{ const p = $('pad'), i = p.firstChild; const mv = e => { const q = p.getBoundingClientRect(), x = (e.clientX - q.left) / 66 - 1, y = (e.clientY - q.top) / 66 - 1, l = Math.max(1, Math.hypot(x, y)); touch.x = x / l; touch.y = y / l; i.style.transform = `translate(${touch.x * 41}px,${touch.y * 41}px)` }; p.onpointerdown = e => { p.setPointerCapture(e.pointerId); mv(e) }; p.onpointermove = e => { if (p.hasPointerCapture(e.pointerId)) mv(e) }; p.onpointerup = p.onpointercancel = p.onlostpointercapture = () => { touch.x = touch.y = 0; i.style.transform = '' } }
// กล้อง: ลากเมาส์หรือนิ้วเดียว = หัน, กาง/หุบสองนิ้ว = ซูม, แตะหรือคลิกสองครั้ง = กลับที่เดิม
const c = $('c'), pts = new Map(); let tapT = 0, moved = 0, pinch = 0; c.onpointerdown = e => { if (document.body.classList.contains('show') && $('prize').hidden) view.stage.skip(); if (!pts.size) moved = 0; pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; c.setPointerCapture(e.pointerId) };
c.onpointerup = c.onpointercancel = c.onlostpointercapture = e => { if (!pts.delete(e.pointerId)) return; pinch = 0; if (e.type !== 'pointerup' || pts.size || moved > 10) return; const t = performance.now(); if (t - tapT < 350) { camHome(); tapT = 0 } else tapT = t };
c.onpointermove = e => { const o = pts.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1], k = e.pointerType === 'touch' ? 1.4 : 1; o[0] = e.clientX; o[1] = e.clientY; if (pts.size < 2) { moved += Math.abs(dx) + Math.abs(dy); rot(dx * k, dy * k); return } moved = 99; const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) setZoom(view.zoom * pinch / Math.max(20, d)); pinch = Math.max(20, d) };
// แทร็กแพด Mac / Magic Mouse ส่งค่าเลื่อนเป็นจำนวนเต็มพิกเซล (ล้อเมาส์จริงเป็นเศษ 4.0002): ปัดสองนิ้ว = หันกล้อง, หุบ/กางนิ้ว = ซูม
c.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) setZoom(view.zoom * Math.exp(Math.max(-30, Math.min(30, e.deltaY)) * .01)); else if (MAC && !e.deltaMode && (e.deltaX || Number.isInteger(e.deltaY))) rot(-e.deltaX, -e.deltaY); else setZoom(view.zoom * (1 + e.deltaY * .001)) }, { passive: false });
{ let z = 1; for (const n of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(n, e => { e.preventDefault(); if (view.demo || pts.size) return; if (n === 'gesturestart') z = view.zoom; else if (n === 'gesturechange') setZoom(z / e.scale) }, { passive: false }) }   // Safari
const camKeys = dt => { const h = k => keys.has(k) ? 1 : 0, x = h('ArrowRight') - h('ArrowLeft'), y = h('ArrowUp') - h('ArrowDown'), z = h('Minus') - h('Equal'); if (x || y) rot(x * dt * 300, y * dt * 220); if (z) setZoom(view.zoom * Math.exp(z * dt * 1.4)) };
let last = 0; const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
  if (!paused && sim.phase !== 'done' && !view.stage) { acc += pv ? dt * 2 : dt; const lim = performance.now() + 24; while (acc >= DT) { input(); sim.tick(); acc -= DT; if (performance.now() > lim) { acc = 0; break } } }
  if (!view.demo) { camKeys(dt); $('brec').hidden = !(Math.abs(view.yaw) > .02 || Math.abs(view.pit) > .02 || Math.abs(view.zoom - 1) > .02) }
  if (view.demo && !still && !pts.size) view.orb[0] += dt * (pv ? .02 : tally || !$('end').hidden ? .12 : .05); drawHud(dt); aimT = Math.max(0, aimT - dt); view.aim = !view.demo && aimT > 0 && sim.running && sim.phase !== 'auto'; view.draw(dt, !$('end').hidden ? [0, innerHeight * .25] : document.body.classList.contains('show') ? [0, innerHeight * .10] : view.demo ? (innerWidth > 760 ? [-210, 0] : [0, innerHeight * .3]) : document.body.classList.contains('touch') && innerHeight > innerWidth ? [0, innerHeight * .07] : [0, 0]);
}
await Promise.race([Promise.all(['700 40px "Chakra Petch"', '600 16px "IBM Plex Sans Thai"'].map(f => document.fonts.load(f, 'MAKE ก'))), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
window.view = view; home(); $('load').remove(); requestAnimationFrame(frame); checkVer();
