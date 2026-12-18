import { useEffect, useMemo, useState } from 'react';

function normalize(s) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export default function StudentSheet({ students, busyId, onPick, onClose }) {
  const [q, setQ] = useState('');
  const available = useMemo(() => students.filter((s) => !s.played), [students]);
  const shown = useMemo(() => {
    const n = normalize(q.trim());
    return n ? available.filter((s) => normalize(s.name).includes(n)) : available;
  }, [available, q]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-head">
          <h2 id="sheet-title">Chọn tên bé</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>
        <p className="sheet-sub">Còn {available.length} bạn nhỏ chưa mở quà</p>
        {available.length > 8 && (
          <input
            className="input"
            type="search"
            placeholder="Tìm tên bé…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoComplete="off"
          />
        )}
        <div className="name-grid">
          {shown.map((s) => {
            const taken = s.claim === 'other';
            const mine = s.claim === 'me';
            return (
              <button
                key={s.id}
                className={`name-chip${mine ? ' is-mine' : ''}${taken ? ' is-taken' : ''}`}
                disabled={taken || !!busyId}
                onClick={() => onPick(s)}
              >
                <span className="name-chip-name">{s.name}</span>
                {taken && <span className="name-chip-note">Đang có người chọn…</span>}
                {busyId === s.id && <span className="name-chip-note">Đang giữ chỗ…</span>}
              </button>
            );
          })}
          {shown.length === 0 && <p className="empty">Không tìm thấy tên phù hợp.</p>}
        </div>
      </div>
    </div>
  );
}
