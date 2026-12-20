// ---------- static game data ----------
const ESS = {
  fire:  { name: '炎', full: 'エンバー', color: '#ff6a3d', desc: 'ダメージ+8%。命中で燃焼。Lv3から燃えた敵が爆発する。' },
  ice:   { name: '氷', full: 'フロスト', color: '#6fd8ff', desc: '命中で減速。Lv3から確率で凍結し、凍った敵は+50%被ダメ、倒すと砕ける。' },
  volt:  { name: '雷', full: 'ボルト',   color: '#ffe14a', desc: '連射+8%。確率で近くの敵へ連鎖する稲妻。' },
  venom: { name: '毒', full: 'ヴェノム', color: '#7dff6a', desc: '命中ごとに毒が重なる。Lv3から倒した敵が毒霧をまき散らす。' },
  void:  { name: '虚', full: 'ヴォイド', color: '#c070ff', desc: '弾が追尾する。Lv2ごとに弾+1。Lv3から確率で小さなブラックホール。' },
};
const ESS_IDS = Object.keys(ESS);

// Named recipes: 3 essences (order-free). Effects are read by the game via player.rec[id].
const RECIPES = [
  { id: 'hellfire', ing: ['fire', 'fire', 'fire'], name: 'ヘルファイア・ショット', desc: '6発ごとに巨大な火球を撃つ。着弾で大爆発。', hint: '炎だけを三度。熱いのが好きな客の定番さ。' },
  { id: 'diamond',  ing: ['ice', 'ice', 'ice'], name: 'ダイヤモンド・ダスト', desc: '3.5秒ごとに周囲へ凍てつく衝撃波を放つ。', hint: '氷を三つ…なんて頼む客は、たいてい星屑が好きなんだ。' },
  { id: 'storm',    ing: ['volt', 'volt', 'volt'], name: 'サンダー・ストーム', desc: '0.7秒ごとにランダムな敵へ落雷。', hint: '雷を三つ混ぜると、空が黙っていない。' },
  { id: 'plague',   ing: ['venom', 'venom', 'venom'], name: 'グリーン・ペスト', desc: '動くと足跡に毒沼が広がる。', hint: '毒を三杯。歩いた跡が全部あぶない。' },
  { id: 'horizon',  ing: ['void', 'void', 'void'], name: 'イベント・ホライズン', desc: '射程の尽きた弾がブラックホールに変わる。', hint: '虚を三つ。底なしのグラスになるよ。' },
  { id: 'prism',    ing: ['fire', 'ice', 'volt'], name: 'プリズム・スリング', desc: '会心率+15%。会心が虹色の爆発を起こす。', hint: '赤・青・黄。三原色のカクテルは光るんだ。' },
  { id: 'lotus',    ing: ['fire', 'venom', 'void'], name: 'ブラック・ロータス', desc: '倒した敵から追尾する魂火が3つ飛ぶ。', hint: '炎と毒と虚。黒い蓮の花が咲く。' },
  { id: 'moon',     ing: ['ice', 'ice', 'void'], name: 'ミラー・ムーン', desc: '氷の月が2つ周囲を回り、触れた敵を切り裂く。', hint: '氷二つに虚を一滴。夜空に月が増える。' },
  { id: 'plasma',   ing: ['fire', 'volt', 'volt'], name: 'プラズマ・ハイボール', desc: '弾が+2体貫通し、弾速+30%。', hint: '雷二つに炎ひとつ。シュワっと突き抜ける。' },
  { id: 'mint',     ing: ['ice', 'venom', 'venom'], name: 'フローズン・ミント', desc: 'ダッシュの終わりに12方向の弾をばらまく。', hint: '毒二つに氷。すっとする一杯さ。走ると弾ける。' },
  { id: 'warp',     ing: ['volt', 'void', 'void'], name: 'ワープ・トニック', desc: 'ダッシュの再使用-50%。ダッシュで通り抜けた敵に雷撃。', hint: '虚二つに雷。速すぎて残像が殴る。' },
  { id: 'dragon',   ing: ['fire', 'fire', 'venom'], name: 'ドラゴン・ブレス', desc: '被弾すると周囲を焼き尽くす大爆発。さらに1回だけ致命傷を耐える。', hint: '炎二つに毒。竜は痛みで目を覚ます。' },
  { id: 'aurora',   ing: ['ice', 'volt', 'venom'], name: 'オーロラ・フィズ', desc: '連鎖した稲妻が敵を凍らせ、毒を2重に重ねる。', hint: '氷・雷・毒。北の空みたいに揺れるよ。' },
  { id: 'nightshade', ing: ['venom', 'venom', 'void'], name: 'ナイトシェード', desc: '毒の重なる上限が2倍。毒を受けた敵への全ダメージ+20%。', hint: '毒二つに虚。夜にだけ咲く花の名前さ。' },
  { id: 'spark',    ing: ['ice', 'volt', 'volt'], name: 'ネオン・スパーク', desc: '稲妻の連鎖数+2、連鎖ダメージ+50%。', hint: '雷二つに氷。看板のネオンみたいに弾ける。' },
  { id: 'nova',     ing: ['fire', 'ice', 'void'], name: 'スーパーノヴァ', desc: '7秒ごとに自分を中心に大爆発。', hint: '炎と氷を虚で包む。星が最後に光るときの味。' },
  { id: 'eclipse',  ing: ['fire', 'void', 'void'], name: 'エクリプス', desc: '弾が大きくなり、ダメージ+35%。', hint: '虚二つに炎。太陽を飲みこむ夜の味。' },
  { id: 'sunrise',  ing: ['fire', 'fire', 'ice'], name: 'サンライズ', desc: '部屋に入ってから4秒間、ダメージ+70%。', hint: '炎二つに氷をひとかけ。夜明けの一杯は最初が肝心。' },
  { id: 'glacier',  ing: ['ice', 'ice', 'volt'], name: 'グレイシャー', desc: '凍った敵を倒すと必殺技ゲージ+2、コイン+1。凍結時間+50%。', hint: '氷二つに雷。氷河を割る音がする。' },
  { id: 'thunder',  ing: ['venom', 'volt', 'volt'], name: 'サンダーヘッド', desc: '毒を受けた敵が倒れると、近くの敵3体へ稲妻が走る。', hint: '雷二つに毒。嵐の前の、ねっとりした空気。' },
  { id: 'abyss',    ing: ['venom', 'void', 'void'], name: 'アビス', desc: 'ブラックホールが長く残り、消えた跡に毒沼を残す。', hint: '虚二つに毒。底の見えない深い一杯。' },
  { id: 'mirage',   ing: ['fire', 'volt', 'void'], name: 'ミラージュ', desc: 'ダッシュすると、その場に幻影が残って2.5秒間撃ち続ける。', hint: '炎・雷・虚を一つずつ。揺らめく影が、もう一人のきみ。' },
  { id: 'blaze',    ing: ['fire', 'fire', 'volt'], name: 'ブレイズ・ラッシュ', desc: '連射+25%。', hint: '炎二つに雷。指先まで熱くなる、せっかちな客の一杯。' },
  { id: 'cosmic',   ing: ['ice', 'volt', 'void'], name: 'コズミック・トニック', desc: '弾が1発増え、すべての弾が少し追尾する。', hint: '氷・雷・虚。星の並びみたいに弾が散らばる。' },
  { id: 'hazard',   ing: ['fire', 'venom', 'volt'], name: 'ハザード・パンチ', desc: '当たった弾の12%が、その場で小さな爆発を起こす。', hint: '炎・毒・雷。混ぜるな危険、と書いてあるやつさ。' },
  { id: 'snow',     ing: ['ice', 'ice', 'venom'], name: 'スノー・ホワイト', desc: '被弾後の無敵時間+50%。20%の確率で被弾を防ぐ。', hint: '氷二つに毒をひとしずく。白雪姫は、毒があっても目を覚ます。' },
];
const recipeKey = arr => arr.slice().sort().join('+');
const RECIPE_BY_KEY = Object.fromEntries(RECIPES.map(r => [recipeKey(r.ing), r]));

const RARITY = {
  common:    { name: 'コモン', color: '#d9d4ea', w: 60 },
  rare:      { name: 'レア', color: '#4fb6ff', w: 28 },
  epic:      { name: 'エピック', color: '#c46bff', w: 10 },
  legendary: { name: 'レジェンド', color: '#ffae2b', w: 3 },
};

