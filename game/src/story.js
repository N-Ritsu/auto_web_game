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
    { en: 'A fine pen. I have written “Dear Tom,” thirty times. It is a very good comma.', ja: '良いペンです。「トムへ」と三十回書きました。とても良い「へ」です。' },
    { en: 'Got as far as the weather.', ja: '時候のあいさつまで、たどり着きました。' },
    { en: 'Posted it. Walked past the postbox twice since. It is still there. The box, I mean.', ja: '出しました。あれから二度、ポストの前を通りました。まだありました。ポストが、です。' },
    { en: 'A reply. Fourteen pages, all about his garden. I will need more ink.', ja: '返事が来ました。十四枚、全部庭の話です。インクを買い足します。' },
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
  { id: 'n_crew2', by: { en: 'The crafters', ja: '職人一同' }, when: { crafters: 500 }, text: { en: 'We held a vote on fixing the stool. The stool won.', ja: '椅子を直すかどうか、投票をしました。椅子が勝ちました。' } },
  { id: 'n_move3', by: { en: 'Three shopkeepers', ja: '三人の店主' }, when: { moves: 3 }, text: { en: 'We compared notes. You told each of us we were the first.', ja: '三人で話しました。全員「あなたが一番弟子だ」と言われていました。' } },
  { id: 'n_cat3', by: CAT, paw: 5, when: { moves: 5 }, text: { en: '(Paw prints on all five leases.)', ja: '（五軒ぶんの契約書、すべてに足あと。）' } },
  { id: 'n_gift1', by: { en: 'A card with no name', ja: '名前のないカード' }, when: { gifts: 1 }, text: { en: 'It was opened before the wrapping hit the floor. I kept the ribbon.', ja: '包み紙が床に落ちる前に、開けていました。リボンは、私がもらいました。' } },
  { id: 'n_gift20', by: { en: 'The crafters', ja: '職人一同' }, when: { gifts: 20 }, text: { en: 'We tied the bows. Yours is the one that came undone.', ja: 'リボンは、私たちが結んでいます。ほどけたのは、店主が結んだぶんです。' } },
  { id: 'n_gift45', by: { en: 'Someone holding a parcel', ja: '包みを持った人' }, when: { gifts: 45 }, text: { en: 'I hear you have wrapped one of everything. This one is for you. It wobbles.', ja: '何でも包んだことがあるそうですね。これは、あなたに。少し、がたつきます。' } },
  // 町に灯りがついたとき
  { id: 'n_l_harbor', by: { en: 'The ferry', ja: '連絡船' }, when: { light: 'harbor' }, text: { en: 'Arrived on the right side of the pier. First time in eleven years.', ja: '桟橋の、正しい側に着きました。十一年ぶりです。' } },
  { id: 'n_l_maple', by: { en: 'Someone in the reading room', ja: '読書室の人' }, when: { light: 'maple' }, text: { en: 'Fell asleep on page sixty. When I woke up there was a blanket on me, and a bookmark in the book.', ja: '六十ページで眠ってしまいました。起きたら、私にはひざかけが、本にはしおりが。' } },
  { id: 'n_l_river', by: { en: 'The tuba player', ja: 'チューバの人' }, when: { light: 'river' }, text: { en: 'Dry.', ja: '乾いています。' } },
  { id: 'n_l_snow', by: { en: 'A passenger', ja: '乗客' }, when: { light: 'snow' }, text: { en: 'I am only waiting for my train. I have been for two trains now.', ja: '電車を待っているだけです。二本前から。' } },
  { id: 'n_l_hill', by: { en: 'The observatory', ja: '天文台' }, when: { light: 'hill' }, text: { en: 'We have found something new. It is small. Please keep it quiet until Thursday.', ja: '新しいものを見つけました。小さいです。木曜までは、内緒にしてください。' } },
  { id: 'n_l_lantern', by: { en: 'The lamplighter', ja: '街灯の係' }, when: { light: 'lantern' }, text: { en: 'Did my round. Every one was already lit. I walked to the end of the lane anyway.', ja: 'いつもどおり回りました。全部、もうついていました。それでも、端まで歩きました。' } },
];
for (const n of SHOP_NOTES) GUESTBOOK.push({ ...n, shop: true });

