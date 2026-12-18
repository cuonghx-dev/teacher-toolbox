import { useCallback, useEffect, useRef, useState } from 'react';
import { call } from '../api.js';
import { useGame } from '../useGame.js';
import { fireworks } from '../confetti.js';
import GiftBox from './GiftBox.jsx';
import OpenOverlay from './OpenOverlay.jsx';
import StudentSheet from './StudentSheet.jsx';
import Summary from './Summary.jsx';

const CLAIM_HEARTBEAT_MS = 60 * 1000;

function Stat({ icon, label, value, total, tone }) {
  return (
    <div className={`stat stat-${tone}`}>
      <span className="stat-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="stat-text">
        <span className="stat-value">
          {value}
          <small>/{total}</small>
        </span>
        <span className="stat-label">{label}</span>
      </span>
    </div>
  );
}

export default function Game({ clientId, onAdmin }) {
  const { state, error, accept, refresh } = useGame(clientId);
  const [sheet, setSheet] = useState(false);
  const [summary, setSummary] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [opening, setOpening] = useState(null);
  const [toast, setToast] = useState(null);
  const celebrated = useRef(false);

  const showToast = useCallback((msg, tone = 'warn') => {
    setToast({ msg, tone, key: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  const me = state?.students.find((s) => s.id === state.myClaim) || null;
  const meId = me?.id;

  // Keep the name reserved while the parent is still deciding.
  useEffect(() => {
    if (!meId) return undefined;
    const t = setInterval(() => {
      call('claim', { clientId, studentId: meId }).then(accept).catch(() => {});
    }, CLAIM_HEARTBEAT_MS);
    return () => clearInterval(t);
  }, [meId, clientId, accept]);

  useEffect(() => {
    if (state?.done && !celebrated.current && !opening) {
      celebrated.current = true;
      fireworks();
    }
    if (state && !state.done) celebrated.current = false;
  }, [state, opening]);

  const pickStudent = async (s) => {
    setBusyId(s.id);
    try {
      accept(await call('claim', { clientId, studentId: s.id }));
      setSheet(false);
    } catch (e) {
      if (e.state) accept(e.state);
      showToast(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const changeStudent = async () => {
    try {
      accept(await call('release', { clientId }));
    } catch {
      /* the claim simply expires */
    }
    setSheet(true);
  };

  const tapBox = (box) => {
    if (opening) return;
    if (box.opened) {
      showToast(`Hộp số ${String(box.no).padStart(2, '0')} đã được bé ${box.studentName} mở rồi.`, 'info');
      return;
    }
    if (!me) {
      showToast('Ba mẹ hãy chọn tên bé trước nhé!', 'info');
      setSheet(true);
      return;
    }
    const request = call('open', { clientId, studentId: me.id, boxNo: box.no });
    request.catch(() => {}); // handled by OpenOverlay
    setOpening({ boxNo: box.no, request });
  };

  if (!state) {
    return (
      <div className="loading">
        <div className="loading-box">
          <GiftBox no={1} idPrefix="ld" />
        </div>
        <p>{error || 'Đang mở kho quà…'}</p>
        {error && (
          <button className="btn btn-gold" onClick={refresh}>
            Thử lại
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="page">
      <header className="hero">
        <div className="hero-garland" aria-hidden="true" />
        <h1>
          <span className="hero-emoji" aria-hidden="true">
            🎁
          </span>
          <span className="hero-title">Hộp quà may mắn</span>
          {state.className && <span className="hero-class">{state.className}</span>}
        </h1>
        <p className="hero-sub">Mỗi bạn nhỏ một lần chọn – Một món quà bất ngờ đang chờ đón!</p>
      </header>

      <section className="stats" aria-label="Thông tin trò chơi">
        <Stat icon="🎁" label="Hộp còn lại" value={state.boxesLeft} total={state.total} tone="red" />
        <Stat icon="🎟️" label="Vé tham dự" value={state.ticketsLeft} total={state.ticketTotal} tone="gold" />
        <Stat icon="🧒" label="Đã tham gia" value={state.playedCount} total={state.total} tone="green" />
      </section>

      {state.done ? (
        <section className="done-banner">
          <p className="done-title">🎉 Chúc mừng {state.total} bạn nhỏ{state.className ? ` ${state.className}` : ''} đã hoàn thành lượt chơi!</p>
          <div className="done-actions">
            <button className="btn btn-gold" onClick={() => setSummary(true)}>
              Xem tổng kết phần thưởng
            </button>
            <button className="btn btn-ghost" onClick={fireworks}>
              Bắn pháo hoa 🎆
            </button>
          </div>
        </section>
      ) : (
        <section className={`step ${me ? 'step-ready' : ''}`} aria-live="polite">
          {me ? (
            <>
              <div className="step-num">2</div>
              <div className="step-body">
                <p className="step-title">
                  Bé <b>{me.name}</b> ơi, chọn 1 hộp quà nhé!
                </p>
                <p className="step-hint">Chạm vào hộp quà bé thích. Mỗi bé chỉ được mở 1 lần.</p>
              </div>
              <button className="link-btn" onClick={changeStudent}>
                Đổi tên
              </button>
            </>
          ) : (
            <>
              <div className="step-num">1</div>
              <div className="step-body">
                <p className="step-title">Ba mẹ chọn tên bé để bắt đầu</p>
                <p className="step-hint">Sau đó chọn một hộp quà bất kỳ bên dưới.</p>
              </div>
              <button className="btn btn-gold" onClick={() => setSheet(true)}>
                Chọn tên bé
              </button>
            </>
          )}
        </section>
      )}

      <section className={`grid${me && !state.done ? ' grid-ready' : ''}`} aria-label="Các hộp quà">
        {state.boxes.map((b) => (
          <button
            key={b.no}
            className={`tile${b.opened ? ' tile-opened' : ''}${b.prize?.type === 'ticket' ? ' tile-ticket' : ''}`}
            onClick={() => tapBox(b)}
            aria-label={
              b.opened
                ? `Hộp số ${b.no}, đã mở bởi ${b.studentName}`
                : `Hộp quà số ${b.no}, chưa mở`
            }
            style={{ '--i': b.no }}
          >
            <span className="tile-box">
              <GiftBox no={b.no} opened={b.opened} />
              {b.opened && (
                <span className="tile-peek" aria-hidden="true">
                  {b.prize.icon}
                </span>
              )}
            </span>
            {b.opened ? (
              <span className="tile-caption">
                <span className="tile-no">{String(b.no).padStart(2, '0')}</span>
                <span className="tile-name">{b.studentName}</span>
              </span>
            ) : null}
          </button>
        ))}
      </section>

      <footer className="foot">
        {state.playedCount > 0 && !state.done && (
          <button className="link-btn" onClick={() => setSummary(true)}>
            Xem các phần quà đã mở
          </button>
        )}
        <button className="link-btn muted" onClick={onAdmin}>
          Khu vực giáo viên
        </button>
      </footer>

      {error && <div className="net-pill">⚠️ {error}</div>}
      {toast && (
        <div key={toast.key} className={`toast toast-${toast.tone}`} role="alert">
          {toast.msg}
        </div>
      )}

      {sheet && <StudentSheet students={state.students} busyId={busyId} onPick={pickStudent} onClose={() => setSheet(false)} />}
      {summary && <Summary state={state} onClose={() => setSummary(false)} />}
      {opening && (
        <OpenOverlay
          key={opening.boxNo}
          boxNo={opening.boxNo}
          className={state.className}
          request={opening.request}
          onDone={(r) => {
            accept(r.state);
            setOpening(null);
          }}
          onFail={(e) => {
            if (e.state) accept(e.state);
            setOpening(null);
            showToast(e.message);
          }}
        />
      )}
    </div>
  );
}
