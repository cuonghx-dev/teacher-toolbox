/*
 * Shared game logic for "Hộp quà may mắn" (lucky gift box).
 *
 * This file is plain script (no import/export) so the same source runs:
 *   - in Google Apps Script (V8), concatenated into Code.gs by scripts/bundle-gas.mjs
 *   - in the browser dev mock (src/mockServer.js) and in node tests
 *
 * All storage, locking and time are injected through `deps`, so the rules live in one place.
 */

var GAME_CONFIG = {
  defaultTickets: 3,
  claimTtlMs: 2 * 60 * 1000,
  minStudents: 2,
  maxStudents: 40,
  // Class name shown in the header and on the golden ticket; '' hides it.
  // tools/hop_qua/generator.py rewrites this line and defaultPassword when packaging for a class.
  className: '',
  defaultPassword: 'hopqua',
  maxMessages: 60,
  maxMessageLength: 160,
};

// Text may contain {ten}, replaced by the child's name when shown.
var NAME_TOKEN = /\{ten\}/gi;

var DEFAULT_TICKET = { icon: '🎟️', text: 'Chúc mừng bé {ten}! Bé đã nhận được 01 vé tham dự!' };

// Default gift messages (teacher can edit them in the admin page).
// `pinned` messages are always placed in a box; the rest fill the remaining boxes at random.
var GIFT_MESSAGES = [
  { icon: '🍀', text: 'Chúc mừng ba mẹ đã nhận được một lời chúc may mắn. Vé tham dự đang chờ chủ nhân khác nhé!', pinned: true },
  { icon: '💖', text: 'Hôm nay chưa trúng vé, nhưng ba mẹ vẫn trúng giải yêu thương từ con!', pinned: true },
  { icon: '🤗', text: 'Hộp này không có vé, nhưng có một chiếc ôm thật to từ con!', pinned: true },
  { icon: '🤗', text: 'Một cái ôm thật ấm áp đang chờ bé!' },
  { icon: '⭐', text: 'Bé là ngôi sao nhỏ tỏa sáng mỗi ngày!' },
  { icon: '🌈', text: 'Chúc bé luôn vui vẻ và khám phá thật nhiều điều mới!' },
  { icon: '💖', text: 'Cô gửi bé một lời yêu thương thật to!' },
  { icon: '🌻', text: 'Nụ cười của bé làm cả lớp bừng sáng như hoa hướng dương!' },
  { icon: '🦁', text: 'Bé thật dũng cảm và đáng yêu – cô tự hào về bé lắm!' },
  { icon: '🎈', text: 'Chúc bé mỗi ngày đến lớp đều là một ngày vui!' },
  { icon: '📚', text: 'Bé ham học hỏi quá – cô khen bé thật nhiều!' },
  { icon: '🍀', text: 'Chúc bé luôn khỏe mạnh, ăn ngoan, ngủ ngon!' },
  { icon: '🎨', text: 'Bé là họa sĩ nhí đầy sáng tạo của lớp mình!' },
  { icon: '🤝', text: 'Bé là người bạn tốt bụng, biết chia sẻ với mọi người!' },
  { icon: '🌟', text: 'Mỗi ngày bé lại giỏi hơn một chút – tuyệt vời lắm!' },
  { icon: '🎵', text: 'Giọng hát của bé là món quà ngọt ngào cho cả lớp!' },
  { icon: '🌷', text: 'Bé lễ phép và ngoan ngoãn – cô thương bé nhiều!' },
  { icon: '🚀', text: 'Chúc bé lớn thật nhanh và bay thật cao ước mơ của mình!' },
  { icon: '🍭', text: 'Một tràng pháo tay thật to dành tặng bé!' },
  { icon: '🐻', text: 'Cô và các bạn luôn ở bên bé – bé không bao giờ cô đơn!' },
  { icon: '☀️', text: 'Bé là tia nắng nhỏ sưởi ấm trái tim ba mẹ và cô!' },
  { icon: '🧸', text: 'Chúc bé có thật nhiều kỷ niệm đẹp cùng cô và các bạn!' },
  { icon: '💐', text: 'Bé chăm chỉ và cố gắng – cô gửi bé một bó hoa khen ngợi!' },
  { icon: '🌙', text: 'Chúc bé đêm nào cũng có những giấc mơ thật đẹp!' },
  { icon: '🏆', text: 'Bé là nhà vô địch của những nụ cười!' },
];

var DEFAULT_STUDENTS = (function () {
  var list = [];
  for (var i = 1; i <= 21; i++) list.push('Học sinh ' + (i < 10 ? '0' : '') + i);
  return list;
})();

function GameError(message) {
  this.name = 'GameError';
  this.message = message;
}
GameError.prototype = Object.create(Error.prototype);

