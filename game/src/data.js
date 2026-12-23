// ゲームのデータ（商品・改装・工夫・町・数字・短い文言）。ロジックは state.js、画面は ui.js / scene.js。
// 文言は { en, ja }。物語と注文の台詞は story.js。

export const SAVE_KEY = 'tiny-shop-save-v1';
export const SETTINGS_KEY = 'tiny-shop-settings-v1';
export const OPEN_KEY = 'tiny-shop-open-v1'; // 最後に店を開いた画面の印
export const OFFLINE_CAP_SEC = 8 * 60 * 60; // 留守中に職人が続けてくれる時間（形見の品で延びる）

// ---- 商品 ----
// demand: 1秒に欲しがる人の数（基本） / fans: 最初の★に必要な売れた数（以後 STAR_GROWTH 倍ずつ）
export const PRODUCTS = [
  { id: 'candle', mark: { en: 'C', ja: '灯' }, color: '#e39a3b', price: 1, craftTime: 2, demand: 3, fans: 60, unlockCost: 0, hireBase: 8,
    name: { en: 'Candle', ja: 'キャンドル' } },
  { id: 'bookmark', mark: { en: 'B', ja: '栞' }, color: '#cf6f86', price: 6, craftTime: 3, demand: 2.2, fans: 80, unlockCost: 45, hireBase: 60,
    name: { en: 'Flower Bookmark', ja: '押し花のしおり' } },
  { id: 'mug', mark: { en: 'M', ja: '器' }, color: '#5b9a9c', price: 36, craftTime: 5, demand: 1.5, fans: 100, unlockCost: 700, hireBase: 850,
    name: { en: 'Ceramic Mug', ja: 'マグカップ' } },
  { id: 'notebook', mark: { en: 'N', ja: '帳' }, color: '#93694a', price: 220, craftTime: 8, demand: 1, fans: 150, unlockCost: 16000, hireBase: 19000,
    name: { en: 'Leather Notebook', ja: '革の手帳' } },
  { id: 'pen', mark: { en: 'P', ja: '筆' }, color: '#4f6394', price: 2200, craftTime: 12, demand: 0.72, fans: 160, unlockCost: 2.4e5, hireBase: 2.6e5,
    name: { en: 'Fountain Pen', ja: '万年筆' } },
  { id: 'blanket', mark: { en: 'K', ja: '毛' }, color: '#b0593f', price: 24000, craftTime: 18, demand: 0.5, fans: 170, unlockCost: 1e7, hireBase: 1.1e7,
    name: { en: 'Knit Blanket', ja: '手編みのひざかけ' } },
  { id: 'tunebox', mark: { en: 'T', ja: '音' }, color: '#7f6aa3', price: 280000, craftTime: 25, demand: 0.38, fans: 180, unlockCost: 2.4e8, hireBase: 2.6e8,
    name: { en: 'Tune Box', ja: 'オルゴール' } },
  { id: 'watch', mark: { en: 'W', ja: '時' }, color: '#6f7f5a', price: 3.6e6, craftTime: 35, demand: 0.28, fans: 190, unlockCost: 6e9, hireBase: 6.5e9,
    name: { en: 'Pocket Watch', ja: '懐中時計' } },
  { id: 'lamp', mark: { en: 'L', ja: '硝' }, color: '#3f8a78', price: 5e7, craftTime: 50, demand: 0.2, fans: 200, unlockCost: 1.6e11, hireBase: 1.7e11,
    name: { en: 'Stained-glass Lamp', ja: '色ガラスのランプ' } },
  { id: 'globe', mark: { en: 'S', ja: '星' }, color: '#3c4a78', price: 7.5e8, craftTime: 70, demand: 0.15, fans: 210, unlockCost: 4.5e12, hireBase: 4.8e12,
    name: { en: 'Star Globe', ja: '星の天球儀' } },
];

export const HIRE_GROWTH = 1.15;
export const MILESTONES = [10, 25, 50, 100, 150, 200, 250, 300, 400, 500]; // 職人がこの人数になるたび、速さ×2
export const STAR_GROWTH = 5; // 次の★に必要な数の伸び
export const WAITING_MAX = 5; // 品切れのとき、並んで待ってくれる人数
export const SHELF_MIN = 20;
export const SHELF_SEC = 12; // 棚に置けるのは「欲しい人」の何秒ぶんか（改装「棚」1段階ごとに同じだけ増える）

// ---- 1日の流れ（秒） ----
export const PHASES = [
  { id: 'morning', sec: 60, demand: 1, name: { en: 'Morning', ja: '朝' } },
  { id: 'day', sec: 80, demand: 1, name: { en: 'Afternoon', ja: '昼' } },
  { id: 'evening', sec: 60, demand: 2, name: { en: 'Evening rush', ja: '夕方のにぎわい' } },
  { id: 'night', sec: 40, demand: 0.5, name: { en: 'Night', ja: '夜' } },
];
export const DAY_SEC = PHASES.reduce((a, p) => a + p.sec, 0);

// ---- 店先に飾る品：欲しい人が mult 倍。from 個の商品がそろったら使える。替えられるのは1日1回 ----
export const FRONT = { mult: 3, from: 3 };