// ---- 特別注文の台詞（{n} は数）。after: その人のゲストブックがそこまで進んでから話す（先に結末を言わないように） ----
export const ORDER_LINES = {
  hazel: [
    { en: 'A long book, a long night. {n}, please.', ja: '長い本と、長い夜なので。{n}本ください。' },
    { en: 'The whole reading circle wants them. {n}?', ja: '読書会のみんなが欲しがって。{n}本いいかしら。' },
    { en: 'Chapter twelve is set in a cave. {n}, for the mood.', ja: '十二章の舞台が洞窟なんです。雰囲気を出したいので{n}本。' },
    { en: 'My granddaughter’s birthday. The right number, some spare, and spares for the spares. {n}.', ja: '孫の誕生日です。年の数と、予備と、予備の予備で{n}本。' },
    { en: 'The lights flickered. I am not worried. {n}.', ja: '電気が一度ちらつきました。心配はしていません。{n}本。' },
    { en: 'Ghost stories on Friday. I voted against it. {n}.', ja: '金曜は怪談の会です。私は反対しました。{n}本。' },
  ],
  theo: [
    { en: 'I started {n} books at once. Help.', ja: '{n}冊を同時に読み始めてしまって。助けてください。' },
    { after: 4, en: 'For the library. {n}, one per shelf.', ja: '図書館用に{n}枚。棚に一枚ずつ。' },
    { en: 'A friend of mine folds the corners of pages. This ends today. {n}.', ja: '友だちがページの角を折るんです。今日でやめさせます。{n}枚。' },
    { en: 'I keep leaving them in books I give back. {n} more.', ja: '返した本に、はさんだままにしてしまうんです。あと{n}枚。' },
    { en: 'One for each book I mean to read. {n}, for now.', ja: '読むつもりの本に一枚ずつ。とりあえず{n}枚。' },
    { en: 'A dictionary needs more than one, it turns out. {n}.', ja: '辞書には、一枚では足りないとわかりました。{n}枚。' },
  ],
  bruno: [
    { en: 'Bakers’ breakfast. {n} mugs, sturdy ones.', ja: 'パン屋仲間の朝食会だ。丈夫なのを{n}個。' },
    { after: 4, en: 'The bench is full. {n} more.', ja: '長椅子が埋まった。あと{n}個たのむ。' },
    { en: 'The last lot got broken. Nobody did it, I am told. {n}.', ja: '前のは割れた。誰もやっていないそうだ。{n}個。' },
    { en: 'Soup day. {n}. Yes, soup in mugs. Try it.', ja: '今日はスープの日だ。{n}個。マグで飲むんだ。うまいぞ。' },
    { en: 'Somebody asked if we do tea. I said yes before thinking. {n}.', ja: 'うちで茶は出るのかと聞かれた。出ると言ってしまった。{n}個。' },
    { en: 'Big ones. I have big hands. {n}.', ja: '大きいのを頼む。手が大きいんだ。{n}個。' },
  ],
  ines: [
    { en: 'The whole post office is writing now. {n}!', ja: '郵便局のみんなも書き始めました。{n}冊お願いします。' },
    { en: 'Thin ones, for uniform pockets. {n}.', ja: '制服のポケットに入るのを{n}冊。' },
    { en: 'Full again. People keep saying things. {n}.', ja: 'また埋まりました。みんな、よくしゃべるので。{n}冊。' },
    { after: 3, en: 'Number 9 wants one of her own. Then she told her friends. {n}.', ja: '九番地の人が、自分のも欲しいと。お友だちの分も合わせて{n}冊。' },
    { en: 'One got rained on. It reads better now. Still, {n}.', ja: '一冊、雨に濡れました。前より味が出ましたが、{n}冊ください。' },
    { en: 'I have a new route. Hills, dogs, one goat. {n}.', ja: '配達の道が変わりました。坂と、犬と、やぎが一頭。{n}冊。' },
  ],
  wren: [
    { after: 4, en: 'His whole street writes back now. {n} pens.', ja: 'トムの近所の人まで返事をくれまして。{n}本。' },
    { en: 'A pen for every pocket. {n}, if you would.', ja: 'どの上着にも一本ずつ入れておきたい。{n}本ください。' },
    { after: 4, en: 'Tom has asked me a question. I shall need {n}.', ja: 'トムに質問をされました。答えるのに{n}本いります。' },
    { en: 'I have started signing birthday cards for strangers. {n}.', ja: '知らない人の誕生日カードにも書き始めました。{n}本。' },
    { en: 'The pen at the post office is on a chain. I felt sorry for it. {n}.', ja: '郵便局のペンは、鎖でつながれています。かわいそうなので{n}本。' },
    { after: 4, en: 'My letters are now longer than his garden. {n}.', ja: '手紙が、トムの庭より長くなってきました。{n}本ください。' },
  ],
  olga: [
    { en: 'Snow on the line. {n} blankets before departure.', ja: '線路に雪。発車までに{n}枚ほしい。' },
    { after: 2, en: 'Car 5 is jealous. {n}.', ja: '五号車がうらやんでいる。{n}枚。' },
    { en: 'A school trip got on in sandals. {n}.', ja: '遠足の子どもたちが、サンダルで乗ってきた。{n}枚。' },
    { en: 'The night is long. The tunnel is longer. {n}.', ja: '夜は長い。トンネルはもっと長い。{n}枚。' },
    { en: 'Passengers fold them up and take them home. I saw nothing. {n}.', ja: '乗客が、たたんで持って帰る。私は何も見ていない。{n}枚。' },
    { en: 'Lost property is all single gloves. They need company. {n}.', ja: '忘れ物の棚が、片方の手袋ばかりだ。さびしそうなので{n}枚。' },
  ],
  pip: [
    { en: 'everyone in my class wants one. thats {n}', ja: 'クラスの みんなが ほしいって。{n}こ' },
    { en: 'its for a concert. {n} at the SAME TIME', ja: 'えんそうかいを する。{n}こ いっぺんに ならす' },
    { en: 'my teacher says one is enough. she is wrong. {n}', ja: 'せんせいは 一こで たりるって。ちがうと おもう。{n}こ' },
    { en: 'i am opening a shop too. can i have {n}. you can have half the money', ja: 'わたしも おみせを やる。{n}こ ください。おかねは はんぶん あげる' },
    { en: 'the cat likes this song. she says {n}', ja: 'ねこが このきょく すきだって。{n}こ ほしいって' },
    { en: 'its raining and we cant go out. {n}', ja: 'あめで そとに いけない。{n}こ' },
  ],
  abel: [
    { en: '{n} watches for my crew. They learned lateness from me.', ja: '船員に{n}個。遅刻は私から覚えたらしい。' },
    { en: '{n}, by noon. My noon.', ja: '{n}個、正午までに。私の言う正午だ。' },
    { en: 'I meant to order these last Tuesday. {n}.', ja: '先週の火曜に頼むつもりだった。{n}個。' },
    { en: 'A present for the harbormaster, and for everyone he shouts at. {n}.', ja: '港長への贈り物だ。彼に怒鳴られている全員にも。{n}個。' },
    { en: 'My wife says one in every room. It is a small house. {n}.', ja: '妻が、部屋ごとに一つと言う。小さな家なのだが。{n}個。' },
    { en: 'Two of my watches disagree. I need {n} for a vote.', ja: 'うちの時計が二つ、意見が合わない。多数決を取りたい。{n}個。' },
  ],
  juno: [
    { en: 'Painting a night market. I need {n} lights to look at.', ja: '夜市を描いています。見本の灯りが{n}個いります。' },
    { en: 'The stairwell is dark on every floor. {n}.', ja: '階段がどの階も暗くて。{n}個ください。' },
    { en: 'My neighbor asked what color quiet is. I need {n} to show him.', ja: '隣の人に、静けさは何色かと聞かれました。見せたいので{n}個。' },
    { en: 'I am out of blue. The paint can wait. {n}.', ja: '青が足りません。絵の具のほうは、後でいいです。{n}個。' },
    { en: 'I have an exhibition. The gallery has no windows either. {n}.', ja: '展覧会をします。そこにも窓がなくて。{n}個ください。' },
    { en: 'The moths have sent a request. {n}.', ja: '蛾のみなさんから、要望がありました。{n}個です。' },
  ],
  nobu: [
    { after: 1, en: 'For the school. {n}. Leave the wrong star in.', ja: '学校に贈ります。{n}個。間違えた星は、そのままで。' },
    { after: 4, en: 'My old colleagues demand {n}. They found the star.', ja: '昔の同僚が{n}個欲しいと。あの星を見つけたそうです。' },
    { en: 'The children next door ask which star is theirs. {n} should cover it.', ja: '近所の子が、自分の星はどれかと聞きます。{n}個あれば足りるでしょう。' },
    { en: 'My eyes are not what they were. I would like the sky a little closer. {n}.', ja: '目が弱りました。空に、もう少し近くへ来てほしい。{n}個。' },
    { en: 'Cloudy all week. {n}, please.', ja: '今週は、ずっと曇りです。{n}個ください。' },
    { en: 'I talked to a stranger about Saturn for an hour. I owe him {n}.', ja: '知らない人に、土星の話を一時間しました。おわびに{n}個。' },
  ],
};
// 届けたときの一言。順番に使う
export const REGULAR_THANKS = {
  hazel: [
    { en: 'These will last to the final page.', ja: 'これで、最後のページまで持ちます。' },
    { en: 'I smelled every one of them. Forgive me.', ja: '全部、匂いをかいでしまいました。すみません。' },
    { en: 'The reading circle says thank you. In a whisper. They are reading.', ja: '読書会のみんなが、ありがとうと。読んでいるところなので、小声で。' },
    { en: 'I lit one on the way home. I could not wait.', ja: '帰り道で一本つけてしまいました。待ちきれなくて。' },
    { en: 'My granddaughter has counted them. She says you are honest.', ja: '孫が数えました。正直なお店だと言っています。' },
  ],
  theo: [
    { en: 'I will read at least one page per bookmark.', ja: '一枚につき、一ページは読みます。' },
    { en: 'They smell of a field. So does page three now.', ja: '草の匂いがします。三ページ目も、草の匂いになりました。' },
    { en: 'Not one of them is creased. Look at that.', ja: 'どれも、角がぴんとしています。見てください。' },
    { en: 'I have already lost one. No, here it is. It is in a book.', ja: 'もう一枚なくしました。いえ、ありました。本の中です。' },
    { en: 'I will be quick. Well. I will be back.', ja: 'すぐ読みます。いえ、また来ます。' },
  ],
  bruno: [
    { en: 'Good weight.', ja: 'いい重さだ。' },
    { en: 'There is a loaf in the box. Do not argue.', ja: '箱にパンを一本入れておいた。遠慮するな。' },
    { en: 'These I will wash myself.', ja: 'これは、自分で洗う。' },
    { en: 'Light on the arm. Heavy on the table. Right.', ja: '持つと軽い。置くと重い。これでいい。' },
    { en: 'I had coffee in one before I left the street.', ja: '通りを出る前に、もう一杯飲んだ。' },
  ],
  ines: [
    { en: 'They fit the pocket. I walked around the block to be sure.', ja: 'ポケットに入りました。近所を一周して確かめました。' },
    { en: 'I will write that down.', ja: 'いまのも、書いておきますね。' },
    { en: 'Page one is already taken. Somebody sneezed.', ja: '一ページ目は、もう埋まりました。くしゃみの音です。' },
    { en: 'I came by the short way. I am going back by the long one.', ja: '来るときは近道でした。帰りは遠回りをします。' },
    { en: 'The goat has seen them. The goat approves.', ja: 'やぎにも見せました。気に入ったようです。' },
  ],
  wren: [
    { en: 'A very good comma, all of them.', ja: 'どれも、とても良い「へ」が書けます。' },
    { en: 'I tried one on the receipt. The receipt is now rather moving.', ja: '受け取りで試し書きをしました。なかなか胸を打つ受け取りです。' },
    { en: 'I have written “thank you” four times. This is the best one.', ja: '「ありがとう」を四回書きました。これがいちばん良く書けた一枚です。' },
    { en: 'My hand has stopped shaking. It may have been the old pen.', ja: '手が震えなくなりました。前のペンのせいだったのかもしれません。' },
    { en: 'I shall start with the date. The date is always safe.', ja: 'まず日付から書きます。日付なら、間違いがありませんから。' },
  ],
  olga: [
    { en: 'We depart on time.', ja: '定刻に発車する。' },
    { en: 'Car 4 will be full by eight.', ja: '四号車は、八時には満席だ。' },
    { en: 'I tried one on my own knees. For testing.', ja: '一枚、自分のひざに掛けた。試験のためだ。' },
    { en: 'I will announce it. Briefly.', ja: '車内放送で伝える。手短に。' },
    { en: 'One for the driver too. He will say he is not cold.', ja: '一枚は運転士に渡す。寒くないと言うだろうが。' },
  ],
  pip: [
    { en: 'thank you. i opened them all already', ja: 'ありがとう。もう ぜんぶ あけた' },
    { en: 'one of them is a bit slower. that one is mine', ja: '一こだけ ちょっと おそい。それが わたしの' },
    { en: 'you can come to the concert. its in my room', ja: 'えんそうかい、きていいよ。わたしの へや' },
    { en: 'i counted them. then i counted them again because it was fun', ja: 'かぞえた。たのしかったから もう一かい かぞえた' },
    { en: 'i made you a ticket. it says 1', ja: 'きっぷ つくった。1って かいてある' },
  ],
  abel: [
    { en: 'On time. How does that feel?', ja: '時間どおりだ。どんな気分だね。' },
    { en: 'Already? I have only just arrived.', ja: 'もうできたのか。いま着いたところだ。' },
    { en: 'I set them all five minutes fast. Old habit.', ja: '全部、五分進めておいた。昔からの癖だ。' },
    { en: 'I shall tell my crew. When they get here.', ja: '船員に知らせよう。来たら、だが。' },
    { en: 'Half past, exactly. Of which hour, I will find out.', ja: 'ちょうど半だ。何時の半かは、これから調べる。' },
  ],
  juno: [
    { en: 'I will paint the box as well.', ja: '箱も描きます。' },
    { en: 'The red one on the left. No, more left. There.', ja: '赤は左に。いえ、もっと左。そこです。' },
    { en: 'My ceiling is green tonight.', ja: '今夜は、天井が緑です。' },
    { en: 'I walked home with one lit. People made way.', ja: '一つ、つけたまま帰りました。みんな、道をあけてくれました。' },
    { en: 'I have run out of wall. I will start on the door.', ja: '壁が足りなくなりました。次は、扉に描きます。' },
  ],
  nobu: [
    { en: 'I have turned them all to tonight.', ja: '全部、今夜の空に合わせました。' },
    { en: 'Forty years of this, and I still say “oh”.', ja: '四十年見ていても、まだ「おお」と言ってしまいます。' },
    { en: 'It is cloudy. I find I do not mind.', ja: '曇っています。もう、かまいません。' },
    { en: 'I looked for our star first. I always do.', ja: 'まず、あの星を探しました。いつもそうします。' },
    { en: 'They are very quiet company. So am I.', ja: 'とても静かな連れです。私もですが。' },
  ],
};

