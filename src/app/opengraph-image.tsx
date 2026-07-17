import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'AI Code Security Viewer — catch security bugs before they ship';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/**
 * Real PNG social card (Satori/next-og). Unlike an SVG, this renders on
 * Twitter/X, Facebook, LinkedIn, Slack, and Discord unfurls.
 * Note: every element with more than one child must set display:flex (Satori).
 */
export default function Image(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background:
            'radial-gradient(1000px 500px at 15% -10%, rgba(52,211,153,0.22), transparent), linear-gradient(135deg, #060A13, #0B1220)',
          color: '#E8EDF6',
          fontFamily: 'sans-serif',
        }}
      >
        {/* top row: brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              display: 'flex',
              width: 56,
              height: 56,
              borderRadius: 14,
              background: '#0D1321',
              border: '1px solid #263047',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3 5 5.5v5C5 15 8 18 12 20c4-2 7-5 7-9.5v-5L12 3Z"
                fill="rgba(52,211,153,0.15)"
                stroke="#34D399"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M8.4 11.6h2l1.3 2.6 2-5 1.3 2.4h2"
                stroke="#22D3EE"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div style={{ display: 'flex', fontSize: 26, fontWeight: 600 }}>
            <span>Code Security&nbsp;</span>
            <span style={{ color: '#34D399' }}>Viewer</span>
          </div>
        </div>

        {/* headline block */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              alignSelf: 'flex-start',
              padding: '8px 18px',
              borderRadius: 999,
              background: '#0D1321',
              border: '1px solid #263047',
              fontSize: 20,
              color: '#94A1B8',
              marginBottom: 28,
            }}
          >
            <div style={{ display: 'flex', width: 10, height: 10, borderRadius: 999, background: '#34D399' }} />
            <span>Semgrep + Claude · free for public repos</span>
          </div>
          <div style={{ display: 'flex', fontSize: 82, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>
            Catch security bugs
          </div>
          <div style={{ display: 'flex', fontSize: 82, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, color: '#34D399' }}>
            before they ship.
          </div>
        </div>

        {/* subhead */}
        <div style={{ display: 'flex', fontSize: 27, color: '#94A1B8', maxWidth: 900 }}>
          AI-powered security review on every pull request — real, exploitable findings without the SAST noise.
        </div>
      </div>
    ),
    size,
  );
}