// ---- 今日の出来事（1日ごと。好まれる商品の値段が DAY_FAVOR 倍。値段が下がる商品はない） ----
export const DAY_FAVOR = 2;
export const DAY_KINDS = [
  { id: 'clear', weight: 9, fav: [], name: { en: 'Clear', ja: '晴れ' } },
  { id: 'rain', mark: { en: 'R', ja: '雨' }, weight: 4, fav: ['candle', 'mug', 'blanket'], name: { en: 'Rain', ja: '雨' },
    note: { en: 'Everyone is staying in tonight.', ja: '今日は、みんな家で過ごすつもり。' } },
  { id: 'letters', mark: { en: 'L', ja: '文' }, weight: 3, fav: ['bookmark', 'notebook', 'pen'], name: { en: 'Letter day', ja: '手紙の日' },
    note: { en: 'Nobody knows who started it. Everybody owes someone a letter.', ja: '誰が始めたのかは不明。みんな、返事をためている。' } },
  { id: 'fair', mark: { en: 'F', ja: '縁' }, weight: 3, fav: ['candle', 'tunebox', 'lamp'], name: { en: 'Street fair', ja: '縁日' },
    note: { en: 'Flags are up. The baker is judging something.', ja: '旗が出た。パン屋が何かの審査員をしている。' } },
  { id: 'comet', mark: { en: 'C', ja: '彗' }, weight: 2, fav: ['watch', 'globe', 'blanket'], name: { en: 'Comet', ja: '彗星' },
    note: { en: 'It passes after dark. Bring something warm.', ja: '日が暮れたら通る。暖かくして待つこと。' } },
];

// ---- 猫のボタン（押すとお礼。見逃しても何も失わない） ----
export const CAT = {
  firstIn: 100, every: [70, 130], stay: 26, // 秒
  coinSec: 45, // コインのお礼：売上の何秒ぶんか
  boost: 3, boostSec: 20, // 張り切るお礼：作る速さの倍率と秒数
  boostChance: 0.4,
};

// ---- 改装（何度でも。段階が上がるほど高い） ----
export const UPGRADES = [
  { id: 'sign', mark: { en: 'S', ja: '看' }, base: 80, growth: 6, mult: 1.25,
    name: { en: 'Shop sign', ja: '看板' }, desc: { en: '25% more people want things', ja: '欲しい人が 25% 増える' } },
  { id: 'bench', mark: { en: 'W', ja: '台' }, base: 120, growth: 6.5, mult: 1.25,
    name: { en: 'Workbench', ja: '作業台' }, desc: { en: 'Everything is made 25% faster', ja: 'すべて 25% 速く作れる' } },
  { id: 'quality', mark: { en: 'M', ja: '材' }, base: 250, growth: 7, mult: 1.25,
    name: { en: 'Better materials', ja: '良い材料' }, desc: { en: 'Everything sells for 25% more', ja: 'すべて 25% 高く売れる' } },
  { id: 'shelf', mark: { en: 'H', ja: '棚' }, base: 60, growth: 4.5, mult: 1,
    name: { en: 'Shelves', ja: '棚' }, desc: { en: 'Room to stock up for the evening', ja: '夕方に備えて、多く置ける' } },
];