// ---- 夜番の日誌（1時間以上留守にして戻るたびに、1つずつ） ----
export const NIGHT_LOG = [
  { en: 'First night on my own. Locked up at nine. One candle short. Counted twice, then had a biscuit.', ja: '初めて一人で夜番をした。九時に戸締まり。キャンドルが一本足りない。二回数えて、ビスケットを食べた。' },
  { en: 'Another candle gone. In its place, a button. Not the cat. The kind on coats. Brown, four holes.', ja: 'また一本足りない。代わりに、ボタンが一つ置いてある。猫ではなく、服のほうの。茶色で、穴が四つ。' },
  { en: 'Asked around whether anyone had paid with a button. Got some looks.', ja: 'ボタンで支払いをした人はいないかと、みんなに聞いた。変な顔をされた。' },
  { en: 'Two candles gone. Two buttons. Whoever it is, they are honest.', ja: '二本なくなり、ボタンが二つ。誰だか知らないが、正直な人だ。' },
  { en: 'Stayed awake to catch them. Woke at six, under a blanket I had not fetched.', ja: '捕まえるつもりで、寝ずに番をした。六時に目が覚めた。覚えのないひざかけが、掛かっていた。' },
  { en: 'My coat will not close. I am fairly sure it had five buttons.', ja: '上着の前が閉まらない。ボタンは、たしか五つあった。' },
  { en: 'So I am the one who has been paying.', ja: 'つまり、払っていたのは私だった。' },
  { en: 'Sprinkled flour by the door. This morning, one row of paw prints. They do not go out. They go to the back.', ja: '戸口に粉をまいておいた。今朝、足あとが一列。外ではなく、奥へ続いていた。' },
  { en: 'The door to the back room is open. About one cat wide.', ja: '奥の部屋の戸が開いている。ちょうど、猫一匹ぶん。' },
  { en: 'Button was in there. Looked at me the way I look at customers after nine.', ja: '中にボタンがいた。閉店後に来た客を見るような目で、こちらを見た。' },
  { en: 'There is a second cat. It is about the size of a mug.', ja: 'もう一匹いた。マグと同じくらいの大きさだった。' },
  { en: 'It does not care for the dark. That explains the candles. I have stopped counting them.', ja: '暗いのが苦手らしい。それでキャンドルだったのか。数えるのは、やめにした。' },
  { en: 'We held a meeting about the name. It slept in the thread drawer the whole time. So, Thread.', ja: '名前を決める会議を開いた。本人は、糸の引き出しでずっと寝ていた。それで、イトになった。' },
  { en: 'The two of them went out together this evening. Sewed my buttons back on. Left one loose, in case.', ja: '夕方、二匹で出かけていった。上着のボタンを縫い直した。一つだけ、ゆるくしておいた。念のため。' },
  // ここから続編：イトの仕事
  { en: 'Thread has started walking the round with me. She inspects the locks. She cannot reach the locks.', ja: 'イトが見回りについてくるようになった。鍵を調べる係らしい。鍵には、届かない。' },
  { en: 'She stopped at the third shelf and would not move. The third shelf was loose. I tightened it.', ja: '三段目の棚の前で、動かなくなった。棚が、ゆるんでいた。締め直した。' },
  { en: 'She stopped at the window. The latch was off. I have worked here for months.', ja: '窓の前で止まった。掛け金が外れていた。私は、もう何か月もここにいるのだが。' },
  { en: 'Tonight she sat down in front of me. I checked myself all over. It was the loose button.', ja: '今夜は、私の前に座った。体じゅうを確かめた。ゆるくしておいた、あのボタンだった。' },
  { en: 'Sewed it on properly. She went to the next thing.', ja: 'きちんと縫いつけた。イトは、次の仕事に向かった。' },
  { en: 'She put out one paw at the back room and waited. It was dark in there. We went in together.', ja: '奥の部屋の前で、前足を一本出して待っていた。中は暗い。二人で入った。' },
  { en: 'No candle tonight. She did the whole round by herself. I followed, a little behind, in case.', ja: '今夜は、キャンドルなし。イトは一匹で最後まで回った。私は少し後ろを歩いた。念のため。' },
];
export const NIGHT_AWAY = 3600; // 秒
export const NIGHT_KITTEN = 14; // ここまで読むと、イトが通りを歩くようになる

