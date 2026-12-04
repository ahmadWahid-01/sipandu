import React from 'react';

export const NUSANTARA_BATIK_THEMES = [
  {
    value: 'sekar-nusantara',
    label: 'Sekar Nusantara – Flora Elegan',
    category: 'Flora'
  },
  {
    value: 'alas-lestari',
    label: 'Alas Lestari – Flora Tropis',
    category: 'Flora'
  },
  {
    value: 'garuda-kencana',
    label: 'Garuda Kencana – Fauna Burung',
    category: 'Fauna'
  },
  {
    value: 'satwa-nusantara',
    label: 'Satwa Nusantara – Fauna Darat',
    category: 'Fauna'
  },
  {
    value: 'harmoni-nusantara',
    label: 'Harmoni Nusantara – Flora & Fauna',
    category: 'Flora & Fauna'
  },
  {
    value: 'taman-kehidupan',
    label: 'Taman Kehidupan – Flora & Fauna Tropis',
    category: 'Flora & Fauna Tropis'
  }
];

const NUSANTARA_THEME_SET = new Set(NUSANTARA_BATIK_THEMES.map((t) => t.value));

export function isNusantaraBatikTheme(type) {
  return NUSANTARA_THEME_SET.has(type);
}

function SekarNusantaraDefs({ p, color }) {
  return (
    <>
      <g id={`${p}-isen`} fill={color}>
        <circle cx="0" cy="0" r="1.8" opacity="0.7" />
        <circle cx="14" cy="8" r="1.3" opacity="0.55" />
        <circle cx="-12" cy="10" r="1.3" opacity="0.55" />
        <circle cx="8" cy="-14" r="1.4" opacity="0.6" />
        <circle cx="-10" cy="-11" r="1.2" opacity="0.6" />
      </g>
      <g id={`${p}-melati`} fill="none" stroke={color}>
        <circle cx="0" cy="0" r="64" strokeWidth="1.1" strokeDasharray="3 5" opacity="0.6" />
        <g strokeWidth="1.8" strokeLinejoin="round">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path key={deg} d="M0,0 C-14,-20 -20,-44 0,-60 C20,-44 14,-20 0,0 Z" fill={color} fillOpacity="0.1" transform={`rotate(${deg})`} />
          ))}
        </g>
        <g strokeWidth="1" strokeLinecap="round" opacity="0.75">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line key={deg} x1="0" y1="-18" x2="0" y2="-48" transform={`rotate(${deg})`} />
          ))}
        </g>
        <g strokeWidth="1.6">
          {[22.5, 82.5, 142.5, 202.5, 262.5, 322.5].map((deg) => (
            <path key={deg} d="M0,0 C-10,-14 -12,-30 0,-38 C12,-30 10,-14 0,0 Z" fill={color} fillOpacity="0.18" transform={`rotate(${deg})`} />
          ))}
        </g>
        <circle cx="0" cy="0" r="13" fill={color} fillOpacity="0.22" strokeWidth="1.8" />
        <circle cx="0" cy="0" r="5" fill={color} fillOpacity="0.55" strokeWidth="1.2" />
      </g>
      <g id={`${p}-teratai`} fill="none" stroke={color}>
        <circle cx="0" cy="0" r="82" strokeWidth="1.4" strokeDasharray="4 4" opacity="0.7" />
        <g strokeWidth="1.8">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path key={deg} d="M0,0 C-18,-24 -26,-56 0,-80 C26,-56 18,-24 0,0 Z" fill={color} fillOpacity="0.12" transform={`rotate(${deg})`} />
          ))}
        </g>
        <g strokeWidth="1.7">
          {[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((deg) => (
            <path key={deg} d="M0,0 C-15,-20 -22,-46 0,-66 C22,-46 15,-20 0,0 Z" fill={color} fillOpacity="0.18" transform={`rotate(${deg})`} />
          ))}
        </g>
        <g strokeWidth="1.5">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path key={deg} d="M0,0 C-9,-12 -10,-28 0,-36 C10,-28 9,-12 0,0 Z" fill={color} fillOpacity="0.26" transform={`rotate(${deg})`} />
          ))}
        </g>
        <circle cx="0" cy="0" r="14" fill={color} fillOpacity="0.35" strokeWidth="1.8" />
        <circle cx="0" cy="0" r="5.5" fill={color} />
      </g>
      <g id={`${p}-sulur`} fill="none" stroke={color}>
        <path d="M-75,75 C-45,35 -20,25 0,0 C20,-25 45,-35 75,-75" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M-28,28 C-44,10 -50,-8 -36,-16 C-26,-22 -18,-10 -26,-4" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M28,-28 C44,-10 50,8 36,16 C26,22 18,10 26,4" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M-12,12 C-34,14 -52,32 -54,50 C-36,48 -18,32 -12,12 Z" fill={color} fillOpacity="0.18" strokeWidth="1.6" />
        <path d="M12,-12 C34,-14 52,-32 54,-50 C36,-48 18,-32 12,-12 Z" fill={color} fillOpacity="0.18" strokeWidth="1.6" />
      </g>
      <g id={`${p}-tunas`} fill="none" stroke={color}>
        <path d="M-40,0 Q0,-8 40,0" strokeWidth="2" strokeLinecap="round" />
        <path d="M0,-4 C-10,-18 -10,-34 0,-44 C10,-34 10,-18 0,-4 Z" fill={color} fillOpacity="0.2" strokeWidth="1.6" />
        <path d="M0,4 C-10,18 -10,34 0,44 C10,34 10,18 0,4 Z" fill={color} fillOpacity="0.2" strokeWidth="1.6" />
      </g>
      <pattern id={p} width="400" height="400" patternUnits="userSpaceOnUse" patternTransform="rotate(22) scale(0.75)">
        <path d="M0,0 L400,400 M400,0 L0,400 M200,0 L400,200 L200,400 L0,200 Z" fill="none" stroke={color} strokeWidth="1.2" strokeDasharray="6 6" opacity="0.4" />
        <use href={`#${p}-isen`} x="90" y="55" />
        <use href={`#${p}-isen`} x="310" y="55" />
        <use href={`#${p}-isen`} x="90" y="345" />
        <use href={`#${p}-isen`} x="310" y="345" />
        <use href={`#${p}-sulur`} transform="translate(105, 105) rotate(90)" />
        <use href={`#${p}-sulur`} transform="translate(295, 105)" />
        <use href={`#${p}-sulur`} transform="translate(105, 295)" />
        <use href={`#${p}-sulur`} transform="translate(295, 295) rotate(90)" />
        <use href={`#${p}-teratai`} x="200" y="200" />
        <use href={`#${p}-tunas`} x="200" y="0" />
        <use href={`#${p}-tunas`} x="200" y="400" />
        <use href={`#${p}-tunas`} transform="translate(0, 200) rotate(90)" />
        <use href={`#${p}-tunas`} transform="translate(400, 200) rotate(90)" />
        <use href={`#${p}-melati`} x="0" y="0" />
        <use href={`#${p}-melati`} x="400" y="0" />
        <use href={`#${p}-melati`} x="0" y="400" />
        <use href={`#${p}-melati`} x="400" y="400" />
      </pattern>
    </>
  );
}

