/*
 * Google Apps Script adapter. Appended after core.js into Code.gs (tools/hop_qua/apps_script/).
 *
 * Source of truth: Script Properties (fast, read under LockService for every write).
 * Mirror for teachers: a "Kết quả" sheet in the bound spreadsheet (if the script is bound).
 */

var STATE_KEY = 'HOP_QUA_STATE';
var MESSAGES_KEY = 'HOP_QUA_MESSAGES';
// Script Properties allow ~9 KB per value; Vietnamese text is up to 3 bytes/char in UTF-8.
var CHUNK_CHARS = 2500;
var PASSWORD_KEY = 'ADMIN_PASSWORD';
var RESULT_SHEET = 'Kết quả';
var RESULT_HEADER = ['Thời gian', 'Học sinh', 'Hộp số', 'Loại quà', 'Phần thưởng'];

var core_ = null;

/** Reads a JSON value stored across KEY_n (chunk count) and KEY_0..KEY_{n-1}. */
function readChunked_(props, key) {
  var all = props.getProperties();
  var n = Number(all[key + '_n'] || 0);
  if (!n) return all[key] ? JSON.parse(all[key]) : null; // legacy single-value format
  var parts = [];
  for (var i = 0; i < n; i++) parts.push(all[key + '_' + i] || '');
  return JSON.parse(parts.join(''));
}

/** Writes a JSON value in chunks with one setProperties call; null deletes it. */
function writeChunked_(props, key, value) {
  var oldN = Number(props.getProperty(key + '_n') || 0);
  if (value === null) {
    for (var d = 0; d < oldN; d++) props.deleteProperty(key + '_' + d);
    props.deleteProperty(key + '_n');
    props.deleteProperty(key);
    return;
  }
  var json = JSON.stringify(value);
  var batch = {};
  var n = 0;
  var i = 0;
  while (i < json.length) {
    var end = Math.min(i + CHUNK_CHARS, json.length);
    var c = json.charCodeAt(end - 1);
    if (end < json.length && c >= 0xd800 && c <= 0xdbff) end--; // never split an emoji's surrogate pair
    batch[key + '_' + n++] = json.slice(i, end);
    i = end;
  }
  batch[key + '_n'] = String(n);
  props.setProperties(batch);
  for (var k = n; k < oldN; k++) props.deleteProperty(key + '_' + k);
}

function getCore_() {
  if (core_) return core_;
  var props = PropertiesService.getScriptProperties();
  core_ = createGameCore({
    load: function () { return readChunked_(props, STATE_KEY); },
    save: function (s) { writeChunked_(props, STATE_KEY, s); },
    loadMessages: function () { return readChunked_(props, MESSAGES_KEY); },
    saveMessages: function (m) { writeChunked_(props, MESSAGES_KEY, m); },
    now: function () { return Date.now(); },
    random: Math.random,
    withLock: function (fn) {
      var lock = LockService.getScriptLock();
      lock.waitLock(25000);
      try {
        return fn();
      } finally {
        lock.releaseLock();
      }
    },
    getPassword: function () { return props.getProperty(PASSWORD_KEY); },
    setPassword: function (pw) { props.setProperty(PASSWORD_KEY, pw); },
    onOpen: logOpen_,
    onReset: resetSheet_,
    logError: function (e) { console.error(e && e.stack ? e.stack : e); },
  });
  return core_;
}

/** Web app entry point. */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Hộp quà may mắn' + (GAME_CONFIG.className ? ' – ' + GAME_CONFIG.className : ''))
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Single RPC endpoint called by google.script.run.api(action, payload). Returns a JSON string. */
function api(action, payload) {
  return JSON.stringify(getCore_().handle(action, payload));
}

/** Run once from the editor: grants permissions, creates the state and the result sheet. */
function setup() {
  getCore_().handle('state', {});
  resetSheet_();
  Logger.log('Đã khởi tạo xong. Hãy triển khai (Deploy) dưới dạng Ứng dụng web.');
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) return null;
  var sh = ss.getSheetByName(RESULT_SHEET);
  if (!sh) {
    sh = ss.insertSheet(RESULT_SHEET);
    sh.appendRow(RESULT_HEADER);
    sh.getRange(1, 1, 1, RESULT_HEADER.length).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function logOpen_(r) {
  var sh = getSheet_();
  if (!sh) return;
  sh.appendRow([new Date(r.at), r.studentName, r.boxNo, r.prize.title, r.prize.text]);
}

function resetSheet_() {
  var sh = getSheet_();
  if (!sh) return;
  sh.clear();
  sh.appendRow(RESULT_HEADER);
  sh.getRange(1, 1, 1, RESULT_HEADER.length).setFontWeight('bold');
  sh.setFrozenRows(1);
}
