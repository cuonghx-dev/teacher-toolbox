import { useEffect, useRef, useState } from 'react';

const splitLines = (text) =>
  text
    .split(/\r?\n|\t/)
    .map((n) => n.replace(/^\s*\d+[.)\-\s]+/, '').trim()) // drop "1. " / "01) " numbering from pasted lists
    .filter(Boolean);

/**
 * One row per student: numbered input + remove button.
 * Enter jumps to (or creates) the next row; pasting several lines into a row splits them into rows.
 * "Dán cả danh sách" switches to a textarea for pasting from Excel / Zalo / Word.
 */
export default function StudentListEditor({ value, onChange, disabled }) {
  const refs = useRef([]);
  const [focusIdx, setFocusIdx] = useState(null);
  const [bulk, setBulk] = useState(false);
  const [bulkText, setBulkText] = useState('');

  useEffect(() => {
    if (focusIdx === null) return;
    refs.current[focusIdx]?.focus();
    setFocusIdx(null);
  }, [focusIdx, value]);

  const lower = value.map((n) => n.trim().toLowerCase());
  const isDup = (i) => lower[i] && lower.indexOf(lower[i]) !== i;

  const setAt = (i, name) => onChange(value.map((n, j) => (j === i ? name : n)));

  const insertAfter = (i, names) => {
    const next = [...value.slice(0, i + 1), ...names, ...value.slice(i + 1)];
    onChange(next);
    setFocusIdx(i + names.length);
  };

  const remove = (i) => {
    onChange(value.filter((_, j) => j !== i));
    setFocusIdx(Math.max(0, i - 1));
  };

  const onKeyDown = (e, i) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (i === value.length - 1) insertAfter(i, ['']);
      else setFocusIdx(i + 1);
    } else if (e.key === 'Backspace' && value[i] === '' && value.length > 1) {
      e.preventDefault();
      remove(i);
    }
  };

  const onPaste = (e, i) => {
    const text = e.clipboardData.getData('text');
    const lines = splitLines(text);
    if (lines.length < 2) return;
    e.preventDefault();
    const merged = [...value];
    merged[i] = lines[0];
    onChange([...merged.slice(0, i + 1), ...lines.slice(1), ...merged.slice(i + 1)]);
    setFocusIdx(i + lines.length - 1);
  };

  const applyBulk = (mode) => {
    const lines = splitLines(bulkText);
    if (!lines.length) return;
    const kept = mode === 'append' ? value.filter((n) => n.trim()) : [];
    onChange([...kept, ...lines]);
    setBulk(false);
    setBulkText('');
  };

  if (bulk) {
    return (
      <div className="bulk">
        <p className="muted-text small">
          Dán danh sách từ Excel, Zalo, Word… <b>mỗi dòng một tên</b>. Số thứ tự đầu dòng (1. 2. …) sẽ tự được bỏ.
        </p>
        <textarea
          className="input textarea"
          rows={10}
          value={bulkText}
          onChange={(e) => setBulkText(e.target.value)}
          placeholder={'Nguyễn Minh An\nTrần Bảo Ngọc\nLê Gia Huy'}
          autoFocus
        />
        <p className="muted-text small">Nhận được {splitLines(bulkText).length} tên.</p>
        <div className="row">
          <button className="btn btn-green" disabled={!splitLines(bulkText).length} onClick={() => applyBulk('replace')}>
            Thay cả danh sách
          </button>
          <button className="btn btn-ghost-dark" disabled={!splitLines(bulkText).length} onClick={() => applyBulk('append')}>
            Thêm vào cuối
          </button>
          <button className="link-btn" onClick={() => setBulk(false)}>
            Hủy
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`list-editor${disabled ? ' is-disabled' : ''}`}>
      <ol className="student-rows">
        {value.map((name, i) => (
          <li key={i} className={`student-row${isDup(i) ? ' is-dup' : ''}`}>
            <span className="row-no">{String(i + 1).padStart(2, '0')}</span>
            <input
              ref={(el) => (refs.current[i] = el)}
              className="input row-input"
              value={name}
              placeholder="Tên học sinh"
              disabled={disabled}
              enterKeyHint={i === value.length - 1 ? 'enter' : 'next'}
              autoComplete="off"
              autoCapitalize="words"
              maxLength={40}
              onChange={(e) => setAt(i, e.target.value)}
              onKeyDown={(e) => onKeyDown(e, i)}
              onPaste={(e) => onPaste(e, i)}
              aria-label={`Học sinh số ${i + 1}`}
            />
            {!disabled && (
              <button className="row-del" onClick={() => remove(i)} aria-label={`Xóa học sinh số ${i + 1}`} disabled={value.length <= 1}>
                ✕
              </button>
            )}
            {isDup(i) && <span className="row-warn">Tên bị trùng</span>}
          </li>
        ))}
      </ol>
      {!disabled && (
        <div className="row list-actions">
          <button className="btn btn-ghost-dark" onClick={() => insertAfter(value.length - 1, [''])}>
            ＋ Thêm học sinh
          </button>
          <button className="link-btn" onClick={() => setBulk(true)}>
            Dán cả danh sách
          </button>
        </div>
      )}
    </div>
  );
}