function AlasLestariDefs({ p, color }) {
  return (
    <>
      <g id={`${p}-pisang`} fill="none" stroke={color}>
        <path d="M0,75 C-18,55 -36,30 -38,-5 C-39,-22 -28,-38 -22,-42 L-6,-28 L-28,-50 C-22,-66 -12,-82 0,-92 C14,-80 26,-62 32,-42 L10,-28 L35,-36 C38,-14 34,12 24,35 L8,24 L20,42 C12,58 6,68 0,75 Z"
          fill={color} fillOpacity="0.16" strokeWidth="2" strokeLinejoin="round" />
        <path d="M0,85 Q2,0 0,-90" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M1,28 Q-16,18 -32,6 M1,10 Q-18,0 -34,-14 M1,-10 Q-14,-20 -26,-32 M1,18 Q18,10 30,-2 M1,-4 Q18,-12 32,-26" strokeWidth="1.1" opacity="0.8" />
      </g>
      <g id={`${p}-monstera`} fill="none" stroke={color}>
        <path d="M0,58 C-16,56 -32,48 -44,34 L-20,26 L-48,20 C-52,6 -50,-10 -44,-22 L-18,-14 L-40,-32 C-32,-46 -18,-56 0,-64 C18,-56 32,-46 40,-32 L18,-14 L44,-22 C50,-10 52,6 48,20 L20,26 L44,34 C32,48 16,56 0,58 Z"
          fill={color} fillOpacity="0.18" strokeWidth="1.8" strokeLinejoin="round" />
        <ellipse cx="-16" cy="4" rx="5" ry="9" transform="rotate(-25 -16 4)" strokeWidth="1.2" />
        <ellipse cx="16" cy="4" rx="5" ry="9" transform="rotate(25 16 4)" strokeWidth="1.2" />
        <path d="M0,74 L0,-56" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g id={`${p}-sepatu`} fill="none" stroke={color}>
        <g strokeWidth="1.8" strokeLinejoin="round">
          {[0, 72, 144, 216, 288].map((deg) => (
            <path key={deg} d="M0,0 C-18,-14 -32,-42 -12,-56 C-4,-61 4,-61 12,-56 C32,-42 18,-14 0,0 Z" fill={color} fillOpacity="0.14" transform={`rotate(${deg})`} />
          ))}
        </g>
        <circle cx="0" cy="0" r="10" fill={color} fillOpacity="0.3" strokeWidth="1.6" />
        <path d="M0,0 Q12,-22 22,-42" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="22" cy="-42" r="3.2" fill={color} />
      </g>
      <g id={`${p}-anggrek`} fill="none" stroke={color}>
        <path d="M0,0 C-10,-16 -12,-36 0,-48 C12,-36 10,-16 0,0 Z" fill={color} fillOpacity="0.12" strokeWidth="1.6" />
        <path d="M0,0 C-16,-14 -42,-16 -46,2 C-42,18 -18,14 0,0 Z" fill={color} fillOpacity="0.15" strokeWidth="1.8" />
        <path d="M0,0 C16,-14 42,-16 46,2 C42,18 18,14 0,0 Z" fill={color} fillOpacity="0.15" strokeWidth="1.8" />
        <path d="M0,2 C-12,8 -14,26 0,30 C14,26 12,8 0,2 Z" fill={color} fillOpacity="0.28" strokeWidth="1.6" />
        <circle cx="0" cy="4" r="3.5" fill={color} />
      </g>
      <g id={`${p}-pakis`} fill="none" stroke={color}>
        <path d="M-65,45 C-35,20 -10,-10 15,-35 C30,-48 48,-45 50,-30 C52,-18 40,-12 34,-20" strokeWidth="2.6" strokeLinecap="round" />
        <g fill={color} fillOpacity="0.2" strokeWidth="1.4">
          <path d="M-48,30 C-58,18 -60,6 -46,6 C-42,14 -42,22 -48,30 Z" />
          <path d="M-30,14 C-40,2 -42,-10 -28,-10 C-24,-2 -24,6 -30,14 Z" />
          <path d="M-12,-4 C-22,-16 -22,-26 -10,-26 C-6,-18 -6,-10 -12,-4 Z" />
        </g>
      </g>
      <pattern id={p} width="420" height="420" patternUnits="userSpaceOnUse" patternTransform="rotate(-14) scale(0.76)">
        <use href={`#${p}-pakis`} transform="translate(115, 135) rotate(-15)" />
        <use href={`#${p}-pakis`} transform="translate(305, 295) rotate(165)" />
        <use href={`#${p}-pisang`} transform="translate(210, 210) rotate(-28) scale(1.05)" />
        <use href={`#${p}-pisang`} transform="translate(95, 285) rotate(42) scale(0.75)" />
        <use href={`#${p}-monstera`} transform="translate(210, 0) scale(0.9)" />
        <use href={`#${p}-monstera`} transform="translate(210, 420) scale(0.9)" />
        <use href={`#${p}-monstera`} transform="translate(330, 185) rotate(35) scale(0.82)" />
        <use href={`#${p}-sepatu`} transform="translate(0, 0) scale(0.88)" />
        <use href={`#${p}-sepatu`} transform="translate(420, 0) scale(0.88)" />
        <use href={`#${p}-sepatu`} transform="translate(0, 420) scale(0.88)" />
        <use href={`#${p}-sepatu`} transform="translate(420, 420) scale(0.88)" />
        <use href={`#${p}-anggrek`} transform="translate(0, 210) rotate(-20) scale(0.9)" />
        <use href={`#${p}-anggrek`} transform="translate(420, 210) rotate(-20) scale(0.9)" />
        <use href={`#${p}-anggrek`} transform="translate(290, 305) rotate(25) scale(0.85)" />
      </pattern>
    </>
  );
}

