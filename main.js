// หน้าจอ ปุ่มบังคับ และวงรอบเกม
import { Sim, TABZ, DT, TASKS, AUTO, PHASES, LOW, SPEED, recall, calm } from './sim.js';
import { View } from './view.js';
import { CARDS, D } from './field.js';
import { VERSION, LOG } from './version.js';
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
const PH = { ready: 'เตรียมตัว', auto: 'อัตโนมัติ', exchange: 'แลกโบนัส', pre1: 'เตรียมบังคับเอง', manual: 'บังคับเอง', modify: 'ปรับแต่งหุ่น', pre2: 'เตรียมรอบสุดท้าย', final: 'รอบสุดท้าย', settle: 'นับคะแนน', done: 'จบแมตช์', practice: 'ซ้อมอิสระ' };
const MIS = [['ball', 'ขว้างแม่นยำ (ลูกละ 10)'], ['letter', 'ลูกบาศก์ตัวอักษร (30)'], ['make', 'เรียง MAKE (ด้านละ 50)'], ['pin', 'หมุด (10 / 20 / 30)'], ['cone', 'กรวย (30)'], ['x', 'เครื่องหมาย X (30)'], ['flag', 'ธงทีม (50)'], ['home', 'เข้า start area (ตัวละ 50)'], ['pen', 'โทษ']];
// เบราว์เซอร์หยิบ index.html เก่าจากแคชมาใช้กับไฟล์ใหม่: เปิดหน้าใหม่ด้วยเลขเวอร์ชันหนึ่งครั้ง
if (!$('vchip') && !location.search.includes('v=' + VERSION)) { location.replace(location.pathname + '?v=' + VERSION); await new Promise(() => { }) }
// ปุ่มบังคับ: ตัวแรกคือรหัสคำสั่ง (ปุ่มเดิม) ผู้เล่นเปลี่ยนปุ่มจริงได้ เก็บใน localStorage
const KEYS = [['KeyW', 'เดินหน้า'], ['KeyS', 'ถอยหลัง'], ['KeyA', 'สไลด์ซ้าย'], ['KeyD', 'สไลด์ขวา'], ['KeyQ', 'หมุนซ้าย'], ['KeyE', 'หมุนขวา'], ['ShiftLeft', 'กดค้าง: ช้าลง เล็งละเอียด (ถือของ: ช้ามาก)'], ['Space', 'ยิงลูกบอล (ค้างเพื่อยิงต่อ)'], ['KeyG', 'หุบก้ามคีบ / ปล่อยของ (กรวย: เล็งรูให้ตรงเสาเอง)'], ['KeyK', 'กดค้าง: ดูดบล็อก / ล้อข้างซ้ายตั้งกรวยล้ม'], ['KeyH', 'กดค้าง: หมุนเหมือนปุ่มดูด แต่ลดที่กั้นลง บล็อกวิ่งออกข้างขวา'], ['KeyJ', 'กดค้าง: ลดที่ปัดบนลงปัดของ'], ['KeyX', 'ลาก / ปล่อยป้อมฝั่งเรา'], ['KeyB', 'ปล่อยบอลจากชั้นทรัพยากร'], ['KeyR', 'ยกก้าม'], ['KeyF', 'ลดก้าม (ถือกรวย: กดเสียบลงเสา / กรวยล้ม: กดทับแล้วถอยให้ตั้ง)'], ['KeyC', 'เปิดปิดล็อกเป้ายิง'], ['KeyT', 'สลับเป้า (เมื่อล็อกเป้า)'], ['Tab', 'สลับหุ่นในทีม'], ['KeyZ', 'กดค้าง: กล้องหันมองข้างขวาเพื่อเล็งยิง'], ['KeyV', 'เปลี่ยนมุมกล้อง'], ['ArrowLeft', 'กดค้าง: หันกล้องไปทางซ้าย'], ['ArrowRight', 'กดค้าง: หันกล้องไปทางขวา'], ['ArrowUp', 'กดค้าง: ยกกล้องสูงขึ้น'], ['ArrowDown', 'กดค้าง: ลดกล้องลงต่ำ'], ['Equal', 'กดค้าง: ซูมเข้า'], ['Minus', 'กดค้าง: ซูมออก'], ['Digit0', 'กล้องกลับที่เดิม'], ['KeyN', 'ข้ามช่วงเตรียมตัว']];
let bind = {}, wait = null; const defBind = () => Object.fromEntries(KEYS.map(([k]) => [k, k]));
{ bind = defBind(); let o = {}; try { o = JSON.parse(localStorage.getItem('sb3d-keys') || '{}') || {} } catch { } for (const [k] of KEYS) if (typeof o[k] === 'string') bind[k] = o[k]; for (const [k] of KEYS) if (!o[k] && KEYS.some(([j]) => j !== k && bind[j] === k)) bind[k] = ['KeyK', 'KeyL', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'KeyY', 'BracketLeft', 'BracketRight', 'Semicolon', 'Quote', 'Comma', 'Period', 'Slash', ...'123456789'].map(c => c.length > 1 ? c : 'Digit' + c).find(c => !Object.values(bind).includes(c)) || k;   // คำสั่งใหม่ที่ผู้เล่นเก่ายังไม่มี ถ้าปุ่มตั้งต้นถูกใช้ไปแล้วหาปุ่มว่างให้
  if (new Set(Object.values(bind)).size < KEYS.length) bind = defBind() }
