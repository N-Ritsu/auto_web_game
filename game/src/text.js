// 画面に出る文章のすべて。日本語と英語
export const TEXT = {
  ja: {
    title: '冬の輪', aim: (n, all) => `${n} / ${all}　旅人を家まで送ろう`, clear: '家に着いた', drop: '流されて、雪の花を落とした。花は元の場所にある', snowGot: '雪の花を摘んだ', snowMiss: '雪の花は、まだ摘んでいない。つぼみは冬にだけ咲き、旅人が通ると摘める', again: 'もう一度', next: '次の庭へ', shelf: '庭を選ぶ', close: '閉じる', hint: 'ヒントを見る', all: 'すべての庭で、旅人を家に送った',
    tips: [
      [['start', '輪を動かして、川に重ねてみよう。輪の中だけ冬になる'], ['bud', '青いつぼみは、冬にだけ咲く。旅人が通ると摘める']],
      [['start', '旅人は2人いる'], ['bridge', '花の橋は、冬になると枯れる。春に戻れば、また咲く']],
      [['fast', '白く泡立つ急流は、冬でも凍らない'], ['dry', '上流の川が凍ると、下流の水がなくなる']],
      [['bush', '茂みは、冬になると枯れる']],
      [['ride', 'いかだは、川が流れている間だけ進む'], ['stuck', '川にかぶさる茂みも、冬になると枯れる'], ['passed', '点線の中でいかだが止まると、旅人は岸に降りる']],
      [['over', '右の川が止まると、枯れた川に水が流れ込む'], ['gate', '門は、水車が回っている間だけ開く']],
      [['gate', '水車は、川の水が全部流れてくると回る']],
      [['shut', '下流の水がなくなると、水車も止まる']],
      [['shut', '水は、上流から順に戻ってくる']],
    ],
  },
  en: {
    title: 'Pocket Winter', aim: (n, all) => `${n} / ${all}  Guide the traveler home`, clear: 'Home safe', drop: 'The snow flower washed away. It is back where it grew', snowGot: 'You picked the snow flower', snowMiss: 'You missed the snow flower. Its bud opens only in winter, and the traveler picks it when passing by', again: 'Play again', next: 'Next garden', shelf: 'Choose a garden', close: 'Close', hint: 'Show a hint', all: 'Every traveler is home',
    tips: [
      [['start', 'Move the ring over the river. Inside the ring, it is winter'], ['bud', 'Blue buds open only in winter. The traveler picks them when passing by']],
      [['start', 'There are two travelers'], ['bridge', 'Winter withers the flower bridge. Spring brings it back']],
      [['fast', 'White rapids never freeze, not even in winter'], ['dry', 'When the river freezes upstream, the water downstream runs out']],
      [['bush', 'Bushes wither in winter']],
      [['ride', 'The raft moves only while the river flows'], ['stuck', 'Bushes over the river wither in winter too'], ['passed', 'When the raft stops inside the dotted circle, the traveler steps ashore']],
      [['over', 'When the right river stops, its water spills into the dry bed'], ['gate', 'The gate stays open only while the wheel turns']],
      [['gate', 'The wheel turns when all of the water comes its way']],
      [['shut', 'When the water downstream runs out, the wheel stops too']],
      [['shut', 'Water returns from upstream first']],
    ],
  },
};