function GarudaKencanaDefs({ p, color }) {
  return (
    <>
      <g id={`${p}-isen`} fill="none" stroke={color}>
        <polygon points="0,-16 14,0 0,16 -14,0" fill={color} fillOpacity="0.14" strokeWidth="1.4" />
        <polygon points="0,-9 8,0 0,9 -8,0" strokeWidth="1" />
        <circle cx="0" cy="0" r="2.5" fill={color} />
      </g>
      <g id={`${p}-bulu`} fill="none" stroke={color}>
        <path d="M0,26 C-10,14 -12,-6 0,-26 C12,-6 10,14 0,26 Z" fill={color} fillOpacity="0.14" strokeWidth="1.5" />
        <path d="M0,22 C-6,12 -7,-4 0,-18 C7,-4 6,12 0,22 Z" strokeWidth="1" />
      </g>
      <g id={`${p}-garuda`} fill="none" stroke={color}>
        <path d="M-10,6 C-34,14 -68,18 -92,-8 C-76,-16 -56,-12 -40,-18 C-62,-24 -84,-34 -96,-54 C-74,-54 -52,-42 -36,-38 C-52,-52 -66,-68 -72,-84 C-50,-76 -30,-56 -16,-32 Z"
          fill={color} fillOpacity="0.16" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M-12,2 C-32,8 -56,6 -72,-12 C-58,-16 -42,-14 -30,-20 C-46,-26 -62,-36 -70,-50 C-50,-48 -34,-34 -20,-20 Z" strokeWidth="1.3" />
        <path d="M10,6 C34,14 68,18 92,-8 C76,-16 56,-12 40,-18 C62,-24 84,-34 96,-54 C74,-54 52,-42 36,-38 C52,-52 66,-68 72,-84 C50,-76 30,-56 16,-32 Z"
          fill={color} fillOpacity="0.16" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M12,2 C32,8 56,6 72,-12 C58,-16 42,-14 30,-20 C46,-26 62,-36 70,-50 C50,-48 34,-34 20,-20 Z" strokeWidth="1.3" />
        <path d="M0,22 C-8,48 -8,74 0,92 C8,74 8,48 0,22 Z" fill={color} fillOpacity="0.2" strokeWidth="1.6" />
        <path d="M0,-32 C-18,-22 -22,6 -12,24 C-6,32 6,32 12,24 C22,6 18,-22 0,-32 Z" fill={color} fillOpacity="0.22" strokeWidth="1.8" />
        <path d="M-10,-30 C-14,-44 -6,-56 4,-54 C14,-52 18,-42 12,-32 Z" fill={color} fillOpacity="0.24" strokeWidth="1.6" />
        <path d="M12,-46 C24,-46 30,-38 26,-32 C22,-36 16,-38 10,-36 Z" strokeWidth="1.5" />
        <path d="M-10,-46 L-14,-64 L-4,-54 L2,-68 L8,-54 L16,-62 L10,-44 Z" fill={color} fillOpacity="0.28" strokeWidth="1.5" />
      </g>
      <g id={`${p}-merak`} fill="none" stroke={color}>
        <path d="M-8,12 C-34,18 -68,36 -84,64 C-64,68 -40,62 -18,46 C-34,58 -46,74 -50,90 C-30,84 -10,66 4,40 Z"
          fill={color} fillOpacity="0.14" strokeWidth="1.8" />
        <ellipse cx="-58" cy="52" rx="8" ry="11" transform="rotate(35 -58 52)" fill={color} fillOpacity="0.24" strokeWidth="1.2" />
        <ellipse cx="-36" cy="68" rx="7.5" ry="10" transform="rotate(25 -36 68)" fill={color} fillOpacity="0.24" strokeWidth="1.2" />
        <path d="M-12,14 C-16,-4 0,-18 14,-8 C24,0 22,18 6,24 C-4,26 -10,20 -12,14 Z" fill={color} fillOpacity="0.22" strokeWidth="1.8" />
        <path d="M8,-6 C16,-22 10,-42 22,-48 C28,-50 32,-44 26,-38 C20,-34 22,-18 16,-4 Z" strokeWidth="1.8" />
      </g>
      <g id={`${p}-cenderawasih`} fill="none" stroke={color}>
        <path d="M-10,10 C-36,28 -68,30 -88,10" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M-6,8 C-28,16 -52,18 -70,4 C-48,2 -26,-2 -6,8 Z" fill={color} fillOpacity="0.14" strokeWidth="1.4" />
        <path d="M-2,-4 C-16,-24 -36,-38 -52,-32 C-42,-16 -24,-6 -6,4 Z" fill={color} fillOpacity="0.2" strokeWidth="1.6" />
        <path d="M-12,10 C-4,-6 12,-14 22,-8 C28,-4 24,10 10,16 C0,18 -8,16 -12,10 Z" fill={color} fillOpacity="0.22" strokeWidth="1.8" />
        <circle cx="22" cy="-12" r="7" fill={color} fillOpacity="0.28" strokeWidth="1.6" />
      </g>
      <pattern id={p} width="440" height="440" patternUnits="userSpaceOnUse" patternTransform="rotate(14) scale(0.75)">
        <path d="M220,0 L440,220 L220,440 L0,220 Z" fill="none" stroke={color} strokeWidth="1.4" strokeDasharray="5 5" opacity="0.4" />
        <use href={`#${p}-isen`} x="110" y="55" />
        <use href={`#${p}-isen`} x="330" y="55" />
        <use href={`#${p}-isen`} x="110" y="385" />
        <use href={`#${p}-isen`} x="330" y="385" />
        <use href={`#${p}-bulu`} transform="translate(75, 220) rotate(-30)" />
        <use href={`#${p}-bulu`} transform="translate(365, 220) rotate(30)" />
        <use href={`#${p}-garuda`} x="220" y="220" />
        <use href={`#${p}-merak`} transform="translate(220, 0) scale(0.85)" />
        <use href={`#${p}-merak`} transform="translate(220, 440) scale(0.85)" />
        <use href={`#${p}-cenderawasih`} transform="translate(0, 220) scale(-0.88, 0.88)" />
        <use href={`#${p}-cenderawasih`} transform="translate(440, 220) scale(-0.88, 0.88)" />
        <use href={`#${p}-garuda`} transform="translate(0, 0) scale(0.65, -0.65)" />
        <use href={`#${p}-garuda`} transform="translate(440, 0) scale(0.65, -0.65)" />
        <use href={`#${p}-garuda`} transform="translate(0, 440) scale(0.65, -0.65)" />
        <use href={`#${p}-garuda`} transform="translate(440, 440) scale(0.65, -0.65)" />
      </pattern>
    </>
  );
}