function createGameCore(deps) {
  var now = deps.now || function () { return Date.now(); };
  var random = deps.random || Math.random;
  var withLock = deps.withLock || function (fn) { return fn(); };

  function fail(msg) { throw new GameError(msg); }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function getMessages() {
    var m = deps.loadMessages && deps.loadMessages();
    return m && m.gifts && m.gifts.length ? m : { ticket: DEFAULT_TICKET, gifts: GIFT_MESSAGES };
  }

  // Each box stores its own prize text (k: 't' ticket / 'g' gift), so later edits to the
  // message list never change a box that was already shuffled or opened.
  function buildBoxes(count, tickets) {
    var msgs = getMessages();
    var pinned = [];
    var rest = [];
    msgs.gifts.forEach(function (m) { (m.pinned ? pinned : rest).push(m); });
    var gifts = shuffle(pinned).concat(shuffle(rest));
    var prizes = [];
    for (var t = 0; t < tickets; t++) prizes.push({ k: 't', i: msgs.ticket.icon, t: msgs.ticket.text });
    for (var g = 0; g < count - tickets; g++) {
      var m = gifts[g % gifts.length];
      prizes.push({ k: 'g', i: m.icon, t: m.text });
    }
    return shuffle(prizes).map(function (p) { return { k: p.k, i: p.i, t: p.t, by: null, at: 0 }; });
  }

  function freshState(names, tickets, version) {
    var salt = Math.floor(random() * 1e6).toString(36);
    return {
      version: version || 1,
      ticketTotal: tickets,
      students: names.map(function (n, i) { return { id: 's' + (i + 1) + salt, name: n }; }),
      boxes: buildBoxes(names.length, tickets),
      claims: {},
    };
  }

  function prizeOf(box, studentName) {
    var isTicket = box.k === 't';
    return {
      type: isTicket ? 'ticket' : 'gift',
      icon: box.i,
      title: isTicket ? 'Vé tham dự' : 'Quà yêu thương',
      text: String(box.t).replace(NAME_TOKEN, studentName || 'bé'),
    };
  }

  function loadState() {
    var s = deps.load();
    if (s && s.boxes.length && s.boxes[0].k === undefined) s = null; // pre-1.1 format: start over
    if (s) return s;
    return withLock(function () {
      var again = deps.load();
      if (again && again.boxes.length && again.boxes[0].k !== undefined) return again;
      var init = freshState(DEFAULT_STUDENTS, GAME_CONFIG.defaultTickets);
      deps.save(init);
      return init;
    });
  }

  function commit(s) {
    s.version = (s.version || 0) + 1;
    deps.save(s);
  }

  function findStudent(s, id) {
    for (var i = 0; i < s.students.length; i++) if (s.students[i].id === id) return s.students[i];
    return null;
  }

  function playedMap(s) {
    var map = {};
    s.boxes.forEach(function (b, i) { if (b.by) map[b.by] = i; });
    return map;
  }

  function activeClaim(s, studentId) {
    var c = s.claims[studentId];
    return c && c.until > now() ? c : null;
  }

  function dropClaimsOf(s, clientId) {
    Object.keys(s.claims).forEach(function (sid) {
      var c = s.claims[sid];
      if (c.client === clientId || c.until <= now()) delete s.claims[sid];
    });
  }

  function publicState(s, clientId) {
    var played = playedMap(s);
    var names = {};
    s.students.forEach(function (st) { names[st.id] = st.name; });
    var opened = 0;
    var ticketsTaken = 0;
    var boxes = s.boxes.map(function (b, i) {
      if (b.by) {
        opened++;
        if (b.k === 't') ticketsTaken++;
      }
      return {
        no: i + 1,
        opened: !!b.by,
        studentName: b.by ? names[b.by] || '' : null,
        prize: b.by ? prizeOf(b, names[b.by]) : null,
      };
    });
    var myClaim = null;
    var students = s.students.map(function (st) {
      var c = activeClaim(s, st.id);
      var claim = null;
      if (c) {
        claim = c.client === clientId ? 'me' : 'other';
        if (claim === 'me') myClaim = st.id;
      }
      var isPlayed = Object.prototype.hasOwnProperty.call(played, st.id);
      return {
        id: st.id,
        name: st.name,
        played: isPlayed,
        boxNo: isPlayed ? played[st.id] + 1 : null,
        claim: isPlayed ? null : claim,
      };
    });
    return {
      version: s.version,
      className: GAME_CONFIG.className,
      total: s.boxes.length,
      opened: opened,
      boxesLeft: s.boxes.length - opened,
      ticketTotal: s.ticketTotal,
      ticketsLeft: s.ticketTotal - ticketsTaken,
      playedCount: opened,
      done: opened === s.boxes.length,
      myClaim: myClaim,
      students: students,
      boxes: boxes,
    };
  }

  function adminState(s) {
    var base = publicState(s, null);
    var names = {};
    s.students.forEach(function (st) { names[st.id] = st.name; });
    var results = [];
    s.boxes.forEach(function (b, i) {
      if (b.by) results.push({ boxNo: i + 1, studentName: names[b.by] || '', prize: prizeOf(b, names[b.by]), at: b.at });
    });
    results.sort(function (a, b) { return a.at - b.at; });
    base.results = results;
    base.started = base.opened > 0;
    base.messages = getMessages();
    return base;
  }

  function cleanMessages(p) {
    var ticket = p.ticket || {};
    var ticketText = String(ticket.text || '').replace(/\s+/g, ' ').trim();
    if (!ticketText) fail('Lời chúc của vé tham dự không được để trống.');
    if (ticketText.length > GAME_CONFIG.maxMessageLength) fail('Lời chúc của vé quá dài (tối đa ' + GAME_CONFIG.maxMessageLength + ' ký tự).');
    if (!Array.isArray(p.gifts)) fail('Danh sách lời chúc không hợp lệ.');
    var gifts = [];
    p.gifts.forEach(function (g) {
      var text = String((g && g.text) || '').replace(/\s+/g, ' ').trim();
      if (!text) return;
      if (text.length > GAME_CONFIG.maxMessageLength) {
        fail('Lời chúc "' + text.slice(0, 24) + '…" quá dài (tối đa ' + GAME_CONFIG.maxMessageLength + ' ký tự).');
      }
      var icon = String(g.icon || '').trim().slice(0, 8) || '💝';
      var item = { icon: icon, text: text };
      if (g.pinned) item.pinned = true;
      gifts.push(item);
    });
    if (!gifts.length) fail('Cần ít nhất 1 lời chúc.');
    if (gifts.length > GAME_CONFIG.maxMessages) fail('Tối đa ' + GAME_CONFIG.maxMessages + ' lời chúc.');
    return { ticket: { icon: String(ticket.icon || '').trim().slice(0, 8) || '🎟️', text: ticketText }, gifts: gifts };
  }

  function checkPassword(pw) {
    var real = (deps.getPassword && deps.getPassword()) || GAME_CONFIG.defaultPassword;
    if (typeof pw !== 'string' || pw !== real) fail('Mật khẩu không đúng.');
  }

  function cleanNames(names) {
    if (!Array.isArray(names)) fail('Danh sách không hợp lệ.');
    var out = [];
    var seen = {};
    names.forEach(function (raw) {
      var n = String(raw || '').replace(/\s+/g, ' ').trim();
      if (!n) return;
      if (n.length > 40) fail('Tên "' + n.slice(0, 20) + '…" quá dài (tối đa 40 ký tự).');
      var key = n.toLowerCase();
      if (seen[key]) fail('Tên "' + n + '" bị trùng. Hãy thêm ký tự phân biệt (ví dụ: Minh A, Minh B).');
      seen[key] = true;
      out.push(n);
    });
    if (out.length < GAME_CONFIG.minStudents || out.length > GAME_CONFIG.maxStudents) {
      fail('Số học sinh phải từ ' + GAME_CONFIG.minStudents + ' đến ' + GAME_CONFIG.maxStudents + '.');
    }
    return out;
  }

  var actions = {
    state: function (p) {
      return publicState(loadState(), p.clientId);
    },

    claim: function (p) {
      loadState();
      return withLock(function () {
        var s = deps.load();
        var st = findStudent(s, p.studentId);
        if (!st) fail('Không tìm thấy tên bé. Vui lòng tải lại trang.');
        if (playedMap(s)[st.id] !== undefined) fail('Bé ' + st.name + ' đã mở quà rồi.');
        var c = activeClaim(s, st.id);
        if (c && c.client !== p.clientId) fail('Một phụ huynh khác đang chọn tên bé ' + st.name + '. Vui lòng kiểm tra lại.');
        dropClaimsOf(s, p.clientId);
        s.claims[st.id] = { client: p.clientId, until: now() + GAME_CONFIG.claimTtlMs };
        commit(s);
        return publicState(s, p.clientId);
      });
    },

    release: function (p) {
      loadState();
      return withLock(function () {
        var s = deps.load();
        dropClaimsOf(s, p.clientId);
        commit(s);
        return publicState(s, p.clientId);
      });
    },

    open: function (p) {
      loadState();
      var result = withLock(function () {
        var s = deps.load();
        var st = findStudent(s, p.studentId);
        if (!st) fail('Không tìm thấy tên bé. Vui lòng chọn lại.');
        var played = playedMap(s);
        if (played[st.id] !== undefined) {
          fail('Bé ' + st.name + ' đã mở hộp số ' + pad(played[st.id] + 1) + ' rồi. Mỗi bé chỉ được chọn một lần.');
        }
        var c = activeClaim(s, st.id);
        if (c && c.client !== p.clientId) fail('Một phụ huynh khác đang chọn tên bé ' + st.name + '.');
        var idx = Number(p.boxNo) - 1;
        var box = s.boxes[idx];
        if (!box) fail('Hộp quà không tồn tại.');
        if (box.by) fail('Ôi! Hộp số ' + pad(idx + 1) + ' vừa được bạn khác mở mất rồi. Hãy chọn hộp khác nhé!');
        box.by = st.id;
        box.at = now();
        delete s.claims[st.id];
        dropClaimsOf(s, p.clientId);
        commit(s);
        return {
          boxNo: idx + 1,
          studentName: st.name,
          prize: prizeOf(box, st.name),
          at: box.at,
          state: publicState(s, p.clientId),
        };
      });
      if (deps.onOpen) {
        try { deps.onOpen(result); } catch (e) { /* logging must never break the game */ }
      }
      return result;
    },

    adminLogin: function (p) {
      checkPassword(p.password);
      return adminState(loadState());
    },

    adminState: function (p) {
      checkPassword(p.password);
      return adminState(loadState());
    },

    adminSaveStudents: function (p) {
      checkPassword(p.password);
      var names = cleanNames(p.names);
      var tickets = Math.floor(Number(p.tickets));
      if (!(tickets >= 0 && tickets <= names.length)) fail('Số vé phải từ 0 đến ' + names.length + '.');
      loadState();
      var s = withLock(function () {
        var cur = deps.load();
        if (cur.boxes.some(function (b) { return b.by; })) {
          fail('Trò chơi đã bắt đầu. Hãy "Đặt lại trò chơi" trước khi đổi danh sách.');
        }
        var next = freshState(names, tickets, cur.version + 1);
        deps.save(next);
        return next;
      });
      if (deps.onReset) { try { deps.onReset(); } catch (e) { /* ignore */ } }
      return adminState(s);
    },

    adminReset: function (p) {
      checkPassword(p.password);
      loadState();
      var s = withLock(function () {
        var cur = deps.load();
        var next = freshState(cur.students.map(function (x) { return x.name; }), cur.ticketTotal, cur.version + 1);
        deps.save(next);
        return next;
      });
      if (deps.onReset) { try { deps.onReset(); } catch (e) { /* ignore */ } }
      return adminState(s);
    },

    adminSaveMessages: function (p) {
      checkPassword(p.password);
      var msgs = p.restoreDefaults ? null : cleanMessages(p);
      if (!deps.saveMessages) fail('Không hỗ trợ sửa lời chúc.');
      loadState();
      var s = withLock(function () {
        var cur = deps.load();
        if (cur.boxes.some(function (b) { return b.by; })) {
          fail('Trò chơi đã bắt đầu. Hãy "Đặt lại trò chơi" trước khi sửa lời chúc.');
        }
        deps.saveMessages(msgs);
        // Re-fill the boxes so the new messages are used right away.
        var next = freshState(cur.students.map(function (x) { return x.name; }), cur.ticketTotal, cur.version + 1);
        next.students = cur.students;
        deps.save(next);
        return next;
      });
      return adminState(s);
    },

    adminSetPassword: function (p) {
      checkPassword(p.password);
      var np = String(p.newPassword || '');
      if (np.length < 4) fail('Mật khẩu mới cần ít nhất 4 ký tự.');
      if (!deps.setPassword) fail('Không hỗ trợ đổi mật khẩu.');
      deps.setPassword(np);
      return { ok: true };
    },
  };

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // Returns a JSON-safe envelope: { ok: true, data } or { ok: false, error, state? }.
  function handle(action, payload) {
    var p = payload || {};
    var fn = actions[action];
    if (!fn) return { ok: false, error: 'Unknown action: ' + action };
    try {
      return { ok: true, data: fn(p) };
    } catch (e) {
      var isGame = e instanceof GameError;
      var env = {
        ok: false,
        error: isGame ? e.message : 'Hệ thống đang bận, vui lòng thử lại trong giây lát.',
      };
      if (!isGame && deps.logError) deps.logError(e);
      if (isGame && action.indexOf('admin') !== 0) {
        try { env.state = publicState(deps.load(), p.clientId); } catch (e2) { /* ignore */ }
      }
      return env;
    }
  }

  return { handle: handle };
}
