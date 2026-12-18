export default function PrizeCard({ prize, studentName, boxNo, className }) {
  const isTicket = prize.type === 'ticket';
  return (
    <div className={`prize-card ${isTicket ? 'is-ticket' : 'is-gift'}`} role="status" aria-live="polite">
      <div className="prize-eyebrow">
        Hộp số {String(boxNo).padStart(2, '0')} · Quà của bé <strong>{studentName}</strong>
      </div>
      {isTicket ? (
        <div className="ticket">
          <div className="ticket-stub">
            <span>VÉ</span>
            <b>01</b>
          </div>
          <div className="ticket-main">
            <div className="ticket-kicker">{className ? `${className.toUpperCase()} · ` : ''}GOLDEN TICKET</div>
            <div className="ticket-title">VÉ THAM DỰ</div>
            <div className="ticket-stars">★ ★ ★</div>
          </div>
        </div>
      ) : (
        <div className="prize-icon" aria-hidden="true">
          {prize.icon}
        </div>
      )}
      <p className="prize-text">{prize.text}</p>
    </div>
  );
}
