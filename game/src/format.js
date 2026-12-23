// 数字の表示（1.23K, 4.5M ...）
const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

export function formatNumber(n) {
  if (!Number.isFinite(n)) return '∞';
  if (n < 0) return '-' + formatNumber(-n);
  if (n < 1000) {
    const tenths = Math.floor(n * 10 + 1e-9);
    return n < 10 && tenths % 10 ? (tenths / 10).toFixed(1) : Math.floor(n + 1e-9).toString();
  }
  let i = 0;
  while (n >= 1000 && i < UNITS.length - 1) { n /= 1000; i++; }
  if (n >= 1000) return n.toExponential(2).replace('+', '') + UNITS[i];
  // 切り捨てて表示する（買えないのに買えるように見えないように）
  const d = n >= 100 ? 0 : n >= 10 ? 1 : 2;
  return (Math.floor(n * 10 ** d + 1e-9) / 10 ** d).toFixed(d) + UNITS[i];
}

// 値段は切り上げる
export function formatCost(n) {
  if (n < 1000) return Math.ceil(n - 1e-9).toString();
  const d = 10 ** (Math.floor(Math.log10(n)) - 2);
  return formatNumber(Math.ceil(n / d - 1e-9) * d * (1 + 1e-12));
}

export function formatTime(sec, lang = 'en') {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (lang === 'ja') return h ? `${h}時間${m ? `${m}分` : ''}` : m ? `${m}分` : `${s}秒`;
  return h ? `${h}h${m ? ` ${m}m` : ''}` : m ? `${m} min` : `${s} sec`;
}

// 台詞の中の数（1,500 のように書く）
export const formatCount = (n) => (n < 1e6 ? Math.round(n).toLocaleString('en-US') : formatNumber(n));
