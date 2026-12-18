import { useEffect, useState } from 'react';

const EMOJIS = ['💖', '🤗', '⭐', '🌟', '🌈', '🍀', '🌻', '🌷', '💐', '🎈', '🎉', '🎁', '🧸', '🐻', '🦁', '🐰', '🍭', '🎵', '🎨', '📚', '🚀', '☀️', '🌙', '🏆', '👏', '😘', '🥰', '🤝', '💌', '🎟️'];
const MAX_LEN = 160;

const clone = (m) => ({ ticket: { ...m.ticket }, gifts: m.gifts.map((g) => ({ ...g, pinned: !!g.pinned })) });

function IconPicker({ value, onChange, disabled, label }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="icon-picker">
      <button type="button" className="icon-pick-btn" disabled={disabled} onClick={() => setOpen((o) => !o)} aria-label={`Đổi biểu tượng ${label}`} aria-expanded={open}>
        {value || '💝'}
      </button>
      {open && (
        <div className="icon-pop" role="listbox">
          {EMOJIS.map((e) => (
            <button
              type="button"
              key={e}
              className={e === value ? 'is-on' : ''}
              onClick={() => {
                onChange(e);
                setOpen(false);
              }}
            >
              {e}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Admin editor for the ticket message and the list of gift messages. */
export default function MessageEditor({ messages, locked, giftSlots, busy, onSave, onRestore }) {
  const [draft, setDraft] = useState(() => clone(messages));
  const [dirty, setDirty] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);

  useEffect(() => {
    if (!dirty) setDraft(clone(messages));
  }, [messages, dirty]);

  const update = (fn) => {
    setDraft((d) => {
      const next = clone(d);
      fn(next);
      return next;
    });
    setDirty(true);
  };

  const filled = draft.gifts.filter((g) => g.text.trim());
  const pinnedCount = filled.filter((g) => g.pinned).length;

  const save = async () => {
    const ok = await onSave(draft);
    if (ok) setDirty(false);
  };

  return (
    <div className={`msg-editor${locked ? ' is-disabled' : ''}`}>
      <p className="muted-text">
        Gõ <code>{'{ten}'}</code> để chèn tên bé, ví dụ “Chúc mừng bé {'{ten}'}!”. Lưu lời chúc sẽ xếp lại quà trong các hộp.
      </p>

      <h4 className="msg-sub">🎟️ Lời chúc khi trúng vé tham dự</h4>
      <div className="msg-row msg-ticket">
        <IconPicker
          value={draft.ticket.icon}
          label="vé tham dự"
          disabled={locked}
          onChange={(icon) => update((d) => (d.ticket.icon = icon))}
        />
        <textarea
          className="input msg-text"
          rows={2}
          maxLength={MAX_LEN}
          value={draft.ticket.text}
          disabled={locked}
          onChange={(e) => update((d) => (d.ticket.text = e.target.value))}
          aria-label="Lời chúc vé tham dự"
        />
      </div>

      <h4 className="msg-sub">💌 Lời chúc trong hộp quà thường</h4>
      <p className="muted-text small">
        Có {filled.length} lời chúc cho {giftSlots} hộp quà thường.{' '}
        {filled.length > giftSlots
          ? `Mỗi ván chọn ngẫu nhiên ${giftSlots} lời chúc; lời chúc có ★ luôn được chọn.`
          : filled.length < giftSlots
            ? 'Một số lời chúc sẽ được lặp lại.'
            : 'Mỗi lời chúc nằm trong đúng một hộp.'}
        {pinnedCount > giftSlots && <b className="form-error"> Đang gắn ★ nhiều hơn số hộp, sẽ có lời chúc ★ bị bỏ qua.</b>}
      </p>

      <ol className="msg-list">
        {draft.gifts.map((g, i) => (
          <li key={i} className="msg-row">
            <IconPicker value={g.icon} label={`lời chúc ${i + 1}`} disabled={locked} onChange={(icon) => update((d) => (d.gifts[i].icon = icon))} />
            <textarea
              className="input msg-text"
              rows={2}
              maxLength={MAX_LEN}
              value={g.text}
              placeholder="Nhập lời chúc…"
              disabled={locked}
              onChange={(e) => update((d) => (d.gifts[i].text = e.target.value))}
              aria-label={`Lời chúc ${i + 1}`}
            />
            {!locked && (
              <div className="msg-tools">
                <button
                  type="button"
                  className={`pin-btn${g.pinned ? ' is-on' : ''}`}
                  onClick={() => update((d) => (d.gifts[i].pinned = !d.gifts[i].pinned))}
                  aria-pressed={g.pinned}
                  aria-label={g.pinned ? 'Bỏ luôn có' : 'Luôn có trong ván'}
                  title="Luôn có trong ván"
                >
                  ★
                </button>
                <button
                  type="button"
                  className="row-del"
                  disabled={draft.gifts.length <= 1}
                  onClick={() => update((d) => d.gifts.splice(i, 1))}
                  aria-label={`Xóa lời chúc ${i + 1}`}
                >
                  ✕
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>

      {!locked && (
        <>
          <div className="row list-actions">
            <button type="button" className="btn btn-ghost-dark" onClick={() => update((d) => d.gifts.push({ icon: '💖', text: '', pinned: false }))}>
              ＋ Thêm lời chúc
            </button>
          </div>
          <div className="row">
            <button className="btn btn-green" disabled={busy || !dirty || !filled.length || !draft.ticket.text.trim()} onClick={save}>
              Lưu lời chúc
            </button>
            {dirty && (
              <button className="link-btn" onClick={() => setDirty(false)}>
                Bỏ thay đổi
              </button>
            )}
            <button
              className="link-btn"
              disabled={busy}
              onClick={async () => {
                if (!confirmRestore) return setConfirmRestore(true);
                setConfirmRestore(false);
                if (await onRestore()) setDirty(false);
              }}
              onBlur={() => setConfirmRestore(false)}
            >
              {confirmRestore ? 'Bấm lần nữa để khôi phục' : 'Khôi phục mặc định'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