// คำสั่งที่ต้องกดค้าง ผู้เล่นเลือกเป็น toggle ได้: กดครั้งเดียวเปิด กดอีกครั้งปิด (tog = ที่ตั้งไว้, latch = ที่เปิดค้างอยู่ตอนนี้)
const HOLD = [['KeyK', 'ดูดบล็อก'], ['KeyH', 'เปิดที่กั้น ปล่อยบล็อกออก'], ['Space', 'ยิงลูกบอล'], ['KeyJ', 'ปัดของด้วยที่ปัดบน'], ['ShiftLeft', 'เดินช้า เล็งละเอียด'], ['KeyZ', 'กล้องมองข้างขวา']], latch = new Set(); let tog = new Set();
try { tog = new Set(JSON.parse(localStorage.getItem('sb3d-toggle') || '[]').filter(k => HOLD.some(([h]) => h === k))) } catch { }
const showLatch = () => document.querySelectorAll('#btns button').forEach(b => { if (tog.has(b.dataset.k)) b.classList.toggle('on', latch.has(b.dataset.k)) }), unlatch = () => { latch.clear(); showLatch() };
const flip = k => { const on = !latch.has(k); if (on) { latch.add(k); if (k === 'KeyK') latch.delete('KeyH'); if (k === 'KeyH') latch.delete('KeyK') } else latch.delete(k); showLatch(); toast(HOLD.find(([h]) => h === k)[1] + ': ' + (on ? 'เปิด' : 'ปิด')) };   // ดูดกับพ่นเปิดพร้อมกันไม่ได้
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
$('prog').innerHTML = `<div class="seg">${Object.entries(TASKS).map(([k, v]) => `<label><input type="radio" name="afirst" value="${k}">${v} ก่อน</label>`).join('')}</div>` + [['tblock', 'ปัดบล็อกบนโต๊ะ ครั้งละ', .3, 3, .1], ['tballs', 'ปัดบอลที่หอกลาง นาน', 1, 15, .5]].map(([i, v, a, b, s]) => `<label for="${i}">${v}<input type="range" id="${i}" min="${a}" max="${b}" step="${s}"><output id="${i}o"></output></label>`).join('') + '<p class="fine">หุ่นเพื่อนร่วมทีมทำอีกงานหนึ่งเสมอ แล้วสลับงานกันเมื่องานนั้นว่าง</p>';
let cfg = { mode: 'match', side: -1, card: 0, opp: 'normal', ally: true, learn: true, assist: true, lock: false, no: '', team: '', auto: { ...AUTO } };
try { cfg = { ...cfg, ...JSON.parse(localStorage.getItem('sb3d') || '{}') } } catch { }
delete cfg.prog; cfg.auto = { ...AUTO, ...cfg.auto }; if (!TASKS[cfg.auto.first]) cfg.auto.first = AUTO.first;
const pickR = (n, v) => { const e = document.querySelector(`[name=${n}][value="${v}"]`); if (e) e.checked = true }, getR = n => document.querySelector(`[name=${n}]:checked`).value;
const digits = v => String(v || '').replace(/\D/g, '').slice(0, 4);   // เลขทีม: พิมพ์ CH001 หรือ 1 ก็ได้ เก็บเฉพาะตัวเลข
for (const n of ['mode', 'side', 'card', 'opp']) pickR(n, cfg[n]); $('ally').checked = cfg.ally; $('learn').checked = cfg.learn !== false; $('assist').checked = cfg.assist; $('lock').checked = cfg.lock; $('tno').value = digits(cfg.no); $('team').value = String(cfg.team || '').slice(0, 14); pickR('afirst', cfg.auto.first); $('tblock').value = cfg.auto.block; $('tballs').value = cfg.auto.balls;
const tagOf = () => ['CH' + (cfg.no || '1').padStart(3, '0'), cfg.team || 'TEAM1'];   // เว้นว่าง = CH001 TEAM1
const readCfg = () => cfg = { mode: getR('mode'), side: +getR('side'), card: +getR('card'), opp: getR('opp'), ally: $('ally').checked, learn: $('learn').checked, assist: $('assist').checked, lock: $('lock').checked, no: digits($('tno').value), team: $('team').value.trim(), auto: { first: getR('afirst'), block: +$('tblock').value, balls: +$('tballs').value } };
const menuSync = () => { readCfg(); cfg.tag = tagOf(); for (const i of ['tblock', 'tballs']) $(i + 'o').textContent = (+$(i).value).toFixed(1) + ' วิ'; $('fprog').hidden = cfg.mode !== 'match'; mindBox(); const c = CARDS[cfg.card - 1]; $('prev').innerHTML = (c || Array(8).fill('?')).map((v, i) => (i === 4 ? '<i class="g"></i>' : '') + `<i class="${v === 'c' ? 'c' : ''}">${v === 'c' ? 'กรวย' : v === '?' ? '?' : '×' + v}</i>`).join('') };
const padOk = {}; let sim, acc = 0, paused = false, sound = null; const view = new View($('c')), keys = new Set(), touch = { x: 0, y: 0 };
const CAMS = { chase: 'ตามหุ่น', driver: 'ผู้ขับข้างสนาม', top: 'ด้านบน', orbit: 'หมุนอิสระ' };
const MAC = /Mac|iP(hone|ad|od)/.test(navigator.platform || navigator.userAgent), wake = () => { if (sound && sound.state !== 'running' && sound.resume) sound.resume().catch(() => { }) };   // iOS พักเสียงเมื่อสลับแอป
let tipped = 0, keyT = -9e9; const TIP = () => document.body.classList.contains('touch') ? 'ลากนิ้วบนสนาม = หันกล้อง, กางสองนิ้ว = ซูม, แตะสองครั้ง = กล้องกลับที่เดิม' : (MAC ? 'ปัดสองนิ้วบนแทร็กแพด' : 'ลากเมาส์') + ` หรือกด ${kn('ArrowLeft')} ${kn('ArrowRight')} = หันกล้อง, ${kn('Digit0')} = กล้องกลับที่เดิม`;
const beep = (f, d = .12, v = .05) => { if (!sound) return; const o = sound.createOscillator(), g = sound.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(v, sound.currentTime); g.gain.exponentialRampToValueAtTime(.0001, sound.currentTime + d); o.connect(g).connect(sound.destination); o.start(); o.stop(sound.currentTime + d) };
const toast = (txt, c = '') => { const p = document.createElement('p'); p.textContent = txt; p.className = c; $('toast').append(p); while ($('toast').children.length > 3) $('toast').firstChild.remove(); setTimeout(() => p.remove(), c === 'w' ? 4200 : 2200) };
const rot = (dx, dy) => { if (view.mode === 'orbit') { view.orb[0] -= dx * .006; view.orb[1] = Math.max(.08, Math.min(1.5, view.orb[1] + dy * .006)) } else { view.yaw -= dx * .006; view.pit = Math.max(-.7, Math.min(1.5, view.pit + dy * .006)) } }, setZoom = z => view.zoom = Math.max(.4, Math.min(2.2, z));
const camHome = () => { if (view.demo) return; view.yaw = view.pit = 0; view.zoom = 1; if (view.mode === 'orbit') view.orb = [-.9, .75, 6.2] };
const setCam = m => { view.mode = m; view.yaw = view.pit = 0; view.zoom = 1; $('bcam').textContent = 'มุมกล้อง: ' + CAMS[m] };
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
const mindBox = () => { const on = $('learn').checked, f = getR('mode') === 'match' && getR('opp') !== 'off'; $('mbox').hidden = !on || !f; $('mclr').hidden = !mind; $('mclr').textContent = 'ล้างความจำคู่แข่ง'; armed = 0; $('mtxt').textContent = mind ? `คู่แข่งจำคุณได้จาก ${mind.n} แมตช์: ${habits(mind).map(h => h[0]).join(', ')}` : 'ยังไม่มีความจำ เล่นจบช่วงบังคับเองหนึ่งครั้ง คู่แข่งจะเริ่มจำวิธีเล่นของคุณ' };
$('mclr').onclick = () => { if (!armed) { armed = 1; $('mclr').textContent = 'กดอีกครั้งเพื่อล้าง'; return } mind = null; try { localStorage.removeItem('sb3d-mind') } catch { } mindBox() };
function demo() { // ฉากหลังเมนู: บอตเล่นกันเอง
  if (keep()) mindBox();
  sim = new Sim({ ...cfg, mode: 'practice', opp: 'normal', ally: true, card: cfg.card || 2 }); sim.me.human = false; view.demo = true; view.load(sim); setCam('orbit'); view.orb = [-.75, .66, 6.7];
  document.body.classList.remove('play'); for (const i of ['bar', 'tools', 'st', 'end', 'help', 'ver']) $(i).hidden = true; $('menu').hidden = false; $('toast').innerHTML = '';
}
function start() {
  readCfg(); try { localStorage.setItem('sb3d', JSON.stringify(cfg)) } catch { } cfg.tag = tagOf(); $('tno').value = cfg.no && cfg.tag[0].slice(2); try { sound = sound || new (window.AudioContext || window.webkitAudioContext)() } catch { }
  keep(); sim = new Sim({ ...cfg, mind }); lockUi(); view.demo = false; view.load(sim); view.snap = 1; setCam('chase'); paused = false; keys.clear(); unlatch(); document.body.classList.add('play');
  for (const i of ['menu', 'end', 'help']) $(i).hidden = true; for (const i of ['bar', 'tools', 'st']) $(i).hidden = false; if (innerWidth < 760 || innerHeight < 620) mis(false); document.activeElement.blur(); window.sim = sim; if (!tipped) { tipped = 1; toast(TIP()) } if (sim.mind && sim.mind.n) toast(`คู่แข่งจำวิธีเล่นของคุณได้จาก ${sim.mind.n} แมตช์`);
}
// เวอร์ชัน: เลขที่เล่นอยู่ รายการแก้ไข และเช็กกับเว็บว่ามีตัวใหม่กว่าหรือยัง (vnew = ข้อมูลตัวใหม่, vmsg = ผลเช็กล่าสุด)
let vnew = null, vmsg = 'กำลังเช็กเวอร์ชันใหม่…', vtold = 0, vlast = 0, vseen = 0; try { vseen = +localStorage.getItem('sb3d-seen') || 0 } catch { }
const vday = d => new Date(d + 'T12:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
function drawVer() {
  $('vchip').innerHTML = `<b>เวอร์ชัน ${VERSION}</b><span>${esc(LOG[0].t)}</span><i>${vseen < VERSION ? 'ใหม่' : 'ดูที่แก้'}</i>`; $('vup').hidden = !vnew; if (vnew) $('vup').textContent = `มีเวอร์ชัน ${vnew.VERSION} แล้ว: ${vnew.LOG[0].t} — กดเพื่ออัปเดต`;
  $('vtag').textContent = 'v' + VERSION + (vnew ? ` · มี v${vnew.VERSION} ใหม่ อัปเดตที่เมนู` : ''); $('vtag').className = vnew ? 'w' : ''; $('vst').textContent = vmsg; $('vchk').textContent = vnew ? `อัปเดตเป็นเวอร์ชัน ${vnew.VERSION}` : 'เช็กเวอร์ชันใหม่';
}
const drawLog = () => { $('vlog').innerHTML = (vnew ? vnew.LOG : LOG).map((e, i) => `<details${i < 3 ? ' open' : ''}${e.v === VERSION ? ' class="cur"' : ''}><summary><b>เวอร์ชัน ${+e.v}</b><span>${esc(e.t)}${e.v === VERSION ? ' (กำลังเล่น)' : ''}</span><time datetime="${esc(e.d)}">${vday(e.d)}</time></summary><ul>${e.n.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>`).join('') };
async function checkVer() {
  vlast = Date.now(); const had = vnew && vnew.VERSION; try { const m = await import('./version.js?t=' + vlast); vnew = m.VERSION > VERSION ? m : null; vmsg = vnew ? `คุณเล่นเวอร์ชัน ${VERSION} อยู่ มีเวอร์ชัน ${m.VERSION} แล้ว` : `เวอร์ชัน ${VERSION} เป็นตัวล่าสุดแล้ว` } catch { vmsg = `คุณเล่นเวอร์ชัน ${VERSION} อยู่ (เช็กตัวใหม่ไม่ได้ ลองดูอินเทอร์เน็ต)` }
  drawVer(); if ((vnew && vnew.VERSION) !== had) drawLog(); if (vnew && vtold !== vnew.VERSION && !view.demo) { vtold = vnew.VERSION; toast(`มีเวอร์ชัน ${vtold} แล้ว กลับเมนูเพื่ออัปเดต`, 'w') }
}
// โหลดไฟล์ชุดใหม่ทับแคชก่อน แล้วค่อยเปิดหน้าใหม่ จึงไม่ต้องล้างแคชเอง
async function update() {
  const n = vnew.VERSION, q = '?v=' + n; for (const i of ['vup', 'vchk']) { $(i).disabled = true; $(i).textContent = 'กำลังอัปเดต…' }
  await Promise.race([Promise.all(['./', './' + q, ...['main', 'version', 'sim', 'view', 'field', 'parts', 'cad'].map(f => f + '.js' + q)].map(u => fetch(u, { cache: 'reload' }).catch(() => { }))), new Promise(r => setTimeout(r, 12000))]); location.replace(location.pathname + q);
}
$('vup').onclick = update; $('vchk').onclick = () => { if (vnew) return update(); vmsg = 'กำลังเช็กเวอร์ชันใหม่…'; drawVer(); checkVer() };
$('vchip').onclick = () => { drawLog(); $('ver').hidden = false; $('ver').scrollTop = 0; $('vclose').focus({ preventScroll: true }) }; $('vclose').onclick = () => { $('ver').hidden = true; vseen = VERSION; try { localStorage.setItem('sb3d-seen', VERSION) } catch { } drawVer(); $('vchip').focus() };
drawVer(); setInterval(() => { if (!document.hidden) checkVer() }, 6e5); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - vlast > 6e4) checkVer() });
const lockUi = () => document.body.classList.toggle('lock', sim.cfg.lock);
const mis = v => { $('mis').hidden = !v; $('bmis').textContent = document.body.classList.contains('touch') ? 'คะแนน' : v ? 'ซ่อนคะแนนรายภารกิจ' : 'คะแนนรายภารกิจ'; $('bmis').setAttribute('aria-expanded', v) };
const table = s => `<table><tr><th>ภารกิจ<th class="r">แดง<th class="u">น้ำเงิน</tr>${MIS.map(([k, n]) => `<tr><td>${n}<td class="r">${s[-1][k]}<td class="u">${s[1][k]}</tr>`).join('')}</table>`;
function press(k) {
  const r = sim.me; if (view.demo) return;
  if (k === 'Digit0') camHome(); if (k === 'KeyG') sim.phase === 'auto' || sim.grip(r); if (k === 'KeyT') { if (sim.cfg.lock) r.aim = r.aim === 'fort' ? 'x' : 'fort'; else toast('ล็อกเป้าปิดอยู่ — กด ' + kn('KeyC') + ' เพื่อเปิด') } if (k === 'KeyX') sim.phase === 'auto' || sim.towGrab(r);
  if (k === 'KeyB') { const t = Math.sign(r.z) || 1; if (!['manual', 'final', 'practice'].includes(sim.phase)) toast('ปล่อยลูกบอลได้หลังช่วงอัตโนมัติ'); else if (!sim.gate(r.s, t) && !sim.gate(r.s, -t)) toast('ดึงแผงกั้นครบทั้งสองจุดแล้ว') }
  if (k === 'KeyC') { sim.cfg.lock = !sim.cfg.lock; lockUi(); toast('ล็อกเป้ายิง: ' + (sim.cfg.lock ? 'เปิด' : 'ปิด')) } if (k === 'KeyN') sim.skip();
  if (k === 'KeyV') { const a = Object.keys(CAMS); setCam(a[(a.indexOf(view.mode) + 1) % 4]) }
  if (k === 'Tab') { unlatch(); const o = sim.robots.find(o => o.s === r.s && o !== r); if (o) { r.human = false; r.gen = null; o.human = true; o.gen = sim.phase === 'auto' ? o.gen : null; sim.me = o; toast('ขับหุ่น ' + (o.n + 1)) } else toast('ไม่มีหุ่นเพื่อนร่วมทีม') }
}
let padWas = [], turn = 0, aimT = 0;   // aimT: เวลาที่กล้องยังหันมองทางหัวยิง (ข้างขวา)
function input() {
  const r = sim.me, K = k => keys.has(k) || latch.has(k) ? 1 : 0; if (view.demo || sim.phase === 'auto' || !sim.running) return;
  let f = K('KeyW') - K('KeyS') - touch.y, l = K('KeyD') - K('KeyA') + touch.x, w = K('KeyQ') - K('KeyE'), fire = K('Space'), suckK = K('KeyK'), spitK = K('KeyH');
  turn = w ? Math.min(1, turn + DT / .4) : 0; if (!sim.cfg.lock) w *= .2 + .8 * turn; if (K('ShiftLeft')) w *= .3;   // แตะสั้นหมุนทีละนิดเพื่อเล็ง
  let gp = null; try { gp = [...navigator.getGamepads()].find(Boolean) } catch { } if (gp) { const z = i => { const v = gp.axes[i] || 0; if (Math.abs(v) < .12) { padOk[gp.id + i] = 1; return 0 } return padOk[gp.id + i] ? v : 0 }; f -= z(1); l += z(0); w -= z(2);   // แกนที่ค้างตั้งแต่ต่อจอย (ไม่เคยอยู่กลาง) ไม่นับ
    const B = gp.buttons.map(b => b.pressed);['KeyG', 'KeyB', 'KeyX', 'KeyT'].forEach((k, i) => { if (B[i] && !padWas[i]) press(k) }); if (B[15] && !padWas[15]) press('KeyH'); const G = (i, k) => { if (!tog.has(k)) return B[i]; if (B[i] && !padWas[i]) flip(k); return false }; if (G(15, 'KeyH')) spitK = 1; if (G(5, 'KeyK')) suckK = 1; if (G(4, 'KeyJ')) r.sweep = Math.max(r.sweep, r.sweep > 0 ? .15 : .5); if (G(7, 'Space')) fire = 1; if (G(6, 'KeyZ')) aimT = .1; padWas = B }
  const L = Math.max(1, Math.hypot(f, l)), v = SPEED.run * (K('ShiftLeft') ? (r.held ? .16 : .4) : 1); let a = view.mode === 'chase' ? r.h : Math.atan2(-(view.l.z - view.p.z), view.l.x - view.p.x); if (view.mode === 'top') a = Math.PI / 2;
  const c = Math.cos(a), n = Math.sin(a); f = f / L * v; l = l / L * v; sim.drive(r, f * c + l * n, -f * n + l * c, w * SPEED.turn);
  // เดินหน้าเข้าหอกลางโดยเยื้องเล็กน้อย: เลื่อนข้างเข้าแนวให้ที่ปัดกับก้ามข้างซ้ายสอดระหว่างเสา (เฉพาะตอนผู้เล่นไม่ได้สั่งสไลด์เอง)
  if (sim.cfg.assist && !r.held && f > .2 && Math.abs(l) < .05 && !w && view.mode === 'chase') { const x = r.b.position.x, g = Math.cos(r.h) > 0 ? 1 : -1, e = r.b.position.z * g, d = e > .085 ? e - .085 : e < .012 ? e - .012 : 0; if (d && Math.abs(d) < .25 && Math.abs(x) < .9 && Math.cos(r.h) * -Math.sign(x) > .97) r.cmd.vz -= g * Math.sign(d) * Math.min(.6, (Math.abs(d) + .01) * 6) }
  // ลิฟต์: กดค้าง = มอเตอร์เดินทันทีด้วยความเร็วคงที่ ปล่อย = หยุดตรงนั้นเลย ไม่ไหลต่อ
  const jog = K('KeyR') - K('KeyF');
  if (jog) { r.manualLift = 2; r.jog = 1; r.want = jog > 0 ? r.max : LOW } else if (r.jog) { r.jog = 0; r.want = r.lift }
  // K ดูด, H หมุนเหมือนกันแต่ที่กั้นลดลงให้บล็อกออกข้างขวา: ทำงานเฉพาะตอนกดค้าง ปล่อยแล้วหยุดทันที
  r.suck = !!suckK && !spitK; r.pass = !!spitK; if (r.push > 0 && r.out) sim.halt(r);
  if (K('KeyZ')) aimT = .1; if (fire && r.ammo) aimT = 1; if (fire) sim.shoot(r); if (K('KeyJ')) r.sweep = Math.max(r.sweep, r.sweep > 0 ? .15 : .5);
}
// ชุดยิงมุมตายตัว 50°: บอกว่าต้องขยับเข้า/ออกเท่าไรจึงได้ระยะเป้า (ล็อกเป้า = ป้อมหรือ X ที่เลือก, ไม่ล็อก = ป้อมคู่แข่ง)
const reach = (r, long) => { const q = r.sol, n = r.aim === 'fort' ? 'ป้อมคู่แข่ง' : 'เครื่องหมาย X'; if (!q) return '50°'; const cm = Math.max(5, Math.round(Math.abs(q.miss) * 20) * 5), s = q.ok ? 'ได้ระยะ' : Math.abs(q.miss) < (r.aim === 'fort' ? .22 : .07) ? 'หอกลางบัง ขยับข้าง' : (q.miss > 0 ? 'เข้าใกล้อีก ' : 'ถอยออก ') + cm + ' ซม.'; return !long ? s : q.ok ? `${n}ได้ระยะแล้ว ${sim.cfg.lock ? '' : 'หันข้างขวาเข้าหาเป้า '}กด ${kn('Space')} ยิง` : `${n}: ${s}` };
// ถือกรวยใกล้เสา: บอกว่ารูตรงหรือยัง ต้องขยับทางไหนอีกกี่เซนติเมตร (ไม่จัดให้เอง ผู้เล่นต้องเล็งและกดลงเอง)
const postHint = r => {
  const [d, k] = sim.overPost(r), i = r.held, P = i.ph || {}, p = i.p, c = Math.cos(r.h), n = Math.sin(r.h), x = k.x - p.x, z = k.z - p.z, f = x * c - z * n, l = x * n + z * c, low = p.y - .085, top = .413, cm = v => (Math.abs(v) * 100).toFixed(1);
  const way = [Math.abs(f) > .004 && `${f > 0 ? 'เดินหน้า' : 'ถอยหลัง'} ${cm(f)}`, Math.abs(l) > .004 && `${l > 0 ? 'สไลด์ขวา' : 'สไลด์ซ้าย'} ${cm(l)}`].filter(Boolean).join(' · ');
  if (P.home) return `กรวยลงสุดเสาแล้ว — กด ${kn('KeyG')} ปล่อย`; if (P.stuck) return `กรวยติดหัวเสา รูไม่ตรง — อย่ากดต่อ ค้าง ${kn('KeyR')} ยกขึ้นแล้วขยับ${way ? ': ' + way + ' ซม.' : 'ใหม่'}`; if (P.on && low < .39) return `รูสวมเสาแล้ว — ค้าง ${kn('KeyF')} ลดลงให้สุด`;
  if (low + r.max - r.lift < top) return `คีบกรวยสูงไป ยกไม่พ้นหัวเสา — วางลง ลดก้ามให้สุดแล้วคีบใหม่`; if (low < top) return `ถึงเสาแล้ว — ค้าง ${kn('KeyR')} ยกกรวยให้พ้นหัวเสา`;
  return d < .007 ? `รูตรงเสาแล้ว — ค้าง ${kn('KeyF')} กดลง` : d > .25 ? `ถือกรวย — ${way.replace(/(\d+)\.\d/g, '$1')} ซม.` : `เล็งรูให้ตรงเสา (ค้าง ${kn('ShiftLeft')} ให้ช้า) — ${way} ซม.`;
};
// กรวยล้มที่อยู่ใกล้หุ่น และวิธีใช้หุ่นตั้งมันขึ้นตามทิศที่ฐานหันอยู่
const fallen = r => { let b = null; for (const i of sim.items) if (sim.lying(i) && i.p.y < .2) { const d = Math.hypot(i.p.x - r.x, i.p.z - r.z); if (d < .62 && (!b || d < b[0])) b = [d, i] } return b && b[1] };
const tipHint = (r, i) => { const [f, l] = sim.loc(r, i.p.x, i.p.z), q = i.b.quaternion, ax = 2 * (q.x * q.y - q.w * q.z), az = 2 * (q.y * q.z + q.w * q.x), c = Math.cos(r.h), n = Math.sin(r.h), af = ax * c - az * n, al = ax * n + az * c, back = af > 0 ? `ถอยหลัง ${kn('KeyS')}` : `เดินหน้า ${kn('KeyW')}`, [gx, gz] = sim.gp(r, .29);
  if ((r.pr && r.pr.it === i) || (i.hk && i.hk.side === 3)) return Math.abs(af) > .7 * Math.hypot(ax, az) || i.hk ? `ก้ามทับกรวยแล้ว — ค้าง ${kn('KeyF')} ไว้แล้ว${back} ก้ามจะเกี่ยวขอบฐานพลิกกรวยตั้ง` : 'ก้ามทับกรวยแล้ว แต่กรวยนอนขวาง — ยกก้าม หมุนหุ่นให้ปลายกรวยชี้ไปทางหน้าหรือหลังหุ่นก่อน';
  if (Math.abs(af) > .75 && Math.hypot(i.p.x - gx, i.p.z - gz) < .13) return `กรวยล้มอยู่ใต้ก้าม — ค้าง ${kn('KeyF')} กดก้ามทับ แล้ว${back} กรวยจะพลิกตั้ง`;
  if (af > .55) return `กรวยล้ม ฐานหันหาหน้าหุ่น — ${Math.abs(l) > .1 ? 'ขยับให้ตรงแล้ว' : ''}เดินหน้าช้า ๆ ให้ที่ปัดล่างกดขอบฐาน กรวยจะตั้ง`; if (af < -.6) return `กรวยล้ม ปลายหันหาหน้าหุ่น — อ้อมไปทางฐานแล้วเดินหน้าให้ที่ปัดล่างกดขอบฐาน หรือเอาก้ามไปทับ กด ${kn('KeyF')} แล้วถอย`; if (al < -.55 && l < 0) return `กรวยล้ม ฐานหันหาข้างซ้าย — ค้าง ${kn('KeyK')} แล้วสไลด์ซ้าย ล้อจะดึงฐานลงให้กรวยตั้ง`; return `กรวยล้ม — หันหน้าหุ่นเข้าหาฐานกรวยแล้วใช้ที่ปัดล่างตั้ง หรือเอาก้ามไปทับ กด ${kn('KeyF')} แล้วถอย` };
