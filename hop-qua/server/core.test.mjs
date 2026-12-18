import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('./core.js', import.meta.url), 'utf8');
const { createGameCore, GAME_CONFIG } = new Function(`${src}; return { createGameCore, GAME_CONFIG };`)();
const DEFAULT_PW = GAME_CONFIG.defaultPassword;

function makeGame() {
  let stored = null;
  let msgs = null;
  let pw = null;
  let t = 1_000_000;
  const logs = [];
  const core = createGameCore({
    load: () => (stored ? JSON.parse(stored) : null),
    save: (s) => { stored = JSON.stringify(s); },
    loadMessages: () => (msgs ? JSON.parse(msgs) : null),
    saveMessages: (m) => { msgs = m ? JSON.stringify(m) : null; },
    now: () => t,
    getPassword: () => pw,
    setPassword: (p) => { pw = p; },
    onOpen: (r) => logs.push(r),
  });
  const call = (a, p) => core.handle(a, p);
  return { call, logs, advance: (ms) => { t += ms; }, size: () => stored.length };
}

test('initial state hides prizes and has 21 boxes / 3 tickets', () => {
  const g = makeGame();
  const r = g.call('state', { clientId: 'a' });
  assert.equal(r.ok, true);
  assert.equal(r.data.total, 21);
  assert.equal(r.data.ticketsLeft, 3);
  assert.equal(r.data.playedCount, 0);
  assert.ok(r.data.boxes.every((b) => b.prize === null));
});

test('full game: every student once, tickets count down, done at end', () => {
  const g = makeGame();
  const s = g.call('state', { clientId: 'x' }).data;
  let tickets = 0;
  s.students.forEach((st, i) => {
    const cid = 'c' + i;
    assert.equal(g.call('claim', { clientId: cid, studentId: st.id }).ok, true);
    const r = g.call('open', { clientId: cid, studentId: st.id, boxNo: i + 1 });
    assert.equal(r.ok, true, r.error);
    if (r.data.prize.type === 'ticket') tickets++;
    assert.equal(r.data.state.ticketsLeft, 3 - tickets);
  });
  assert.equal(tickets, 3);
  const texts = g.logs.map((r) => r.prize.text);
  assert.ok(texts.some((t) => t.startsWith('Chúc mừng ba mẹ đã nhận được một lời chúc may mắn')));
  assert.ok(texts.includes('Hôm nay chưa trúng vé, nhưng ba mẹ vẫn trúng giải yêu thương từ con!'));
  assert.ok(texts.includes('Hộp này không có vé, nhưng có một chiếc ôm thật to từ con!'));
  const end = g.call('state', {}).data;
  assert.equal(end.done, true);
  assert.equal(end.boxesLeft, 0);
  assert.equal(g.logs.length, 21);
});

test('same box cannot be opened twice, same student cannot play twice', () => {
  const g = makeGame();
  const [a, b] = g.call('state', {}).data.students;
  assert.equal(g.call('open', { clientId: 'p1', studentId: a.id, boxNo: 5 }).ok, true);
  const dupBox = g.call('open', { clientId: 'p2', studentId: b.id, boxNo: 5 });
  assert.equal(dupBox.ok, false);
  assert.match(dupBox.error, /vừa được bạn khác mở/);
  assert.equal(dupBox.state.boxes[4].opened, true);
  const dupStudent = g.call('open', { clientId: 'p3', studentId: a.id, boxNo: 6 });
  assert.equal(dupStudent.ok, false);
});

test('a claimed name is locked for other parents until it expires', () => {
  const g = makeGame();
  const [a] = g.call('state', {}).data.students;
  assert.equal(g.call('claim', { clientId: 'p1', studentId: a.id }).ok, true);
  assert.equal(g.call('claim', { clientId: 'p2', studentId: a.id }).ok, false);
  assert.equal(g.call('open', { clientId: 'p2', studentId: a.id, boxNo: 1 }).ok, false);
  const view = g.call('state', { clientId: 'p2' }).data.students[0];
  assert.equal(view.claim, 'other');
  g.advance(3 * 60 * 1000);
  assert.equal(g.call('claim', { clientId: 'p2', studentId: a.id }).ok, true);
});

