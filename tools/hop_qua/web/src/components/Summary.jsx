import { useEffect } from 'react';

export default function Summary({ state, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const opened = state.boxes.filter((b) => b.opened);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet sheet-tall" role="dialog" aria-modal="true" aria-labelledby="sum-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-head">
          <h2 id="sum-title">Tổng kết phần thưởng</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>
        <p className="sheet-sub">
          {opened.length}/{state.total} hộp đã mở · {state.ticketTotal - state.ticketsLeft}/{state.ticketTotal} vé tham dự đã trao
        </p>
        <ol className="summary-list">
          {opened.map((b) => (
            <li key={b.no} className={b.prize.type === 'ticket' ? 'is-ticket' : ''}>
              <span className="sum-no">{String(b.no).padStart(2, '0')}</span>
              <span className="sum-body">
                <b>{b.studentName}</b>
                <span>
                  {b.prize.icon} {b.prize.type === 'ticket' ? 'Vé tham dự' : b.prize.text}
                </span>
              </span>
            </li>
          ))}
          {opened.length === 0 && <p className="empty">Chưa có hộp quà nào được mở.</p>}
        </ol>
      </div>
    </div>
  );
}