// ---- 工夫（一度きり） ----
// 商品ごと：職人が at 人になると思いつく
const IDEA_STEPS = [
  { at: 5, cost: 25, mult: 2 },
  { at: 25, cost: 900, mult: 2 },
  { at: 50, cost: 60000, mult: 2 },
  { at: 100, cost: 1e8, mult: 3 },
];
const PRODUCT_IDEAS = {
  candle: [
    [{ en: 'Beeswax', ja: '蜜蝋' }, { en: 'The bees were very reasonable.', ja: '蜂は、話のわかる相手だった。' }],
    [{ en: 'Braided wicks', ja: '三つ編みの芯' }, { en: 'Three threads burn calmer than one.', ja: '一本より三本のほうが、火が落ち着く。' }],
    [{ en: 'Scent of rain', ja: '雨の匂い' }, { en: 'Took six rainy days to get right.', ja: '雨の日が、六日いった。' }],
    [{ en: 'Candles that wait', ja: '待っていられる灯り' }, { en: 'Leave the room. It will still be there.', ja: '席を外しても、減らずに待っている。' }],
  ],
  bookmark: [
    [{ en: 'Morning picking', ja: '朝摘みの花' }, { en: 'Before the dew notices.', ja: '露が気づく前に摘む。' }],
    [{ en: 'Heavier books', ja: '重たい本' }, { en: 'Finally, a use for the tax code.', ja: '分厚い法律書に、ようやく出番が来た。' }],
    [{ en: 'Silk tassels', ja: '絹の房' }, { en: 'Button has been told no.', ja: '猫のボタンには、だめだと伝えてある。' }],
    [{ en: 'Four-leaf clovers', ja: '四つ葉' }, { en: 'We know a field. We are not saying where.', ja: '生えている場所は知っている。言わない。' }],
  ],
  mug: [
    [{ en: 'Thumb rest', ja: '親指の置き場' }, { en: 'A small dent, exactly where you wanted one.', ja: 'ほしかった所に、小さなくぼみ。' }],
    [{ en: 'River clay', ja: '川の土' }, { en: 'From the bend where nobody swims.', ja: '誰も泳がない、曲がり角の土。' }],
    [{ en: 'Slow glaze', ja: 'ゆっくりの釉薬' }, { en: 'Two days in the kiln. No peeking.', ja: '窯に二日。のぞくのは禁止。' }],
    [{ en: 'Never-cold mugs', ja: '冷めない器' }, { en: 'You can finish the chapter first.', ja: '章の終わりまで、読んでからで大丈夫。' }],
  ],
  notebook: [
    [{ en: 'Lies flat', ja: '平らに開く綴じ' }, { en: 'It stays open. So do you.', ja: '手を離しても、閉じない。' }],
    [{ en: 'Cream paper', ja: 'クリーム色の紙' }, { en: 'White was a little too strict.', ja: '白は、少し厳しすぎた。' }],
    [{ en: 'One hidden pocket', ja: '隠しポケット' }, { en: 'For the ticket you meant to throw away.', ja: '捨てるつもりだった切符のために。' }],
    [{ en: 'Endless last page', ja: '終わらない最後の頁' }, { en: 'There is always room for one more line.', ja: 'いつも、あと一行ぶん空いている。' }],
  ],
  pen: [
    [{ en: 'Softer nibs', ja: 'やわらかいペン先' }, { en: 'Even shopping lists look sincere.', ja: '買い物メモまで、丁寧に見える。' }],
    [{ en: 'Midnight ink', ja: '真夜中のインク' }, { en: 'Blue until you look twice.', ja: '二度見るまでは、青。' }],
    [{ en: 'Cherrywood barrels', ja: '桜の軸' }, { en: 'Warms up faster than the writer.', ja: '書く人より先に、温まる。' }],
    [{ en: 'Ink that forgives', ja: '許してくれるインク' }, { en: 'Dries only when you mean it.', ja: '本心だけ、乾いて残る。' }],
  ],
  blanket: [
    [{ en: 'Rounder needles', ja: '丸い編み針' }, { en: 'Quieter, too.', ja: '音も静かになった。' }],
    [{ en: 'Hill wool', ja: '丘の羊毛' }, { en: 'The sheep have names. We had to learn them.', ja: '羊には名前がある。全部覚えた。' }],
    [{ en: 'Tea-dyed yarn', ja: '紅茶染めの糸' }, { en: 'One pot for the yarn, one for us.', ja: '一杯は糸に、一杯は自分たちに。' }],
    [{ en: 'The size of a Sunday', ja: '日曜日の大きさ' }, { en: 'Covers you, the chair, and the plans you had.', ja: '人も椅子も、予定まで包む。' }],
  ],
  tunebox: [
    [{ en: 'Tuned teeth', ja: '調律した櫛歯' }, { en: 'One was flat. It knew.', ja: '一本だけ低かった。本人も気にしていた。' }],
    [{ en: 'Walnut boxes', ja: '胡桃の箱' }, { en: 'Wood remembers a tune better than brass.', ja: '真鍮より、木のほうが曲を覚える。' }],
    [{ en: 'The second verse', ja: '二番の歌詞' }, { en: 'Everyone hums it. Nobody knows the words.', ja: 'みんな口ずさむ。歌詞は誰も知らない。' }],
    [{ en: 'Songs you had lost', ja: 'なくした歌' }, { en: 'Wind it, and it finds the one you meant.', ja: '巻くと、思い出せなかった曲が鳴る。' }],
  ],
  watch: [
    [{ en: 'Blue screws', ja: '青いねじ' }, { en: 'Nobody will see them. That is the point.', ja: '誰も見ない。だから青くする。' }],
    [{ en: 'A calmer tick', ja: '落ち着いた秒針' }, { en: 'Same seconds, less fuss.', ja: '同じ一秒を、騒がずに刻む。' }],
    [{ en: 'Moon dial', ja: '月の文字盤' }, { en: 'Tells you when to go home.', ja: '帰る頃合いを教えてくれる。' }],
    [{ en: 'Five extra minutes', ja: 'あと五分' }, { en: 'Kept under the lid, for mornings.', ja: '蓋の裏に、朝のぶんを入れてある。' }],
  ],
  lamp: [
    [{ en: 'Thicker lead', ja: '太い鉛線' }, { en: 'The outlines make the light braver.', ja: '輪郭があると、光は強気になる。' }],
    [{ en: 'Sea glass', ja: '海の硝子' }, { en: 'Softened by someone else’s patience.', ja: '波が、気長に丸めてくれた。' }],
    [{ en: 'Dusk amber', ja: '夕暮れの琥珀色' }, { en: 'We matched it at the window, at 5:40.', ja: '五時四十分の窓辺で、色を合わせた。' }],
    [{ en: 'A window anywhere', ja: 'どこにでも窓を' }, { en: 'Put it on a wall. Now there is a view.', ja: '壁に置けば、そこが眺めになる。' }],
  ],
  globe: [
    [{ en: 'Silver pins', ja: '銀のピン' }, { en: '4,512 stars. We counted aloud.', ja: '四千五百十二個。声に出して数えた。' }],
    [{ en: 'A slow turn', ja: 'ゆっくり回る台' }, { en: 'Once a night, like the real one.', ja: '本物と同じ、一晩に一回り。' }],
    [{ en: 'Unnamed stars', ja: '名のない星' }, { en: 'We left some blank for you.', ja: 'いくつか、空けておいた。' }],
    [{ en: 'Our street, in the sky', ja: '空にある、この通り' }, { en: 'Seven small lights in a row. Look.', ja: '小さな灯りが七つ、並んでいる。' }],
  ],
};