const IT = i => i.kind === 'letter' ? 'ตัว ' + i.ch : i.kind === 'bonus' ? 'โบนัส ×' + i.val : i.kind === 'cone' ? 'กรวย' : 'หมุด';
let hud = 0; function drawHud(dt) {
  for (const e of sim.ev) {
    if (view.demo) continue; if (e.type === 'score') { toast(e.txt, e.s < 0 ? 'r' : 'u'); if (e.s === sim.me.s) beep(880, .09) } if (e.type === 'pen') { toast(e.txt, 'w'); beep(160, .4) } if (e.type === 'info') toast(e.txt, 'w'); if (e.type === 'bump' && e.r === sim.me) beep(95, .07, Math.min(.06, e.v * .05)); if (e.type === 'phase' && e.p === 'modify') keep();
    if (e.type === 'shot' && e.r === sim.me) beep(240, .05, .03); if (e.type === 'grab' && e.r === sim.me) beep(520, .05);
    if (e.type === 'phase') { beep(e.p === 'done' ? 330 : 660, .35); if (e.p === 'final') toast('รอบสุดท้าย: เก็บแต้มที่เหลือให้ครบ', 'w'); if (e.p === 'modify') toast('ช่วงปรับแต่งหุ่น: ลิฟต์คันนี้มีชั้นเดียว ความสูงเท่าเดิม', 'w'); if (e.p === 'done') finish() }
  } sim.ev = []; if (view.demo || (hud -= dt) > 0) return; hud = .08;
  const s = sim.scores, r = sim.me, L = Math.max(0, Math.ceil(sim.left)); $('vr').textContent = s[-1].total; $('vb').textContent = s[1].total; $('ph').textContent = PH[sim.phase]; $('clock').textContent = sim.phase === 'practice' ? Math.floor(sim.t / 60) + ':' + String(Math.floor(sim.t % 60)).padStart(2, '0') : Math.floor(L / 60) + ':' + String(L % 60).padStart(2, '0'); $('clock').className = sim.running && sim.phase !== 'practice' && L <= 10 ? 'hot' : '';
  if (sim.phase === 'manual' && L !== drawHud.l) { if (L === 15) toast('อีก 15 วินาที: ใกล้หมดช่วงบังคับเอง', 'w'); if (L <= 5 && L) beep(440, .08) } drawHud.l = L;
  if (!$('mis').hidden) $('mis').innerHTML = table(s);
  let a = ''; const BAYS = r.bay.filter(b => sim.inBay(b)), at = Math.abs(r.x) < .62 && Math.abs(r.z) < .42 && r.lift > .02 && r.lift < .36;
  if (sim.phase === 'auto') { const P = r.prog || [], p = P[r.pc]; a = p ? `โปรแกรมอัตโนมัติ ขั้น ${r.pc + 1}/${P.length}: ${p.txt}` : 'โปรแกรมอัตโนมัติจบแล้ว จอดรออยู่ตรงนี้' } else if (!sim.running) a = { modify: `กด ${kn('KeyN')} เพื่อข้ามช่วงปรับแต่ง`, done: '' }[sim.phase] ?? 'เตรียมพร้อม';
  else if (r.tow) a = `กำลังลากป้อม — ${kn('KeyX')} เพื่อปล่อย`; else if (at && !r.held) a = `ก้ามติดชั้นหอกลาง — ${kn('KeyR')} ยกให้พ้นก่อน`;
  else if (Math.abs(r.x) < .62 && Math.abs(r.x) > .3 && Math.abs(r.z) > .4 && Math.abs(r.z) < 1.2 && Math.abs(Math.cos(r.h)) > .97 && Math.cos(r.h) * r.x < 0 && Math.abs(TABZ(r.z, Math.sign(Math.cos(r.h))) - r.z) > .015) { const g = Math.sign(Math.cos(r.h)), d = (TABZ(r.z, g) - r.z) * g; a = `ชิดโต๊ะไม่สุด ติด${Math.abs(r.z) < .7 ? 'เสาหอกลาง' : 'ขาโต๊ะ'} — ${kn(d > 0 ? 'KeyD' : 'KeyA')} สไลด์${d > 0 ? 'ขวา' : 'ซ้าย'} ${Math.ceil(Math.abs(d) * 100)} ซม.` }
  else if (r.held && r.held.kind === 'cone' && (sim.overPost(r) || [9])[0] < .6) a = postHint(r);
  else if (r.held) a = `ถือ${IT(r.held)} — ${kn('KeyR')} ${kn('KeyF')} ยก/ลด ${kn('KeyG')} ปล่อย`; else if (r.stuck) a = `ที่กันปิดไม่ได้ มีบล็อกบังอยู่ — ค้าง ${kn('KeyH')} ปล่อยออกต่อ หรือค้าง ${kn('KeyK')} ดูดกลับเข้ามา`;
  else if (!r.held && !BAYS.length && fallen(r)) a = tipHint(r, fallen(r)); else if (r.bay.length > BAYS.length && r.suck && BAYS.length < 3 && r.bay.some(b => !sim.inBay(b) && Math.abs(b.vl) < .03)) a = `บล็อกค้างที่ปากช่อง — สไลด์ซ้ายดันเข้าไปอีกนิด`; else if (!r.suck && BAYS.length < 3 && (r.bay.length > BAYS.length || sim.nearIn(r))) a = `บล็อกอยู่หน้าปากช่อง — ค้าง ${kn('KeyK')} ดูด แล้วสไลด์ซ้าย`; else if (BAYS.some(b => Math.abs(b.sk || 0) > .1 && Math.abs(b.vl) < .03)) a = `บล็อกเข้าเบี้ยว ลงช่องไม่ได้ — ค้าง ${kn('KeyH')} ปล่อยออก แล้วดูดใหม่`;
  else if (BAYS.length) a = `มีบล็อกในท้อง ${BAYS.length} ก้อน — ค้าง ${kn('KeyH')} เปิดที่กั้น ปล่อยออกข้างขวา`; else if (r.ammo) a = reach(r, 1); else a = 'หน้าหุ่นชนหอกลาง หรือจอดใต้กล่องบนชั้นเพื่อรับบอล';
  $('act').textContent = a; $('balls').textContent = r.ammo; $('d1').textContent = r.held ? IT(r.held) : 'ว่าง'; $('d4').textContent = BAYS.length ? BAYS.map(b => b.ch || '×' + b.val).reverse().join(' ') : 'ว่าง'; $('d2').textContent = Math.round(r.lift * 1000) + ' มม.'; $('d3').textContent = reach(r);
}
function finish() { const lr = keep(), s = sim.scores, a = s[-1].total, b = s[1].total; $('et').textContent = a === b ? `เสมอ ${a} ต่อ ${b}` : `${a > b ? 'แดง' : 'น้ำเงิน'}ชนะ ${Math.max(a, b)} ต่อ ${Math.min(a, b)}`; const t = sim.stat[sim.me.s]; $('eb').innerHTML = table(s) + `<p>ทีมเรายิง ${t.shot} ลูก เข้าป้อม ${t.hit} ลูก การ์ดหมายเลข ${sim.card}</p>` + sim.pen[sim.me.s].map(p => `<p>${esc(p.txt)} −${p.v}</p>`).join('') + (lr ? `<h3>คู่แข่งเรียนรู้จากคุณ (${mind.n} แมตช์)</h3><ul class="lr">${habits(mind).map(h => `<li>${h[0]} <span>→ ${h[1]}</span></li>`).join('')}</ul>` : ''); $('end').hidden = false; document.body.classList.remove('play') }
/* เหตุการณ์ */
$('menu').addEventListener('input', e => { menuSync(); if (e.target.id === 'tno' || e.target.id === 'team') { if (e.target.id === 'tno' && /\D/.test(e.target.value)) e.target.value = cfg.no; view.rename(cfg.tag) } if (e.target.name === 'side' || e.target.name === 'card') demo() }); $('menu').addEventListener('submit', e => { e.preventDefault(); start() });
$('bcam').onclick = () => press('KeyV'); $('brec').onclick = camHome; $('bhelp').onclick = () => { $('help').hidden = false; paused = sim.phase !== 'done' }; $('hclose').onclick = () => { wait = null; drawKeys(); $('help').hidden = true; paused = false }; $('mkeys').onclick = () => { $('help').hidden = false }; $('bmenu').onclick = $('tomenu').onclick = demo; $('again').onclick = start; $('bmis').onclick = () => mis($('mis').hidden);
// กันปุ่มค้าง: บางครั้งเบราว์เซอร์ไม่ส่งสัญญาณปล่อยปุ่มมา (สลับภาษา สลับหน้าต่าง) หุ่นจะเดินเองไม่หยุด
// ปุ่มทิศตรงข้ามที่กดทีหลังชนะและปลดปุ่มเดิม ส่วนปุ่มที่เคยส่งสัญญาณกดซ้ำแล้วเงียบไปถือว่าปล่อยแล้ว
const OPP = { KeyW: 'KeyS', KeyS: 'KeyW', KeyA: 'KeyD', KeyD: 'KeyA', KeyQ: 'KeyE', KeyE: 'KeyQ', ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft', ArrowUp: 'ArrowDown', ArrowDown: 'ArrowUp' }; let lastKey = null;
function letGo() { keys.clear(); unlatch(); lastKey = null; touch.x = touch.y = 0; const i = $('pad').firstChild; if (i && i.style) i.style.transform = '' }
setInterval(() => { if (lastKey && lastKey.n > 2 && performance.now() - lastKey.t > 700) { keys.delete(lastKey.k); lastKey = null } }, 100);
addEventListener('keydown', e => {
  if (wait) return capture(e); if (e.code === 'Escape' && !$('help').hidden) { $('hclose').click(); return } if (e.code === 'Escape' && !$('ver').hidden) { $('vclose').click(); return } if (e.metaKey || e.ctrlKey || e.altKey) letGo(); if (view.demo || e.metaKey || e.ctrlKey) return;
  const k = act(e.code); if (!k || !$('end').hidden || !$('help').hidden) return; e.preventDefault(); wake(); document.body.classList.remove('touch'); const t = keyT = performance.now(); lastKey = { k, t, n: e.repeat && lastKey && lastKey.k === k ? lastKey.n + 1 : 0 }; if (tog.has(k)) { if (!e.repeat && !paused) flip(k) } else keys.add(k); keys.delete(OPP[k]); if (!e.repeat && !paused) press(k)
}); addEventListener('keyup', e => { lastKey = null; const k = act(e.code); if (k) keys.delete(k); if (/^(Alt|Meta|Control)/.test(e.code)) letGo() });
for (const n of ['blur', 'pagehide']) addEventListener(n, letGo); addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('#c,#pad,#btns')) e.preventDefault(); else letGo() }); document.addEventListener('visibilitychange', letGo);
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
// iPad ต่อคีย์บอร์ดได้: ปุ่มบนจอหลบเมื่อใช้คีย์บอร์ด และกลับมาเมื่อแตะจอโดยไม่ได้กดคีย์บอร์ดอยู่
addEventListener('pointerdown', e => { wake(); if (e.pointerType === 'touch' && performance.now() - keyT > 4000) document.body.classList.add('touch') }, true);
$('tools').addEventListener('click', e => { if (e.detail) document.activeElement.blur() });   // คลิกแล้วไม่ค้างโฟกัส กด Space ยิงต่อได้เลย
document.querySelectorAll('#btns button').forEach(b => { b.onpointerdown = e => { e.preventDefault(); const k = b.dataset.k; if (tog.has(k)) { if (!paused) flip(k) } else { b.classList.add('on'); keys.add(k) } if (!paused) press(k) }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => { if (tog.has(b.dataset.k)) return; b.classList.remove('on'); keys.delete(b.dataset.k) } });
{ const p = $('pad'), i = p.firstChild; const mv = e => { const q = p.getBoundingClientRect(), x = (e.clientX - q.left) / 66 - 1, y = (e.clientY - q.top) / 66 - 1, l = Math.max(1, Math.hypot(x, y)); touch.x = x / l; touch.y = y / l; i.style.transform = `translate(${touch.x * 41}px,${touch.y * 41}px)` }; p.onpointerdown = e => { p.setPointerCapture(e.pointerId); mv(e) }; p.onpointermove = e => { if (p.hasPointerCapture(e.pointerId)) mv(e) }; p.onpointerup = p.onpointercancel = p.onlostpointercapture = () => { touch.x = touch.y = 0; i.style.transform = '' } }
// กล้อง: ลากเมาส์หรือนิ้วเดียว = หัน, กาง/หุบสองนิ้ว = ซูม, แตะหรือคลิกสองครั้ง = กลับที่เดิม
const c = $('c'), pts = new Map(); let tapT = 0, moved = 0, pinch = 0; c.onpointerdown = e => { if (!pts.size) moved = 0; pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; c.setPointerCapture(e.pointerId) };
c.onpointerup = c.onpointercancel = c.onlostpointercapture = e => { if (!pts.delete(e.pointerId)) return; pinch = 0; if (e.type !== 'pointerup' || pts.size || moved > 10) return; const t = performance.now(); if (t - tapT < 350) { camHome(); tapT = 0 } else tapT = t };
c.onpointermove = e => { const o = pts.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1], k = e.pointerType === 'touch' ? 1.4 : 1; o[0] = e.clientX; o[1] = e.clientY; if (pts.size < 2) { moved += Math.abs(dx) + Math.abs(dy); rot(dx * k, dy * k); return } moved = 99; const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) setZoom(view.zoom * pinch / Math.max(20, d)); pinch = Math.max(20, d) };
// แทร็กแพด Mac / Magic Mouse ส่งค่าเลื่อนเป็นจำนวนเต็มพิกเซล (ล้อเมาส์จริงเป็นเศษ 4.0002): ปัดสองนิ้ว = หันกล้อง, หุบ/กางนิ้ว = ซูม
c.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) setZoom(view.zoom * Math.exp(Math.max(-30, Math.min(30, e.deltaY)) * .01)); else if (MAC && !e.deltaMode && (e.deltaX || Number.isInteger(e.deltaY))) rot(-e.deltaX, -e.deltaY); else setZoom(view.zoom * (1 + e.deltaY * .001)) }, { passive: false });
{ let z = 1; for (const n of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(n, e => { e.preventDefault(); if (view.demo || pts.size) return; if (n === 'gesturestart') z = view.zoom; else if (n === 'gesturechange') setZoom(z / e.scale) }, { passive: false }) }   // Safari
const camKeys = dt => { const h = k => keys.has(k) ? 1 : 0, x = h('ArrowRight') - h('ArrowLeft'), y = h('ArrowUp') - h('ArrowDown'), z = h('Minus') - h('Equal'); if (x || y) rot(x * dt * 300, y * dt * 220); if (z) setZoom(view.zoom * Math.exp(z * dt * 1.4)) };
let last = 0; const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
  if (!paused && sim.phase !== 'done') { acc += dt; const lim = performance.now() + 24; while (acc >= DT) { input(); sim.tick(); acc -= DT; if (performance.now() > lim) { acc = 0; break } } }
  if (!view.demo) { camKeys(dt); $('brec').hidden = !(Math.abs(view.yaw) > .02 || Math.abs(view.pit) > .02 || Math.abs(view.zoom - 1) > .02) }
  if (view.demo && !still) view.orb[0] += dt * .05; drawHud(dt); aimT = Math.max(0, aimT - dt); view.aim = !view.demo && aimT > 0 && sim.running && sim.phase !== 'auto'; view.draw(dt, view.demo ? (innerWidth > 760 ? [-220, 0] : [0, innerHeight * .3]) : document.body.classList.contains('touch') && innerHeight > innerWidth ? [0, innerHeight * .07] : [0, 0]);
}
await Promise.race([Promise.all(['700 40px "Chakra Petch"', '600 16px "IBM Plex Sans Thai"'].map(f => document.fonts.load(f, 'MAKE ก'))), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
menuSync(); demo(); $('load').remove(); requestAnimationFrame(frame); checkVer();
