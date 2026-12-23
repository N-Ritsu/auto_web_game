// 常連さんと、ゲストブックの書き込み、特別注文の台詞。調子は DESIGN.md の4を参照（短く、具体的に、少しおかしく）。

// ---- 常連さん（それぞれ好きな商品が1つ） ----
export const REGULARS = [
  { id: 'hazel', initial: 'H', product: 'candle', color: '#e8b27a', name: { en: 'Hazel', ja: 'ヘーゼル' }, who: { en: 'Reads at night', ja: '夜に本を読む人' } },
  { id: 'theo', initial: 'T', product: 'bookmark', color: '#d99aa8', name: { en: 'Theo', ja: 'テオ' }, who: { en: 'Has never finished a book', ja: '本を読み終えたことがない人' } },
  { id: 'bruno', initial: 'B', product: 'mug', color: '#8fbab6', name: { en: 'Bruno', ja: 'ブルーノ' }, who: { en: 'Baker, up at three', ja: '三時に起きるパン屋' } },
  { id: 'ines', initial: 'I', product: 'notebook', color: '#c09a7c', name: { en: 'Ines', ja: 'イネス' }, who: { en: 'Delivers the mail', ja: '郵便を配る人' } },
  { id: 'wren', initial: 'W', product: 'pen', color: '#8d9bbd', name: { en: 'Mr. Wren', ja: 'レンさん' }, who: { en: 'Owes someone a letter', ja: '手紙を一通、書けずにいる人' } },
  { id: 'olga', initial: 'O', product: 'blanket', color: '#d08f78', name: { en: 'Olga', ja: 'オルガ' }, who: { en: 'Night train conductor', ja: '夜行列車の車掌' } },
  { id: 'pip', initial: 'P', product: 'tunebox', color: '#aa9ac4', name: { en: 'Pip', ja: 'ピップ' }, who: { en: 'Seven, almost eight', ja: '七歳、もうすぐ八歳' } },
  { id: 'abel', initial: 'A', product: 'watch', color: '#9fae88', name: { en: 'Captain Abel', ja: 'アベル船長' }, who: { en: 'Always late', ja: 'いつも遅れて来る人' } },
  { id: 'juno', initial: 'J', product: 'lamp', color: '#7fb5a4', name: { en: 'Juno', ja: 'ユノ' }, who: { en: 'Lives in a windowless room', ja: '窓のない部屋に住む絵描き' } },
  { id: 'nobu', initial: 'N', product: 'globe', color: '#7e8bb5', name: { en: 'Nobu', ja: 'ノブ' }, who: { en: 'Retired from the observatory', ja: '天文台を引退した人' } },
];
export const regularOf = (product) => REGULARS.find((r) => r.product === product);

