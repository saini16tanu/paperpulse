import { useEffect, useState } from 'react';

/**
 * Recharts draws SVG with plain color attributes, which cannot read CSS
 * variables. This hook reads the current token values from :root and
 * updates them when the user switches between light and dark mode.
 */
const NAMES = ['surface', 'ink', 'ink-2', 'muted', 'line', 'axis', 'accent', 'series-1', 'series-2', 'series-3', 'series-4', 'series-5', 'good', 'critical'];

function read() {
  const css = getComputedStyle(document.documentElement);
  return Object.fromEntries(NAMES.map((n) => [n, css.getPropertyValue(`--${n}`).trim()]));
}

export function useChartColors() {
  const [colors, setColors] = useState(read);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setColors(read());
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return colors;
}

/** Fixed color per syllabus unit (unit 1 -> series-1 ...). Color follows the unit, never its rank. */
export const unitColor = (colors, unit) => colors[`series-${((unit - 1) % 5) + 1}`] || colors.muted;