// Relics. apply(p) mutates player stats.
const RELICS = [
  { id: 'lime', r: 'common', ic: '◐', name: 'ライムの皮', desc: 'ダメージ+3', apply: p => p.s.dmg += 3 },
  { id: 'soda', r: 'common', ic: '∴', name: '炭酸の泡', desc: '連射速度+15%', apply: p => p.s.rateMul *= 1.15 },
  { id: 'straw', r: 'common', ic: '│', name: '長いストロー', desc: '射程+40%、弾速+10%', apply: p => { p.s.range *= 1.4; p.s.shotSpeed *= 1.1; } },
  { id: 'coaster', r: 'common', ic: '◎', name: 'ゴムのコースター', desc: '弾が壁で1回跳ねる', apply: p => p.s.bounce += 1 },
  { id: 'sneaker', r: 'common', ic: '»', name: '店のスニーカー', desc: '移動速度+12%', apply: p => p.s.speed *= 1.12 },
  { id: 'glass', r: 'common', ic: '♡', name: '予備のグラス', desc: '最大ハート+1、ハート1回復', apply: p => { p.s.maxHp += 1; p.hp += 1; } },
  { id: 'salt', r: 'common', ic: '✧', name: '塩の縁取り', desc: '会心率+7%', apply: p => p.s.crit += 0.07 },
  { id: 'ice', r: 'common', ic: '❖', name: '袋入りの氷', desc: 'ランダムなエッセンスを3つ得る', apply: p => { for (let i = 0; i < 3; i++) p.ess[pick(ESS_IDS)]++; } },
  { id: 'magnet', r: 'common', ic: 'U', name: '磁石のマドラー', desc: '拾える範囲が大きくなる、コイン+1枚ずつ', apply: p => { p.s.magnet += 80; p.s.coinBonus += 1; } },

  { id: 'twin', r: 'rare', ic: 'Ⅱ', name: 'ツインストロー', desc: '弾+1', apply: p => p.s.count += 1 },
  { id: 'pick', r: 'rare', ic: '↣', name: '貫通アイスピック', desc: '弾が+2体貫通', apply: p => p.s.pierce += 2 },
  { id: 'cherry', r: 'rare', ic: '♁', name: '追尾チェリー', desc: '弾がゆるく追尾する', apply: p => p.s.homing += 2.2 },
  { id: 'jug', r: 'rare', ic: '◉', name: 'でかいジョッキ', desc: '弾サイズ+60%、ダメージ+35%、連射-10%', apply: p => { p.s.size *= 1.6; p.s.dmgMul *= 1.35; p.s.rateMul *= 0.9; } },
  { id: 'tomato', r: 'rare', ic: '♥', name: '吸血トマト', desc: '20体倒すごとにハート1回復', apply: p => p.s.lifeKills = p.s.lifeKills ? Math.max(8, p.s.lifeKills - 6) : 20 },
  { id: 'olive', r: 'rare', ic: '●', name: 'クリティカル・オリーブ', desc: '会心ダメージ+100%、会心率+5%', apply: p => { p.s.critMul += 1; p.s.crit += 0.05; } },
  { id: 'lemon', r: 'rare', ic: '✶', name: '分裂レモン', desc: '弾が敵に当たると3つの小弾に分かれる', apply: p => p.s.split += 1 },
  { id: 'mirror', r: 'rare', ic: '⇄', name: '後ろ向きの鏡', desc: '後ろにも弾を撃つ', apply: p => p.s.backShot += 1 },
  { id: 'muddler', r: 'rare', ic: '⟋', name: 'ガラスのマドラー', desc: 'ダッシュの再使用-35%、無敵時間が延びる', apply: p => { p.s.dashCd *= 0.65; p.s.dashInv += 0.12; } },
  { id: 'goldc', r: 'rare', ic: '¤', name: '金のコースター', desc: 'コインの出現量2倍。持っているコイン10枚ごとにダメージ+1%', apply: p => { p.s.coinMul *= 2; p.s.greed = 1; } },
  { id: 'bitters', r: 'rare', ic: '✚', name: 'アンゴスチュラ・ビターズ', desc: '属性の効果+25%（燃焼・毒・稲妻・凍結）', apply: p => p.s.elemPow *= 1.25 },

  { id: 'triple', r: 'epic', ic: 'Ⅲ', name: 'トリプル・ショットグラス', desc: '弾+2、ダメージ-15%', apply: p => { p.s.count += 2; p.s.dmgMul *= 0.85; } },
  { id: 'cannon', r: 'epic', ic: '⊗', name: 'ガラスの大砲', desc: 'ダメージ×1.9、最大ハート-2（最低1）', apply: p => { p.s.dmgMul *= 1.9; p.s.maxHp = Math.max(1, p.s.maxHp - 2); p.hp = Math.min(p.hp, p.s.maxHp); } },
  { id: 'cork', r: 'epic', ic: '✺', name: '爆発するコルク', desc: '弾が着弾時に爆発する', apply: p => p.s.explode += 1 },
  { id: 'orbit', r: 'epic', ic: '❂', name: '周回するオリーブ', desc: 'オリーブ3つが周囲を回って敵を削る', apply: p => p.s.orbitals += 3 },
  { id: 'berg', r: 'epic', ic: '▲', name: 'ロックの氷山', desc: '全属性のレベル+1', apply: p => ESS_IDS.forEach(k => p.el[k]++) },
  { id: 'gatling', r: 'epic', ic: '≋', name: 'ガトリング・シェイカー', desc: '連射×1.7、弾が少しブレる', apply: p => { p.s.rateMul *= 1.7; p.s.inacc += 0.12; } },
  { id: 'ghostice', r: 'epic', ic: '◇', name: '幽霊のアイスキューブ', desc: '被弾した直後の無敵時間が2倍、被弾時に周囲の敵弾を消す', apply: p => { p.s.invMul *= 2; p.s.clearOnHit = 1; } },

  { id: 'tube', r: 'rare', ic: '≡', name: '試験管', desc: '化学反応のダメージ+50%', apply: p => p.s.reactMul *= 1.5 },
  { id: 'syrup', r: 'rare', ic: '≈', name: '虹色のシロップ', desc: '命中時、50%でランダムな属性（Lv1相当）を追加で付ける。1色ビルドでも反応が起きる', apply: p => p.s.syrup += 1 },
  { id: 'glove', r: 'epic', ic: 'Ψ', name: '錬金術師の手袋', desc: '同じ敵に化学反応が起きる間隔が半分になる', apply: p => p.s.reactCd *= 0.5 },

  { id: 'belt', r: 'rare', ic: '⌁', name: 'シェイカーのベルト', desc: '必殺技のゲージがたまりやすい（必要数-30%）', apply: p => { p.s.skMul *= 0.7; } },
  { id: 'encore', r: 'epic', ic: '♫', name: 'アンコールの拍手', desc: '必殺技を使うと、ゲージが40%残る', apply: p => { p.s.skKeep = Math.min(0.8, p.s.skKeep + 0.4); } },
  { id: 'tipstar', r: 'common', ic: '✧', name: 'スターの投げ銭', desc: '必殺技を使うたびにコイン+6、ハートが減っていれば1回復', apply: p => { p.s.skTip += 1; } },
  { id: 'umbrella', r: 'common', ic: '☂', name: 'カクテルの傘', desc: '被弾したとき、25%で無効にする', apply: p => p.s.block = 1 - (1 - p.s.block) * 0.75 },
  { id: 'metro', r: 'rare', ic: '♩', name: 'メトロノーム', desc: '部屋に入ってから8秒間、連射+60%', apply: p => p.s.rush += 1 },
  { id: 'tab', r: 'common', ic: '✎', name: 'ツケの帳面', desc: 'ショップの値段-15%', apply: p => { p.s.shopDisc = (p.s.shopDisc || 0) + 1.5; } },
  { id: 'stack', r: 'common', ic: '☰', name: '重ねたコースター', desc: '最大ハート+1、移動速度-5%', apply: p => { p.s.maxHp += 1; p.hp += 1; p.s.speed *= 0.95; } },
  { id: 'bucket', r: 'rare', ic: '◫', name: 'アイスバケツ', desc: '戦闘の部屋をクリアするたび、エッセンスを1つ多く落とす', apply: p => { p.s.bucket = (p.s.bucket || 0) + 1; } },
  { id: 'chaser', r: 'rare', ic: '◌', name: 'チェイサーの水', desc: 'ボスを倒すとハートが全回復する', apply: p => { p.s.chaser = 1; } },
  { id: 'roundice', r: 'rare', ic: '◯', name: '丸氷', desc: '凍った敵へのダメージがさらに+50%', apply: p => { p.s.frozenMul = (p.s.frozenMul || 1) * 1.5; } },
  { id: 'neon', r: 'epic', ic: 'ϟ', name: 'ネオン管の切れ端', desc: '敵を倒すと25%で、近くの敵2体に稲妻が走る', apply: p => { p.s.neon = (p.s.neon || 0) + 1; } },
  { id: 'bell', r: 'legendary', ic: 'Ω', name: 'ラストコールの鐘', desc: 'ハートが1のとき、連射×2・移動+30%', apply: p => { p.s.bell = (p.s.bell || 0) + 1; } },
  { id: 'mary', r: 'epic', ic: '✝', name: 'ブラッディ・メアリー', desc: '失ったハート1つにつきダメージ+12%', apply: p => p.s.blood += 1 },
  // unlocked by the "stockA" perk
  { id: 'vFire', r: 'common', ic: '▴', lock: 'stockA', name: '火種の小瓶', desc: '炎Lv+1', apply: p => p.el.fire++ },
  { id: 'vIce', r: 'common', ic: '▴', lock: 'stockA', name: '霜の小瓶', desc: '氷Lv+1', apply: p => p.el.ice++ },
  { id: 'vVolt', r: 'common', ic: '▴', lock: 'stockA', name: '雷の小瓶', desc: '雷Lv+1', apply: p => p.el.volt++ },
  { id: 'vVenom', r: 'common', ic: '▴', lock: 'stockA', name: '毒の小瓶', desc: '毒Lv+1', apply: p => p.el.venom++ },
  { id: 'vVoid', r: 'rare', ic: '▴', lock: 'stockA', name: '虚の小瓶', desc: '虚Lv+1', apply: p => p.el.void++ },
  { id: 'shaker2', r: 'rare', ic: '◈', lock: 'stockA', name: '二重のシェイカー', desc: 'カクテルを作るたびにハート1回復', apply: p => p.s.mixHeal += 1 },
  { id: 'chainc', r: 'rare', ic: '⌇', lock: 'stockA', name: 'つながるコースター', desc: '稲妻の連鎖数+2', apply: p => p.s.chainPlus += 2 },
  { id: 'catal', r: 'epic', ic: '✱', lock: 'stockA', name: '触媒の結晶', desc: '化学反応のダメージ+30%、反応の間隔-25%', apply: p => { p.s.reactMul *= 1.3; p.s.reactCd *= 0.75; } },
  { id: 'tipjar', r: 'rare', ic: '$', lock: 'stockA', name: 'チップの瓶', desc: 'この周の終わりにもらえるチップ+30%、コイン+1枚ずつ', apply: p => { p.s.tipMul += 0.3; p.s.coinBonus += 1; } },
  // unlocked by the "stockB" perk
  { id: 'philo', r: 'legendary', ic: '❁', lock: 'stockB', name: '賢者の石', desc: '命中した敵に全属性（Lv1相当）を付ける。化学反応が起きやすくなる', apply: p => p.s.philo = 1 },
  { id: 'crown', r: 'legendary', ic: '♔', lock: 'stockB', name: 'カクテル王の王冠', desc: '今持っている名作レシピの効果をそれぞれ+1する', apply: p => { for (const k in p.rec) p.rec[k]++; } },
  { id: 'stopper', r: 'legendary', ic: '⌛', lock: 'stockB', name: '時を止めるマドラー', desc: 'ダッシュ中に触れた敵弾を消し、消した数だけ周りに衝撃波', apply: p => p.s.dashErase = 1 },
  { id: 'phoenix', r: 'legendary', ic: '❦', lock: 'stockB', name: '不死鳥の羽', desc: '一度だけ、倒れてもハート全回復で立ち上がる', apply: p => p.s.revive += 1 },

  { id: 'bottle', r: 'legendary', ic: '∞', name: '無限のボトル', desc: '10発ごとに16方向へ弾の輪を放つ', apply: p => p.s.ringEvery = p.s.ringEvery ? Math.max(4, p.s.ringEvery - 3) : 10 },
  { id: 'tie', r: 'legendary', ic: '⋈', name: 'マスターの蝶ネクタイ', desc: 'ダメージ・連射・移動・射程すべて+20%、ハート+1', apply: p => { p.s.dmgMul *= 1.2; p.s.rateMul *= 1.2; p.s.speed *= 1.2; p.s.range *= 1.2; p.s.maxHp += 1; p.hp += 1; } },
  { id: 'moonliq', r: 'legendary', ic: '☾', name: '月光のリキュール', desc: '弾が飛びながら2つに分裂していく', apply: p => p.s.fractal += 1 },
  { id: 'holeoli', r: 'legendary', ic: '◍', name: '事象の地平オリーブ', desc: '虚Lv+3、弾の追尾がさらに強くなる', apply: p => { p.el.void += 3; p.s.homing += 2; } },
];
// Elemental reactions: two different elements meeting on one enemy.
const REACTIONS = [
  { id: 'steam', ing: ['fire', 'ice'], name: '蒸気爆発', color: '#f4f4ff', desc: '周囲の敵を巻きこむ大爆発' },
  { id: 'overload', ing: ['fire', 'volt'], name: '過負荷', color: '#ff9a3d', desc: '周りの敵を吹き飛ばし、しびれさせる' },
  { id: 'ignite', ing: ['fire', 'venom'], name: '引火', color: '#c6ff3d', desc: '重なった毒を一気に燃やし、炎が周りへ広がる' },
  { id: 'supercon', ing: ['ice', 'volt'], name: '超電導', color: '#9ef6ff', desc: '近くの敵4体へ連鎖し、まとめて凍らせる' },
  { id: 'brittle', ing: ['ice', 'venom'], name: '凍毒', color: '#7dffd0', desc: '敵がもろくなり、4秒間 被ダメージ+40%' },
  { id: 'corrode', ing: ['venom', 'volt'], name: '腐食電流', color: '#d8ff4a', desc: '毒の重なりに応じた電撃が近くの敵へ飛び、毒を移す' },
  { id: 'singular', ing: ['void', '*'], name: '特異点', color: '#c070ff', desc: '虚と他の属性で、敵の位置に小さなブラックホールが生まれる' },
];
function reactionFor(a, b) {
  if (a === 'void' || b === 'void') return REACTIONS[6];
  const k = recipeKey([a, b]);
  return REACTIONS.find(r => r.ing.length === 2 && recipeKey(r.ing) === k);
}