test('admin: password, edit list only before start, reset', () => {
  const g = makeGame();
  assert.equal(g.call('adminLogin', { password: 'nope' }).ok, false);
  assert.equal(g.call('adminLogin', { password: DEFAULT_PW }).ok, true);
  const saved = g.call('adminSaveStudents', { password: DEFAULT_PW, names: ['An', 'Bình', ' an '], tickets: 1 });
  assert.equal(saved.ok, false, 'duplicate names rejected');
  const ok = g.call('adminSaveStudents', { password: DEFAULT_PW, names: ['An', 'Bình', 'Chi'], tickets: 1 });
  assert.equal(ok.ok, true);
  assert.equal(ok.data.total, 3);
  const st = ok.data.students[0];
  g.call('open', { clientId: 'p', studentId: st.id, boxNo: 1 });
  assert.equal(g.call('adminSaveStudents', { password: DEFAULT_PW, names: ['X', 'Y'], tickets: 1 }).ok, false);
  const reset = g.call('adminReset', { password: DEFAULT_PW });
  assert.equal(reset.ok, true);
  assert.equal(reset.data.opened, 0);
  assert.equal(reset.data.results.length, 0);
  assert.equal(g.call('adminSetPassword', { password: DEFAULT_PW, newPassword: 'abcd' }).ok, true);
  assert.equal(g.call('adminState', { password: DEFAULT_PW }).ok, false);
  assert.equal(g.call('adminState', { password: 'abcd' }).ok, true);
});

test('admin can edit messages before start; {ten} is filled; opened results never change', () => {
  const g = makeGame();
  const pw = { password: DEFAULT_PW };
  g.call('adminSaveStudents', { ...pw, names: ['An', 'Bình', 'Chi', 'Dũng'], tickets: 1 });
  const saved = g.call('adminSaveMessages', {
    ...pw,
    ticket: { icon: '🎫', text: 'Vé cho bé {ten} nè!' },
    gifts: [{ icon: '🌸', text: 'Thương {ten} lắm!' }, { icon: '', text: '   ' }],
  });
  assert.equal(saved.ok, true, saved.error);
  assert.equal(saved.data.messages.gifts.length, 1, 'blank rows dropped');
  const students = saved.data.students;
  const texts = students.map((st, i) => g.call('open', { clientId: 'c' + i, studentId: st.id, boxNo: i + 1 }).data.prize);
  texts.forEach((p, i) => {
    const name = students[i].name;
    assert.equal(p.text, p.type === 'ticket' ? `Vé cho bé ${name} nè!` : `Thương ${name} lắm!`);
  });
  assert.equal(g.call('adminSaveMessages', { ...pw, ticket: { text: 'x' }, gifts: [{ text: 'y' }] }).ok, false, 'locked after start');
  const before = JSON.stringify(g.call('state', {}).data.boxes);
  g.call('adminReset', pw);
  g.call('adminSaveMessages', { ...pw, restoreDefaults: true });
  assert.notEqual(before, JSON.stringify(g.call('state', {}).data.boxes));
  assert.ok(g.call('adminState', pw).data.messages.gifts.length > 10, 'defaults restored');
});

test('gas chunked storage round-trips long unicode values', () => {
  const gasSrc = readFileSync(new URL('./gas.js', import.meta.url), 'utf8');
  const { readChunked_, writeChunked_ } = new Function(`${gasSrc}; return { readChunked_, writeChunked_ };`)();
  const map = {};
  const props = {
    getProperties: () => ({ ...map }),
    getProperty: (k) => map[k] ?? null,
    setProperties: (o) => Object.assign(map, o),
    deleteProperty: (k) => delete map[k],
  };
  const value = { text: '🎁 Chúc mừng bé '.repeat(900) };
  writeChunked_(props, 'K', value);
  assert.ok(Number(map.K_n) > 1);
  Object.keys(map).filter((k) => k !== 'K_n').forEach((k) => assert.ok(map[k].length <= 2500));
  assert.deepEqual(readChunked_(props, 'K'), value);
  writeChunked_(props, 'K', { a: 1 });
  assert.equal(map.K_n, '1');
  assert.equal(map.K_1, undefined, 'stale chunks removed');
  assert.deepEqual(readChunked_(props, 'K'), { a: 1 });
});

test('public state carries the configured class name', () => {
  const g = makeGame();
  assert.equal(g.call('state', { clientId: 'a' }).data.className, GAME_CONFIG.className);
});