// ---- 任せた店からの便り（任せてから LETTER_DAYS 日たつと1通ずつ届く） ----
export const LETTER_DAYS = [1, 4, 9, 16];
// 灯りをつけた町からの、建物のその後（任せた日か灯りをつけた日の、遅いほうから数える）
export const LIT_LETTER_DAYS = [2, 6];
export const LIT_LETTERS = {
  harbor: [
    { en: 'The keeper waves at every ship. One of them was a cloud. She stands by it.', ja: '見張りの人は、どの船にも手を振ります。一度は雲でした。本人は、船だったと言っています。' },
    { en: 'The gull sleeps on the railing now, facing the light. It has asked for nothing. I left a mug out.', ja: 'かもめが、灯台の手すりで眠るようになりました。灯りのほうを向いて。マグを一つ、置いておきました。' },
  ],
  maple: [
    { en: 'There is no talking in the reading room. The books are very funny. It is a hard rule.', ja: '読書室は、おしゃべり禁止です。本がおもしろいので、とても難しい決まりです。' },
    { en: 'The poet came in to read. Somebody was already in the window chair, with her notebook. She sat on the floor and said nothing.', ja: '詩人が読みに来ました。窓際の椅子では、誰かがあの手帳を読んでいました。詩人は何も言わずに、床に座りました。' },
  ],
  river: [
    { en: 'The roof leaks in one place. That is where the triangle stands. Honestly, it sounds better.', ja: '屋根は一か所だけ、雨がもります。そこがトライアングルの席です。正直、音は良くなりました。' },
    { en: 'A man proposed during the slow part. She said, “After this song.” We played it twice, to be safe.', ja: '静かな曲の途中で、結婚を申し込んだ人がいました。返事は「この曲のあとで」。念のため、二回演奏しました。' },
  ],
  snow: [
    { en: 'Someone has left us a cushion. Now there are exactly enough. We have all agreed not to mention it.', ja: '誰かが座布団を一枚、置いていきました。数が、ちょうどになりました。みんな、気づかないふりをしています。' },
    { en: 'The eleven of them bought a twelfth cup. It is for whoever is late.', ja: 'あの十一人が、カップを十二個そろえました。一つは、遅れて来る人のぶんだそうです。' },
  ],
  hill: [
    { en: 'The telescope moved by itself last night, very slowly. Someone had fallen asleep against it.', ja: 'ゆうべ、望遠鏡がひとりでに動きました。誰かが寄りかかって、眠っていました。' },
    { en: 'They have named the small new one. It is called Thursday.', ja: 'あの小さな新しい星に、名前がつきました。「木曜日」です。' },
  ],
  lantern: [
    { en: 'The lamplighter still comes at dusk. He strikes one match, looks up, and blows it out.', ja: '街灯の係の人は、今も夕方に来ます。マッチを一本すって、上を見て、吹き消します。' },
    { en: 'I fixed the stool. Everyone was very polite about it. I have unfixed it.', ja: '椅子を直しました。みんな、とても丁寧に褒めてくれました。元に戻しました。' },
  ],
};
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

