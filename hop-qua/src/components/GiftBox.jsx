// Hand-drawn SVG gift box. 7 colour themes x 3 patterns, so neighbouring boxes always differ.

export const THEMES = [
  { body: '#d62839', dark: '#a11b2a', ribbon: '#f6c445', ribbonDark: '#c9971c', dots: '#ffd9df' },
  { body: '#1f7a4d', dark: '#145536', ribbon: '#e63946', ribbonDark: '#a81f2b', dots: '#bfe8cf' },
  { body: '#f2b632', dark: '#c98d12', ribbon: '#c1121f', ribbonDark: '#8d0c16', dots: '#fff1c4' },
  { body: '#0f5c3a', dark: '#0a3f28', ribbon: '#f6c445', ribbonDark: '#c9971c', dots: '#9fd8b6' },
  { body: '#e85d75', dark: '#b8405a', ribbon: '#fff3d6', ribbonDark: '#e0cfa6', dots: '#ffd1dc' },
  { body: '#b5121b', dark: '#7e0c12', ribbon: '#2e9e65', ribbonDark: '#1f7148', dots: '#ffc2c6' },
  { body: '#2a9d8f', dark: '#1d6e64', ribbon: '#f4a261', ribbonDark: '#c97a3c', dots: '#c3f0ea' },
];

function Pattern({ id, kind, color }) {
  if (kind === 0) {
    return (
      <pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1.6" fill={color} opacity="0.55" />
        <circle cx="8" cy="8" r="1.2" fill={color} opacity="0.4" />
      </pattern>
    );
  }
  if (kind === 1) {
    return (
      <pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
        <rect width="3.2" height="9" fill={color} opacity="0.32" />
      </pattern>
    );
  }
  return (
    <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
      <path d="M8 3.2l1.3 2.7 3 .4-2.2 2 .6 3L8 9.9l-2.7 1.4.6-3-2.2-2 3-.4z" fill={color} opacity="0.5" />
    </pattern>
  );
}

/**
 * @param {{ no:number, opened?:boolean, cracked?:boolean, split?:boolean, idPrefix?:string }} props
 * `split` renders the body as two halves (used by the opening animation).
 */
export default function GiftBox({ no, opened = false, cracked = false, split = false, idPrefix = 'g' }) {
  const t = THEMES[(no - 1) % THEMES.length];
  const pid = `${idPrefix}-p-${no}`;
  const kind = (no - 1) % 3;

  const body = (
    <g>
      <rect x="14" y="44" width="72" height="50" rx="5" fill={t.body} />
      <rect x="14" y="44" width="72" height="50" rx="5" fill={`url(#${pid})`} />
      <rect x="14" y="44" width="72" height="9" fill={t.dark} opacity="0.35" />
      <rect x="44" y="44" width="12" height="50" fill={t.ribbon} />
      <rect x="53" y="44" width="3" height="50" fill={t.ribbonDark} opacity="0.6" />
    </g>
  );

  return (
    <svg viewBox="0 0 100 100" className="giftbox-svg" aria-hidden="true">
      <defs>
        <Pattern id={pid} kind={kind} color={t.dots} />
        <clipPath id={`${idPrefix}-l-${no}`}>
          <polygon points="0,40 50,40 46,55 54,68 47,80 52,100 0,100" />
        </clipPath>
        <clipPath id={`${idPrefix}-r-${no}`}>
          <polygon points="50,40 100,40 100,100 52,100 47,80 54,68 46,55" />
        </clipPath>
      </defs>

      <ellipse cx="50" cy="95" rx="38" ry="4" fill="#000" opacity="0.18" />

      {split ? (
        <>
          <g className="half half-left" clipPath={`url(#${idPrefix}-l-${no})`}>{body}</g>
          <g className="half half-right" clipPath={`url(#${idPrefix}-r-${no})`}>{body}</g>
        </>
      ) : (
        <g className="body">{body}</g>
      )}

      {opened && !split && (
        <g>
          <rect x="18" y="47" width="64" height="6" rx="2" fill="#000" opacity="0.25" />
        </g>
      )}

      <g className={`lid${opened ? ' lid-open' : ''}`}>
        <rect x="9" y="31" width="82" height="16" rx="4" fill={t.body} />
        <rect x="9" y="31" width="82" height="16" rx="4" fill={`url(#${pid})`} />
        <rect x="9" y="42" width="82" height="5" rx="2" fill={t.dark} opacity="0.45" />
        <rect x="43" y="31" width="14" height="16" fill={t.ribbon} />
        <rect x="53" y="31" width="4" height="16" fill={t.ribbonDark} opacity="0.6" />
        {/* bow */}
        <path d="M50 31 C 36 12, 22 22, 33 31 Z" fill={t.ribbon} stroke={t.ribbonDark} strokeWidth="1.4" />
        <path d="M50 31 C 64 12, 78 22, 67 31 Z" fill={t.ribbon} stroke={t.ribbonDark} strokeWidth="1.4" />
        <path d="M50 31 L 40 40 L 44 41 Z M50 31 L 60 40 L 56 41 Z" fill={t.ribbonDark} />
        <circle cx="50" cy="30" r="5" fill={t.ribbon} stroke={t.ribbonDark} strokeWidth="1.4" />
        <circle cx="48.5" cy="28.5" r="1.4" fill="#fff" opacity="0.7" />
      </g>

      {cracked && (
        <g className="cracks" fill="none" stroke="#fff8d6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="50,44 46,55 54,68 47,80 52,94" />
          <polyline points="46,55 34,60 28,72" />
          <polyline points="54,68 66,64 74,74" />
          <polyline points="47,80 36,86" />
          <polyline points="30,38 40,36 47,41" />
          <polyline points="70,34 62,39" />
        </g>
      )}

      {!opened && (
        <g className="tag">
          <rect x="31" y="62" width="38" height="20" rx="10" fill="#fffaf0" stroke="#e3b341" strokeWidth="1.6" />
          <text x="50" y="77" textAnchor="middle" fontSize="14" fontWeight="800" fill="#7a1018" fontFamily="'Baloo 2', system-ui">
            {String(no).padStart(2, '0')}
          </text>
        </g>
      )}
    </svg>
  );
}