function SatwaNusantaraDefs({ p, color }) {
  return (
    <>
      <g id={`${p}-harimau`} fill="none" stroke={color}>
        <path d="M-36,4 C-56,0 -66,-18 -56,-30 C-50,-36 -42,-30 -46,-22 C-52,-12 -44,-4 -30,-2 Z" fill={color} fillOpacity="0.16" strokeWidth="1.6" />
        <path d="M-36,6 C-34,-12 -14,-20 10,-16 C22,-14 30,-24 38,-22 C48,-20 52,-10 46,-2 C40,4 36,16 38,26 L28,26 L24,10 C12,12 -4,12 -14,10 L-18,26 L-28,26 L-26,12 L-34,24 L-42,22 Z"
          fill={color} fillOpacity="0.18" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M-24,-8 C-20,-2 -20,4 -24,8 M-14,-13 C-10,-4 -10,4 -13,9 M-4,-15 C0,-5 0,4 -3,9 M6,-15 C10,-6 10,3 7,8" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g id={`${p}-rusa`} fill="none" stroke={color}>
        <path d="M22,-28 C20,-42 12,-52 6,-56 M16,-40 L24,-48 M26,-28 C30,-42 38,-50 44,-54 M32,-40 L26,-48" strokeWidth="2" strokeLinecap="round" />
        <path d="M-32,2 C-28,-12 -10,-16 8,-14 C14,-20 18,-30 24,-30 C30,-30 34,-24 30,-18 C26,-12 24,0 24,10 L28,28 L20,28 L16,10 C4,12 -10,12 -18,10 L-22,28 L-30,28 L-26,10 L-34,26 L-40,24 Z"
          fill={color} fillOpacity="0.16" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="-16" cy="-4" r="2" fill={color} />
        <circle cx="-8" cy="-7" r="2" fill={color} />
        <circle cx="0" cy="-3" r="2" fill={color} />
      </g>
      <g id={`${p}-gajah`} fill="none" stroke={color}>
        <path d="M-34,8 C-36,-14 -16,-24 8,-22 C24,-20 34,-12 36,2 C38,14 48,14 52,4 C55,-2 60,2 56,10 C50,22 34,22 28,10 L26,28 L14,28 L14,12 C4,14 -8,14 -14,12 L-14,28 L-26,28 L-28,12 L-34,12 Z"
          fill={color} fillOpacity="0.18" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M32,6 C40,12 48,10 52,4 C46,6 40,6 34,2 Z" strokeWidth="1.4" />
        <path d="M12,-16 C2,-18 -4,-4 4,4 C12,10 22,4 22,-8 Z" fill={color} fillOpacity="0.22" strokeWidth="1.6" />
        <path d="M-22,-18 C-14,-22 0,-22 6,-18 L4,-2 C-6,0 -16,0 -24,-2 Z" fill={color} fillOpacity="0.28" strokeWidth="1.5" />
      </g>
      <g id={`${p}-kupu`} fill="none" stroke={color}>
        <path d="M0,-2 C-12,-16 -28,-18 -26,-2 C-24,8 -10,8 0,2 Z" fill={color} fillOpacity="0.16" strokeWidth="1.6" />
        <path d="M0,-2 C12,-16 28,-18 26,-2 C24,8 10,8 0,2 Z" fill={color} fillOpacity="0.16" strokeWidth="1.6" />
        <path d="M0,2 C-10,6 -20,18 -12,22 C-4,24 0,14 0,4 Z" fill={color} fillOpacity="0.24" strokeWidth="1.5" />
        <path d="M0,2 C10,6 20,18 12,22 C4,24 0,14 0,4 Z" fill={color} fillOpacity="0.24" strokeWidth="1.5" />
        <ellipse cx="0" cy="3" rx="2.5" ry="10" fill={color} />
      </g>
      <g id={`${p}-tanaman`} fill="none" stroke={color}>
        <path d="M-45,0 Q0,-10 45,0" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M0,-4 C-8,-16 -8,-28 0,-36 C8,-28 8,-16 0,-4 Z" fill={color} fillOpacity="0.18" strokeWidth="1.5" />
      </g>
      <pattern id={p} width="420" height="420" patternUnits="userSpaceOnUse" patternTransform="rotate(28) scale(0.75)">
        <path d="M0,210 L210,0 L420,210 L210,420 Z" fill="none" stroke={color} strokeWidth="1.6" opacity="0.35" />
        <use href={`#${p}-tanaman`} transform="translate(210, 105)" />
        <use href={`#${p}-tanaman`} transform="translate(210, 315) rotate(180)" />
        <use href={`#${p}-gajah`} transform="translate(210, 210) scale(1.1)" />
        <use href={`#${p}-harimau`} transform="translate(105, 105) scale(0.95)" />
        <use href={`#${p}-harimau`} transform="translate(315, 315) scale(-0.95, 0.95)" />
        <use href={`#${p}-rusa`} transform="translate(315, 105) scale(-0.95, 0.95)" />
        <use href={`#${p}-rusa`} transform="translate(105, 315) scale(0.95)" />
        <use href={`#${p}-kupu`} transform="translate(210, 0) scale(0.95)" />
        <use href={`#${p}-kupu`} transform="translate(210, 420) scale(0.95)" />
        <use href={`#${p}-kupu`} transform="translate(0, 210) rotate(90) scale(0.95)" />
        <use href={`#${p}-kupu`} transform="translate(420, 210) rotate(90) scale(0.95)" />
      </pattern>
    </>
  );
}