// ---- ゲストブック ----
// stars: その商品の★がこの数になったら書いてくれる
const ARC_STARS = [1, 4, 7, 10];
const ARCS = {
  hazel: [
    { en: 'The power went out on my street. Your candle carried on as if nothing had happened.', ja: 'うちの通りが停電しました。おたくのキャンドルは、何事もなかったように灯っていました。' },
    { en: 'The power is back. I have not told the candle.', ja: '電気は戻りました。キャンドルには、まだ言っていません。' },
    { en: 'My granddaughter asks for “the candle story”. It is a different story every night. She has not noticed, or she is being kind.', ja: '孫が「キャンドルのお話」をせがみます。毎晩ちがう話なのに。気づいていないのか、気をつかっているのか。' },
    { en: 'Tonight she read to me. Same chair, same candle. I pretended not to know the ending.', ja: '今夜は、孫が読んでくれました。同じ椅子、同じ灯り。結末は知らないふりをしました。' },
  ],
  theo: [
    { en: 'Bought a bookmark. Next step: a book.', ja: 'しおりを買いました。次は、本を買います。' },
    { en: 'Page 12. A personal best.', ja: '12ページ。自己最高記録です。' },
    { en: 'Finished one! I left the bookmark on the last page so I can visit.', ja: '一冊、読み終えました。しおりは最後のページに残してあります。また寄れるように。' },
    { en: 'The library hired me. Everyone who gives up halfway gets a flower.', ja: '図書館で働くことになりました。途中でやめた人には、花を一枚わたしています。' },
  ],
  bruno: [
    { en: 'Up at three, as usual. New mug. The dough and I both approve.', ja: 'いつもどおり三時起き。新しいマグ。生地も私も、気に入った。' },
    { en: 'Dropped it. It bounced. What did you put in this?', ja: '落とした。はねた。何でできてるんだ、これ。' },
    { en: 'I put a second mug on the counter. For whoever else is awake.', ja: '店先に、マグをもう一つ置いた。ほかにも起きてる人がいるだろうから。' },
    { en: 'There are five of us at three now. I had to buy a bench.', ja: '三時の客が五人になった。長椅子を買うはめになった。' },
  ],
  ines: [
    { en: 'For writing down what people say when they open the door. Today: “Oh! It’s only you.”', ja: '玄関が開いたときの一言を書き留める用です。今日は「なんだ、あんたか」。' },
    { en: 'Number 9 said nothing for a year. Today: “Mind the step.” I underlined it.', ja: '九番地の人は一年間無言でした。今日「段差、気をつけて」。線を引いておきました。' },
    { en: 'Notebook three. Number 9 has opinions about the weather, it turns out. Many.', ja: '三冊目です。九番地の人は、天気に一家言ありました。だいぶ、ありました。' },
    { en: 'Number 9 asked what I write. I read her a page. She made tea and corrected two dates.', ja: '何を書いているのと聞かれて、一ページ読みました。お茶が出て、日付を二か所直されました。' },
  ],
  wren: [
    { en: 'A fine pen. I have written “Dear Tom,” forty times. It is a very good comma.', ja: '良いペンです。「トムへ」と四十回書きました。とても良い「へ」です。' },
    { en: 'Got as far as the weather.', ja: '時候のあいさつまで、たどり着きました。' },
    { en: 'Posted it. Walked past the postbox twice since. It is still there. The box, I mean.', ja: '出しました。あれから二度、ポストの前を通りました。まだありました。ポストが、です。' },
    { en: 'A reply. Eleven pages, all about his garden. I will need more ink.', ja: '返事が来ました。十一枚、全部庭の話です。インクを買い足します。' },
  ],
  olga: [
    { en: 'Car 4 has no heating. Car 4 now has a blanket.', ja: '四号車は暖房が壊れている。四号車に、ひざかけを置いた。' },
    { en: 'Passengers walk past three warm cars to sit in car 4.', ja: '暖かい車両を三つ通り過ぎて、みんな四号車に座る。' },
    { en: 'They fixed the heating. There were complaints.', ja: '暖房が直った。苦情が来た。' },
    { en: 'It is on the timetable now: “Car 4, blankets.” I did not ask who did that. I know who did that.', ja: '時刻表に「四号車・ひざかけ有」と載った。誰がやったかは聞いていない。見当はついている。' },
  ],
  pip: [
    { en: 'it plays a song when you open it and it STOPS when you close it. i checked 100 times', ja: 'あけると なって、しめると とまる。100かい ためした' },
    { en: 'my brother was crying so i opened it. he stopped. i closed it. he started. i am in charge now', ja: 'おとうとが ないてたから あけた。とまった。しめた。ないた。いまは わたしが かかり' },
    { en: 'he can wind it by himself now. i only help with the hard part at the end', ja: 'おとうとは もう じぶんで まける。さいごの かたいところだけ てつだう' },
    { en: 'I am eight now. My brother says the song is his. I am letting him have it.', ja: '八さいに なりました。おとうとが、あの曲は ぼくのだと言います。あげることにしました。' },
  ],
  abel: [
    { en: 'Bought a watch at noon. It was half past two.', ja: '正午に時計を買った。二時半だった。' },
    { en: 'The watch is right. I have checked it against the harbor clock, the church, and my wife.', ja: '時計は正しい。港の時計と、教会と、妻で確かめた。' },
    { en: 'Arrived early. Nobody was there. So this is where you all wait for me.', ja: '早く着いた。誰もいなかった。みんな、ここで私を待っていたのか。' },
    { en: 'I come early every day now. Someone ought to be waiting when they arrive.', ja: '近ごろは毎日早く来ている。着いた人を待つ係が、一人いてもいい。' },
  ],
  juno: [
    { en: 'My room has no window. Now it has a blue corner.', ja: 'うちには窓がない。今は、青い隅がある。' },
    { en: 'Painted the blue corner. Then painted the painting next to it. It is getting crowded.', ja: '青い隅を描いた。その隣で、描いた絵も描いた。混んできた。' },
    { en: 'Sold one! The buyer asked where that window is. I said third floor, left.', ja: '一枚売れた。この窓はどこですかと聞かれて、三階の左です、と答えた。' },
    { en: 'I was offered a room with a big window. I went to see it. The light was fine. I kept mine.', ja: '大きな窓のある部屋を勧められた。見に行った。悪くない光だった。今の部屋に帰った。' },
  ],
  nobu: [
    { en: 'Forty years of looking up, and one of your stars is in the wrong place. I am delighted.', ja: '四十年、空を見てきました。星が一つ、場所を間違えています。うれしくなりました。' },
    { en: 'Please do not fix it. I have grown fond of it.', ja: 'どうか直さないでください。情が移りました。' },
    { en: 'I wrote to the observatory about our star. They were polite. I have sent a second letter.', ja: '天文台に、あの星のことを書き送りました。丁寧な返事でした。二通目を出しました。' },
    { en: 'They pointed the big telescope there to humor me. It was very faint. But there it was.', ja: '私の顔を立てて、大望遠鏡を向けてくれました。とても暗い星でした。けれど、ありました。' },
  ],
};

