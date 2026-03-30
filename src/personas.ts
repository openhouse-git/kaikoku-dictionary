/**
 * 人格コメントテンプレートシステム
 * セオ（ユーザー補佐、日本語側）
 * リリィ↔フォウ（相手国、外交メーター依存）
 */

// --- Template types ---
interface CommentTemplate {
  patterns: string[];
}

// --- セオ（常に表示）---
const THEO_TEMPLATES: CommentTemplate = {
  patterns: [
    '「{word}」の語源を辿ると、意外な歴史が見える。',
    'この言葉は日常で何気なく使われるが、本来は{word}という重みがある。',
    '「{word}」を正確に使い分けるには、文脈への注意が必要だ。',
    '興味深い。{word}には複数の意味が凝縮されている。',
    'この語を調べたということは、何か具体的な場面があったか？',
    '「{word}」——まずは正確な定義を押さえておこう。',
    '知っているつもりでも、調べ直す価値のある語だ。',
  ],
};

// --- リリィ（友好的）---
const FRIENDLY_TEMPLATES: CommentTemplate = {
  patterns: [
    'ようこそ！{word}は{country}でもとても大切にされている言葉よ。',
    '素敵な言葉ね。{country}では{word}をこんなふうに使うの。',
    'あなたがこの言葉を調べてくれて嬉しい。{country}の文化が少し伝わるかしら。',
    '{word}……{country}の人にとっても、心に響く言葉なの。',
    'もっと{country}の言葉を知りたい？　いつでも歓迎するわ。',
    'その好奇心、素敵ね。{country}の扉がまた少し開いたわ。',
  ],
};

// --- フォウ（好戦的）---
const HOSTILE_TEMPLATES: CommentTemplate = {
  patterns: [
    '{word}を知った気になるな。{country}の言葉はそう簡単じゃない。',
    'ふん、{word}か。辞書の定義だけで分かるほど浅い言葉じゃないぞ。',
    '{country}の文化も知らずに言葉だけ覚えても意味がない。',
    'まだお前には{country}の言葉を語る資格はない。',
    '{word}？ 面白い。だが、その言葉の重さを本当に理解しているのか。',
    'もっと調べてから来い。{country}は簡単には門を開かん。',
  ],
};

// --- Neutral (diplomacy meter ~0.5) ---
const NEUTRAL_TEMPLATES: CommentTemplate = {
  patterns: [
    '{word}か。{country}ではこの概念をどう捉えるか、考えてみるといい。',
    '{country}の言葉として{word}を見ると、また違った側面が見えてくる。',
    'まだ判断するには早い。{country}との距離は、言葉の数で縮まる。',
    '{word}——{country}の視点も加えてみると、面白い発見があるかもしれない。',
  ],
};

/**
 * セオのコメントを生成（常に表示）
 */
export function getTheoComment(word: string): string {
  const template = THEO_TEMPLATES.patterns[
    Math.floor(Math.random() * THEO_TEMPLATES.patterns.length)
  ];
  return template.replace(/\{word\}/g, word);
}

/**
 * 相手国コメントを外交メーターに基づいて生成
 * @param word 検索した単語
 * @param countryName 国名
 * @param diplomacyMeter 0.0（フォウ極）～1.0（リリィ極）
 */
export function getCountryComment(
  word: string,
  countryName: string,
  diplomacyMeter: number,
): string {
  let templates: CommentTemplate;
  
  if (diplomacyMeter >= 0.7) {
    templates = FRIENDLY_TEMPLATES;
  } else if (diplomacyMeter <= 0.3) {
    templates = HOSTILE_TEMPLATES;
  } else {
    templates = NEUTRAL_TEMPLATES;
  }
  
  const template = templates.patterns[
    Math.floor(Math.random() * templates.patterns.length)
  ];
  
  return template
    .replace(/\{word\}/g, word)
    .replace(/\{country\}/g, countryName);
}

/**
 * 外交メーターの表示ラベル
 */
export function getDiplomacyLabel(meter: number): string {
  if (meter >= 0.8) return '親密';
  if (meter >= 0.6) return '友好';
  if (meter >= 0.4) return '中立';
  if (meter >= 0.2) return '警戒';
  return '敵対';
}