const DIFFS = {
  soft:     { id: 'soft', name: 'ソフトドリンク', sub: 'やさしい', desc: '前のバージョンと同じくらい。気軽に遊びたいときに。', hp: 0.9, dens: 0.9, bspd: 0.92, fire: 0.85, spd: 1, inv: 1.0, boss: 0.9, startHp: 6, heart: 0.03, bossHeal: 2, elite: 0.25 },
  rock:     { id: 'rock', name: 'オン・ザ・ロック', sub: 'ふつう（おすすめ）', desc: '敵が多く、硬く、よく撃ってくる。回復は控えめ。', hp: 1.45, dens: 1.3, bspd: 1.15, fire: 1.3, spd: 1.1, inv: 0.75, boss: 1.6, startHp: 6, heart: 0.015, bossHeal: 1, elite: 0.45 },
  straight: { id: 'straight', name: 'ストレート', sub: 'むずかしい', desc: 'ハート5つで始まる。弾幕も速い。腕に覚えがあるなら。', hp: 1.9, dens: 1.55, bspd: 1.3, fire: 1.55, spd: 1.18, inv: 0.65, boss: 2.1, startHp: 5, heart: 0.008, bossHeal: 1, elite: 0.65 },
};
const AFFIXES = {
  hasty:    { name: '俊足', color: '#38f0ff', desc: '足が速い。ダッシュで横にかわそう。' },
  barrage:  { name: '散弾', color: '#ff9f4a', desc: 'ときどき5発の扇形に撃ってくる。' },
  volatile: { name: '自爆', color: '#ff3d55', desc: '倒すと弾が全方向に飛び散る。遠くで倒そう。' },
  regen:    { name: '再生', color: '#7dff6a', from: 1, desc: 'じわじわ回復する。燃やしているあいだは止まる。' },
  summon:   { name: '呼び声', color: '#ffb347', from: 1, desc: 'ちびゼリーを呼びつづける。先に倒そう。' },
  blink:    { name: '瞬間移動', color: '#c070ff', from: 2, desc: '紫の予告円の場所へ、近くに跳んでくる。' },
  barrier:  { name: '結界', color: '#9ecbff', from: 2, desc: '青い輪の盾を張る。攻撃をやめると戻ってくる。' },
};

const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));

// relic sets: owning every piece adds a one-time bonus
const SETS = [
  { id: 'tequila', name: 'テキーラ・ショット', need: ['lime', 'salt'], desc: '会心率+10%、会心ダメージ+50%', apply: p => { p.s.crit += 0.1; p.s.critMul += 0.5; } },
  { id: 'flight', name: '飲みくらべセット', need: ['twin', 'triple'], desc: 'ダメージ+25%（トリプルの弱点を打ち消す）', apply: p => { p.s.dmgMul *= 1.25; } },
  { id: 'lab', name: '秘密の実験室', need: ['tube', 'glove'], desc: '化学反応のダメージ+40%', apply: p => { p.s.reactMul *= 1.4; } },
  { id: 'alchemy', name: '錬金術の棚', need: ['bitters', 'syrup'], desc: '属性の効果+30%', apply: p => { p.s.elemPow *= 1.3; } },
  { id: 'cash', name: '現金払い', need: ['magnet', 'goldc'], desc: 'コイン+2枚ずつ、ダメージ+10%', apply: p => { p.s.coinBonus += 2; p.s.dmgMul *= 1.1; } },
  { id: 'runner', name: '出前の達人', need: ['sneaker', 'muddler'], desc: '移動+10%、ダッシュの再使用-20%', apply: p => { p.s.speed *= 1.1; p.s.dashCd *= 0.8; } },
  { id: 'punch', name: 'フルーツポンチ', need: ['cherry', 'lemon'], desc: '小弾がさらに分かれる、追尾が強くなる', apply: p => { p.s.split += 1; p.s.homing += 1; } },
  { id: 'rush', name: 'ハッピーアワー', need: ['metro', 'gatling'], desc: '連射+20%、弾のブレが減る', apply: p => { p.s.rateMul *= 1.2; p.s.inacc *= 0.5; } },
  { id: 'guard', name: '割れないグラス', need: ['glass', 'ghostice', 'umbrella'], desc: '最大ハート+1、被弾を無効にする確率+15%', apply: p => { p.s.maxHp += 1; p.hp += 1; p.s.block = 1 - (1 - p.s.block) * 0.85; } },
  { id: 'show', name: 'ワンマンショー', need: ['belt', 'encore', 'tipstar'], desc: '技ゲージの必要数-15%、技を使うと3秒無敵', apply: p => { p.s.skMul *= 0.85; p.s.skInv = (p.s.skInv || 0) + 3; } },
  { id: 'boom', name: '乾杯の爆音', need: ['jug', 'cork'], desc: '爆発のダメージ+50%', apply: p => { p.s.boomMul = (p.s.boomMul || 1) * 1.5; } },
  { id: 'closing', name: '閉店まぎわの覚悟', need: ['bell', 'mary'], desc: 'ハートが1のとき、ダメージ+50%', apply: p => { p.s.lastStand = (p.s.lastStand || 0) + 0.5; } },
  { id: 'regular', name: '常連の特権', need: ['tab', 'magnet'], desc: 'ショップの値段さらに-10%、コイン+1枚ずつ', apply: p => { p.s.shopDisc = (p.s.shopDisc || 0) + 1; p.s.coinBonus += 1; } },
  { id: 'blood', name: 'ブラッディ・ブランチ', need: ['tomato', 'mary'], desc: 'ハートが1のとき、ダメージ+40%', apply: p => { p.s.lastStand = (p.s.lastStand || 0) + 0.4; } },
];
const SET_BY_ID = Object.fromEntries(SETS.map(s => [s.id, s]));