export const IDEAS = [];
for (const p of PRODUCTS) {
  PRODUCT_IDEAS[p.id].forEach(([name, note], i) => {
    const s = IDEA_STEPS[i];
    IDEAS.push({ id: `${p.id}${i + 1}`, product: p.id, at: s.at, cost: p.hireBase * s.cost, mult: s.mult, name, note });
  });
}
// 店全体：when を満たすと思いつく（state.js の ideaVisible）
IDEAS.push(
  { id: 'hands1', cost: 250, when: { made: 40 }, hands: 0.1, mark: { en: 'H', ja: '手' }, name: { en: 'Warm hands', ja: '温めた手' }, note: { en: 'Hold the mug first. Then work.', ja: '先にマグを持つ。それから作る。' } },
  { id: 'lanterns', cost: 3000, when: { day: 2 }, mark: { en: 'L', ja: '灯' }, name: { en: 'Lanterns by the door', ja: '軒先のランタン' }, note: { en: 'Night walkers now have somewhere to walk to.', ja: '夜の散歩に、行き先ができた。' } },
  { id: 'orderbook', cost: 20000, when: { orders: 3 }, orderMult: 1.5, mark: { en: 'O', ja: '注' }, name: { en: 'A proper order book', ja: 'ちゃんとした注文帳' }, note: { en: 'No more notes on the back of the cat’s bill.', ja: '猫の餌代の裏に書くのは、もうやめる。' } },
  { id: 'hands2', cost: 250000, when: { made: 200 }, hands: 0.15, mark: { en: 'H', ja: '手' }, name: { en: 'Rolled-up sleeves', ja: 'まくった袖' }, note: { en: 'It looks faster. It is, a bit.', ja: '速そうに見える。実際、少し速い。' } },
  { id: 'music', cost: 3e6, when: { day: 8 }, mark: { en: 'M', ja: '奏' }, name: { en: 'Someone with an accordion', ja: 'アコーディオンの人' }, note: { en: 'We never hired him. He just comes at five.', ja: '雇ってはいない。五時になると来る。' } },
  { id: 'cellar', cost: 5e7, when: { shelf: 6 }, mark: { en: 'B', ja: '蔵' }, name: { en: 'The back room', ja: '奥の部屋' }, note: { en: 'We thought it was a cupboard.', ja: 'ずっと、押し入れだと思っていた。' } },
  { id: 'orderbook2', cost: 2e9, when: { orders: 20 }, orderMult: 1.5, mark: { en: 'O', ja: '注' }, name: { en: 'Ribbon on every parcel', ja: '包みには必ずリボン' }, note: { en: 'People keep the ribbon.', ja: 'みんな、リボンも取っておく。' } },
  { id: 'hands3', cost: 2e10, when: { made: 600 }, hands: 0.25, mark: { en: 'H', ja: '手' }, name: { en: 'Hands that know', ja: '覚えている手' }, note: { en: 'You were thinking about lunch the whole time.', ja: 'その間ずっと、昼ごはんのことを考えていた。' } },
);

// ---- 特別注文 ----
export const ORDER = {
  firstIn: 45, every: [80, 130], // 次の人が来るまでの秒数
  firstSec: 8, // 最初の1回は小さく（次の商品が1つ開くくらい）
  sec: 20, min: 5, // 注文の数：その商品を作る速さの何秒ぶんか
  reward: 4, // 普通に売る値段の何倍か
  fans: 5, // 1個あたりの★の貯まりやすさ
};

// ---- のれん分け ----
export const TIE_BASE = 3e10; // 今の店の売上がこれだけで、ご縁が1つ
export const TIE_POWER = 0.26;
export const TIE_BONUS = 0.02; // ご縁1つにつき値段 +2%（使っても減らない）
export const TOWN_FAVOR = 3; // 町で好まれる商品の値段の倍率

export const TOWNS = [
  { id: 'lantern', fav: [], name: { en: 'Lantern Lane', ja: 'ランタン通り' }, note: { en: 'Where it started. The hooks for the lanterns are still up. The lanterns are not.', ja: 'はじまりの場所。ランタンを吊るす金具だけが、軒に残っている。' } },
  { id: 'harbor', fav: ['mug', 'watch'], name: { en: 'Harbor Steps', ja: '港の石段' }, note: { en: 'Cold mornings, exact departures.', ja: '朝は冷えて、出航は時間どおり。' } },
  { id: 'maple', fav: ['notebook', 'blanket'], name: { en: 'Mapletop', ja: 'もみじ坂' }, note: { en: 'Everyone here is writing something.', ja: 'この町の人は、みんな何か書いている。' } },
  { id: 'river', fav: ['bookmark', 'tunebox'], name: { en: 'Riverside Arcade', ja: '川沿いの商店街' }, note: { en: 'Second-hand books, and a bandstand.', ja: '古本屋と、小さな野外ステージ。' } },
  { id: 'snow', fav: ['candle', 'lamp'], name: { en: 'Snowbell Station', ja: '雪鈴の駅前' }, note: { en: 'The last train is often late. People wait inside.', ja: '終電はよく遅れる。みんな店の中で待つ。' } },
  { id: 'hill', fav: ['pen', 'globe'], name: { en: 'Observatory Hill', ja: '天文台の丘' }, note: { en: 'They turn the streetlights off for the stars.', ja: '星のために、街灯を消す町。' } },
];

// 任せた店からの仕送り：毎朝、1軒につき売上の何秒ぶんか（SHOP_MAX 軒ぶんまで）
export const PARCEL_SEC = 10;
export const PARCEL_MIN = 15;
export const SHOP_MAX = 6;

