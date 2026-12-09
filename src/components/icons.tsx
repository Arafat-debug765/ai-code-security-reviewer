import type { SVGProps } from 'react';

/**
 * Inline SVG icon set (Lucide-style, 1.75 stroke) — no emoji anywhere.
 * Single source of truth so stroke width and sizing stay consistent.
 */
type IconProps = SVGProps<SVGSVGElement>;

const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export function ShieldCheck(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <path d="M12 3 4.5 6v5c0 4.5 3 7.5 7.5 9 4.5-1.5 7.5-4.5 7.5-9V6L12 3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function KeyRound(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <circle cx="8" cy="8" r="4.5" />
      <path d="m11 11 8 8" />
      <path d="m16 16 2-2" />
      <path d="m19 13 2-2" />
    </svg>
  );
}

export function Lock(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
      <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
      <path d="M12 15v2" />
    </svg>
  );
}

export function Bug(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <rect x="8" y="6" width="8" height="12" rx="4" />
      <path d="M12 6V4M9 5 8 3.5M15 5l1-1.5" />
      <path d="M8 10H4M20 10h-4M8 14H4M20 14h-4M8 18l-2 2M16 18l2 2" />
    </svg>
  );
}

export function Link2(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <path d="M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 0 1 0 10h-2M8 12h8" />
    </svg>
  );
}

export function Database(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <ellipse cx="12" cy="6" rx="7" ry="3" />
      <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6" />
      <path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
    </svg>
  );
}

export function Globe(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18" />
    </svg>
  );
}

export function Cookie(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <path d="M12 3a9 9 0 1 0 9 9 4 4 0 0 1-4-4 4 4 0 0 1-4-4 3 3 0 0 0-1-1Z" />
      <path d="M8.5 10.5h.01M12 14h.01M15.5 11h.01M9.5 15h.01" />
    </svg>
  );
}

export function Bolt(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
    </svg>
  );
}

export function GitPullRequest(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M6 9v6" />
      <circle cx="18" cy="18" r="3" />
      <path d="M13 6h3a2 2 0 0 1 2 2v7" />
    </svg>
  );
}

export function ScanLine(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2" />
      <path d="M5 12h14" />
    </svg>
  );
}

export function Sparkles(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <path d="M12 4 13.5 9 18 10.5 13.5 12 12 17 10.5 12 6 10.5 10.5 9 12 4Z" />
      <path d="M19 4v3M20.5 5.5h-3M5 17v2M6 18H4" />
    </svg>
  );
}

export function Check(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <path d="m5 12 4.5 4.5L19 7" />
    </svg>
  );
}

export function ArrowRight(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function Github(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
    </svg>
  );
}

export function Menu(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

export function X(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function Terminal(props: IconProps): React.ReactElement {
  return (
    <svg {...base} {...props} aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="m7 9 3 3-3 3M13 15h4" />
    </svg>
  );
}