export const GUESTBOOK = [];
for (const r of REGULARS) {
  ARCS[r.id].forEach((text, i) => {
    GUESTBOOK.push({ id: `${r.id}${i + 1}`, by: r.id, part: i, when: { product: r.product, stars: ARC_STARS[i] }, text });
  });
}

// 店の人たち・猫・通りすがり。by はそのまま表示する名前
const CAT = { en: 'Button (the cat)', ja: 'ボタン（猫）' };
export const SHOP_NOTES = [
  { id: 'n_first', by: { en: 'You', ja: 'あなた' }, when: { sold: 1 }, text: { en: 'First sale. I kept the coin.', ja: '最初の一つが売れた。この一枚は、取っておく。' } },
  { id: 'n_hire', by: { en: 'The first crafter', ja: '最初の職人' }, when: { crafters: 1 }, text: { en: 'Started today. The stool wobbles. I like it here.', ja: '今日から働いています。椅子が、がたつきます。気に入りました。' } },
  { id: 'n_cat1', by: CAT, paw: 1, when: { shelfFull: 1 }, text: { en: '(One paw print. The shelf is, in fact, a bed.)', ja: '（足あとが一つ。棚のことを、寝床だと思っている。）' } },
  { id: 'n_order1', by: { en: 'A note on a parcel', ja: '包みに貼られた紙' }, when: { orders: 1 }, text: { en: 'You counted out one extra. We noticed.', ja: '一つ多く入っていました。気づいていますよ。' } },
  { id: 'n_day3', by: { en: 'The lamplighter', ja: '街灯の係' }, when: { day: 3 }, text: { en: 'I used to end my round at the corner. Now I end it at your door.', ja: '見回りは角で終わりでした。今は、おたくの前で終わりにしています。' } },
  { id: 'n_made', by: { en: 'A crafter', ja: '職人の一人' }, when: { made: 100 }, text: { en: 'The boss still makes some by hand. We pretend not to look.', ja: '店主は今も自分で作る。みんな、見ていないふりをしている。' } },
  { id: 'n_five', by: { en: 'The shop next door', ja: '隣の店' }, when: { products: 5 }, text: { en: 'Your queue reaches my door. My tea sales are up. Carry on.', ja: 'お宅の行列が、うちの前まで来ています。おかげでお茶が売れます。どうぞそのまま。' } },
  { id: 'n_crew', by: { en: 'The crafters', ja: '職人一同' }, when: { crafters: 50 }, text: { en: 'There are fifty of us. The stool still wobbles. It is a tradition now.', ja: '五十人になりました。あの椅子は、まだがたつきます。もう伝統です。' } },
  { id: 'n_away', by: { en: 'The night shift', ja: '夜番の職人' }, when: { away: 1 }, text: { en: 'You were out, so we locked up. Button supervised.', ja: 'お留守だったので、戸締まりしておきました。監督はボタンです。' } },
  { id: 'n_cat2', by: CAT, paw: 3, when: { day: 12 }, text: { en: '(Three paw prints, and a very small fish bone.)', ja: '（足あとが三つと、とても小さな魚の骨。）' } },
  { id: 'n_rain', by: { en: 'Someone with a wet umbrella', ja: '濡れた傘の人' }, when: { rain: 1 }, text: { en: 'I came in to get out of the rain. It stopped an hour ago.', ja: '雨宿りのつもりでした。一時間前に、やんでいます。' } },
  { id: 'n_cat10', by: CAT, paw: 2, when: { petted: 10 }, text: { en: '(Two paw prints on the counter, exactly where your hand was.)', ja: '（足あとが二つ。さっきまで、あなたの手があった場所に。）' } },
  { id: 'n_order10', by: { en: 'The errand runner', ja: '使いの人' }, when: { orders: 10 }, text: { en: 'I have carried ten parcels from here. Nobody has ever opened one slowly.', ja: 'ここから十回運びました。ゆっくり開けた人は、一人もいません。' } },
  { id: 'n_star', by: { en: 'A passer-by', ja: '通りすがり' }, when: { bestStars: 6 }, text: { en: 'I asked for directions. Three people just pointed here.', ja: '道を尋ねたら、三人とも黙ってここを指しました。' } },
  { id: 'n_all', by: { en: 'The sign painter', ja: '看板屋' }, when: { products: 10 }, text: { en: 'Ten kinds of goods. I left the word “Tiny” on the sign. You insisted.', ja: '十種類も置いているのに、看板は「ちいさな」のまま。直すなと言われたので。' } },
  { id: 'n_move', by: { en: 'Your apprentice', ja: '弟子' }, when: { moves: 1 }, text: { en: 'I have the keys and the wobbly stool. Go on. We will be here.', ja: '鍵と、がたつく椅子は預かりました。行ってください。ここは続けます。' } },
  { id: 'n_order50', by: { en: 'The post office', ja: '郵便局' }, when: { orders: 50 }, text: { en: 'Kindly invest in your own string.', ja: 'そろそろ、ひもはご自分でご用意ください。' } },
  { id: 'n_crew2', by: { en: 'The crafters', ja: '職人一同' }, when: { crafters: 500 }, text: { en: 'We held a vote on fixing the stool. The stool won.', ja: '椅子を直すかどうか、投票をした。椅子が勝った。' } },
  { id: 'n_move3', by: { en: 'Three shopkeepers', ja: '三人の店主' }, when: { moves: 3 }, text: { en: 'We compared notes. You told each of us we were the first.', ja: '三人で話しました。全員「あなたが一番弟子だ」と言われていました。' } },
  { id: 'n_cat3', by: CAT, paw: 5, when: { moves: 5 }, text: { en: '(Paw prints on all five leases.)', ja: '（五軒ぶんの契約書、すべてに足あと。）' } },
];
for (const n of SHOP_NOTES) GUESTBOOK.push({ ...n, shop: true });