// ---- 町の願い（話すのは、のちに弟子になる人）。steps は3段階：name は頼みごと、done は済んだときの一言 ----
export const WISHES = {
  harbor: { mark: { en: 'L', ja: '塔' }, name: { en: 'The lighthouse', ja: '灯台' },
    ask: { en: 'The lighthouse has been dark for eleven years. The ferry finds us by the smell of bread.', ja: '灯台は、十一年前から消えたままです。連絡船は、パンの匂いを頼りに着きます。' },
    steps: [
      { name: { en: 'Tea for the people fixing the stairs', ja: '階段を直す人たちのお茶' }, done: { en: '214 steps. They fixed 213. Somebody likes the creaky one.', ja: '全部で二百十四段。直したのは二百十三段。きしむ一段を、気に入った人がいます。' } },
      { name: { en: 'A room for the night watch', ja: '見張りの部屋の支度' }, done: { en: 'There is a keeper now. She has a blanket, a watch, and views about fog.', ja: '見張りの人が決まりました。ひざかけと時計を持っていて、霧にはうるさい人です。' } },
      { name: { en: 'Something bright enough', ja: '遠くまで届く灯り' }, done: { en: 'It is ready. Nobody wants to be the one to light it. They are all looking at you.', ja: '支度ができました。誰が灯すかで、みんな譲り合っています。全員、あなたを見ています。' } },
    ],
    lit: { en: 'The ferry blew its horn twice. Odd says that is ferry for “there you are”.', ja: '連絡船が、汽笛を二回鳴らしました。オッドによると「そこにいたのか」だそうです。' } },
  maple: { mark: { en: 'R', ja: '読' }, name: { en: 'The reading room', ja: '読書室' },
    ask: { en: 'People here write all day. There is nowhere to sit and read any of it.', ja: 'この町の人は、一日中書いています。座って読む場所は、どこにもありません。' },
    steps: [
      { name: { en: 'A catalogue, by hand', ja: '手書きの目録' }, done: { en: 'The catalogue is finished. It is the longest thing anyone here has written. It rhymes in places.', ja: '目録ができました。この町でいちばん長い作品です。ところどころ、韻を踏んでいます。' } },
      { name: { en: 'Chairs worth staying in', ja: '長居のできる椅子' }, done: { en: 'Forty chairs. Everyone wanted the one by the window, so we added windows.', ja: '椅子は四十脚。みんな窓際に座りたがるので、窓のほうを増やしました。' } },
      { name: { en: 'Light to read by', ja: '読むための灯り' }, done: { en: 'The first reader is outside. She has been outside since Tuesday.', ja: '一人目の読者が、外で待っています。火曜日から待っています。' } },
    ],
    lit: { en: 'It is very quiet in there. Now and then somebody laughs at page nine.', ja: '中は、とても静かです。ときどき誰かが、九ページ目で笑います。' } },
  river: { mark: { en: 'B', ja: '奏' }, name: { en: 'The bandstand', ja: '野外ステージ' },
    ask: { en: 'A storm took the bandstand’s roof. The band plays on. The tuba fills with rain.', ja: '嵐で、ステージの屋根が飛びました。楽団は続けています。チューバに、雨がたまります。' },
    steps: [
      { name: { en: 'Candles along the water', ja: '川沿いのろうそく' }, done: { en: 'One evening of candlelight paid for a roof. Most of a roof.', ja: 'ろうそくの夜市で、屋根が買えました。だいたい、屋根です。' } },
      { name: { en: 'Programs, and a note to tune to', ja: '曲目の紙と、音合わせ' }, done: { en: 'They tuned to one of your tune boxes. It turns out they had been flat since spring.', ja: 'オルゴールに音を合わせました。春からずっと、低かったようです。' } },
      { name: { en: 'Ready for the first night', ja: '最初の夜の支度' }, done: { en: 'The chairs are full. So is the bridge. The conductor is looking for the switch.', ja: '椅子は満席、橋の上も満席です。指揮者が、灯りのつけ方を探しています。' } },
    ],
    lit: { en: 'They played one song four times. Nobody wanted to choose the second.', ja: '一曲を、四回演奏しました。二曲目を、誰も決めたがらなかったので。' } },
  snow: { mark: { en: 'W', ja: '待' }, name: { en: 'The waiting room', ja: '待合室' },
    ask: { en: 'The last train is three hours late. Eleven people on the platform, and no stove.', ja: '終電は三時間の遅れ。ホームに十一人。ストーブは、ありません。' },
    steps: [
      { name: { en: 'Something hot to hold', ja: '手を温めるもの' }, done: { en: 'Nobody drinks the tea. They just hold it. We are calling that a success.', ja: 'お茶は、誰も飲みません。持っているだけです。それで良いことにしました。' } },
      { name: { en: 'A clock that is right', ja: '合っている時計' }, done: { en: 'The clock is right. The train is not. Now we know by how much.', ja: '時計は合っています。電車は合っていません。どれだけ遅いかは、わかるようになりました。' } },
      { name: { en: 'A stove and a window', ja: 'ストーブと、大きな窓' }, done: { en: 'There is a stove, a window, and one cushion too few. Somebody has to go in first.', ja: 'ストーブと窓がつきました。座布団は一枚足りません。誰かが、先に入らないと。' } },
    ],
    lit: { en: 'The driver can see the window from the tunnel. He slows down to look.', ja: '運転士は、トンネルを出ると窓が見えるそうです。見たいので、少しゆっくり走ります。' } },
  hill: { mark: { en: 'T', ja: '望' }, name: { en: 'The great telescope', ja: '大望遠鏡' },
    ask: { en: 'The gears froze years ago. The telescope looks at one spot. We know that spot very well.', ja: '歯車が固まって、大望遠鏡は同じ所だけを見ています。そこには、とても詳しくなりました。' },
    steps: [
      { name: { en: 'Forty years of notes', ja: '四十年ぶんの記録の清書' }, done: { en: 'All forty years, copied out. One page was a drawing of a cat.', ja: '四十年ぶん、清書しました。一ページだけ、猫の絵でした。' } },
      { name: { en: 'The long night shift', ja: '長い夜勤の支度' }, done: { en: 'Twelve people pushed. It moved a thumb’s width. We had tea, and pushed again.', ja: '十二人で押して、親指一本ぶん動きました。お茶を飲んで、また押しました。' } },
      { name: { en: 'The time, and a map', ja: '正しい時刻と、星の地図' }, done: { en: 'It turns. We agreed the first look is yours. Please hurry. We are not good at this.', ja: '回るようになりました。最初にのぞくのは、あなたです。急いでください。みんな、我慢が苦手です。' } },
    ],
    lit: { en: 'They put out every lamp in town. Only the dome was glowing. It was enough to find the door.', ja: '町じゅうの灯りを消しました。光っているのはドームだけ。戸口を見つけるには、十分でした。' } },
  lantern: { mark: { en: 'L', ja: '灯' }, name: { en: 'The lanterns', ja: '通りのランタン' },
    later0: { en: 'From upstairs you can see the other towns. All dark, so far.', ja: '二階の窓から、よその町が見えます。灯りは、まだ一つもありません。' },
    later: { en: 'From upstairs you can count the lights in the other towns. {n} of 5 so far.', ja: '二階の窓から、よその町の灯りが数えられます。五つのうち、いまは{n}つ。' },
    ask: { en: 'Welcome back. The stool still wobbles. From upstairs I can see five lights. Only our street is still dark.', ja: 'おかえりなさい。椅子は、まだがたつきます。二階から、灯りが五つ見えます。暗いのは、この通りだけです。' },
    steps: [
      { name: { en: 'One for every windowsill', ja: '窓辺に一つずつ' }, done: { en: 'Every windowsill has one. The lamplighter has asked for a map.', ja: '窓辺に一つずつ配りました。街灯の係の人が、地図をほしがっています。' } },
      { name: { en: 'Letters to five towns', ja: '五つの町への手紙' }, done: { en: 'We invited all five towns. Olga is adding a carriage. Only the one, she says.', ja: '五つの町に手紙を出しました。オルガさんが、車両を増やすそうです。一両だけ、だそうです。' } },
      { name: { en: 'Everything on the shelf', ja: '棚にあるもの、全部' }, done: { en: 'They are all here. Captain Abel came yesterday, to be safe. Here is the match.', ja: 'みんな着きました。アベル船長は、念のため昨日から来ています。マッチを、どうぞ。' } },
    ],
    lit: { en: 'We will open tomorrow at the usual time.', ja: '明日も、いつもの時間に開けます。' } },
};

