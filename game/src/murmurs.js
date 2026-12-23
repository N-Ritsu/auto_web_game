// 通りの人の一言。押すと立ち止まって話す（scene.js）。調子は DESIGN.md の4。短く、吹き出し1つに収まる長さで
import { phaseAt, dayKind, isLit } from './state.js';

export const MURMURS = {
  any: [
    { en: 'Just looking.', ja: '見ているだけです。' },
    { en: 'I made a list. It is at home.', ja: '買う物を書いてきました。家にあります。' },
    { en: 'My feet brought me.', ja: '足が、勝手に。' },
    { en: 'Do you sell only the lids? No? All right.', ja: 'ふただけ、売っていますか。いえ、いいんです。' },
    { en: 'I walked here slowly. It is better slowly.', ja: 'ゆっくり来ました。そのほうがいいので。' },
    { en: 'It is a present. For me.', ja: '贈り物です。自分への。' },
    { en: 'Somebody is humming. Is it you?', ja: '誰か、口ずさんでいます。あなたですか。' },
    { en: 'I told them: only one thing.', ja: '一つだけ、と言って家を出ました。' },
    { en: 'The cat looked at me. I think it went well.', ja: '猫と目が合いました。たぶん、うまくいきました。' },
    { en: 'Left, then left, then ask someone.', ja: '左、左、あとは人に聞く。' },
    { en: 'I have exactly the right coins.', ja: '小銭が、ちょうどあります。' },
    { en: 'Is it always this nice here? Do not answer.', ja: 'いつもこんな感じですか。いえ、答えなくていいです。' },
  ],
  phase: {
    morning: [
      { en: 'Good morning. Is it?', ja: 'おはようございます。もう、朝ですか。' },
      { en: 'The bread is still warm.', ja: 'パンが、まだ温かい。' },
      { en: 'I am early. I do not know for what.', ja: '早く着きました。何にかは、わかりません。' },
    ],
    day: [
      { en: 'Lunch was soup.', ja: '昼は、スープでした。' },
      { en: 'The shade is on the other side.', ja: '日陰は、あちら側です。' },
      { en: 'Twenty minutes left of my break.', ja: '休み時間が、あと二十分。' },
    ],
    evening: [
      { en: 'Everyone is here already.', ja: 'もう、みんな来ている。' },
      { en: 'I came for the light, mostly.', ja: '半分は、灯りを見に来ました。' },
      { en: 'Supper can wait.', ja: '夕食は、あとでいいです。' },
    ],
    night: [
      { en: 'Quietly. The street is asleep.', ja: 'お静かに。通りが寝ています。' },
      { en: 'I followed the light.', ja: '灯りのほうへ来ただけです。' },
      { en: 'Still open? Good.', ja: 'まだ開いている。よかった。' },
    ],
  },
  day: {
    rain: [
      { en: 'This umbrella only wants to go left.', ja: 'この傘は、左へ行きたがります。' },
      { en: 'My shoes are full.', ja: '靴の中まで、雨です。' },
      { en: 'A day for something warm.', ja: '温かいものが欲しくなる日です。' },
    ],
    letters: [
      { en: 'Three pages. He will say it is short.', ja: '三枚書きました。短いと言われます。' },
      { en: 'You would not have a stamp?', ja: '切手、お持ちではないですか。' },
      { en: 'I wrote my own address. Twice.', ja: '自分の住所を書いてしまいました。二回。' },
    ],
    fair: [
      { en: 'I won a fish. What happens now?', ja: '魚が当たりました。このあと、どうすれば。' },
      { en: 'The flags were my idea.', ja: '旗は、私の案です。' },
      { en: 'I have eaten four things on sticks.', ja: '串のものを、四本食べました。' },
    ],
    comet: [
      { en: 'Where do I look? Up. I see.', ja: 'どこを見れば。上。なるほど。' },
      { en: 'I brought a chair.', ja: '椅子を持ってきました。' },
      { en: 'My neck hurts. No regrets.', ja: '首が痛い。後悔はしていません。' },
    ],
  },
  town: {
    lantern: [
      { en: 'My grandmother shopped on this lane.', ja: '祖母も、この通りで買い物をしていました。' },
      { en: 'I live above the tailor.', ja: '仕立屋の上に住んでいます。' },
      { en: 'What are those hooks for?', ja: 'あの金具は、何のためにあるんですか。', dark: true },
      { en: 'I leave my curtains open now.', ja: '近ごろは、カーテンを閉めずに寝ています。', lit: true },
    ],
    harbor: [
      { en: 'The gull is with me.', ja: 'このかもめは、連れです。' },
      { en: 'I am not lost. I am on shore leave.', ja: '迷ってはいません。上陸中です。' },
      { en: 'You can hear the fog, if you listen.', ja: '霧にも、音があります。' },
      { en: 'I can see my own front door from the boat.', ja: '船から、自分の家の戸口が見えました。', lit: true },
    ],
    maple: [
      { en: 'We give the leaves titles here.', ja: 'この町では、落ち葉にも題名があります。' },
      { en: 'Uphill again. Every time.', ja: 'また上り坂。毎回です。' },
      { en: 'May I write that down?', ja: 'いまの、書き留めてもいいですか。' },
      { en: 'Shh. Page nine.', ja: 'お静かに。九ページ目です。', lit: true },
    ],
    river: [
      { en: 'Can you hear the tuba?', ja: 'チューバ、聞こえますか。' },
      { en: 'I bought an old book. It used to be mine.', ja: '古本を買ったら、昔の自分の本でした。' },
      { en: 'One, two, three. One, two, three.', ja: 'いち、に、さん。いち、に、さん。' },
      { en: 'I have a seat for tonight. On the bridge.', ja: '今夜の席が取れました。橋の上です。', lit: true },
    ],
    snow: [
      { en: 'The train? Ah. The train.', ja: '電車ですか。ああ、電車ですね。' },
      { en: 'I can still feel one of my ears.', ja: '片方の耳は、まだ感覚があります。' },
      { en: 'We are eleven again tonight.', ja: '今夜も、十一人そろいました。' },
      { en: 'I missed my train. Do not congratulate me.', ja: '乗り遅れました。お祝いは、けっこうです。', lit: true },
    ],
    hill: [
      { en: 'Good morning. Midnight? Good morning.', ja: 'おはようございます。夜中ですか。おはようございます。' },
      { en: 'Saturn is well, thank you.', ja: '土星は、元気でした。' },
      { en: 'Please do not wave that lamp.', ja: 'その灯りを、振らないでください。' },
      { en: 'I had a turn. I said “oh”.', ja: '順番が来ました。「おお」と言いました。', lit: true },
    ],
  },
  wait: [
    { en: 'I can wait. I brought a thought.', ja: '待てます。考えごとを持ってきました。' },
    { en: 'No hurry. Well. A little.', ja: '急ぎません。いえ、少しだけ。' },
    { en: 'Is this the queue? Am I the queue?', ja: 'ここが列ですか。私が、列ですか。' },
  ],
  got: [
    { en: 'This goes on the shelf by the door.', ja: '戸口の棚に置きます。' },
    { en: 'I will open it at home. Or now.', ja: '家で開けます。いえ、いま開けます。' },
    { en: 'You never saw me buy two.', ja: '二つ買ったことは、内緒で。' },
  ],
  regular: {
    hazel: [{ en: 'Do not tell me the ending.', ja: '結末は、言わないでくださいね。' }, { en: 'Chapter nine tonight. I bought extra.', ja: '今夜は九章です。多めに買いました。' }],
    theo: [{ en: 'I am reading as I walk. So far, one sign.', ja: '歩きながら読んでいます。いまのところ、看板を一枚。' }, { en: 'Where was I?', ja: 'どこまで来たんでしたっけ。' }],
    bruno: [{ en: 'Late, for a baker.', ja: 'パン屋には、遅い時間だ。' }, { en: 'You should eat something.', ja: '何か食べろ。' }],
    ines: [{ en: 'Nothing for you today. I looked twice.', ja: '今日は、お手紙なしです。二回見ました。' }, { en: 'The goat says hello.', ja: 'やぎが、よろしくと。' }],
    wren: [{ en: 'I am composing. Do carry on.', ja: '文面を考えているところです。お構いなく。' }, { en: '“Yours” is too much. “Regards” is too little.', ja: '「敬具」では固い。「またね」では軽い。' }],
    olga: [{ en: 'Mind the step. Habit.', ja: '足元に注意。癖だ。' }, { en: 'I have four minutes.', ja: 'あと四分ある。' }],
    pip: [{ en: 'im not running. this is walking', ja: 'はしってない。これは あるいてる' }, { en: 'i know a song. its long', ja: 'うたを しってる。ながいよ' }],
    abel: [{ en: 'Was it today?', ja: '今日だったか。' }, { en: 'I said noon. I did not say which.', ja: '正午とは言った。いつの正午とは、言っていない。' }],
    juno: [{ en: 'Hold still. Not you. The light.', ja: '動かないで。いえ、光に言いました。' }, { en: 'That shadow is purple. Nobody believes me.', ja: 'あの影、紫です。誰も信じてくれません。' }],
    nobu: [{ en: 'It is up there now. You just cannot see it.', ja: 'いまも、上にあります。見えないだけで。' }, { en: 'I walk by day as well. For contrast.', ja: '昼も歩きます。比べるために。' }],
  },
};

const recent = []; // 近ごろ聞いた言葉は、しばらく出さない
/** who: 常連さんの id（いなければ null） / mode: 'wait'（並んでいる）| 'got'（受け取った帰り）| それ以外 */
export function murmur(state, who, mode, rand = Math.random) {
  const M = MURMURS; const lit = isLit(state, state.town);
  // 常連さんは、自分の言葉だけ（話し方が人ごとに違うため）
  const lists = who ? [M.regular[who]] : [M[mode], M.phase[phaseAt(state.clock).id], M.day[dayKind(state).id], M.town[state.town].filter((x) => (!x.lit || lit) && (!x.dark || !lit)), M.any].filter(Boolean);
  const fresh = lists.map((list) => list.filter((x) => !recent.includes(x))).filter((list) => list.length);
  const from = fresh.length ? fresh : lists;
  const list = from[Math.floor(rand() * from.length) % from.length];
  const x = list[Math.floor(rand() * list.length) % list.length];
  recent.push(x); if (recent.length > 20) recent.shift();
  return x;
}