function HarmoniNusantaraDefs({ p, color }) {
  return (
    <>
      <g id={`${p}-merak`} fill="none" stroke={color}>
        <path d="M-12,8 C-48,-18 -90,-10 -106,24 C-86,44 -54,48 -24,32 C-48,48 -68,70 -72,94 C-44,88 -14,66 4,34 Z"
          fill={color} fillOpacity="0.14" strokeWidth="1.8" />
        <ellipse cx="-76" cy="18" rx="8" ry="11" transform="rotate(20 -76 18)" fill={color} fillOpacity="0.26" strokeWidth="1.2" />
        <ellipse cx="-52" cy="44" rx="8" ry="11" transform="rotate(35 -52 44)" fill={color} fillOpacity="0.26" strokeWidth="1.2" />
        <path d="M-14,12 C-18,-6 2,-22 18,-10 C28,-2 24,20 6,26 C-6,28 -12,20 -14,12 Z" fill={color} fillOpacity="0.24" strokeWidth="1.8" />
        <path d="M10,-8 C18,-26 12,-48 26,-54 C34,-56 38,-48 30,-42 C24,-36 26,-20 18,-6 Z" strokeWidth="1.8" />
      </g>
      <g id={`${p}-teratai`} fill="none" stroke={color}>
        <g strokeWidth="1.6">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path key={deg} d="M0,0 C-12,-16 -14,-36 0,-46 C14,-36 12,-16 0,0 Z" fill={color} fillOpacity="0.14" transform={`rotate(${deg})`} />
          ))}
        </g>
        <circle cx="0" cy="0" r="8" fill={color} fillOpacity="0.35" strokeWidth="1.6" />
      </g>
      <g id={`${p}-melati`} fill="none" stroke={color}>
        <g strokeWidth="1.5">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <path key={deg} d="M0,0 C-7,-10 -9,-20 0,-26 C9,-20 7,-10 0,0 Z" fill={color} fillOpacity="0.16" transform={`rotate(${deg})`} />
          ))}
        </g>
        <circle cx="0" cy="0" r="5" fill={color} fillOpacity="0.4" strokeWidth="1.2" />
      </g>
      <g id={`${p}-sulur`} fill="none" stroke={color}>
        <path d="M-85,40 C-45,10 -15,15 15,-10 C45,-35 65,-25 85,-45" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M-38,16 C-52,18 -62,32 -56,42 C-42,38 -36,28 -38,16 Z" fill={color} fillOpacity="0.2" strokeWidth="1.5" />
        <path d="M25,-16 C38,-20 48,-34 42,-44 C28,-40 22,-30 25,-16 Z" fill={color} fillOpacity="0.2" strokeWidth="1.5" />
      </g>
      <g id={`${p}-burung`} fill="none" stroke={color}>
        <path d="M-20,6 C-16,-6 -2,-12 10,-6 C16,-12 24,-10 24,-2 C24,6 14,12 0,12 C-10,12 -16,10 -20,6 Z" fill={color} fillOpacity="0.18" strokeWidth="1.6" />
        <path d="M-10,2 C-4,-6 6,-6 10,2 C4,6 -4,6 -10,2 Z" fill={color} fillOpacity="0.28" strokeWidth="1.2" />
      </g>
      <g id={`${p}-kupu`} fill="none" stroke={color}>
        <path d="M0,-2 C-10,-14 -24,-16 -22,-2 C-20,8 -8,8 0,2 Z" fill={color} fillOpacity="0.18" strokeWidth="1.5" />
        <path d="M0,-2 C10,-14 24,-16 22,-2 C20,8 8,8 0,2 Z" fill={color} fillOpacity="0.18" strokeWidth="1.5" />
        <path d="M0,2 C-8,6 -16,16 -10,20 C-4,22 0,12 0,4 Z" fill={color} fillOpacity="0.25" strokeWidth="1.4" />
        <path d="M0,2 C8,6 16,16 10,20 C4,22 0,12 0,4 Z" fill={color} fillOpacity="0.25" strokeWidth="1.4" />
      </g>
      <g id={`${p}-capung`} fill="none" stroke={color}>
        <path d="M0,-4 C-14,-14 -28,-10 -24,-2 C-18,2 -6,0 0,-2 Z" fill={color} fillOpacity="0.14" strokeWidth="1.2" />
        <path d="M0,-4 C14,-14 28,-10 24,-2 C18,2 6,0 0,-2 Z" fill={color} fillOpacity="0.14" strokeWidth="1.2" />
        <line x1="0" y1="-10" x2="0" y2="20" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <pattern id={p} width="440" height="440" patternUnits="userSpaceOnUse" patternTransform="rotate(-12) scale(0.75)">
        <use href={`#${p}-sulur`} transform="translate(115, 115) rotate(-25)" />
        <use href={`#${p}-sulur`} transform="translate(325, 325) rotate(155)" />
        <use href={`#${p}-merak`} transform="translate(235, 220) scale(1.05)" />
        <use href={`#${p}-teratai`} transform="translate(0, 0)" />
        <use href={`#${p}-teratai`} transform="translate(440, 0)" />
        <use href={`#${p}-teratai`} transform="translate(0, 440)" />
        <use href={`#${p}-teratai`} transform="translate(440, 440)" />
        <use href={`#${p}-melati`} transform="translate(220, 0)" />
        <use href={`#${p}-melati`} transform="translate(220, 440)" />
        <use href={`#${p}-melati`} transform="translate(0, 220)" />
        <use href={`#${p}-melati`} transform="translate(440, 220)" />
        <use href={`#${p}-burung`} transform="translate(110, 95) rotate(-10)" />
        <use href={`#${p}-kupu`} transform="translate(335, 105) rotate(25) scale(0.95)" />
        <use href={`#${p}-capung`} transform="translate(105, 320) rotate(-35)" />
      </pattern>
    </>
  );
}

