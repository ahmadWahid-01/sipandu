import React from 'react';
import { BatikNusantaraSvg, isNusantaraBatikTheme } from './BatikNusantaraSvg';

const PATTERN_SIZE = 64;

function PatternMotif({ type, color, colorful, secondaryColor }) {
  const motifFill = colorful ? secondaryColor : 'none';

  if (type === 'mega-mendung') {
    return (
      <g fill="none" stroke={color} strokeWidth="1.5">
        <path d="M-12 40c0-7 5-12 12-12 1-9 8-15 17-15 8 0 14 5 16 12 9-2 17 4 17 12 0 8-6 13-15 13H2c-8 0-14-4-14-10Z" fill={motifFill} fillOpacity={colorful ? '.3' : '0'} />
        <path d="M-5 40c0-4 3-7 7-7 2-7 7-11 13-11 6 0 10 3 12 8 7-2 12 2 12 7 0 4-4 7-10 7H3c-5 0-8-1-8-4Z" fill={motifFill} fillOpacity={colorful ? '.55' : '0'} />
        <path d="M39 64c0-6 4-10 10-10 1-7 6-11 12-11 7 0 11 4 12 10" />
      </g>
    );
  }

  if (type === 'parang') {
    return (
      <g fill="none" stroke={color} strokeWidth="1.4">
        <path d="M-18 54c14-4 21-13 22-26 1-9 6-16 17-20M-8 68c14-4 21-13 22-26 1-9 6-16 17-20M2 78c14-4 21-13 22-26 1-9 6-16 17-20" />
        <path d="M-10 46c8-2 13-8 14-16 1-6 4-10 10-12M0 60c8-2 13-8 14-16 1-6 4-10 10-12M10 70c8-2 13-8 14-16 1-6 4-10 10-12" />
        <path d="m8 25 7 4 6-7-7-4ZM18 39l7 4 6-7-7-4ZM28 53l7 4 6-7-7-4Z" fill={colorful ? secondaryColor : color} fillOpacity={colorful ? '.65' : '.18'} />
      </g>
    );
  }

  if (type === 'sekar-jagad') {
    return (
      <g fill="none" stroke={color} strokeWidth="1.3">
        <circle cx="16" cy="16" r="10" fill={motifFill} fillOpacity={colorful ? '.5' : '0'} />
        <circle cx="16" cy="16" r="5" fill={colorful ? color : 'none'} />
        <path d="m48 6 10 10-10 10-10-10 10-10ZM16 38l10 10-10 10L6 48l10-10Z" fill={motifFill} fillOpacity={colorful ? '.35' : '0'} />
        <circle cx="48" cy="48" r="9" fill={motifFill} fillOpacity={colorful ? '.5' : '0'} />
        <path d="M48 40v16M40 48h16M8 8h16M16 0v16" />
      </g>
    );
  }

  if (type === 'fauna') {
    return (
      <g fill="none" stroke={color} strokeWidth="1.4" strokeLinejoin="round">
        <path d="M32 29c-4-8-11-14-18-13-7 1-7 8-2 13 3 3 7 4 12 5-5 1-9 3-12 6-5 5-5 12 2 13 7 1 14-5 18-13 4 8 11 14 18 13 7-1 7-8 2-13-3-3-7-5-12-6 5-1 9-2 12-5 5-5 5-12-2-13-7-1-14 5-18 13Z" fill={motifFill} fillOpacity={colorful ? '.38' : '0'} />
        <path d="M32 27v18M27 33c3 2 7 2 10 0M27 39c3-2 7-2 10 0" />
        <circle cx="32" cy="24" r="3" fill={color} fillOpacity=".3" />
        <path d="m30 21-4-4m6 4 4-4" />
      </g>
    );
  }

  if (type === 'flora-fauna') {
    return (
      <g fill="none" stroke={color} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 58C15 49 15 39 27 32s16-15 32-27" />
        <path d="M15 49c-7-1-11-6-10-13 8 0 13 4 14 10M22 37c0-8 5-13 13-14 1 8-4 13-12 15M33 26c-1-7 3-12 10-14 2 7-1 12-8 15" fill={motifFill} fillOpacity={colorful ? '.35' : '0'} />
        <path d="M45 15c-5-7-10-8-12-4-1 3 2 6 7 7-5 1-8 4-6 7 2 4 8 1 11-4 4 5 9 7 11 4 2-3-1-6-6-7 5-1 8-4 6-7-2-4-8-3-11 4Z" fill={motifFill} fillOpacity={colorful ? '.35' : '0'} />
        <path d="M45 15v14m-3-12-3-3m6 3 3-3" />
        <path d="M47 48c0-5 4-9 9-9 0 5-4 9-9 9Zm0 0c-5 0-9-4-9-9 5 0 9 4 9 9Zm0 0c0 5-4 9-9 9 0-5 4-9 9-9Zm0 0c5 0 9 4 9 9-5 0-9-4-9-9Z" fill={motifFill} fillOpacity={colorful ? '.35' : '0'} />
        <circle cx="47" cy="48" r="2" fill={color} />
      </g>
    );
  }

  if (type === 'ceplok') {
    return (
      <g fill="none" stroke={color} strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M32 6 39 22 58 32 39 42 32 58 25 42 6 32 25 22 32 6Z"
          fill={motifFill}
          fillOpacity={colorful ? '.38' : '0'}
        />
        <path d="M32 14v36M14 32h36M19 19l26 26M45 19 19 45" />
        <circle cx="32" cy="32" r="4" fill={color} />
        <circle cx="32" cy="5" r="2" fill={motifFill} />
        <circle cx="59" cy="32" r="2" fill={motifFill} />
        <circle cx="32" cy="59" r="2" fill={motifFill} />
        <circle cx="5" cy="32" r="2" fill={motifFill} />
      </g>
    );
  }

  if (type === 'truntum') {
    return (
      <g fill="none" stroke={color} strokeWidth="1.1" strokeLinejoin="round">
        {[
          [16, 16],
          [48, 16],
          [16, 48],
          [48, 48]
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <path
              d={`M${x} ${y - 10}C${x + 2} ${y - 4} ${x + 4} ${y - 2} ${x + 10} ${y}C${x + 4} ${y + 2} ${x + 2} ${y + 4} ${x} ${y + 10}C${x - 2} ${y + 4} ${x - 4} ${y + 2} ${x - 10} ${y}C${x - 4} ${y - 2} ${x - 2} ${y - 4} ${x} ${y - 10}Z`}
              fill={motifFill}
              fillOpacity={colorful ? '.42' : '0'}
            />
            <circle cx={x} cy={y} r="2" fill={color} />
          </g>
        ))}
        <circle cx="32" cy="32" r="2.5" fill={motifFill} stroke={color} />
        <circle cx="0" cy="0" r="1.5" fill={color} />
        <circle cx="64" cy="0" r="1.5" fill={color} />
        <circle cx="0" cy="64" r="1.5" fill={color} />
        <circle cx="64" cy="64" r="1.5" fill={color} />
      </g>
    );
  }

  return (
    <g fill="none" stroke={color} strokeWidth="1.3">
      <circle cx="32" cy="32" r="2.2" fill={color} />
      <ellipse cx="32" cy="16" rx="7" ry="13" fill={motifFill} fillOpacity={colorful ? '.42' : '0'} />
      <ellipse cx="32" cy="48" rx="7" ry="13" fill={motifFill} fillOpacity={colorful ? '.42' : '0'} />
      <ellipse cx="16" cy="32" rx="13" ry="7" fill={motifFill} fillOpacity={colorful ? '.42' : '0'} />
      <ellipse cx="48" cy="32" rx="13" ry="7" fill={motifFill} fillOpacity={colorful ? '.42' : '0'} />
      <circle cx="0" cy="0" r="3" />
      <circle cx="64" cy="0" r="3" />
      <circle cx="0" cy="64" r="3" />
      <circle cx="64" cy="64" r="3" />
    </g>
  );
}

export function BatikPattern({
  id = 'batik-pattern',
  type = 'kawung',
  opacity = 0.08,
  color = 'var(--accent-muted)',
  colorful = false,
  secondaryColor = 'var(--accent-soft-strong)',
  className = ''
}) {
  if (isNusantaraBatikTheme(type)) {
    return (
      <BatikNusantaraSvg
        id={id}
        type={type}
        opacity={opacity}
        color={color}
        className={className}
      />
    );
  }

  const patternType = [
    'kawung',
    'mega-mendung',
    'parang',
    'sekar-jagad',
    'fauna',
    'flora-fauna',
    'ceplok',
    'truntum'
  ].includes(type)
    ? type
    : 'kawung';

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
        <pattern id={id} x="0" y="0" width={PATTERN_SIZE} height={PATTERN_SIZE} patternUnits="userSpaceOnUse">
          <PatternMotif type={patternType} color={color} colorful={colorful} secondaryColor={secondaryColor} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

export function BatikKawungPattern(props) {
  return <BatikPattern {...props} type="kawung" />;
}
