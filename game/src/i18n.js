// 言語。設定で選べば固定、なければブラウザの言語に合わせる
let lang = 'en';
export function setLang(l) {
  lang = l === 'ja' || l === 'en' ? l : (navigator.language || 'en').toLowerCase().startsWith('ja') ? 'ja' : 'en';
  document.documentElement.lang = lang;
}
export const getLang = () => lang;
export function t(entry, vars) {
  let s = entry[lang] ?? entry.en;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return s;
}