function TamanKehidupanDefs({ p, color }) {
  return (
    <>
      <g id={`${p}-monstera`} fill="none" stroke={color}>
        <path d="M0,62 C-18,60 -36,50 -48,36 L-22,28 L-52,20 C-56,4 -54,-12 -46,-24 L-20,-16 L-44,-36 C-34,-50 -20,-60 0,-68 C20,-60 34,-50 44,-36 L20,-16 L46,-24 C54,-12 56,4 52,20 L22,28 L48,36 C36,50 18,60 0,62 Z"
          fill={color} fillOpacity="0.14" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M0,76 L0,-60" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g id={`${p}-cenderawasih`} fill="none" stroke={color}>
        <path d="M-12,12 C-48,38 -92,36 -116,8" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M-10,16 C-48,54 -94,68 -122,48" strokeWidth="2" strokeLinecap="round" />
        <path d="M-8,10 C-36,22 -68,26 -90,6 C-62,4 -32,-2 -8,10 Z" fill={color} fillOpacity="0.18" strokeWidth="1.5" />
        <path d="M-2,-4 C-18,-28 -42,-44 -60,-36 C-48,-18 -28,-6 -6,4 Z" fill={color} fillOpacity="0.22" strokeWidth="1.6" />
        <path d="M-14,12 C-4,-8 14,-16 26,-10 C34,-4 28,12 12,18 C0,22 -10,18 -14,12 Z" fill={color} fillOpacity="0.24" strokeWidth="1.8" />
        <circle cx="26" cy="-14" r="8" fill={color} fillOpacity="0.3" strokeWidth="1.6" />
      </g>
      <g id={`${p}-kelelawar`} fill="none" stroke={color}>
        <path d="M-4,-2 C-18,-18 -38,-22 -46,-8 C-38,-4 -32,4 -34,12 C-24,6 -16,8 -14,16 C-8,10 -4,10 -2,14 Z" fill={color} fillOpacity="0.18" strokeWidth="1.5" />
        <path d="M4,-2 C18,-18 38,-22 46,-8 C38,-4 32,4 34,12 C24,6 16,8 14,16 C8,10 4,10 2,14 Z" fill={color} fillOpacity="0.18" strokeWidth="1.5" />
        <ellipse cx="0" cy="4" rx="5.5" ry="11" fill={color} fillOpacity="0.28" strokeWidth="1.4" />
      </g>
      <g id={`${p}-anggrek`} fill="none" stroke={color}>
        <path d="M0,0 C-8,-12 -10,-28 0,-38 C10,-28 8,-12 0,0 Z" fill={color} fillOpacity="0.14" strokeWidth="1.5" />
        <path d="M0,0 C-14,-10 -34,-12 -36,2 C-34,14 -14,10 0,0 Z" fill={color} fillOpacity="0.16" strokeWidth="1.6" />
        <path d="M0,0 C14,-10 34,-12 36,2 C34,14 14,10 0,0 Z" fill={color} fillOpacity="0.16" strokeWidth="1.6" />
        <path d="M0,2 C-10,6 -12,20 0,24 C12,20 10,6 0,2 Z" fill={color} fillOpacity="0.26" strokeWidth="1.4" />
      </g>
      <g id={`${p}-sepatu`} fill="none" stroke={color}>
        <g strokeWidth="1.6">
          {[0, 72, 144, 216, 288].map((deg) => (
            <path key={deg} d="M0,0 C-14,-10 -24,-32 -8,-42 C-2,-46 2,-46 8,-42 C24,-32 14,-10 0,0 Z" fill={color} fillOpacity="0.16" transform={`rotate(${deg})`} />
          ))}
        </g>
        <circle cx="0" cy="0" r="8" fill={color} fillOpacity="0.32" />
      </g>
      <g id={`${p}-kupu`} fill="none" stroke={color}>
        <path d="M0,-2 C-10,-14 -24,-16 -22,-2 C-20,8 -8,8 0,2 Z" fill={color} fillOpacity="0.18" strokeWidth="1.4" />
        <path d="M0,-2 C10,-14 24,-16 22,-2 C20,8 8,8 0,2 Z" fill={color} fillOpacity="0.18" strokeWidth="1.4" />
        <path d="M0,2 C-8,6 -16,16 -10,20 C-4,22 0,12 0,4 Z" fill={color} fillOpacity="0.25" strokeWidth="1.3" />
        <path d="M0,2 C8,6 16,16 10,20 C4,22 0,12 0,4 Z" fill={color} fillOpacity="0.25" strokeWidth="1.3" />
      </g>
      <g id={`${p}-capung`} fill="none" stroke={color}>
        <path d="M0,-4 C-14,-14 -28,-10 -24,-2 C-18,2 -6,0 0,-2 Z" fill={color} fillOpacity="0.14" strokeWidth="1.2" />
        <path d="M0,-4 C14,-14 28,-10 24,-2 C18,2 6,0 0,-2 Z" fill={color} fillOpacity="0.14" strokeWidth="1.2" />
        <line x1="0" y1="-10" x2="0" y2="20" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <pattern id={p} width="440" height="440" patternUnits="userSpaceOnUse" patternTransform="rotate(15) scale(0.75)">
        <use href={`#${p}-monstera`} transform="translate(220, 220) rotate(-25) scale(1.2)" />
        <use href={`#${p}-monstera`} transform="translate(0, 0) scale(0.85)" />
        <use href={`#${p}-monstera`} transform="translate(440, 0) scale(0.85)" />
        <use href={`#${p}-monstera`} transform="translate(0, 440) scale(0.85)" />
        <use href={`#${p}-monstera`} transform="translate(440, 440) scale(0.85)" />
        <use href={`#${p}-cenderawasih`} transform="translate(235, 215) scale(1.05)" />
        <use href={`#${p}-anggrek`} transform="translate(220, 0)" />
        <use href={`#${p}-anggrek`} transform="translate(220, 440)" />
        <use href={`#${p}-sepatu`} transform="translate(0, 220)" />
        <use href={`#${p}-sepatu`} transform="translate(440, 220)" />
        <use href={`#${p}-kelelawar`} transform="translate(105, 315) rotate(-18)" />
        <use href={`#${p}-kupu`} transform="translate(115, 100) rotate(22)" />
        <use href={`#${p}-capung`} transform="translate(325, 310) rotate(-35)" />
      </pattern>
    </>
  );
}

export function BatikNusantaraSvg({
  id = 'batik-nusantara',
  type = 'sekar-nusantara',
  opacity = 0.12,
  color = 'var(--accent)',
  className = ''
}) {
  const p = id;
  return (
    <svg
      className={`pointer-events-none select-none ${className}`}
      width="100%"
      height="100%"
      xmlns="http://www.w3.org/2000/svg"
      style={{ opacity }}
      aria-hidden="true"
    >
      <defs>
        {type === 'sekar-nusantara' && <SekarNusantaraDefs p={p} color={color} />}
        {type === 'alas-lestari' && <AlasLestariDefs p={p} color={color} />}
        {type === 'garuda-kencana' && <GarudaKencanaDefs p={p} color={color} />}
        {type === 'satwa-nusantara' && <SatwaNusantaraDefs p={p} color={color} />}
        {type === 'harmoni-nusantara' && <HarmoniNusantaraDefs p={p} color={color} />}
        {type === 'taman-kehidupan' && <TamanKehidupanDefs p={p} color={color} />}
      </defs>
      <rect width="100%" height="100%" fill={`url(#${p})`} />
    </svg>
  );
}