// 形見の品（ご縁と交換。ずっと残る）
export const KEEPSAKES = [
  { id: 'apron', mark: { en: 'A', ja: '前' }, cost: 1, growth: 2.2, max: 10, mult: 1.25, name: { en: 'Worn-in apron', ja: '着慣れた前掛け' }, desc: { en: 'Everything is made 25% faster', ja: 'すべて 25% 速く作れる' } },
  { id: 'bell', mark: { en: 'B', ja: '鈴' }, cost: 1, growth: 2.2, max: 10, mult: 1.25, name: { en: 'Brass doorbell', ja: '真鍮のドアベル' }, desc: { en: '25% more people want things', ja: '欲しい人が 25% 増える' } },
  { id: 'coin', mark: { en: 'F', ja: '初' }, cost: 2, growth: 2.4, max: 10, mult: 1.3, name: { en: 'The first coin', ja: '最初の一枚' }, desc: { en: 'Everything sells for 30% more', ja: 'すべて 30% 高く売れる' } },
  { id: 'key', mark: { en: 'K', ja: '鍵' }, cost: 2, growth: 3, max: 5, name: { en: 'Old shop key', ja: '前の店の鍵' }, desc: { en: 'Start with 10 crafters on one more product', ja: 'もう1商品、職人10人つきで始まる' } },
  { id: 'address', mark: { en: 'D', ja: '帳' }, cost: 3, growth: 3, max: 3, name: { en: 'Address book', ja: '住所録' }, desc: { en: 'Special orders come 25% sooner', ja: '特別注文が 25% 早く来る' } },
  { id: 'lamp', mark: { en: 'L', ja: '夜' }, cost: 2, growth: 2.5, max: 4, name: { en: 'Night lamp', ja: '夜なべの灯り' }, desc: { en: 'Crafters keep going 4 hours longer while you are away', ja: '留守中、職人が4時間長く続けてくれる' } },
];

export const GUEST_BONUS = 0.02; // ゲストブック1つにつき値段 +2%

// ---- 町の願い（DESIGN.md の3）。needs は3段階ぶんの { 商品: 数 }。文章は story.js の WISHES ----
export const WISH = {
  from: 2, // 取り扱う商品がこの数になったら、願いを話してくれる
  share: 0.5, // 作った分のうち、願いの箱へ入る割合
  extraBase: 2, extraGrowth: 2, extraBonus: 0.05, // もう一つの灯り：はじまりの通りの願いの何倍から始まり、1つごとに何倍になるか。値段の上がり方
};
export const WISH_NEEDS = {
  harbor: [{ mug: 8000 }, { blanket: 2500, watch: 250 }, { candle: 4e6, lamp: 2500 }],
  maple: [{ notebook: 30000 }, { bookmark: 3e6, blanket: 60000 }, { lamp: 15000, notebook: 1.2e6 }],
  river: [{ candle: 5e6 }, { bookmark: 2e7, tunebox: 60000 }, { tunebox: 1e6, lamp: 1e5 }],
  snow: [{ mug: 1.5e6 }, { notebook: 1.2e7, watch: 1.2e5 }, { candle: 8e8, lamp: 2.5e6 }],
  hill: [{ pen: 2e6, notebook: 6e6 }, { blanket: 1.2e7, mug: 1.5e8 }, { watch: 2.5e7, globe: 8e6 }],
  lantern: [{ candle: 1.2e9, bookmark: 8e8, mug: 2.5e8 }, { notebook: 6e8, pen: 4e8, blanket: 1.2e8 }, { tunebox: 1.5e8, watch: 9e7, lamp: 6e7, globe: 3.5e7 }],
};
// 灯りをつけた町が、ずっとくれるもの
export const LIGHTS = {
  harbor: { orderMult: 2, desc: { en: 'Special orders pay ×2', ja: '特別注文の代金が2倍' } },
  maple: { guestBonus: 0.04, desc: { en: 'Each guestbook page raises prices by 4% instead of 2%', ja: 'ゲストブック1件の値上がりが 2% から 4% に' } },
  river: { evening: 1, desc: { en: 'The evening rush gets busier: ×{a} customers become ×{b}', ja: '夕方のお客さんが、×{a} から ×{b} に増える' } },
  snow: { fans: 2, desc: { en: 'Every sale makes twice as many fans', ja: '1つ売れるごとの、ファンの増え方が2倍' } },
  hill: { dayFavor: 3, desc: { en: 'Goods loved today sell for ×3 instead of ×2', ja: '今日の人気商品の値段が ×2 から ×3 に' } },
  lantern: { price: 2, desc: { en: 'Everything sells for ×2', ja: 'すべての値段が2倍' } },
};
export const HOME = 'lantern'; // 最後に灯りをつける町