// Enemy archetypes. cost is used for wave budgeting.
const ENEMIES = {
  slime:   { name: 'スライム', hp: 24, r: 13, speed: 72, cost: 1, color: '#7cf07a', ai: 'chase' },
  bat:     { name: 'コウモリ', hp: 12, r: 9, speed: 150, cost: 1, color: '#c07cff', ai: 'bat' },
  spitter: { name: 'つば吐き', hp: 26, r: 12, speed: 70, cost: 2, color: '#ff9f4a', ai: 'spitter' },
  charger: { name: '突進ボトル', hp: 42, r: 14, speed: 60, cost: 2, color: '#ff5470', ai: 'charger' },
  splitter:{ name: '分裂ゼリー', hp: 46, r: 19, speed: 55, cost: 3, color: '#4ff0c8', ai: 'chase', split: true },
  mini:    { name: 'ちびゼリー', hp: 12, r: 9, speed: 110, cost: 0, color: '#4ff0c8', ai: 'chase' },
  turret:  { name: '樽砲台', hp: 55, r: 16, speed: 0, cost: 3, color: '#d9a35a', ai: 'turret' },
  wizard:  { name: '酔いどれ魔術師', hp: 44, r: 13, speed: 50, cost: 3, color: '#ff6bd6', ai: 'wizard' },
  bomber:  { name: 'ばくだん樽', hp: 22, r: 12, speed: 120, cost: 2, color: '#ffd23f', ai: 'bomber' },
  rat:     { name: '酒蔵ネズミ', hp: 9, r: 8, speed: 165, cost: 1, color: '#b89a7a', ai: 'chase', group: 3 },
  icicle:  { name: 'つらら妖精', hp: 30, r: 12, speed: 60, cost: 2, color: '#bdf3ff', ai: 'icicle' },
  drone:   { name: '蒸留ドローン', hp: 38, r: 12, speed: 120, cost: 3, color: '#ffd84a', ai: 'drone' },
  shade:   { name: '影のバーテンダー', hp: 46, r: 13, speed: 60, cost: 3, color: '#9a5cff', ai: 'shade' },
  ghost:   { name: 'ゆうれいグラス', hp: 34, r: 13, speed: 95, cost: 2, color: '#a8f4ff', ai: 'ghost' },
  mole:    { name: 'コルクモグラ', hp: 30, r: 13, speed: 170, cost: 2, color: '#c98a52', ai: 'mole' },
  shield:  { name: 'コースター盾兵', hp: 52, r: 14, speed: 62, cost: 3, color: '#8fb4ff', ai: 'shield' },
  healer:  { name: 'ソーダの癒し手', hp: 34, r: 12, speed: 80, cost: 3, color: '#7dffb0', ai: 'healer' },
  sniper:  { name: 'ライフル瓶', hp: 30, r: 12, speed: 70, cost: 3, color: '#ff6a6a', ai: 'sniper' },
};

const FLOORS = [
  { name: '酒蔵の地下', tint: ['#1a1209', '#2a1c0d', '#ffb347'], pool: ['slime', 'slime', 'bat', 'spitter', 'charger', 'rat', 'mole'], bosses: ['grog', 'cork', 'ratking'] },
  { name: '凍れるワインセラー', tint: ['#08121c', '#0e2233', '#6fd8ff'], pool: ['slime', 'bat', 'spitter', 'charger', 'splitter', 'bomber', 'icicle', 'icicle', 'mole', 'shield'], bosses: ['verglas', 'mistral', 'rose'] },
  { name: '雷鳴の蒸留塔', tint: ['#120d1c', '#241638', '#ffe14a'], pool: ['bat', 'spitter', 'charger', 'splitter', 'turret', 'wizard', 'bomber', 'drone', 'drone', 'shield', 'healer', 'sniper'], bosses: ['alembic', 'voltec', 'jukebox'] },
  { name: '虚空のラウンジ', tint: ['#10061a', '#22093a', '#ff3d9a'], pool: ['spitter', 'charger', 'splitter', 'turret', 'wizard', 'bomber', 'ghost', 'ghost', 'shade', 'shade', 'icicle', 'drone', 'healer', 'sniper', 'shield'], bosses: ['lastorder'] },
  { name: 'VIPルーム', tint: ['#140f05', '#2a2008', '#ffd23f'], pool: ['shade', 'ghost', 'drone', 'wizard', 'sniper'], bosses: ['owner'], secret: true },
];

const BOSSES = {
  grog:      { name: '酔いどれスライム王 グロッグ', hp: 950, r: 44, color: '#8bff6a' },
  verglas:   { name: '氷のソムリエ ヴェルグラ', hp: 1500, r: 30, color: '#9be8ff' },
  alembic:   { name: '蒸留機械 アランビック', hp: 2200, r: 40, color: '#ffd84a' },
  cork:      { name: 'コルク将軍 ポップ', hp: 1050, r: 34, color: '#e8b06a' },
  mistral:   { name: '凍える酒樽 ミストラル', hp: 1600, r: 40, color: '#8fdcff' },
  voltec:    { name: '雷鳴の指揮者 ボルテック', hp: 2300, r: 30, color: '#fff36a' },
  ratking:   { name: 'ネズミの親分 チーズ', hp: 1000, r: 36, color: '#d8b070' },
  rose:      { name: 'デキャンタの貴婦人 ロゼ', hp: 1550, r: 32, color: '#ff7aa8' },
  jukebox:   { name: 'ジュークボックス・キング', hp: 2250, r: 38, color: '#ff9a3d' },
  owner:     { name: '真夜中のオーナー ネオン', hp: 4800, r: 34, color: '#ffd23f' },
  lastorder: { name: '最後の一杯 ラスト・オーダー', hp: 3600, r: 38, color: '#ff4fa6' },
};

const ROOM_TYPES = {
  combat:   { name: '戦闘', ic: '⚔', color: '#ff6a6a', desc: 'エッセンスとコイン' },
  treasure: { name: '宝物', ic: '◆', color: '#ffd23f', desc: 'レリックを1つ選ぶ' },
  elite:    { name: 'エリート', ic: '☠', color: '#ff3d9a', desc: '強敵。レア以上のレリック' },
  shop:     { name: 'ショップ', ic: '¤', color: '#4fe0a0', desc: 'コインで買い物' },
  rest:     { name: '休憩', ic: '♨', color: '#7fc8ff', desc: 'ハート回復' },
  event:    { name: '？？？', ic: '?', color: '#c070ff', desc: '何かが起きる' },
  happy:    { name: 'ハッピーアワー', ic: '♪', color: '#ffc83d', desc: '20秒の稼ぎ時' },
  curse:    { name: '呪い', ic: '✠', color: '#d8264a', desc: 'ハートを払って強敵。宝とVIPの印' },
  boss:     { name: 'ボス', ic: '♛', color: '#ff2a55', desc: 'フロアの主' },
};

// Bar dialogue. Each entry is a list of lines.
// the first line after a floor depends on which boss fell
const BOSS_LINES = {
  grog: 'おかえり。グロッグ王を倒したって？ あいつ、昔はうちの常連でね。ツケが溜まってたんだ。',
  cork: 'おかえり。ポップ将軍を抜いたって？ あのコルク、栓を抜かれるのが何より嫌いでね。',
  ratking: 'おかえり。チーズ親分を追い払ったか。あいつら、酒蔵のつまみを全部かじってたんだ。',
  verglas: 'ヴェルグラか…。「テイスティングは凍るくらいがちょうどいい」が口癖だった。',
  mistral: 'ミストラルか…。あの樽、冬になると勝手に店の前まで転がってくるんだ。',
  rose: 'ロゼ夫人か…。注ぐ所作だけは本当に美しかった。注ぐ先が問題だったけど。',
};
const STORY = {
  intro: [
    'いらっしゃい。…と言いたいところだけど、今夜のきみは客じゃなくて“見習い”だったね。',
    'この店「ネオン・シェイカー」の地下には、古い酒蔵がダンジョンみたいに広がってる。',
    '毎晩0時になると、酒の精が暴れだしてね。今夜はとびきり騒がしい。',
    '下で敵を倒すと、魔力の雫——エッセンスが落ちる。炎・氷・雷・毒・虚の5種類だ。',
    '雫は3つでカクテル1杯。ここでシェイクすれば、きみの魔弾にその“味”がつく。',
    '組み合わせ次第じゃ、とんでもない“名作”が生まれる。レシピ帳は自分の舌で埋めること。',
    '手始めに3滴あげよう。まずは一杯、作ってごらん。',
  ],
  after1: [
    'おかえり。グロッグ王を倒したって？ あいつ、昔はうちの常連でね。ツケが溜まってたんだ。',
    '次は凍れるワインセラー。冷えたものが好きなソムリエが住みついてる。',
    '雫が余ってるなら、ここで混ぜていきな。カウンターは逃げないよ。',
  ],
  after2: [
    'ヴェルグラか…。「テイスティングは凍るくらいがちょうどいい」が口癖だった。',
    'その下は蒸留塔。雷を燃料にして酒を造る、とんでもない機械が動いてる。',
    '強い一杯には強い組み合わせがいる。同じ雫ばかりじゃなく、混ぜる勇気もね。',
  ],
  after3: [
    '…ここまで来たか。正直、驚いてる。',
    'いちばん下は「虚空のラウンジ」。そこにいるのは“ラスト・オーダー”。',
    'この店が開いた夜に仕込まれた、最初で最後の一本さ。世界中の夜を閉店させたがってる。',
    'グラスを空けたら、行っておいで。帰ったら一杯おごるよ。',
  ],
  rush: [
    'ボスラッシュ、だって？ 物好きだね。',
    '下の主たちを、休みなしで順番に呼び出す。間に戻ってこられるのは、このカウンターだけ。',
    '雫を9滴あげよう。最初の3杯、よく考えて作りな。',
  ],
  rushmid: [
    'まだ立ってるね。上出来だ。落ちてた雫で、もう一杯いっておく？',
  ],
  vip: [
    '……VIPの印を2つ。まさか本当に集めてくるとはね。',
    'ラウンジの奥に、もう一枚扉がある。この店の本当の“オーナー”の部屋だ。',
    '真夜中の騒ぎは、全部あの人の道楽なのさ。…一発、きついのをお見舞いしてきてくれ。',
  ],
  trueend: [
    '……オーナーが、笑いながら帰っていったよ。「いい店になった」ってさ。',
    'あの人はね、この店を作った最初のバーテンダーなんだ。毎晩、後継ぎを試していたらしい。',
    'つまり、きみは合格ってこと。今日からこの店の看板は、きみのものだ。',
    '――ネオン・シェイカー、本日も開店。いらっしゃいませ。',
  ],
  resume: ['おかえり。続きからだね。', 'グラスは磨いておいたよ。…さあ、続きといこうか。'],
  ending: [
    '…閉店の鐘が鳴らなかった。きみがラスト・オーダーを止めたんだね。',
    '最初はグラスの持ち方も知らなかったのに。いい腕になった。',
    '約束の一杯、どうぞ。名前は…そうだな、きみの名前をつけておこう。',
    'さて。“おかわり”が欲しいなら、地下はまだ開いてるよ。もっと濃くしておく。',
  ],
  loop: [
    'おかわりだね。地下の連中も、さっきより酔いが回ってる。',
    'ここから先は、きみのビルドがどこまで壊れるかの勝負だ。楽しんでおいで。',
  ],
  loopclear: [
    'また止めてきたのかい。きみ、もう見習いじゃないね。',
    'グラスの底が見えないくらい、強いビルドになってる。',
    'さて、まだ飲めるかい？',
  ],
  rest: [
    '「休憩も仕事のうち。水を一杯、飲んでいきな」――ノワールのメモが置いてある。',
    '壁の落書き：「炎と氷と雷。三原色は光る」',
    '古いコースターの裏：「虚に炎を一滴。夜が太陽を飲む」',
    '樽の陰の手帳：「毒を三つ。歩いた跡が全部あぶない」',
    'ノワールの走り書き：「氷二つに虚。月が増える」',
    '床に転がるメモ：「炎ふたつに毒ひとつ。竜は痛みで目を覚ます」',
    '空き瓶のラベル：「氷・雷・毒。北の空の色」',
  ],
};

