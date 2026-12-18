import { useEffect, useState } from 'react';
import { call, store } from '../api.js';
import { useSyncedState } from '../useGame.js';
import StudentListEditor from './StudentListEditor.jsx';
import MessageEditor from './MessageEditor.jsx';

const PW_KEY = 'hop-qua-admin-pw';

function fmtTime(ms) {
  return new Date(ms).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit' });
}

function Login({ onLogin }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const data = await call('adminLogin', { password: pw });
      onLogin(pw, data);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card admin-login" onSubmit={submit}>
      <h2>Khu vực giáo viên</h2>
      <p className="muted-text">Nhập mật khẩu quản trị để quản lý trò chơi.</p>
      <label className="field">
        <span>Mật khẩu</span>
        <input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus autoComplete="current-password" />
      </label>
      {err && <p className="form-error">{err}</p>}
      <button className="btn btn-gold btn-block" disabled={busy || !pw}>
        {busy ? 'Đang kiểm tra…' : 'Đăng nhập'}
      </button>
    </form>
  );
}

function Panel({ password, initial, onLogout }) {
  const { state, error, accept } = useSyncedState(() => call('adminState', { password }));
  const s = state || initial;
  const [names, setNames] = useState(() => s.students.map((x) => x.name));
  const [tickets, setTickets] = useState(s.ticketTotal);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [newPw, setNewPw] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  useEffect(() => {
    if (!state || dirty) return;
    setNames(state.students.map((x) => x.name));
    setTickets(state.ticketTotal);
  }, [state, dirty]);

  useEffect(() => {
    if (!state) accept(initial);
  }, [state, initial, accept]);

  const run = async (fn, okMsg) => {
    setBusy(true);
    setMsg(null);
    try {
      const out = await fn();
      setMsg({ tone: 'ok', text: okMsg });
      return out;
    } catch (e) {
      setMsg({ tone: 'err', text: e.message });
      return null;
    } finally {
      setBusy(false);
    }
  };

  const nameList = names.map((n) => n.replace(/\s+/g, ' ').trim()).filter(Boolean);

  const save = async () => {
    const out = await run(
      () => call('adminSaveStudents', { password, names: nameList, tickets: Number(tickets) }),
      `Đã lưu danh sách ${nameList.length} học sinh và xáo trộn lại ${nameList.length} hộp quà.`,
    );
    if (out) {
      setDirty(false);
      accept(out);
    }
  };

  // In-page confirmation: in-app browsers (Zalo, Messenger) and the Apps Script iframe may block window.prompt.
  const confirmOk = confirmText.trim().toUpperCase().replace(/\s+/g, ' ') === 'DAT LAI';
  const reset = async () => {
    if (!confirmOk) return;
    const out = await run(() => call('adminReset', { password }), 'Đã đặt lại trò chơi. Bây giờ có thể sửa danh sách học sinh.');
    if (out) {
      accept(out);
      setDirty(false);
      setConfirming(false);
      setConfirmText('');
    }
  };

  const saveMessages = async (draft) => {
    const out = await run(
      () => call('adminSaveMessages', { password, ticket: draft.ticket, gifts: draft.gifts }),
      'Đã lưu lời chúc và xếp lại quà trong các hộp.',
    );
    if (out) accept(out);
    return !!out;
  };

  const restoreMessages = async () => {
    const out = await run(() => call('adminSaveMessages', { password, restoreDefaults: true }), 'Đã khôi phục lời chúc mặc định.');
    if (out) accept(out);
    return !!out;
  };

  const changePw = async () => {
    const out = await run(() => call('adminSetPassword', { password, newPassword: newPw }), 'Đã đổi mật khẩu. Vui lòng đăng nhập lại.');
    if (out) {
      store.set(PW_KEY, null);
      setTimeout(onLogout, 1200);
    }
  };

  return (
    <div className="admin">
      <div className="admin-top">
        <h2>Bảng điều khiển giáo viên</h2>
        <button className="link-btn" onClick={onLogout}>
          Đăng xuất
        </button>
      </div>

      <div className="admin-stats">
        <div className="card mini">
          <b>{s.playedCount}/{s.total}</b>
          <span>học sinh đã chơi</span>
        </div>
        <div className="card mini">
          <b>{s.ticketsLeft}/{s.ticketTotal}</b>
          <span>vé tham dự còn lại</span>
        </div>
        <div className="card mini">
          <b>{s.boxesLeft}</b>
          <span>hộp chưa mở</span>
        </div>
      </div>

      {msg && <p className={`notice notice-${msg.tone}`}>{msg.text}</p>}
      {error && <p className="notice notice-err">{error}</p>}

      <section className="card">
        <h3>Kết quả theo thời gian</h3>
        {s.results.length === 0 ? (
          <p className="muted-text">Chưa có học sinh nào mở quà.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Học sinh</th>
                  <th>Hộp</th>
                  <th>Phần thưởng</th>
                  <th>Lúc</th>
                </tr>
              </thead>
              <tbody>
                {s.results.map((r, i) => (
                  <tr key={r.boxNo} className={r.prize.type === 'ticket' ? 'row-ticket' : ''}>
                    <td>{i + 1}</td>
                    <td>{r.studentName}</td>
                    <td>{String(r.boxNo).padStart(2, '0')}</td>
                    <td>
                      {r.prize.icon} {r.prize.type === 'ticket' ? <b>Vé tham dự</b> : r.prize.text}
                    </td>
                    <td className="nowrap">{fmtTime(r.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {s.students.some((x) => !x.played) && (
          <p className="muted-text small">
            Chưa chơi: {s.students.filter((x) => !x.played).map((x) => x.name).join(', ')}
          </p>
        )}
      </section>

      <section className="card">
        <h3>Danh sách học sinh</h3>
        {s.started ? (
          <p className="muted-text">
            Trò chơi đã bắt đầu nên không thể sửa danh sách. Muốn sửa, hãy “Đặt lại trò chơi” ở cuối trang.
          </p>
        ) : (
          <p className="muted-text">Gõ tên rồi nhấn Enter để sang bạn tiếp theo, hoặc bấm “Dán cả danh sách”. Số hộp quà bằng số học sinh. Lưu danh sách sẽ xáo trộn lại phần thưởng.</p>
        )}
        <StudentListEditor
          value={names}
          disabled={s.started}
          onChange={(next) => {
            setNames(next);
            setDirty(true);
          }}
        />
        <div className="row">
          <label className="field inline">
            <span>Số vé tham dự</span>
            <input
              className="input num"
              type="number"
              min={0}
              max={nameList.length}
              value={tickets}
              disabled={s.started}
              onChange={(e) => {
                setTickets(e.target.value);
                setDirty(true);
              }}
            />
          </label>
          <span className="muted-text small">{nameList.length} tên</span>
        </div>
        <button className="btn btn-green" disabled={busy || s.started || !dirty} onClick={save}>
          Lưu danh sách
        </button>
      </section>

      <section className="card">
        <h3>Lời chúc trong hộp quà</h3>
        {s.started && (
          <p className="muted-text">Trò chơi đã bắt đầu nên không thể sửa lời chúc. Muốn sửa, hãy “Đặt lại trò chơi” ở cuối trang.</p>
        )}
        <MessageEditor
          messages={s.messages}
          locked={s.started}
          giftSlots={s.total - s.ticketTotal}
          busy={busy}
          onSave={saveMessages}
          onRestore={restoreMessages}
        />
      </section>

      <section className="card">
        <h3>Đổi mật khẩu quản trị</h3>
        <div className="row">
          <input
            className="input"
            type="password"
            placeholder="Mật khẩu mới (≥ 4 ký tự)"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            autoComplete="new-password"
          />
          <button className="btn btn-ghost-dark" disabled={busy || newPw.length < 4} onClick={changePw}>
            Đổi
          </button>
        </div>
      </section>

      <section className="card danger">
        <h3>Đặt lại trò chơi</h3>
        <p className="muted-text">Xóa toàn bộ kết quả, giữ nguyên danh sách học sinh, xáo trộn lại phần thưởng trong các hộp.</p>
        {confirming ? (
          <div className="confirm-box">
            <p className="form-error">Toàn bộ kết quả sẽ bị xóa. Gõ DAT LAI để xác nhận:</p>
            <input
              className="input"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DAT LAI"
              autoCapitalize="characters"
              autoComplete="off"
              autoFocus
            />
            <div className="row confirm-actions">
              <button className="btn btn-red" disabled={busy || !confirmOk} onClick={reset}>
                {busy ? 'Đang đặt lại…' : 'Xác nhận đặt lại'}
              </button>
              <button
                className="btn btn-ghost-dark"
                onClick={() => {
                  setConfirming(false);
                  setConfirmText('');
                }}
              >
                Hủy
              </button>
            </div>
          </div>
        ) : (
          <button className="btn btn-red" disabled={busy} onClick={() => setConfirming(true)}>
            Đặt lại trò chơi
          </button>
        )}
      </section>
    </div>
  );
}

export default function Admin({ onBack }) {
  const [auth, setAuth] = useState(null);
  const [checking, setChecking] = useState(() => !!store.get(PW_KEY));

  useEffect(() => {
    const saved = store.get(PW_KEY);
    if (!saved) return;
    call('adminLogin', { password: saved })
      .then((data) => setAuth({ password: saved, data }))
      .catch(() => store.set(PW_KEY, null))
      .finally(() => setChecking(false));
  }, []);

  const login = (password, data) => {
    store.set(PW_KEY, password);
    setAuth({ password, data });
  };
  const logout = () => {
    store.set(PW_KEY, null);
    setAuth(null);
  };

  return (
    <div className="page page-admin">
      <button className="link-btn back" onClick={onBack}>
        ← Về trò chơi
      </button>
      {checking ? (
        <p className="muted-text">Đang tải…</p>
      ) : auth ? (
        <Panel password={auth.password} initial={auth.data} onLogout={logout} />
      ) : (
        <Login onLogin={login} />
      )}
    </div>
  );
}