// ---- 画面の短い文言（{x} は置き換える） ----
export const TEXT = {
  title: { en: 'Tiny Craft Shop', ja: 'ちいさな雑貨屋' },
  perSec: { en: '{n} / sec', ja: '毎秒 {n}' },
  dayN: { en: 'Day {n}', ja: '{n}日目' },
  make: { en: 'Make {name}', ja: '{name}を作る' },
  makeHint: { en: 'Someone is waiting. Tap to make a candle.', ja: '待っている人がいます。押すと作れます。' },
  hire: { en: 'Hire', ja: '雇う' },
  hireN: { en: 'Hire {n}', ja: '{n}人雇う' },
  crafters: { en: '{n} crafters', ja: '職人 {n}人' },
  toMilestone: { en: 'Twice as fast at {n}', ja: '{n}人で速さ2倍' },
  max: { en: 'Max', ja: '最大' },
  toNext: { en: 'To ×2', ja: '節目まで' },
  toNextTip: { en: 'Up to the next number where they work twice as fast', ja: '次に速さが2倍になる人数まで' },
  ideasAll: { en: 'Use {n} at once', ja: '{n}件まとめて' },
  front: { en: 'In the window', ja: '店先' },
  frontNone: { en: 'Choose', ja: '選ぶ' },
  frontTitle: { en: 'What goes in the window?', ja: '店先に、何を飾りますか' },
  frontBody: { en: '{n} times as many people will want it. You can change it once a day.', ja: '飾った品は、欲しい人が {n}倍になります。替えられるのは1日に1回です。' },
  frontUsed: { en: 'You can change it again tomorrow morning.', ja: '次に替えられるのは、明日の朝です。' },
  frontNow: { en: 'In the window now', ja: 'いま店先に' },
  buyAmount: { en: 'Hire at once', ja: 'まとめて雇う' },
  open: { en: 'Start selling', ja: '取り扱う' },
  nextUp: { en: 'Next on the shelf', ja: '次に置く商品' },
  st_idle: { en: 'People waiting', ja: '人が待っている' },
  st_waiting: { en: 'Not enough made', ja: '人手が足りない' },
  st_ok: { en: 'Selling well', ja: '順調に売れている' },
  st_full: { en: 'Shelf is full', ja: '棚がいっぱい' },
  st_order: { en: 'Filling the order', ja: '注文の分を作っている' },
  made: { en: 'Made {n}/s', ja: '作る {n}/秒' },
  wanted: { en: 'Wanted {n}/s', ja: '欲しい人 {n}/秒' },
  stock: { en: '{a} of {b} on the shelf', ja: '棚に {a}／{b}' },
  favorite: { en: 'Loved in this town: sells for ×{n}', ja: 'この町の人気商品：値段 ×{n}' },
  fansLabel: { en: 'Fans ★{n}. {left} more sales until twice as many people want it', ja: 'ファン ★{n}。あと{left}個売れると、欲しい人が2倍' },
  tabGoods: { en: 'Goods', ja: '商品' },
  tabShop: { en: 'Shop', ja: '店づくり' },
  tabBook: { en: 'Guestbook', ja: 'ゲストブック' },
  tabMove: { en: 'New town', ja: 'のれん分け' },
  renovations: { en: 'Renovations', ja: '改装' },
  ideas: { en: 'Ideas', ja: '工夫' },
  ideasEmpty: { en: 'New ideas come once a product has 5, 25, 50 and 100 crafters.', ja: '職人が5・25・50・100人になると、新しい工夫を思いつきます。' },
  ideasDone: { en: '{n} ideas in use', ja: '取り入れた工夫 {n}' },
  level: { en: 'Lv {n}', ja: 'Lv {n}' },
  effPrice: { en: '{name} sells for ×{n}', ja: '{name}の値段 ×{n}' },
  effHands: { en: 'Making by hand adds {n}% of a second’s work', ja: '手で作ると、職人1秒ぶんの {n}% が上乗せ' },
  effNight: { en: 'Nights are as busy as days', ja: '夜も昼と同じだけお客さんが来る' },
  effEvening: { en: 'Evening rush: ×{b} customers instead of ×{a}', ja: '夕方のお客さんが ×{a} から ×{b} に増える' },
  effShelf: { en: 'Shelves hold twice as much', ja: '棚に置ける数が2倍' },
  effOrder: { en: 'Special orders pay ×{n}', ja: '特別注文の代金 ×{n}' },
  orderFrom: { en: '{name} has an order', ja: '{name}からの注文' },
  orderAccept: { en: 'Take the order', ja: '引き受ける' },
  orderProgress: { en: '{a} of {b} packed', ja: '{b}個中 {a}個 用意できた' },
  orderDone: { en: 'Order delivered: +{n}', ja: '注文を届けました：+{n}' },
  giftFrom: { en: 'Someone is looking for a gift', ja: '贈り物の相談' },
  giftOpen: { en: 'Choose something', ja: '品を選ぶ' },
  giftTitle: { en: 'Looking for a gift', ja: '贈り物の相談' },
  giftPick: { en: 'Pick two things to wrap together.', ja: '一緒に包む品を、二つ選びます。' },
  giftNew: { en: 'We have never wrapped these two together.', ja: 'まだ包んだことのない組です。' },
  giftWrap: { en: 'Wrap it', ja: '包む' },
  giftLater: { en: 'Think about it', ja: 'あとで考える' },
  giftPair: { en: '{a} and {b}', ja: '{a}と{b}' },
  giftAdded: { en: 'New in the gift book: {n} of {all}', ja: '包みの手帳に加わりました：{n}／{all}' },
  giftAgain: { en: 'Already in the gift book', ja: '前にも包んだ組' },
  giftGain: { en: '{x} sell for {p}% more, for good', ja: '{x}の値段が、ずっと +{p}%' },
  giftBook: { en: 'Gift book', ja: '包みの手帳' },
  giftSum: { en: '{a} of {b} pairs wrapped. Each one raises the price of both things by {p}%.', ja: '{b}組のうち {a}組。1組につき、その2品の値段が {p}% 上がります。' },
  giftFull: { en: 'All 45. People have started asking which shop did the wrapping.', ja: '45組、すべて。どこの店で包んだのかと、聞かれるようになりました。' },
  giftNotYet: { en: 'Not wrapped yet', ja: 'まだ包んでいない組' },
  giftWait: { en: 'No news yet. Perhaps tomorrow.', ja: '知らせは、まだです。明日には届きそうです。' },
  giftUnmet: { en: 'The right person for this has not come in yet.', ja: 'これが似合う人は、まだ来ていません。' },
  giftAfter: { en: 'News about “{name}”', ja: '「{name}」の、その後' },
  giftStories: { en: 'News from {n} of them.', ja: 'その後の知らせ {n}。' },
  giftNotice: { en: 'The gift book is full', ja: '包みの手帳が埋まりました' },
  r_gifts: { en: 'Gifts wrapped', ja: '包んだ贈り物' },
  todayFav: { en: '{list} sell for ×{n} today. {note}', ja: '今日は{list}の値段が ×{n}。{note}' },
  favToday: { en: 'Sells for ×{n} today', ja: '今日は値段 ×{n}' },
  cat: { en: 'Button the cat', ja: '猫のボタン' },
  catMark: { en: 'B', ja: '猫' },
  catCoin: { en: 'Button found {n} under a shelf', ja: 'ボタンが棚の下から {n} 見つけました' },
  catBoost: { en: 'Button is watching. Everyone works ×{n} faster for {s} seconds', ja: 'ボタンが見ています。{s}秒間、みんな{n}倍速く作ります' },
  r_cat: { en: 'Times Button was petted', ja: 'ボタンをなでた回数' },
  milestone: { en: '{name}: {n} crafters, twice as fast', ja: '{name}：職人{n}人。速さが2倍' },
  star: { en: '{name}: ★{n}, twice as many fans', ja: '{name}：★{n}。欲しい人が2倍' },
  wrote: { en: '{name} wrote in the guestbook', ja: '{name}がゲストブックに書きました' },
  newPage: { en: 'A new page in the guestbook', ja: 'ゲストブックに新しい書き込み' },
  bookMark: { en: 'G', ja: '記' },
  bookFull: { en: 'The guestbook is full', ja: 'ゲストブックが埋まりました' },
  bookFullSub: { en: 'Someone has already bought you a new one. It is in the drawer.', ja: '新しい一冊を、もう誰かが用意してくれています。引き出しの中です。' },
  bookSum: { en: '{a} of {b} pages written. Each one raises prices by {p}%.', ja: '{b}件のうち {a}件。1件につき、値段が {p}% 上がります。' },
  bookPages: { en: 'Pages', ja: '書き込み' },
  bookRegulars: { en: 'Regulars', ja: '常連さん' },
  bookOthers: { en: 'Others', ja: 'そのほか' },
  bookNext: { en: 'Writes again at {name} ★{n}', ja: '{name}が★{n}になると、続きを書いてくれます' },
  bookUnknown: { en: 'Someone who likes {name}', ja: '{name}が好きな人' },
  bookNotYet: { en: 'Not in stock yet', ja: 'まだ置いていない商品' },
  bookHidden: { en: 'A blank page', ja: '白いページ' },
  moveTitle: { en: 'Leave the shop to your apprentice', ja: '店を弟子に任せて、次の町へ' },
  moveBody: { en: 'They keep it running. You open a new one in the next town, from one candle again. The coins, crafters and ideas stay here. The guestbook, your ties and your keepsakes come with you.', ja: 'この店は弟子が続けます。あなたは次の町で、またキャンドル1つから始めます。コイン・職人・工夫はここに残し、ゲストブック・ご縁・形見の品を持っていきます。' },
  ties: { en: 'Ties', ja: 'ご縁' },
  tiesNow: { en: 'Ties you would take', ja: 'いま持っていけるご縁' },
  tiesNext: { en: 'One more tie after {n} more in sales', ja: 'あと {n} 売ると、もう1つ' },
  tiesFirst: { en: 'Your first tie comes after {n} more in sales', ja: 'あと {n} 売ると、最初のご縁ができます' },
  tiesNote: { en: 'Each tie raises prices by {p}%, for good. Spending them on keepsakes does not lower this.', ja: 'ご縁1つにつき、値段がずっと {p}% 上がります。形見の品と交換しても減りません。' },
  tiesHave: { en: '{n} to spend', ja: '使えるご縁 {n}' },
  here: { en: 'You are here', ja: 'いまここ' },
  goHere: { en: 'Go here next', ja: '次に行く町' },
  mapHint: { en: 'Lights in {n} of 6 towns', ja: '灯りのついた町 {n}／6' },
  mapLabel: { en: 'Map of the night railway', ja: '夜行列車の路線図' },
  mapUnknown: { en: 'Not on the timetable yet', ja: 'まだ行けない町' },
  extraN: { en: '{n} more lights since. Prices +{p}%', ja: 'その後に足した灯り {n}。値段 +{p}%' },
  wishOf: { en: 'What {town} is hoping for', ja: '{town}の願い' },
  wishStep: { en: '{name}, part {n} of 3', ja: '{name}（3つのうち{n}つ目）' },
  wishTake: { en: 'Help out', ja: '引き受ける' },
  wishGives: { en: 'Once it is lit: {x}', ja: '灯りがつくと、ずっと：{x}' },
  wishHalf: { en: 'Send half of what we make', ja: '作った分の半分を届ける' },
  wishHalfTip: { en: 'Whatever does not fit on the shelf is always sent.', ja: '棚からあふれた分は、いつでも届けます。' },
  wishTag: { en: 'Town', ja: '町へ' },
  wishClosed: { en: 'Not in stock yet', ja: 'まだ置いていない商品' },
  wishLight: { en: 'Light it', ja: '灯りをつける' },
  wishDone: { en: '{name}: “{step}” is done', ja: '{name}：「{step}」が済みました' },
  wishLit: { en: '{name} is lit', ja: '{name}に灯りがつきました' },
  wishStill: { en: 'Still dark: {name}', ja: 'まだ灯りがない：{name}' },
  wishExtra: { en: 'One more light', ja: 'もう一つの灯り' },
  wishExtraLine: { en: 'No hurry. Each one raises prices by {p}%, for good.', ja: '急ぎません。1つ増えるごとに、値段がずっと {p}% 上がります。' },
  wishExtraDone: { en: 'One more light in {town}. Prices +{p}%', ja: '{town}に灯りが一つ増えました。値段 +{p}%' },
  nightLog: { en: 'The night shift’s log', ja: '夜番の日誌' },
  nightN: { en: 'The night shift’s log, no. {n}', ja: '夜番の日誌 その{n}' },
  nightNext: { en: 'The next entry is written when you are away for an hour or more.', ja: '1時間以上留守にすると、続きが書かれます。' },
  nightEnd: { en: 'The log ends here. The rounds do not.', ja: '日誌はここまでです。見回りは、続いています。' },
  wishAway: { en: 'While you were out: {x}', ja: '留守のあいだに：{x}' },
  finale: { en: 'The night of the lights', ja: '灯りの夜' },
  finaleSkip: { en: 'Skip', ja: '飛ばす' },
  finaleTap: { en: 'Tap to continue', ja: '押すと進みます' },
  finaleFirst: { en: '{d} days. {n} things sold. The first one was a candle.', ja: '{d}日。売れたもの、{n}個。最初の一つは、キャンドルでした。' },
  finaleAgain: { en: 'See the night of the lights again', ja: '「灯りの夜」をもう一度見る' },
  nextTown: { en: 'Next town', ja: '次の町' },
  noLoves: { en: 'No special tastes. A good place to start.', ja: '好みは特になし。はじめるのに良い町。' },
  loves: { en: 'Loves {list} (×{n} price)', ja: '人気商品：{list}（値段 ×{n}）' },
  moveBtn: { en: 'Hand over the keys', ja: '鍵を渡す' },
  moveConfirm: { en: 'Move to {town}?', ja: '{town}へ移りますか' },
  moveGain: { en: 'You take {n} ties with you.', ja: 'ご縁を {n} 持っていきます。' },
  notYet: { en: 'Stay for now', ja: 'まだここにいる' },
  oldShops: { en: 'Shops you left', ja: '任せた店' },
  oldNote: { en: 'Every morning they send a little something.', ja: '毎朝、少しずつ仕送りが届きます。' },
  keptBy: { en: 'Kept by {name}. Day {n}', ja: '店主は{name}。任せて{n}日目' },
  letterSoon: { en: 'No letter yet', ja: 'まだ便りはありません' },
  letterFrom: { en: 'A letter from {name}, {town}', ja: '{town}の{name}から便り' },
  parcelMark: { en: 'P', ja: '包' },
  letterMark: { en: 'L', ja: '便' },
  parcel: { en: 'From the shops you left: +{n}', ja: '任せた店から仕送り：+{n}' },
  keepsakes: { en: 'Keepsakes', ja: '形見の品' },
  welcome: { en: 'Welcome back', ja: 'おかえりなさい' },
  welcomeBody: { en: 'You were out for {t}. The crafters kept going.', ja: '{t}のあいだ、職人たちが続けていました。' },
  welcomeCap: { en: 'They worked for {t}, then locked up and went home.', ja: '{t}働いて、戸締まりをして帰りました。' },
  thanks: { en: 'Back to the shop', ja: '店に戻る' },
  settings: { en: 'Settings', ja: '設定' },
  sound: { en: 'Sound', ja: '効果音' },
  music: { en: 'Music', ja: '音楽' },
  language: { en: 'Language', ja: '言語' },
  records: { en: 'Records', ja: 'これまでの記録' },
  r_time: { en: 'Time in the shop', ja: '店にいた時間' },
  r_earned: { en: 'Earned in total', ja: '売上の合計' },
  r_sold: { en: 'Things sold', ja: '売れた数' },
  r_made: { en: 'Made by hand', ja: '手で作った回数' },
  r_orders: { en: 'Orders delivered', ja: '届けた注文' },
  r_days: { en: 'Days open', ja: '営業した日数' },
  r_moves: { en: 'Shops handed over', ja: '任せた店' },
  r_best: { en: 'Best sales per second', ja: '毎秒の売上の最高' },
  backup: { en: 'Move or back up this shop', ja: '店の控え・引っ越し' },
  backupBody: { en: 'Copy this text and keep it somewhere. Paste it here on another device, and the shop opens there.', ja: 'この文字をコピーして、どこかに控えておいてください。別の端末でここに貼ると、同じ店が開きます。' },
  backupCopy: { en: 'Copy', ja: 'コピー' },
  backupCopied: { en: 'Copied', ja: 'コピーしました' },
  backupPaste: { en: 'Open the shop from this text', ja: 'この文字の店を開く' },
  backupBad: { en: 'That text does not hold a shop. Check that all of it was pasted.', ja: '店を読み取れませんでした。最後まで貼れているか、確かめてください。' },
  backupAsk: { en: 'The shop you have open now will be replaced: {a}. The one in the text: {b}.', ja: 'いま開いている店（{a}）は、貼った店（{b}）に置きかわります。' },
  backupSum: { en: '{t} played, {n} earned', ja: '{t}・売上 {n}' },
  backupYes: { en: 'Replace it', ja: '置きかえる' },
  erase: { en: 'Erase everything', ja: 'セーブを消す' },
  eraseAsk: { en: 'This erases every shop, page and keepsake. It cannot be undone.', ja: '店もゲストブックも形見の品も、すべて消えます。元に戻せません。' },
  eraseYes: { en: 'Erase and start over', ja: '消して最初から' },
  cancel: { en: 'Cancel', ja: 'やめる' },
  close: { en: 'Close', ja: '閉じる' },
  resting: { en: 'The shop is open in another window', ja: '店は、別の画面で開いています' },
  restingBody: { en: 'This window is resting, so the two sets of books do not get mixed up.', ja: '帳簿が混ざらないように、こちらは休んでいます。' },
  restingOpen: { en: 'Open it here instead', ja: 'こちらで開く' },
  off: { en: 'Off', ja: 'オフ' },
};