// Mystery events. Each choice: label, cond(p)->bool, run(game)->result text
const EVENTS = [
  {
    title: 'フレア・コンテスト',
    text: '奥のステージで、バーテンダーの腕くらべが開かれている。「飛び入り歓迎！ 優勝者には店の秘蔵品を！」',
    choices: [
      { label: 'ボトルを3本投げる（成功率55%）', cond: g => g.p.hp > 1, run: g => { if (Math.random() < 0.55) { const rel = g.rollRelic(['rare', 'epic']); g.giveRelic(rel); Audio.S.relic(); return `喝采！ 3本のボトルが宙で踊った。優勝して <b>${rel.name}</b> を手に入れた。`; } g.hurtPlayer(1, true); return 'ガシャン！ ボトルが頭に落ちてきた。ハートを1つ失った。'; } },
      { label: '基本に忠実に（コイン12枚）', run: g => { g.p.coins += 12; return '派手さはないが、審査員は丁寧なステアを褒めてくれた。<b>コイン12枚</b>の賞金。'; } },
      { label: '客席で見物する', run: g => { g.p.sk = Math.min(999, g.p.sk + 6); return '見ているだけで勉強になる。<b>必殺技のゲージ</b>が少し溜まった。'; } },
    ],
  },
  {
    title: '酔いどれの賭け',
    text: 'カウンターの端で、赤ら顔の客がカードを切っている。「一勝負どうだい？ 勝てば倍だ」',
    choices: [
      { label: '持ち金の半分を賭ける', cond: g => g.p.coins >= 4, run: g => { const bet = Math.floor(g.p.coins / 2); if (Math.random() < 0.5) { g.p.coins += bet; Audio.S.coin(); return `エースが出た！ <b>コイン${bet}枚</b>を勝ち取った。`; } g.p.coins -= bet; return `「残念だったな」 コイン${bet}枚を失った。`; } },
      { label: '一杯おごる（コイン6枚）', cond: g => g.p.coins >= 6, run: g => { g.p.coins -= 6; const h = Math.min(2, g.p.s.maxHp - g.p.hp); g.p.hp += h; g.p.s.crit += 0.03; return `「いいやつだな、あんた」 昔話を聞いた。${h ? `ハートが${h}つ回復し、` : ''}<b>会心率+3%</b>。`; } },
      { label: '相手にしない', run: () => '客はひとりでカードをめくり、ひとりで負けていた。' },
    ],
  },
  {
    title: '氷の彫刻家',
    text: '大きな氷塊を前に、のみを構えた職人が首をかしげている。「何を彫るか、決めかねていてね」',
    choices: [
      { label: '白鳥を頼む（コイン10枚）', cond: g => g.p.coins >= 10, run: g => { g.p.coins -= 10; g.p.el.ice++; g.p.s.speed *= 1.05; return '見事な白鳥ができあがった。冷気が体になじむ。<b>氷のレベル+1</b>、足が少し速くなった。'; } },
      { label: '剣を頼む（コイン10枚）', cond: g => g.p.coins >= 10, run: g => { g.p.coins -= 10; g.p.s.dmgMul *= 1.07; return '氷の剣は、すぐ溶けた。けれど手に感触が残っている。<b>与えるダメージ+7%</b>。'; } },
      { label: '削りかすをもらう', run: g => { g.p.ess.ice += 2; return 'きらきらした削りかすを集めた。<b>氷の雫</b>を2つ手に入れた。'; } },
    ],
  },
  {
    title: 'ジュークボックス',
    text: '壁ぎわで古いジュークボックスが光っている。コインを入れれば一曲かかるらしい。（コイン8枚）',
    choices: [
      { label: 'アップテンポ（連射+8%）', cond: g => g.p.coins >= 8, run: g => { g.p.coins -= 8; g.p.s.rateMul *= 1.08; return '速いビートに指が勝手に動く。連射が少し速くなった。'; } },
      { label: 'バラード（ハート全回復）', cond: g => g.p.coins >= 8, run: g => { g.p.coins -= 8; g.p.hp = g.p.s.maxHp; Audio.S.heal(); return 'しっとりした曲に、疲れが溶けていく。ハートが全回復した。'; } },
      { label: '叩いてみる', run: g => { if (Math.random() < 0.5) { const k = pick(ESS_IDS); g.p.el[k]++; return `ガン！ …妙な曲が流れ出し、<b>${ESS[k].name}</b> のレベルが1上がった。`; } g.p.coins += 6; return 'ガン！ 釣り銭口からコインが6枚こぼれた。'; } },
    ],
  },
  {
    title: '迷子の見習い',
    text: '「ひっく…道に迷っちゃって…」 新人のバーバックが泣いている。',
    choices: [
      { label: '雫を2つ分けてあげる', cond: g => ESS_IDS.reduce((a, k) => a + g.p.ess[k], 0) >= 2, run: g => {
        for (let n = 0; n < 2; n++) { const k = ESS_IDS.filter(x => g.p.ess[x] > 0)[0]; g.p.ess[k]--; }
        const rel = g.rollRelic(['rare', 'epic']); g.giveRelic(rel); return `「ありがとう！ これ、お礼です」 <b>${rel.name}</b> をもらった。`; } },
      { label: 'シェイクのコツを教える', run: g => { g.p.sk = 999; return '一緒に練習した。なんだか体が軽い。<b>必殺技のゲージが満タン</b>になった。'; } },
      { label: '出口を指さす', run: () => '「あっちですね！」 見習いは元気に走っていった。' },
    ],
  },
  {
    title: '壊れたネオンサイン',
    text: 'ちかちかと点滅するネオンサイン。配線が剥き出しだ。',
    choices: [
      { label: '直す（コイン15枚）', cond: g => g.p.coins >= 15, run: g => { g.p.coins -= 15; g.p.s.crit += 0.06; return 'ネオンが鮮やかに灯った。目が冴える。<b>会心率+6%</b>。'; } },
      { label: '部品をいただく', run: g => { g.p.coins += 18; if (Math.random() < 0.4 && g.p.hp > 1) { g.hurtPlayer(1, true); return 'バチッ！ 感電した。ハートを1つ失ったが、コイン18枚分の部品を手に入れた。'; } return 'うまく外せた。コイン18枚分の部品を手に入れた。'; } },
      { label: '放っておく', run: () => 'ネオンは、まだ点滅している。' },
    ],
  },
  {
    title: 'カクテル占い',
    text: '紫のフードをかぶった占い師。「グラスの底を覗いてごらん。今夜のきみの運勢が見える」',
    choices: [
      { label: '占ってもらう（コイン5枚）', cond: g => g.p.coins >= 5, run: g => {
        g.p.coins -= 5; const r = Math.random();
        if (r < 0.12) { const rel = g.rollRelic(['epic', 'legendary']); g.giveRelic(rel); return `「大吉！ 星がきみを選んだ」 <b>${rel.name}</b> が手の中に現れた。`; }
        if (r < 0.45) { const k = pick(ESS_IDS); g.p.el[k]++; return `「吉。${ESS[k].name}の気がきみに宿る」 ${ESS[k].name}のレベルが1上がった。`; }
        if (r < 0.8) { g.p.coins += 15; return '「小吉。金運がいい」 足元にコインが15枚落ちていた。'; }
        return '「凶…でも気にしないで」 何も起きなかった。'; } },
      { label: '遠慮する', run: () => '「運命は自分でシェイクするもの、か。いい答えだ」' },
    ],
  },
  {
    title: '謎のボトル',
    text: '床に、ラベルのないボトルが一本。中身はぼんやり光っている。',
    choices: [
      { label: '飲む', run: g => {
        const r = Math.random();
        if (r < 0.45) { const rel = g.rollRelic(['common', 'rare']); g.giveRelic(rel); return `うまい！ 体に力がみなぎる。<b>${rel.name}</b> を手に入れた。`; }
        if (r < 0.75) { for (let i = 0; i < 3; i++) g.p.ess[pick(ESS_IDS)]++; return 'ほのかに甘い。エッセンスが3つ、体から滲み出た。'; }
        if (g.p.hp > 1) { g.hurtPlayer(1, true); return 'ぐっ…ひどい味だ。ハートを1つ失った。'; }
        g.p.coins = Math.floor(g.p.coins / 2); return 'ぐっ…ひどい味だ。気がつくと財布が半分軽くなっていた。';
      } },
      { label: '立ち去る', run: () => 'あやしいものには手を出さない。賢明だ。' },
    ],
  },
  {
    title: '酔っ払いの賭博師',
    text: '「よう、一勝負どうだい？ コイン10枚で、勝てば25枚だ」',
    choices: [
      { label: '10枚賭ける', cond: g => g.p.coins >= 10, run: g => {
        g.p.coins -= 10;
        if (Math.random() < 0.5) { g.p.coins += 25; Audio.S.coin(); return '勝った！ コインを25枚受け取った。'; }
        return '「ハッハ、今夜はついてねえな！」 コインは消えた。';
      } },
      { label: '有り金ぜんぶ賭ける', cond: g => g.p.coins >= 1, run: g => {
        const c = g.p.coins;
        if (Math.random() < 0.45) { g.p.coins += c * 2; return `大勝ち！ コインが ${c * 3} 枚になった。`; }
        g.p.coins = 0; return '「残念！ 全部いただき」 財布が軽い…。';
      } },
      { label: '断る', run: () => '「ちぇっ、つまんねえの」' },
    ],
  },
  {
    title: '錬金の泉',
    text: '赤く光る泉がある。「心をひとつ捧げよ。さらば力を与えん」と刻まれている。',
    choices: [
      { label: 'ハートを1つ捧げる', cond: g => g.p.s.maxHp > 1, run: g => {
        g.p.s.maxHp -= 1; g.p.hp = Math.min(g.p.hp, g.p.s.maxHp);
        const rel = g.rollRelic(['epic', 'legendary']); g.giveRelic(rel);
        return `最大ハートが1減った。泉から <b>${rel.name}</b> が浮かび上がる。`;
      } },
      { label: '立ち去る', run: () => '泉は静かに光り続けている。' },
    ],
  },
  {
    title: '迷子のエッセンス',
    text: '小さな雫たちが寄り添って震えている。どれか一色を連れて帰れそうだ。',
    choices: ESS_IDS.map(k => ({ label: `${ESS[k].name}を2つ`, run: g => { g.p.ess[k] += 2; Audio.S.ess(); return `${ESS[k].name}のエッセンスが2つ、ついてきた。`; } })),
  },
  {
    title: '酒樽の精霊',
    text: '「おぬしの雫を3つくれれば、レリックをひとつ授けよう」',
    choices: [
      { label: '雫を3つ渡す', cond: g => ESS_IDS.reduce((a, k) => a + g.p.ess[k], 0) >= 3, run: g => {
        let n = 3; while (n > 0) { const k = pick(ESS_IDS.filter(k => g.p.ess[k] > 0)); g.p.ess[k]--; n--; }
        const rel = g.rollRelic(['rare', 'epic']); g.giveRelic(rel); return `精霊は満足げだ。<b>${rel.name}</b> を授かった。`;
      } },
      { label: '断る', run: () => '「ふむ、またの機会に」' },
    ],
  },
  {
    title: '流しのバイオリン弾き',
    text: '「一曲いかが？ 15コインで、疲れも吹き飛ぶよ」',
    choices: [
      { label: '15枚払って聴く', cond: g => g.p.coins >= 15, run: g => { g.p.coins -= 15; const h = g.p.s.maxHp - g.p.hp; g.p.hp = g.p.s.maxHp; Audio.S.heal(); return `しみる旋律だ。ハートが${h}つ回復した。`; } },
      { label: 'ただで聴く', run: () => '「タダ聴きかい。…まあ、いい夜だからね」 少し気分がよくなった。' },
    ],
  },
  {
    title: 'ノワールの差し入れ',
    text: '紙袋がひとつ。「無理はしないこと。好きなのを一つ持っていきな ―N」',
    choices: [
      { label: 'ハートを1つ回復', run: g => { g.p.hp = Math.min(g.p.s.maxHp, g.p.hp + 1); Audio.S.heal(); return 'あたたかいスープだった。ハートが1つ回復した。'; } },
      { label: 'ランダムな雫を3つ', run: g => { for (let i = 0; i < 3; i++) g.p.ess[pick(ESS_IDS)]++; Audio.S.ess(); return '袋の底で雫が3つ光っていた。'; } },
      { label: 'コインを18枚', run: g => { g.p.coins += 18; Audio.S.coin(); return '「経費で落とすよ」というメモ付き。コインを18枚もらった。'; } },
    ],
  },
  {
    title: '呪われた王冠',
    text: '台座の上に、まばゆい王冠。かぶれば力が手に入るが、地下の敵たちがそれを妬むだろう。',
    choices: [
      { label: 'かぶる（敵の体力が今後+20%）', run: g => { g.p.s.curse = (g.p.s.curse || 1) * 1.2; const rel = g.rollRelic(['legendary']); g.giveRelic(rel); return `<b>${rel.name}</b> を手に入れた。どこかで敵がざわめいている…。`; } },
      { label: 'やめておく', run: () => '王冠は寂しげに光っている。' },
    ],
  },
  {
    title: '酔いどれ詩人のなぞなぞ',
    text: '「三つ混ぜると光るのは、どんな一杯だったかな？ 当てたら宝をやろう」',
    choices: [
      { label: '炎・氷・雷', run: g => { const rel = g.rollRelic(['rare', 'epic']); g.giveRelic(rel); return `「正解！ 三原色は光るんだ」 <b>${rel.name}</b> をもらった。`; } },
      { label: '毒・毒・毒', run: () => '「それは歩いた跡があぶない一杯だな。残念！」' },
      { label: '虚・虚・虚', run: () => '「それは底なしのグラス。光りはしないねえ」' },
    ],
  },
  {
    title: '割れたシェイカー',
    text: '割れたシェイカーから、雫がこぼれ続けている。手持ちの雫と色を交換できそうだ。',
    choices: ESS_IDS.map(k => ({ label: `全部を${ESS[k].name}に変える`, cond: g => ESS_IDS.some(j => j !== k && g.p.ess[j] > 0), run: g => {
      let n = 0; for (const j of ESS_IDS) if (j !== k) { n += g.p.ess[j]; g.p.ess[j] = 0; }
      g.p.ess[k] += n + 1; Audio.S.ess(); return `雫がすべて${ESS[k].name}に染まり、おまけに1つ増えた（${ESS[k].name}×${g.p.ess[k]}）。`;
    } })).concat([{ label: '何もしない', run: () => 'シェイカーをそっと置いた。' }]),
  },
  {
    title: '常連客の昔話',
    text: 'カウンターの端で、年老いた常連がグラスを揺らしている。「この地下が酒蔵だった頃の話を聞くかい？」',
    choices: [
      { label: '話を聞く（エッセンス+3）', run: g => { for (let i = 0; i < 3; i++) g.p.ess[pick(ESS_IDS)]++; Audio.S.ess(); return '長い話だった。気がつくとポケットに雫が3つ入っていた。「みやげだよ」'; } },
      { label: '一杯おごる（コイン12）', cond: g => g.p.coins >= 12, run: g => { g.p.coins -= 12; const rel = g.rollRelic(['rare', 'epic']); g.giveRelic(rel); return `「ありがとよ。代わりにこれをやろう」 <b>${rel.name}</b> を受け取った。`; } },
      { label: '会釈して通り過ぎる', run: () => '「またな、見習いさん」' },
    ],
  },
  {
    title: 'ネズミの密輸団',
    text: '物陰でネズミたちがチーズを運んでいる。親分の手下らしい。こちらに気づいて固まった。',
    choices: [
      { label: '見逃す代わりに分け前をもらう', run: g => { g.p.coins += 8 + g.floor * 3; Audio.S.coin(); return `ネズミたちは慌ててコインを差し出した。コイン+${8 + g.floor * 3}。`; } },
      { label: 'ハートを1つ渡して取引する', cond: g => g.p.hp > 1, run: g => { g.hurtPlayer(1, true); const rel = g.rollRelic(['epic']); g.giveRelic(rel); return `血の契約だ。ネズミたちは奥から <b>${rel.name}</b> を運んできた。`; } },
      { label: '追い払う', run: () => 'ネズミたちは散り散りに逃げていった。' },
    ],
  },
  {
    title: 'グラスの塔',
    text: '天井まで積み上がったグラスの塔。てっぺんに、きらりと光るものが見える。',
    choices: [
      { label: 'てっぺんを取る（危ない）', run: g => {
        if (Math.random() < 0.5) { const rel = g.rollRelic(['legendary', 'epic']); g.giveRelic(rel); return `見事に取った！ <b>${rel.name}</b> を手に入れた。`; }
        const n = Math.min(2, g.p.hp - 1); if (n > 0) g.hurtPlayer(n, true); g.p.coins += 6; return `塔が崩れた！ グラスの雨。${n > 0 ? `ハートを${n}つ失った。` : ''}破片の中にコインが6枚。`;
      } },
      { label: '下のほうのグラスを1つだけ', run: g => { g.p.coins += 4; return 'そっと1つ抜いた。底にコインが4枚。'; } },
      { label: '見るだけにする', run: () => '美しい塔だ。崩すのはもったいない。' },
    ],
  },
];

