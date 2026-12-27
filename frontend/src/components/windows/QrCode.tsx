import { useMemo } from 'react';
import { qr } from '../../lib/qr';

const BORDER = 4; // the quiet border readers need
/** Dark on white, or nothing when the text is too long for it. */
export function QrCode({ text, label = 'QR-Code' }: { text: string; label?: string }) {
  const path = useMemo(() => {
    try {
      return qr(text).flatMap((row, y) => row.map((on, x) => (on ? `M${x + BORDER} ${y + BORDER}h1v1h-1z` : ''))).join('');
    } catch {
      return '';
    }
  }, [text]);
  if (!path) return null;
  return (
    <svg viewBox="0 0 45 45" role="img" aria-label={label} shapeRendering="crispEdges" style={{ width: 220, maxWidth: '100%', borderRadius: 12, background: '#fff' }}>
      <path d={path} fill="#000" />
    </svg>
  );
}
