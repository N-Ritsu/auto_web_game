// ゲームのデータ（商品・アップグレード・文言）。ロジックは state.js、画面は ui.js。

export const SAVE_KEY = 'tiny-shop-save-v1';
export const OFFLINE_CAP_SEC = 8 * 60 * 60; // 留守中の売上は最大8時間分
export const DEMAND_BASE = 0.6; // 1商品あたり、1秒に来るお客さんの数（基本）
export const STOCK_CAP_BASE = 25;

// mark: 商品アイコン代わりの1文字、color: アイコンの色
export const PRODUCTS = [
  { id: 'candle', mark: 'C', color: '#e8a44a', price: 1, craftTime: 1, unlockCost: 0, hireBase: 10,
    name: { en: 'Candle', ja: 'キャンドル' } },
  { id: 'bookmark', mark: 'B', color: '#d1708a', price: 8, craftTime: 3, unlockCost: 60, hireBase: 90,
    name: { en: 'Pressed-flower Bookmark', ja: '押し花のしおり' } },
  { id: 'mug', mark: 'M', color: '#5f9ea0', price: 45, craftTime: 8, unlockCost: 700, hireBase: 900,
    name: { en: 'Ceramic Mug', ja: 'マグカップ' } },
  { id: 'notebook', mark: 'N', color: '#8a6a4f', price: 260, craftTime: 20, unlockCost: 8000, hireBase: 9000,
    name: { en: 'Leather Notebook', ja: '革の手帳' } },
  { id: 'pen', mark: 'P', color: '#4a5d8a', price: 1600, craftTime: 50, unlockCost: 100000, hireBase: 110000,
    name: { en: 'Fountain Pen', ja: '万年筆' } },
];

export const HIRE_GROWTH = 1.15;

export const UPGRADES = [
  { id: 'sign', base: 100, growth: 4,
    name: { en: 'Bigger Sign', ja: '大きな看板' },
    desc: { en: 'More customers (x1.5)', ja: 'お客さんが増える（×1.5）' } },
  { id: 'shelf', base: 50, growth: 3,
    name: { en: 'More Shelves', ja: '棚を増やす' },
    desc: { en: 'Stock limit +25', ja: '在庫の上限 +25' } },
  { id: 'quality', base: 400, growth: 5,
    name: { en: 'Better Materials', ja: '材料を良くする' },
    desc: { en: 'Prices x1.25', ja: '値段が ×1.25' } },
];

export const TEXT = {
  title: { en: 'Tiny Craft Shop', ja: 'ちいさな雑貨屋' },
  perSec: { en: '/sec', ja: '/秒' },
  craft: { en: 'Make', ja: '作る' },
  hire: { en: 'Hire crafter', ja: '職人を雇う' },
  open: { en: 'Start selling', ja: '取り扱い開始' },
  crafters: { en: 'Crafters', ja: '職人' },
  stock: { en: 'Stock', ja: '在庫' },
  price: { en: 'Price', ja: '値段' },
  upgrades: { en: 'Shop upgrades', ja: 'お店の改装' },
  level: { en: 'Lv', ja: 'Lv' },
  full: { en: 'Shelf full!', ja: '棚がいっぱい！' },
  offline: { en: 'While you were away you earned', ja: '留守中の売上' },
};