// ---- 特別注文の台詞（{n} は数） ----
export const ORDER_LINES = {
  hazel: [
    { en: 'A long book, a long night. {n}, please.', ja: '長い本と、長い夜なので。{n}本ください。' },
    { en: 'The whole reading circle wants them. {n}?', ja: '読書会のみんなが欲しがって。{n}本いいかしら。' },
  ],
  theo: [
    { en: 'I started {n} books at once. Help.', ja: '{n}冊を同時に読み始めてしまって。助けてください。' },
    { en: 'For the library. {n}, one per shelf.', ja: '図書館用に{n}枚。棚に一枚ずつ。' },
  ],
  bruno: [
    { en: 'Bakers’ breakfast. {n} mugs, sturdy ones.', ja: 'パン屋仲間の朝食会だ。丈夫なのを{n}個。' },
    { en: 'The bench is full. {n} more.', ja: '長椅子が埋まった。あと{n}個たのむ。' },
  ],
  ines: [
    { en: 'The whole post office is writing now. {n}!', ja: '郵便局のみんなも書き始めました。{n}冊お願いします。' },
    { en: 'Thin ones, for uniform pockets. {n}.', ja: '制服のポケットに入るのを{n}冊。' },
  ],
  wren: [
    { en: 'His whole street writes back now. {n} pens.', ja: '弟の近所の人まで返事をくれまして。{n}本。' },
    { en: 'A pen for every pocket. {n}, if you would.', ja: 'どの上着にも一本ずつ入れておきたい。{n}本ください。' },
  ],
  olga: [
    { en: 'Snow on the line. {n} blankets before departure.', ja: '線路に雪。発車までに{n}枚ほしい。' },
    { en: 'Car 5 is jealous. {n}.', ja: '五号車がうらやんでいる。{n}枚。' },
  ],
  pip: [
    { en: 'everyone in my class wants one. thats {n}', ja: 'クラスの みんなが ほしいって。{n}こ' },
    { en: 'its for a concert. {n} at the SAME TIME', ja: 'えんそうかいを する。{n}こ いっぺんに ならす' },
  ],
  abel: [
    { en: 'My crew. {n} watches. They learned it from me.', ja: '船員に{n}個。遅刻は私から覚えたらしい。' },
    { en: '{n}, by noon. My noon.', ja: '{n}個、正午までに。私の言う正午だ。' },
  ],
  juno: [
    { en: 'Painting a night market. I need {n} lights to look at.', ja: '夜市を描いています。見本の灯りが{n}個いります。' },
    { en: 'The stairwell is dark on every floor. {n}.', ja: '階段がどの階も暗くて。{n}個ください。' },
  ],
  nobu: [
    { en: 'For the school. {n}. Leave the wrong star in.', ja: '学校に贈ります。{n}個。間違えた星は、そのままで。' },
    { en: 'My old colleagues demand {n}. They found the star.', ja: '昔の同僚が{n}個欲しいと。あの星を見つけたそうです。' },
  ],
};
export const ORDER_THANKS = [
  { en: 'Exactly right. Thank you.', ja: 'ぴったりです。ありがとう。' },
  { en: 'You even wrapped them.', ja: '包んでまでくれたんですね。' },
  { en: 'I will tell people. Quietly.', ja: 'みんなに話します。小声で。' },
  { en: 'Worth the walk.', ja: '歩いてきたかいがありました。' },
];