// helpers used everywhere
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function rand(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// ---------- meta progression ----------
// Playable bartenders. apply(p) runs on a fresh player; look tints the sprite.
const CHARS = [
  { id: 'mina', name: 'ミナ', role: '見習いバーバック', desc: 'バランス型。炎・氷・雷の雫を1つずつ持って始まる。', cost: 0,
    look: { cape: '#3b1d6e', band: '#38f0ff', hat: '#241446' }, ess: { fire: 1, ice: 1, volt: 1 }, apply: () => {} },
  { id: 'jin', name: 'ジン', role: '重い一発', desc: '弾は遅く大きく、1発が重い。弾が1体貫通する。炎の雫2つで始まる。', cost: 60,
    look: { cape: '#6e1d1d', band: '#ff6a3d', hat: '#3a1010' }, ess: { fire: 2, venom: 1 },
    apply: p => { p.s.dmg = 24; p.s.rate = 1.9; p.s.size = 8; p.s.shotSpeed = 430; p.s.pierce = 1; p.s.critMul = 2.5; } },
  { id: 'soda', name: 'ソーダ', role: '韋駄天', desc: '足が速く、ダッシュの間隔が短く、連射が速い。ただしハート4つ。', cost: 80,
    look: { cape: '#1d5a6e', band: '#7dff6a', hat: '#0e2a33' }, ess: { volt: 2, ice: 1 },
    apply: p => { p.s.dmg = 6.5; p.s.rate = 6; p.s.speed = 285; p.s.dashCd = 0.5; p.s.maxHp = Math.max(2, p.s.maxHp - 2); p.hp = p.s.maxHp; } },
  { id: 'luna', name: 'ルナ', role: '虚の魔女', desc: '最初から虚Lv1（弾が追尾）。弾が2発。ハート5つ。', cost: 120,
    look: { cape: '#4a1d6e', band: '#c070ff', hat: '#1a0b26' }, ess: { void: 2, ice: 1 },
    apply: p => { p.el.void = 1; p.s.count = 2; p.s.dmg = 8; p.s.maxHp = Math.max(2, p.s.maxHp - 1); p.hp = p.s.maxHp; } },
  { id: 'noir', name: 'ノワール', role: 'マスター', desc: '店主の黒猫が自ら出陣。マスターの蝶ネクタイを持ち、5色の雫を1つずつ。ただしハート4つ。', cost: -1, cond: 'オン・ザ・ロック以上で一度クリアすると解放',
    look: { cape: '#0a0a10', band: '#ff3d9a', hat: '#0a0a10', cat: true }, ess: { fire: 1, ice: 1, volt: 1, venom: 1, void: 1 },
    apply: p => { p.s.maxHp = Math.max(2, p.s.maxHp - 2); p.hp = p.s.maxHp; p.startRelics = ['tie']; } },
  { id: 'ren', name: 'レン', role: 'フレア使い', desc: 'ボトルを投げ回す曲芸師。弾が2発で、壁で1回跳ねる。1発は軽い。炎・毒・虚の雫を1つずつ持って始まる。', cost: -1, cond: 'ボスラッシュを制覇すると解放',
    look: { cape: '#1d3a6e', band: '#ffd23f', hat: '#102040' }, ess: { venom: 1, void: 1, fire: 1 },
    apply: p => { p.s.dmg = 6.5; p.s.count = 2; p.s.bounce = 1; p.s.spread = 0.22; } },
  { id: 'yuzu', name: 'ユズ', role: '散弾の用心棒', desc: '弾が5発に広がる散弾。届く距離は短いが、近くでは強烈。氷1つ・毒2つの雫で始まる。', cost: -1, cond: 'チャレンジを3種類クリアすると解放',
    look: { cape: '#3e4a10', band: '#d4ff3d', hat: '#1e2608' }, ess: { ice: 1, venom: 2 },
    apply: p => { p.s.dmg = 5; p.s.count = 5; p.s.spread = 0.14; p.s.range = 0.46; p.s.rate = 2.6; p.s.shotSpeed = 580; } },
];
const CHAR_BY_ID = Object.fromEntries(CHARS.map(c => [c.id, c]));

// Permanent perks bought with tips. cost[i] is the price of level i+1.
const PERKS = [
  { id: 'regular', name: '常連の特典', desc: 'ランダムな雫を1つ多く持って始まる', cost: [30, 60, 100] },
  { id: 'jar', name: 'チップ入れ', desc: 'コイン10枚を持って始まる', cost: [25, 50, 80] },
  { id: 'spare', name: '予備のハート', desc: '最大ハート+1', cost: [80, 180] },
  { id: 'discount', name: 'なじみの店', desc: 'ショップの値段 -10%', cost: [40, 90] },
  { id: 'stockA', name: '仕入れ拡大', desc: '新しいレリック9種が出るようになる', cost: [90] },
  { id: 'stockB', name: '秘蔵の酒', desc: '伝説級のレリック4種が出るようになる', cost: [160] },
  { id: 'reroll', name: 'おかわり自由', desc: 'レリック選択を1周に1回だけ引き直せる（レベルごとに+1回）', cost: [60, 140] },
];

// Outfits: cosmetic palettes bought with tips, worn by any bartender.
const OUTFITS = [
  { id: 'snow', name: '白いタキシード', desc: '雪のように白い正装。', cost: 150, look: { cape: '#dfe4ef', hat: '#f4f6fb', band: '#38f0ff', tie: '#38f0ff' } },
  { id: 'noir', name: 'ノワール', desc: '黒一色に、赤いリボンをひとすじ。', cost: 200, look: { cape: '#121016', hat: '#08070a', band: '#ff2a4a', tie: '#ff2a4a' } },
  { id: 'mint', name: 'ミント・ジュレップ', desc: '夏の夜の、涼しい緑。', cost: 250, look: { cape: '#1d6e55', hat: '#0e3328', band: '#a8ffd8', tie: '#a8ffd8' } },
  { id: 'gold', name: '黄金の夜', desc: '稼いだチップを、ぜんぶ服に。', cost: 400, look: { cape: '#8a6a10', hat: '#4a3606', band: '#ffd23f', tie: '#fff1a8', shine: true } },
  { id: 'prism', name: 'プリズム', desc: '帽子のリボンが七色に光りつづける。', cost: 700, look: { cape: '#2a1d4e', hat: '#140c2a', band: '#fff', tie: '#fff', prism: true } },
];
const OUTFIT_BY_ID = Object.fromEntries(OUTFITS.map(o => [o.id, o]));

// ---------- achievements (tips reward) ----------
const ACHS = [
  { id: 'mix1', name: '最初の一杯', desc: 'カクテルを1杯作る', tips: 5 },
  { id: 'rec5', name: '舌の肥えた客', desc: '名作レシピを5種類見つける', tips: 20 },
  { id: 'set1', name: '組み合わせの妙', desc: 'レリックのセットを完成させる', tips: 15 },
  { id: 'set6', name: 'コレクター', desc: 'レリックのセットを6種類完成させる', tips: 50 },
  { id: 'recAll', name: 'レシピ帳の主', desc: '名作レシピをすべて見つける', tips: 80 },
  { id: 'react1', name: '化学の目覚め', desc: '化学反応を起こす', tips: 5 },
  { id: 'reactAll', name: 'マッドサイエンティスト', desc: '化学反応をすべて見つける', tips: 40 },
  { id: 'react200', name: '連鎖反応', desc: '1周で化学反応を200回起こす', tips: 30 },
  { id: 'boss1', name: '酒蔵の主を倒せ', desc: 'ボスを初めて倒す', tips: 10 },
  { id: 'bossAll', name: '全員出禁', desc: '10体すべてのボスを倒す（隠しボスを除く）', tips: 60 },
  { id: 'nohit', name: '一滴もこぼさない', desc: 'ボス戦をノーダメージで勝つ', tips: 30 },
  { id: 'clearSoft', name: '閉店作業', desc: 'ソフトドリンクでクリア', tips: 20 },
  { id: 'clearRock', name: 'オン・ザ・ロック', desc: 'オン・ザ・ロックでクリア', tips: 40 },
  { id: 'clearStraight', name: 'ストレートで一気', desc: 'ストレートでクリア', tips: 80 },
  { id: 'loop1', name: 'おかわり！', desc: 'おかわり1杯目をクリア', tips: 50 },
  { id: 'fast', name: 'ハッピーアワー', desc: '20分以内にクリア', tips: 40 },
  { id: 'rich', name: '金持ちの客', desc: 'コインを150枚持つ', tips: 15 },
  { id: 'relic12', name: 'コレクター', desc: '1周でレリックを12個持つ', tips: 20 },
  { id: 'legend', name: '伝説の一本', desc: 'レジェンドのレリックを手に入れる', tips: 10 },
  { id: 'elite8', name: 'エリート狩り', desc: '1周でエリートを8体倒す', tips: 20 },
  { id: 'kills2000', name: '千客万来', desc: '累計で2000体倒す', tips: 40 },
  { id: 'lv8', name: '濃いめで', desc: 'どれか1つの属性をLv8にする', tips: 20 },
  { id: 'jin', name: '一発屋', desc: 'ジンでクリア', tips: 30 },
  { id: 'soda', name: '駆け抜けた夜', desc: 'ソーダでクリア', tips: 30 },
  { id: 'luna', name: '虚ろな月', desc: 'ルナでクリア', tips: 30 },
  { id: 'noir', name: '店主の意地', desc: 'ノワールでクリア', tips: 30 },
  { id: 'ren', name: '拍手喝采', desc: 'レンでクリア', tips: 30 },
  { id: 'yuzu', name: '柑橘の香り', desc: 'ユズでクリア', tips: 30 },
  { id: 'heat4', name: '閉店間際', desc: 'ラストコールLv4以上でクリア', tips: 60 },
  { id: 'heat8', name: '最後の客', desc: 'ラストコールLv8でクリア', tips: 150 },
  { id: 'daily', name: '本日のおすすめ', desc: '本日のスペシャルをクリア', tips: 40 },
  { id: 'chal1', name: '腕試し', desc: 'チャレンジを1つクリア', tips: 40 },
  { id: 'chalAll', name: '店の伝説', desc: 'チャレンジをすべてクリア', tips: 150 },
  { id: 'rush', name: '総当たり戦', desc: 'ボスラッシュを制覇する', tips: 60 },
  { id: 'happyHr', name: '大繁盛', desc: 'ハッピーアワーで30人さばく', tips: 40 },
  { id: 'rushFast', name: '早じまい', desc: 'ボスラッシュを6分以内に制覇', tips: 80 },
  { id: 'rankS', name: '完璧な一杯', desc: '評価Sでクリア（被弾3回以下・25分以内）', tips: 80 },
  { id: 'vip', name: 'VIPルームへようこそ', desc: '隠しボス「オーナー」を倒す', tips: 120 },
  { id: 'allChars', name: 'スタッフ全員集合', desc: 'バーテンダーを全員解放する', tips: 30 },
];

// ---------- last call (self-imposed handicaps, unlocked by clearing) ----------
const HEAT = [
  { name: '早い客足', desc: '敵の移動が10%速い', fx: d => { d.spd *= 1.1; } },
  { name: '濃いめの酒', desc: '敵の体力+15%', fx: d => { d.hp *= 1.15; } },
  { name: '水はセルフ', desc: 'ハートが落ちにくく、休憩の回復が1つ減る', fx: d => { d.heart *= 0.5; d.rest = Math.max(1, (d.rest || 2) - 1); } },
  { name: '面倒な常連', desc: 'エリートがよく出る', fx: d => { d.elite = Math.min(1, d.elite + 0.25); } },
  { name: '弾幕サービス', desc: '敵の弾が10%速く、攻撃の間隔が短い', fx: d => { d.bspd *= 1.1; d.fire *= 1.12; } },
  { name: 'ボスの二杯目', desc: 'ボスの体力+25%', fx: d => { d.boss *= 1.25; } },
  { name: 'グラス1つ減', desc: '最大ハート-1', fx: d => { d.startHp -= 1; } },
  { name: 'ラストコール', desc: '敵の数+15%、無敵時間-10%', fx: d => { d.dens *= 1.15; d.inv *= 0.9; } },
];
const HEAT_MAX = HEAT.length;

// ---------- loop twists (one per floor from the first refill on) ----------
const NIGHT_MODS = {
  blackout: { name: '停電の夜', desc: '明かりは自分のまわりだけ' },
  vip:      { name: 'VIP集団', desc: 'エリートがよく出る' },
  haste:    { name: '早回し', desc: '敵がすばやい' },
  tips:     { name: 'チップの雨', desc: 'コインが2倍落ちる' },
};

// ---------- daily special ----------
const MUTS = {
  glass:  { name: 'ガラスの靴', desc: '最大ハートが3。そのかわりダメージ+60%。' },
  rich:   { name: '太っ腹な夜', desc: 'コイン80枚で始まる。ショップの値段は1.5倍。' },
  turbo:  { name: 'ターボ', desc: '自分も敵も速い。移動・連射・敵の速さが上がる。' },
  vip:    { name: 'VIPナイト', desc: '戦闘の部屋に必ずエリートがいる。コインが多く落ちる。' },
  mono:   { name: 'シングルモルト', desc: '1色のエッセンス6つで始まる。' },
  party:  { name: 'カクテルパーティー', desc: '部屋をクリアするたびにエッセンスが2つ増える。敵の体力+20%。' },
};
// permanent challenges (unlocked after the first clear); mut reuses the daily rules
const CHALLENGES = [
  { id: 'glass', name: 'ガラスの心臓', desc: '最大ハートが3。そのかわりダメージ+60%。', mut: 'glass' },
  { id: 'mono', name: '一色だけの夜', desc: '落ちるエッセンスが1色だけになる（色は毎回ちがう）。その色の雫6つで始まる。', mut: 'mono' },
  { id: 'turbo', name: '早回しの夜', desc: '自分も敵も、すべてが速い。', mut: 'turbo' },
  { id: 'vip', name: 'VIPだらけ', desc: '戦闘の部屋に必ずエリートがいる。', mut: 'vip' },
  { id: 'nodash', name: '千鳥足', desc: 'ダッシュできない。かわりに最大ハート+2。' },
  { id: 'nocoin', name: '一文なし', desc: 'コインが一枚も落ちない。お店は見るだけ。' },
];
const CHAL_BY_ID = Object.fromEntries(CHALLENGES.map(c => [c.id, c]));
function seededRng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function todayKey() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function dailySpec(key = todayKey()) {
  let h = 2166136261; for (const c of key) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  const r = seededRng(h); const pk = a => a[Math.floor(r() * a.length)];
  const char = pk(CHARS.filter(c => c.id !== 'ren' && c.id !== 'yuzu')).id; // keep daily seeds stable
  const pool = RELICS.filter(x => (x.r === 'common' || x.r === 'rare') && !x.lock);
  const relics = []; while (relics.length < 2) { const x = pk(pool).id; if (!relics.includes(x)) relics.push(x); }
  const mut = pk(Object.keys(MUTS));
  const monoEl = pk(ESS_IDS);
  return { key, char, relics, mut, monoEl };
}

// ---------- element glyphs (colour-blind support) ----------
const GLYPH = { fire: '▲', ice: '◆', volt: 'ϟ', venom: '●', void: '✦' };

// ---------- bartender-specific bar lines ----------
const CHAR_LINES = {
  ren:  { intro: 'レン、ボトルは投げても割らない約束だよ。…今夜は特別に許す。', after: '客席がないのが惜しいね、レン。拍手はわたしがしておくよ。', ending: 'レン、最高のショーだった。次は店のカウンターでやっておくれ。' },
  yuzu: { intro: 'ユズ、散弾は近くで撃ってこそだよ。…怖がらずに踏みこんで。', after: '派手に散らかしたね、ユズ。片づけは…まあ、あとでいいか。', ending: 'ユズ、用心棒の仕事は今夜で十分だ。明日からは柑橘の仕入れを頼むよ。' },
  mina: { intro: 'ミナ、今夜もよろしく。きみの“ふつう”がいちばん頼りになる。', after: 'ミナ、肩の力を抜いて。次も同じようにやればいい。', ending: 'ミナ、見習いは今夜で卒業だ。明日からはカウンターに立ってもらうよ。' },
  jin:  { intro: 'ジン、一発で決める気だね？ 外したら次はないよ。', after: '相変わらず重い一発だ。…手首は大丈夫かい、ジン？', ending: 'ジン、きみの一発で夜が明けた。…今夜の一杯は、わたしのおごりだ。' },
  soda: { intro: 'ソーダ、走り回るのはいいけど、グラスは割らないでね。', after: '速すぎて見えなかったよ、ソーダ。次の階も駆け抜けて。', ending: 'ソーダ、閉店時間より早く終わらせるとはね。記録更新だ。' },
  luna: { intro: 'ルナ…虚ろの酒は扱いが難しい。呑まれないようにね。', after: '静かな戦い方だね、ルナ。月が味方してるみたいだ。', ending: 'ルナ、虚ろの底から戻ってきてくれてありがとう。月がきれいだね。' },
  noir: { intro: '…店主のわたしが潜るとはね。たまには現場も悪くない。', after: 'ふう。カウンターの中より忙しいな、ここは。', ending: 'たまには自分で片づけるのも悪くない。…さて、明日の仕込みをしようか。' },
};

// ---------- compendium text ----------
const ENEMY_DESC = {
  mole: '地中を進んで足元から飛び出し、弾をまく。出ている間だけ攻撃が当たる。', shield: '正面のコースターで弾を防ぐ。回り込むか、爆発や貫通で崩そう。',
  healer: '離れた所から仲間の体力を回復する。最初に狙うべき相手。', sniper: '赤い予告線のあとに、速い一発を撃つ。線から外れよう。',
  slime: 'まっすぐ寄ってくる。いちばん基本の酒の精。', bat: 'ふらふら飛び回り、急に近づいてくる。', spitter: '溜めてから弾を吐く。溜めの間がチャンス。',
  charger: '赤い線の方向に突進する。横に避けよう。', splitter: '倒すと小さなゼリーに分かれる。', mini: '分裂ゼリーのかけら。素早い。',
  turret: '動かないが、回転しながら弾をまき散らす。', wizard: '消えては現れ、扇状に弾を撃つ。', bomber: '近づいて自爆する。離れて撃て。',
  rat: '3匹でまとまって走り回る。体力は少ない。', icicle: 'つららを降らせる。足元の影に注意。', drone: '周りを回りながら狙い撃ってくる。',
  shade: '姿を消して近づき、溜めてから全方向に弾を撃つ。', ghost: '壁も柱もすり抜けてくる。',
};
const BOSS_DESC = {
  ratking: 'B1F の主。ネズミの群れを呼び、尻尾で弾をまき、チーズ爆弾を投げる。', rose: 'B2F の主。ワインを注ぐように弾を流し、渦を巻いた弾を一斉に放つ。', jukebox: 'B3F の主。曲のリズムに合わせた弾の輪と、音符の追尾弾、スピーカーの音波。',
  grog: 'B1F の主。飛び跳ねて着地の衝撃と酒の雨を降らせる。', cork: 'B1F の主。コルクを連射し、突進してくる。',
  verglas: 'B2F の主。氷の弾幕と凍える息。', mistral: 'B2F の主。吹雪と氷の壁で逃げ場を狭める。',
  alembic: 'B3F の主。蒸留器から炎と毒をまき散らす。', voltec: 'B3F の主。雷の線と電気玉、指揮棒の一撃。',
  lastorder: 'B4F の主。三段階で姿を変える、最後の一杯。',
  owner: 'VIPルームの主。この店を作った最初のバーテンダー。ネオンの光線とチップの雨。',
};

// ---------- bartender skills (Q / pad B), charged by defeating enemies ----------
const SKILLS = {
  mina: { name: 'シェイク・バースト', desc: '全方向に24発の魔弾。今の属性がすべて乗る。', need: 18 },
  jin:  { name: 'ジン・トニック', desc: '照準の方向に、すべてを貫く巨大な一撃。', need: 16 },
  soda: { name: '炭酸ラッシュ', desc: '5秒間、連射+80%・移動+30%・ダッシュ連発。', need: 20 },
  luna: { name: '月の引力', desc: '照準の位置に巨大なブラックホール。敵を吸い寄せて削る。', need: 18 },
  yuzu: { name: 'シトラス・スプラッシュ', desc: '照準の方向へ28発の大散弾。反動で後ろに跳び、少しのあいだ無敵。', need: 16 },
  ren:  { name: 'フレア・ショー', desc: '8秒間、レンの分身2人がまわりを回りながら一緒に撃つ。', need: 18 },
  noir: { name: '閉店時間', desc: '敵の弾をすべて消し、敵を3秒凍らせる。2秒無敵。', need: 24 },
};