// ---- 灯りの夜（結末） ----
export const FINALE = {
  towns: {
    harbor: { en: 'The keeper turns the lamp toward the railway.', ja: '見張りの人が、灯りを線路のほうへ向けた。' },
    maple: { en: 'Someone has left page nine open on the sill.', ja: '窓辺に、九ページ目が開いてある。' },
    river: { en: 'The second song, at last.', ja: 'ようやく、二曲目。' },
    snow: { en: 'The train leaves on time. Everyone is suspicious.', ja: '電車は時間どおりに出た。みんな、疑っている。' },
    hill: { en: 'The great telescope is pointing down. At us.', ja: '大望遠鏡が、下を向いている。こちらを。' },
    lantern: { en: 'Your match.', ja: 'あなたのマッチで。' },
  },
  regulars: {
    hazel: { en: 'I brought the candle. It has always wanted to meet the others.', ja: 'うちのキャンドルを連れてきました。前から、ほかの灯りに会いたがっていたので。' },
    theo: { en: 'I am halfway through a second book. I forgot my bookmark. I know a place.', ja: '二冊目の途中です。しおりを忘れました。良い店を知っています。' },
    bruno: { en: 'Closed the bakery for this. Brought the dough.', ja: '店は閉めてきた。生地は連れてきた。' },
    ines: { en: 'Number 9 came with me. She is telling everyone to mind the step.', ja: '九番地の人も来ました。みんなに「段差、気をつけて」と言っています。' },
    wren: { en: 'This is my brother. This is Tom.', ja: '弟です。トムです。' },
    olga: { en: 'One extra carriage, I said. It was four.', ja: '増やすのは一両だけと言った。四両になった。' },
    pip: { en: 'My brother wound the box by himself. Even the hard part at the end.', ja: 'おとうとが、ひとりで まきました。さいごの かたいところも。' },
    abel: { en: 'I came yesterday. That was a good evening too.', ja: '私は昨日から来ている。昨日も、良い晩だった。' },
    juno: { en: 'I have painted this street twelve times from memory. I always made the windows too small.', ja: 'この通りを、思い出しながら十二回描きました。窓を、いつも小さく描きすぎていました。' },
    nobu: { en: 'You can see this street from the hill. It is very faint. But there it is.', ja: '丘の上から、この通りが見えます。とても小さな灯りです。けれど、あります。' },
  },
  cat: { en: '(One paw print, on the matchbox.)', ja: '（マッチ箱に、足あとが一つ。）' },
};