// ---- 任せた店からの便り（任せてから LETTER_DAYS 日たつと1通ずつ届く） ----
export const LETTER_DAYS = [1, 4, 9, 16];
export const APPRENTICES = {
  lantern: { name: { en: 'Mina', ja: 'ミナ' }, letters: [
    { en: 'Opened on time. Burned nothing. The stool says hello, in its way.', ja: '時間どおりに開けました。何も燃やしていません。椅子も、がたつきながら元気です。' },
    { en: 'A boy asked for “the usual”. I had never seen him before. I gave him a candle. It was right.', ja: '「いつもの」と言う男の子が来ました。初めて見る子です。キャンドルを渡したら、合っていました。' },
    { en: 'The lamplighter now leaves our lamp for last, so I can lock up in the light.', ja: '街灯の係の人が、うちの前を最後にしてくれます。戸締まりが明るいです。' },
    { en: 'Someone asked if I was the owner. I looked behind me first. Then I said yes.', ja: '店主さんですかと聞かれました。一度うしろを見てから、はいと答えました。' },
  ] },
  harbor: { name: { en: 'Odd', ja: 'オッド' }, letters: [
    { en: 'The sea is loud in the morning. I shout the prices. It is going well.', ja: '朝は海がうるさいので、値段は叫んで伝えます。うまくいっています。' },
    { en: 'A gull took a mug. It has been back twice to look at the others.', ja: 'かもめがマグを持っていきました。ほかのも見に、二度来ています。' },
    { en: 'The ferry waits if I am still wrapping. I did not ask for that. I do wrap faster now.', ja: '包み終わるまで、連絡船が待ってくれます。頼んだわけではないので、早く包むようになりました。' },
    { en: 'The gull brought the mug back. Clean. I gave it the other one.', ja: 'かもめがマグを返しに来ました。洗ってありました。別のを渡しました。' },
  ] },
  maple: { name: { en: 'Saburo', ja: 'サブロウ' }, letters: [
    { en: 'I sweep the leaves every morning. By noon it is a matter of opinion.', ja: '毎朝、落ち葉を掃いています。昼には、掃いたかどうか意見が分かれます。' },
    { en: 'A poet bought nine notebooks. She returned one. It had a poem in it. I kept it on the shelf.', ja: '詩人が手帳を九冊買って、一冊返しに来ました。中に詩が一つ。棚に置いてあります。' },
    { en: 'Four people have asked to buy that notebook. It is not for sale. They read it standing up.', ja: 'その手帳を欲しいという人が四人来ました。売り物ではないので、みんな立って読んでいきます。' },
    { en: 'I stopped sweeping one corner. The children were using it.', ja: '一か所だけ、掃くのをやめました。子どもたちが使っているので。' },
  ] },
  river: { name: { en: 'Lotte', ja: 'ロッテ' }, letters: [
    { en: 'The band practices next door. I now open the till in three-four time.', ja: '隣で楽団が練習しています。レジを三拍子で開けるようになりました。' },
    { en: 'They were short one triangle player on Sunday. I would rather not talk about it.', ja: '日曜にトライアングルの人が休みました。その話は、あまりしたくありません。' },
    { en: 'They asked me again. I have been practicing on the mugs.', ja: 'また頼まれました。マグで練習しています。' },
    { en: 'One note, in the last bar. The whole street turned around. Then they came in and bought things.', ja: '最後の小節で、一回だけ鳴らしました。通りじゅうが振り向いて、それから買い物に来ました。' },
  ] },
  snow: { name: { en: 'Edvin', ja: 'エドヴィン' }, letters: [
    { en: 'The door froze. We sold through the window. People liked the window.', ja: '戸が凍ったので、窓から売りました。窓のほうが評判が良かったです。' },
    { en: 'The last train was three hours late. Eleven people, one kettle, and somebody knew a card game.', ja: '終電が三時間遅れました。十一人と、やかんが一つ。誰かがトランプを知っていました。' },
    { en: 'They came back on Friday. The train was on time. They missed it on purpose.', ja: '金曜に、同じ人たちが来ました。電車は時間どおりでした。わざと乗り遅れていました。' },
    { en: 'The stationmaster has added us to the announcements: “Those waiting may wait next door.”', ja: '駅の放送に入りました。「お待ちの方は、お隣でお待ちください」。' },
  ] },
  hill: { name: { en: 'Petra', ja: 'ペトラ' }, letters: [
    { en: 'It is so dark here that I met a customer by walking into him. He bought a lamp.', ja: '暗いので、ぶつかって初めてお客さんに気づきました。ランプが売れました。' },
    { en: 'The astronomers come at four in the morning. They call it “after lunch”.', ja: '天文台の人たちは朝の四時に来ます。「昼休みのあと」だそうです。' },
    { en: 'They let me look. I asked which one was ours. They said, politely, that we live on it.', ja: '望遠鏡をのぞかせてもらいました。うちはどれですかと聞いたら、足元ですと丁寧に言われました。' },
    { en: 'I turn our sign off at night too now. You can see it better that way. The sky, I mean.', ja: '夜は、うちも看板の灯りを消しています。そのほうがよく見えます。空が、です。' },
  ] },
};
