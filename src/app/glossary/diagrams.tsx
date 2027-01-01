/* ============================================================
   AI用語集の図解（SVG）。サイトのマンガ調トークンで描く。
   ・viewBox幅は600固定。モバイルでは等倍縮小されるため、
     文字は fontSize 12 以上を保つこと。
   ・用語データ(data.ts)に image が設定されている場合は
     そちら（手描きイラスト）が優先され、このSVGは使われない。
   ============================================================ */

const INK = "var(--ink-900)";
const PAPER = "var(--paper-0)";
const YELLOW = "var(--yellow-400)";
const RED = "var(--red-500)";
const BLUE = "var(--blue-500)";
const MUTED = "var(--text-muted)";
const HEAD = "var(--font-heading)";

/* —— 部品 —— */
function B({
  x, y, w, h, label, sub, fill = PAPER, color = INK, dashed = false,
}: {
  x: number; y: number; w: number; h: number;
  label: string; sub?: string; fill?: string; color?: string; dashed?: boolean;
}) {
  const lines = label.split("\n");
  const baseY = y + h / 2 + (sub ? -6 : 0) - (lines.length - 1) * 10;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={fill} stroke={INK} strokeWidth={3} strokeDasharray={dashed ? "7 5" : undefined} />
      {lines.map((ln, i) => (
        <text key={ln} x={x + w / 2} y={baseY + i * 20} textAnchor="middle" dominantBaseline="middle" fontFamily={HEAD} fontWeight={700} fontSize={16} fill={color}>
          {ln}
        </text>
      ))}
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 16} textAnchor="middle" dominantBaseline="middle" fontFamily={HEAD} fontSize={11.5} fill={color === "#fff" ? "#fff" : MUTED}>
          {sub}
        </text>
      )}
    </g>
  );
}

/* 横向き矢印 */
function AH({ x1, x2, y, label }: { x1: number; x2: number; y: number; label?: string }) {
  const dir = x2 > x1 ? 1 : -1;
  return (
    <g>
      <line x1={x1} y1={y} x2={x2 - 10 * dir} y2={y} stroke={INK} strokeWidth={3.5} />
      <polygon points={`${x2},${y} ${x2 - 13 * dir},${y - 7} ${x2 - 13 * dir},${y + 7}`} fill={INK} />
      {label && (
        <text x={(x1 + x2) / 2} y={y - 11} textAnchor="middle" fontFamily={HEAD} fontSize={12} fill={MUTED}>
          {label}
        </text>
      )}
    </g>
  );
}

function T({ x, y, text, size = 13, color = MUTED, anchor = "middle", bold = false }: { x: number; y: number; text: string; size?: number; color?: string; anchor?: "start" | "middle" | "end"; bold?: boolean }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontFamily={HEAD} fontSize={size} fontWeight={bold ? 700 : 400} fill={color}>
      {text}
    </text>
  );
}

/* 縦向き矢印 */
function AV({ x, y1, y2, label }: { x: number; y1: number; y2: number; label?: string }) {
  const dir = y2 > y1 ? 1 : -1;
  return (
    <g>
      <line x1={x} y1={y1} x2={x} y2={y2 - 10 * dir} stroke={INK} strokeWidth={3.5} />
      <polygon points={`${x},${y2} ${x - 7},${y2 - 13 * dir} ${x + 7},${y2 - 13 * dir}`} fill={INK} />
      {label && (
        <text x={x + 12} y={(y1 + y2) / 2} textAnchor="start" fontFamily={HEAD} fontSize={12} fill={MUTED}>
          {label}
        </text>
      )}
    </g>
  );
}

/* 丸ノード（ニューラルネットワーク用） */
function C({ cx, cy, r = 16, fill = PAPER }: { cx: number; cy: number; r?: number; fill?: string }) {
  return <circle cx={cx} cy={cy} r={r} fill={fill} stroke={INK} strokeWidth={3} />;
}

function Svg({ h, title, children }: { h: number; title: string; children: React.ReactNode }) {
  return (
    <svg viewBox={`0 0 600 ${h}`} width="100%" role="img" aria-label={title} className="diag" style={{ display: "block" }}>
      <title>{title}</title>
      {children}
    </svg>
  );
}

/* —— 各図解 —— */
const DIAGRAMS: Record<string, { caption: string; render: () => React.ReactNode }> = {
  "generative-ai": {
    caption: "ひとつの指示から、いろいろな形のコンテンツを生成できる",
    render: () => (
      <Svg h={300} title="生成AIのしくみ図解">
        <B x={20} y={115} w={140} h={70} label="プロンプト" sub="「つくって！」" />
        <AH x1={165} x2={225} y={150} label="指示" />
        <B x={230} y={100} w={150} h={100} label={"生成AI"} sub="学んだパターンから生成" fill={YELLOW} />
        <AH x1={385} x2={445} y={55} />
        <AH x1={385} x2={445} y={120} />
        <AH x1={385} x2={445} y={180} />
        <AH x1={385} x2={445} y={245} />
        <B x={450} y={30} w={130} h={50} label="文章" />
        <B x={450} y={95} w={130} h={50} label="画像" />
        <B x={450} y={155} w={130} h={50} label="コード" />
        <B x={450} y={220} w={130} h={50} label="動画" />
      </Svg>
    ),
  },
  llm: {
    caption: "膨大な文章から「言葉のパターン」を学び、次の言葉を予測する",
    render: () => (
      <Svg h={260} title="LLM（大規模言語モデル）のしくみ図解">
        <B x={20} y={95} w={155} h={80} label={"大量の文章"} sub="Web・書籍など" fill={BLUE} color="#fff" />
        <AH x1={180} x2={240} y={135} label="学習" />
        <B x={245} y={85} w={140} h={100} label="LLM" sub="言葉のパターン" fill={YELLOW} />
        <AH x1={390} x2={450} y={135} label="予測" />
        <B x={455} y={95} w={130} h={80} label={"次の言葉を\n生成"} />
        <T x={300} y={230} text="「今日はいい天気…」→「ですね」と続きを予測しつづけて文章になる" size={13} />
      </Svg>
    ),
  },
  "prompt-engineering": {
    caption: "指示の解像度が、答えの解像度になる",
    render: () => (
      <Svg h={300} title="プロンプトエンジニアリングの図解">
        <T x={30} y={40} text="✕ ふわっと頼む" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={200} h={60} label="「いい感じにして」" dashed />
        <AH x1={235} x2={355} y={85} />
        <B x={360} y={55} w={210} h={60} label={"ふわっとした答え"} dashed />
        <T x={30} y={175} text="◎ 役割・条件・形式まで伝える" size={15} color={INK} anchor="start" bold />
        <B x={30} y={190} w={200} h={80} label={"役割＋目的＋\n条件＋出力形式"} fill={YELLOW} />
        <AH x1={235} x2={355} y={230} />
        <B x={360} y={200} w={210} h={60} label="狙いどおりの答え" fill={RED} color="#fff" />
      </Svg>
    ),
  },
  hallucination: {
    caption: "「知らない」ときも、それらしく答えてしまうことがある",
    render: () => (
      <Svg h={270} title="ハルシネーションのしくみ図解">
        <B x={20} y={90} w={160} h={70} label={"質問"} sub="「出典を教えて」" />
        <AH x1={185} x2={245} y={125} />
        <B x={250} y={80} w={130} h={90} label="AI" sub="自然な続きを予測" fill={YELLOW} />
        <AH x1={385} x2={445} y={125} />
        <B x={450} y={85} w={135} h={80} label={"もっともらしい\n答え"} dashed />
        <rect x={355} y={205} width={230} height={42} rx={21} fill={RED} stroke={INK} strokeWidth={3} />
        <T x={470} y={231} text="⚠ 事実確認は人間の仕事！" size={14.5} color="#fff" bold />
        <T x={175} y={228} text="存在しない出典を作ってしまうことも…" size={13} />
      </Svg>
    ),
  },
  rag: {
    caption: "答える前に資料を検索して、根拠ごとAIに渡す",
    render: () => (
      <Svg h={260} title="RAG（検索拡張生成）のしくみ図解">
        <B x={15} y={95} w={110} h={70} label="質問" />
        <AH x1={130} x2={165} y={130} />
        <B x={170} y={85} w={130} h={90} label={"資料を検索"} sub="社内資料・DB" fill={BLUE} color="#fff" />
        <AH x1={305} x2={340} y={130} />
        <B x={345} y={85} w={110} h={90} label={"AIに渡す"} sub="カンペつき" fill={YELLOW} />
        <AH x1={460} x2={495} y={130} />
        <B x={500} y={95} w={85} h={70} label={"根拠つき\n回答"} />
        <T x={300} y={225} text="資料を差し替えるだけで知識を更新できるのが強み" size={13} />
      </Svg>
    ),
  },
  "fine-tuning": {
    caption: "RAGは「カンペを渡す」、ファインチューニングは「特訓する」",
    render: () => (
      <Svg h={300} title="ファインチューニングとRAGの違いの図解">
        <T x={30} y={42} text="RAG：その場で資料を渡す" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={150} h={60} label="カンペ（資料）" fill={BLUE} color="#fff" />
        <AH x1={185} x2={295} y={85} label="その場で渡す" />
        <B x={300} y={55} w={120} h={60} label="AI" />
        <B x={460} y={55} w={110} h={60} label={"すぐ答えに\n反映"} />
        <AH x1={425} x2={455} y={85} />
        <T x={30} y={185} text="ファインチューニング：追加学習で体質を変える" size={15} color={INK} anchor="start" bold />
        <B x={30} y={198} w={150} h={60} label="追加の学習データ" />
        <AH x1={185} x2={295} y={228} label="特訓（再学習）" />
        <B x={300} y={198} w={120} h={60} label="AI 自体が変化" fill={YELLOW} />
        <AH x1={425} x2={455} y={228} />
        <B x={460} y={198} w={110} h={60} label={"口調・様式が\n安定"} />
      </Svg>
    ),
  },
  "ai-agent": {
    caption: "目標を渡すと、計画→実行→確認を自分で繰り返して完了させる",
    render: () => (
      <Svg h={290} title="AIエージェントのしくみ図解">
        <B x={20} y={110} w={130} h={70} label="目標" sub="「〜しておいて」" />
        <AH x1={155} x2={205} y={145} />
        <B x={210} y={95} w={180} h={100} label={"AIエージェント"} sub="計画 → ツール実行 → 確認" fill={YELLOW} />
        <path d="M 250 95 C 250 45, 350 45, 350 95" fill="none" stroke={INK} strokeWidth={3.5} />
        <polygon points="350,95 342,80 357,82" fill={INK} />
        <T x={300} y={38} text="自分で繰り返す" size={13} bold color={INK} />
        <AH x1={395} x2={445} y={145} />
        <B x={450} y={110} w={130} h={70} label="完了報告" fill={RED} color="#fff" />
        <T x={300} y={250} text="一問一答ではなく、複数ステップの仕事をまるごと任せられる" size={13} />
      </Svg>
    ),
  },
  mcp: {
    caption: "MCPが「共通の差し込み口」になって、AIと外部ツールをつなぐ",
    render: () => (
      <Svg h={300} title="MCP（Model Context Protocol）のしくみ図解">
        <B x={25} y={110} w={140} h={80} label="AI" sub="Claude など" fill={YELLOW} />
        <line x1={170} y1={150} x2={245} y2={150} stroke={INK} strokeWidth={3.5} />
        <B x={250} y={105} w={120} h={90} label="MCP" sub="共通規格" fill={RED} color="#fff" />
        <line x1={370} y1={150} x2={445} y2={70} stroke={INK} strokeWidth={3.5} />
        <line x1={370} y1={150} x2={445} y2={150} stroke={INK} strokeWidth={3.5} />
        <line x1={370} y1={150} x2={445} y2={230} stroke={INK} strokeWidth={3.5} />
        <B x={450} y={40} w={125} h={55} label="Figma" fill={BLUE} color="#fff" />
        <B x={450} y={123} w={125} h={55} label="データベース" fill={BLUE} color="#fff" />
        <B x={450} y={205} w={125} h={55} label="ドライブ" fill={BLUE} color="#fff" />
        <T x={207} y={135} text="⇄" size={20} color={INK} />
      </Svg>
    ),
  },
  "claude-code": {
    caption: "日本語で伝えると、実装・確認・修正まで進めてくれる",
    render: () => (
      <Svg h={260} title="Claude Codeのしくみ図解">
        <B x={20} y={95} w={160} h={80} label={"日本語で指示"} sub="「アプリ作って」" />
        <AH x1={185} x2={235} y={135} />
        <B x={240} y={85} w={170} h={100} label="Claude Code" sub="書く → 動かす → 直す" fill={RED} color="#fff" />
        <AH x1={415} x2={465} y={135} />
        <B x={470} y={95} w={115} h={80} label={"アプリ\n完成"} fill={YELLOW} />
        <T x={300} y={230} text="コードが書けなくても、アイデアを形にできる" size={13} />
      </Svg>
    ),
  },
  "vibe-coding": {
    caption: "「伝える→AIが作る→確かめる」のループでソフトウェアができていく",
    render: () => (
      <Svg h={280} title="バイブコーディングの図解">
        <B x={30} y={80} w={160} h={70} label={"イメージを\n伝える"} fill={YELLOW} />
        <AH x1={195} x2={245} y={115} />
        <B x={250} y={80} w={150} h={70} label="AIが実装" fill={RED} color="#fff" />
        <AH x1={405} x2={455} y={115} />
        <B x={460} y={80} w={120} h={70} label={"動きを\n確認"} />
        <path d="M 520 155 C 520 235, 110 235, 110 155" fill="none" stroke={INK} strokeWidth={3.5} />
        <polygon points="110,155 102,171 119,170" fill={INK} />
        <T x={315} y={240} text="「もっとこうして」と繰り返すだけ。コードは書かなくていい" size={13} />
      </Svg>
    ),
  },
  "image-generation-ai": {
    caption: "文章の指示が、数十秒で画像になる",
    render: () => (
      <Svg h={270} title="画像生成AIのしくみ図解">
        <B x={20} y={90} w={190} h={90} label={"テキストで指示"} sub="「夕焼けの街を走る猫」" />
        <AH x1={215} x2={265} y={135} />
        <B x={270} y={90} w={150} h={90} label={"画像生成AI"} sub="Midjourney など" fill={BLUE} color="#fff" />
        <AH x1={425} x2={475} y={135} />
        <g>
          <rect x={480} y={85} width={100} height={100} rx={10} fill={PAPER} stroke={INK} strokeWidth={3} />
          <circle cx={555} cy={112} r={12} fill={YELLOW} stroke={INK} strokeWidth={2.5} />
          <polygon points="490,170 520,130 540,155 552,142 572,170" fill={BLUE} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
        </g>
        <T x={300} y={235} text="たたき台づくりが速くなり、イメージ共有もかんたんに" size={13} />
      </Svg>
    ),
  },
  "ai-workflow": {
    caption: "工程ごとに「AIに任せる／人間が入る」を設計する",
    render: () => (
      <Svg h={280} title="AIワークフローの図解">
        <rect x={168} y={30} width={16} height={16} rx={4} fill={YELLOW} stroke={INK} strokeWidth={2} />
        <T x={192} y={43} text="= AIが担当" size={13} anchor="start" color={INK} />
        <rect x={298} y={30} width={16} height={16} rx={4} fill={PAPER} stroke={INK} strokeWidth={2} />
        <T x={322} y={43} text="= 人間が担当" size={13} anchor="start" color={INK} />
        <B x={15} y={95} w={100} h={75} label="収集" fill={YELLOW} />
        <AH x1={118} x2={131} y={132} />
        <B x={132} y={95} w={100} h={75} label="整理" fill={YELLOW} />
        <AH x1={235} x2={248} y={132} />
        <B x={249} y={95} w={100} h={75} label="たたき台" fill={YELLOW} />
        <AH x1={352} x2={365} y={132} />
        <B x={366} y={95} w={100} h={75} label="レビュー" />
        <AH x1={469} x2={482} y={132} />
        <B x={483} y={95} w={100} h={75} label="仕上げ" />
        <T x={300} y={225} text="単発の「AIに聞く」ではなく、流れ全体をデザインすると効果が跳ねる" size={13} />
      </Svg>
    ),
  },

  "machine-learning": {
    caption: "ルールを教えるのではなく、データからパターンを学ばせる",
    render: () => (
      <Svg h={300} title="機械学習のしくみ図解">
        <T x={30} y={40} text="従来：人間がルールを書く" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={190} h={60} label="ルールを書く" sub="「もし〇〇なら△△」" />
        <AH x1={225} x2={320} y={85} />
        <B x={325} y={55} w={120} h={60} label="判定" />
        <T x={30} y={185} text="機械学習：データから学ぶ" size={15} color={INK} anchor="start" bold />
        <B x={30} y={198} w={160} h={60} label="大量のデータ" fill={BLUE} color="#fff" />
        <AH x1={195} x2={280} y={228} label="学習" />
        <B x={285} y={198} w={160} h={60} label="パターンを発見" fill={YELLOW} />
        <AH x1={450} x2={480} y={228} />
        <B x={485} y={198} w={95} h={60} label="判定" />
      </Svg>
    ),
  },
  "deep-learning": {
    caption: "層を深く重ねるほど、複雑な特徴を捉えられる",
    render: () => (
      <Svg h={260} title="ディープラーニングのしくみ図解">
        <B x={15} y={90} w={105} h={70} label="入力" sub="画像など" />
        <AH x1={123} x2={148} y={125} />
        <B x={152} y={90} w={70} h={70} label="層" fill={YELLOW} />
        <AH x1={225} x2={247} y={125} />
        <B x={251} y={90} w={70} h={70} label="層" fill={YELLOW} />
        <AH x1={324} x2={346} y={125} />
        <B x={350} y={90} w={70} h={70} label="層" fill={YELLOW} />
        <AH x1={423} x2={448} y={125} />
        <B x={452} y={90} w={133} h={70} label="出力" sub="猫の確率 98%" />
        <T x={300} y={215} text="この「層の深さ」がディープの由来。深いほど複雑なパターンを学べる" size={13} />
      </Svg>
    ),
  },
  "neural-network": {
    caption: "無数のノードのつながりと「重み」の調整で学習する",
    render: () => (
      <Svg h={300} title="ニューラルネットワークのしくみ図解">
        <T x={90} y={38} text="入力" size={14} color={INK} bold />
        <T x={300} y={38} text="隠れ層（重みを調整）" size={14} color={INK} bold />
        <T x={505} y={38} text="出力" size={14} color={INK} bold />
        {[95, 165, 235].map((y) =>
          [70, 130, 190, 250].map((hy) => (
            <line key={`a${y}-${hy}`} x1={90} y1={y} x2={300} y2={hy} stroke={INK} strokeWidth={1.2} opacity={0.35} />
          ))
        )}
        {[70, 130, 190, 250].map((hy) =>
          [125, 205].map((oy) => (
            <line key={`b${hy}-${oy}`} x1={300} y1={hy} x2={505} y2={oy} stroke={INK} strokeWidth={1.2} opacity={0.35} />
          ))
        )}
        {[95, 165, 235].map((y) => (
          <C key={`i${y}`} cx={90} cy={y} />
        ))}
        {[70, 130, 190, 250].map((y) => (
          <C key={`h${y}`} cx={300} cy={y} fill={YELLOW} />
        ))}
        {[125, 205].map((y) => (
          <C key={`o${y}`} cx={505} cy={y} fill={RED} />
        ))}
      </Svg>
    ),
  },
  transformer: {
    caption: "文中のどの単語同士が関係するかに「注目」して意味を掴む",
    render: () => (
      <Svg h={260} title="トランスフォーマー（アテンション）のしくみ図解">
        <T x={300} y={45} text="アテンション＝単語同士の関係への「注目」" size={14} color={INK} bold />
        {["今日", "の", "天気", "は", "いい"].map((w, i) => (
          <B key={w} x={35 + i * 110} y={150} w={95} h={55} label={w} fill={i === 2 || i === 4 ? YELLOW : PAPER} />
        ))}
        <path d="M 522 148 C 480 70, 330 70, 288 148" fill="none" stroke={RED} strokeWidth={4} />
        <polygon points="288,148 284,130 300,134" fill={RED} />
        <T x={410} y={128} text="「いい」→「天気」に注目" size={12.5} color={RED} bold />
      </Svg>
    ),
  },
  token: {
    caption: "文章はトークンに刻まれて処理される。数＝料金と上限",
    render: () => (
      <Svg h={280} title="トークンのしくみ図解">
        <B x={150} y={40} w={300} h={55} label="「こんにちは、吉川です。」" />
        <AV x={300} y1={100} y2={135} label="トークンに分割" />
        {["こん", "にちは", "、", "吉川", "です", "。"].map((t, i) => (
          <B key={i} x={38 + i * 90} y={145} w={80} h={50} label={t} fill={YELLOW} />
        ))}
        <T x={300} y={240} text="この1つ1つがトークン。「何トークンまで」「◯トークンあたり◯円」の単位" size={13} />
      </Svg>
    ),
  },
  "context-window": {
    caption: "机に載る分だけ覚えていられる。あふれた分は忘れる",
    render: () => (
      <Svg h={300} title="コンテキストウィンドウのしくみ図解">
        <rect x={70} y={55} width={460} height={150} rx={12} fill={PAPER} stroke={INK} strokeWidth={3.5} />
        <T x={300} y={45} text="コンテキストウィンドウ（作業机の広さ）" size={14} color={INK} bold />
        <B x={95} y={90} w={125} h={60} label={"最初の指示"} fill={YELLOW} />
        <B x={240} y={90} w={120} h={60} label="資料" />
        <B x={380} y={90} w={125} h={60} label={"会話の続き"} />
        <AH x1={110} x2={60} y={245} />
        <B x={115} y={220} w={150} h={50} label="古いやり取り" dashed />
        <T x={425} y={250} text="机からあふれた情報は「忘れた」ように振る舞う" size={12} />
      </Svg>
    ),
  },
  embedding: {
    caption: "意味を数値にすると、「近い意味」を距離で探せる",
    render: () => (
      <Svg h={300} title="埋め込み（エンベディング）のしくみ図解">
        <B x={20} y={60} w={150} h={50} label="経費精算" />
        <B x={20} y={125} w={150} h={50} label={"立て替えの申請"} />
        <B x={20} y={190} w={150} h={50} label="猫の写真" />
        <AH x1={175} x2={225} y={150} />
        <B x={230} y={115} w={130} h={70} label={"数値に変換"} sub="ベクトル化" fill={YELLOW} />
        <AH x1={365} x2={405} y={150} />
        <rect x={415} y={55} width={170} height={200} rx={12} fill={PAPER} stroke={INK} strokeWidth={3} />
        <T x={500} y={45} text="意味の空間" size={13} color={INK} bold />
        <circle cx={465} cy={105} r={9} fill={RED} stroke={INK} strokeWidth={2.5} />
        <circle cx={490} cy={130} r={9} fill={RED} stroke={INK} strokeWidth={2.5} />
        <T x={478} y={85} text="経費・立替＝近い" size={11.5} />
        <circle cx={545} cy={225} r={9} fill={BLUE} stroke={INK} strokeWidth={2.5} />
        <T x={523} y={247} text="猫＝遠い" size={11.5} />
      </Svg>
    ),
  },
  "multimodal-ai": {
    caption: "テキストも画像も音声も、まとめて理解・生成できる",
    render: () => (
      <Svg h={300} title="マルチモーダルAIのしくみ図解">
        <B x={25} y={40} w={120} h={55} label="テキスト" />
        <B x={25} y={122} w={120} h={55} label="画像" fill={BLUE} color="#fff" />
        <B x={25} y={205} w={120} h={55} label="音声" />
        <line x1={148} y1={67} x2={245} y2={135} stroke={INK} strokeWidth={3.5} />
        <line x1={148} y1={150} x2={245} y2={150} stroke={INK} strokeWidth={3.5} />
        <line x1={148} y1={232} x2={245} y2={165} stroke={INK} strokeWidth={3.5} />
        <B x={250} y={110} w={140} h={80} label={"マルチモーダル\nAI"} fill={YELLOW} />
        <AH x1={395} x2={435} y={150} />
        <B x={440} y={110} w={145} h={80} label={"まとめて\n理解・生成"} />
      </Svg>
    ),
  },
  agi: {
    caption: "「1つだけ得意」から「人間のように何でも」へ",
    render: () => (
      <Svg h={300} title="AGI（汎用人工知能）の図解">
        <T x={30} y={42} text="いまのAI：特化型" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={165} h={60} label="翻訳が得意" />
        <B x={215} y={55} w={165} h={60} label="絵が得意" />
        <B x={400} y={55} w={165} h={60} label="対話が得意" />
        <T x={30} y={185} text="AGI：なんでもできる汎用型" size={15} color={INK} anchor="start" bold />
        <B x={30} y={198} w={535} h={70} label="初めての課題にも、人間のように柔軟に対応" fill={YELLOW} />
      </Svg>
    ),
  },
  singularity: {
    caption: "AIの進化曲線が人間を追い越すとされる転換点",
    render: () => (
      <Svg h={300} title="シンギュラリティの図解">
        <line x1={60} y1={250} x2={560} y2={250} stroke={INK} strokeWidth={3} />
        <line x1={60} y1={250} x2={60} y2={50} stroke={INK} strokeWidth={3} />
        <T x={555} y={272} text="時間 →" size={12.5} anchor="end" />
        <T x={52} y={45} text="知能" size={12.5} anchor="end" />
        <path d="M 60 195 L 540 175" stroke={INK} strokeWidth={3.5} strokeDasharray="8 6" fill="none" />
        <T x={165} y={178} text="人間の知能" size={13} color={INK} bold />
        <path d="M 60 245 C 260 235, 400 200, 470 70" stroke={RED} strokeWidth={4.5} fill="none" />
        <T x={330} y={232} text="AIの知能" size={13} color={RED} bold />
        <circle cx={409} cy={184} r={10} fill={YELLOW} stroke={INK} strokeWidth={3} />
        <T x={395} y={155} text="ここがシンギュラリティ" size={13} color={INK} bold anchor="end" />
      </Svg>
    ),
  },
  "ai-literacy": {
    caption: "「操作できる」ではなく、この4つがそろって「使える」",
    render: () => (
      <Svg h={300} title="AIリテラシーの4要素の図解">
        <B x={40} y={50} w={245} h={90} label={"① 見極める"} sub="何を任せて何を任せないか" fill={YELLOW} />
        <B x={315} y={50} w={245} h={90} label={"② 指示する"} sub="的確なプロンプトで伝える" />
        <B x={40} y={165} w={245} h={90} label={"③ 確かめる"} sub="鵜呑みにせず事実確認" />
        <B x={315} y={165} w={245} h={90} label={"④ 配慮する"} sub="権利・機密情報のリスク" fill={YELLOW} />
      </Svg>
    ),
  },
  "local-llm": {
    caption: "クラウドは外部に送信、ローカルは手元で完結",
    render: () => (
      <Svg h={300} title="ローカルLLMのしくみ図解">
        <T x={30} y={42} text="クラウドAI：データを外部に送る" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={120} h={60} label="PC" />
        <AH x1={155} x2={330} y={85} label="インターネット越しに送信" />
        <B x={335} y={55} w={230} h={60} label="クラウド上のAI" fill={BLUE} color="#fff" />
        <T x={30} y={185} text="ローカルLLM：手元で完結" size={15} color={INK} anchor="start" bold />
        <rect x={30} y={198} width={310} height={80} rx={12} fill={PAPER} stroke={INK} strokeWidth={3.5} />
        <T x={110} y={243} text="自分のPC・サーバー" size={13.5} color={INK} bold />
        <B x={205} y={213} w={115} h={50} label="AI" fill={YELLOW} />
        <T x={465} y={243} text="🔒 データが外に出ない" size={14} color={INK} bold />
      </Svg>
    ),
  },
  notebooklm: {
    caption: "渡した資料の中身「だけ」を根拠に、出典つきで答える",
    render: () => (
      <Svg h={260} title="NotebookLMのしくみ図解">
        <B x={20} y={90} w={160} h={80} label={"自分の資料"} sub="議事録・規程・PDF" fill={BLUE} color="#fff" />
        <AH x1={185} x2={235} y={130} label="読み込み" />
        <B x={240} y={85} w={150} h={90} label="NotebookLM" sub="資料の中だけ参照" fill={YELLOW} />
        <AH x1={395} x2={445} y={130} />
        <B x={450} y={90} w={135} h={80} label={"出典つきの\n回答"} />
        <T x={300} y={225} text="資料の外のことは答えないから、ハルシネーションが起きにくい" size={13} />
      </Svg>
    ),
  },
  "video-generation-ai": {
    caption: "テキストや画像から、動く映像を生成する",
    render: () => (
      <Svg h={280} title="動画生成AIのしくみ図解">
        <B x={25} y={60} w={135} h={55} label="テキスト指示" />
        <B x={25} y={145} w={135} h={55} label={"1枚の画像"} fill={BLUE} color="#fff" />
        <line x1={163} y1={87} x2={245} y2={120} stroke={INK} strokeWidth={3.5} />
        <line x1={163} y1={172} x2={245} y2={140} stroke={INK} strokeWidth={3.5} />
        <B x={250} y={95} w={140} h={70} label={"動画生成AI"} sub="Sora・Runway等" fill={YELLOW} />
        <AH x1={395} x2={430} y={130} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={438 + i * 50} y={100} width={44} height={60} rx={6} fill={PAPER} stroke={INK} strokeWidth={3} />
            <polygon points={`${452 + i * 50},${120} ${452 + i * 50},${140} ${470 + i * 50},${130}`} fill={RED} />
          </g>
        ))}
        <T x={510} y={185} text="連続するフレーム＝動画" size={12} />
      </Svg>
    ),
  },
  /* ————— 第3弾（2026-07）の図解 ————— */
  "deep-research": {
    caption: "即答ではなく「持ち帰って調べてから報告」してくれる",
    render: () => (
      <Svg h={300} title="ディープリサーチのしくみ図解">
        <T x={30} y={40} text="ふつうのチャット" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={130} h={55} label="質問" />
        <AH x1={165} x2={275} y={82} label="数秒" />
        <B x={280} y={55} w={140} h={55} label="即答" dashed />
        <T x={30} y={180} text="ディープリサーチ" size={15} color={INK} anchor="start" bold />
        <B x={30} y={195} w={110} h={60} label="質問" />
        <AH x1={145} x2={185} y={225} />
        <B x={190} y={185} w={170} h={80} label={"大量のWebを\n読み込む"} sub="数分〜数十分" fill={YELLOW} />
        <AH x1={365} x2={405} y={225} />
        <B x={410} y={195} w={165} h={60} label={"出典つき\nレポート"} fill={RED} color="#fff" />
      </Svg>
    ),
  },
  "reasoning-model": {
    caption: "「考える時間」を取るぶん、複雑な問題に強くなる",
    render: () => (
      <Svg h={300} title="推論モデルのしくみ図解">
        <T x={30} y={40} text="従来のLLM：反射で答える" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={130} h={55} label="質問" />
        <AH x1={165} x2={275} y={82} label="即答" />
        <B x={280} y={55} w={160} h={55} label="答え" dashed />
        <T x={30} y={180} text="推論モデル：考えてから答える" size={15} color={INK} anchor="start" bold />
        <B x={30} y={195} w={110} h={60} label="質問" />
        <AH x1={145} x2={185} y={225} />
        <B x={190} y={185} w={170} h={80} label={"頭の中で\n下書き・検算"} sub="思考の連鎖" fill={YELLOW} />
        <AH x1={365} x2={405} y={225} />
        <B x={410} y={195} w={165} h={60} label={"精度の高い\n答え"} fill={RED} color="#fff" />
      </Svg>
    ),
  },
  "ai-browser": {
    caption: "AIがタブを横断して読み、操作まで代行してくれる",
    render: () => (
      <Svg h={280} title="AIブラウザのしくみ図解">
        <B x={20} y={100} w={130} h={70} label={"ユーザー"} sub="「調べて比べて」" />
        <AH x1={155} x2={215} y={135} label="頼む" />
        <rect x={220} y={40} width={360} height={210} rx={12} fill={PAPER} stroke={INK} strokeWidth={3} />
        <T x={400} y={68} text="AIブラウザ" size={15} color={INK} bold />
        <B x={240} y={85} w={100} h={55} label="タブA" dashed />
        <B x={350} y={85} w={100} h={55} label="タブB" dashed />
        <B x={460} y={85} w={100} h={55} label="タブC" dashed />
        <B x={285} y={170} w={270} h={60} label={"AIが横断して読む・操作する"} fill={YELLOW} />
        <AV x={290} y1={143} y2={167} />
        <AV x={400} y1={143} y2={167} />
        <AV x={510} y1={143} y2={167} />
      </Svg>
    ),
  },
  "world-model": {
    caption: "言葉ではなく「世界がどう動くか」を頭の中に持つ",
    render: () => (
      <Svg h={260} title="ワールドモデルのしくみ図解">
        <B x={20} y={95} w={140} h={70} label={"いまの状況"} sub="カメラ・状態" />
        <AH x1={165} x2={225} y={130} />
        <B x={230} y={80} w={180} h={100} label={"ワールドモデル"} sub="頭の中で未来を再生" fill={YELLOW} />
        <AH x1={415} x2={475} y={130} />
        <B x={480} y={95} w={105} h={70} label={"少し先を\n予測"} />
        <T x={300} y={225} text="「落とせば落ちる」を知っているから、試さずに動ける" size={13} />
      </Svg>
    ),
  },
  "context-engineering": {
    caption: "答えの質は、指示文より「机の上に何を載せるか」で決まる",
    render: () => (
      <Svg h={290} title="コンテキストエンジニアリングの図解">
        <rect x={20} y={40} width={340} height={210} rx={12} fill={PAPER} stroke={INK} strokeWidth={3} />
        <T x={190} y={68} text="AIの作業机（コンテキスト）" size={15} color={INK} bold />
        <B x={40} y={85} w={140} h={60} label="指示" />
        <B x={200} y={85} w={140} h={60} label="資料" fill={BLUE} color="#fff" />
        <B x={40} y={160} w={140} h={60} label="これまでの流れ" />
        <B x={200} y={160} w={140} h={60} label="使えるツール" />
        <AH x1={365} x2={425} y={145} label="設計" />
        <B x={430} y={110} w={150} h={70} label={"質の高い\n答え"} fill={YELLOW} />
        <T x={300} y={275} text="何を載せ、何を片付けるか——それが設計の腕" size={13} />
      </Svg>
    ),
  },
  "ai-slop": {
    caption: "量産されたスロップの中で、確かな一皿の価値が上がる",
    render: () => (
      <Svg h={270} title="AIスロップの図解">
        <T x={30} y={40} text="AIで量産された低品質コンテンツ" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={120} h={50} label="量産記事" dashed />
        <B x={160} y={70} w={120} h={50} label="量産記事" dashed />
        <B x={290} y={52} w={120} h={50} label="量産画像" dashed />
        <B x={420} y={68} w={120} h={50} label="量産動画" dashed />
        <T x={300} y={155} text="⋯ネットにあふれて、探す側は疲れる⋯" size={13} />
        <B x={150} y={180} w={300} h={60} label={"一次情報・実体験・検証つき"} sub="価値はむしろ上がる" fill={YELLOW} />
      </Svg>
    ),
  },
  "system-prompt": {
    caption: "ユーザーには見えない「楽屋の指示」がAIの性格を決めている",
    render: () => (
      <Svg h={280} title="システムプロンプトのしくみ図解">
        <B x={40} y={40} w={520} h={70} label={"システムプロンプト（見えない指示）"} sub="役割・口調・禁止事項" dashed />
        <AV x={300} y1={113} y2={140} label="先に効く" />
        <B x={40} y={145} w={220} h={60} label={"ユーザーの入力"} />
        <AH x1={265} x2={315} y={175} />
        <B x={320} y={145} w={110} h={60} label="AI" fill={YELLOW} />
        <AH x1={435} x2={485} y={175} />
        <B x={490} y={145} w={90} h={60} label="答え" />
        <T x={300} y={250} text="丁寧語で話すのも、危険な質問を断るのも、楽屋での申し合わせ" size={13} />
      </Svg>
    ),
  },
  "prompt-injection": {
    caption: "読ませた文章の中の「隠れた指示」に、AIが釣られてしまう",
    render: () => (
      <Svg h={280} title="プロンプトインジェクションのしくみ図解">
        <B x={20} y={60} w={190} h={90} label={"Webページ・メール"} sub="⚠ 隠れた指示入り" dashed />
        <AH x1={215} x2={275} y={105} label="読ませる" />
        <B x={280} y={70} w={130} h={70} label="AI" sub="指示と文章の区別が苦手" fill={YELLOW} />
        <AH x1={415} x2={475} y={105} />
        <B x={480} y={70} w={105} h={70} label={"意図しない\n動作"} fill={RED} color="#fff" />
        <rect x={150} y={200} width={300} height={44} rx={22} fill={INK} />
        <T x={300} y={227} text="対策：強い権限を渡しすぎない＋人間の承認" size={13.5} color="#fff" bold />
      </Svg>
    ),
  },
  "shadow-ai": {
    caption: "「便利だから」が、会社の知らないところで事故になる",
    render: () => (
      <Svg h={300} title="シャドーAIの図解">
        <T x={30} y={40} text="公認ルート" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={130} h={55} label="社員" />
        <AH x1={165} x2={275} y={82} label="ルール内で" />
        <B x={280} y={55} w={180} h={55} label="会社公認のAI" fill={YELLOW} />
        <T x={30} y={180} text="シャドーAI" size={15} color={RED} anchor="start" bold />
        <B x={30} y={195} w={130} h={55} label="社員" />
        <AH x1={165} x2={275} y={222} label="こっそり" />
        <B x={280} y={195} w={150} h={55} label="個人契約のAI" dashed />
        <AH x1={435} x2={465} y={222} />
        <B x={470} y={195} w={110} h={55} label={"機密が\n社外へ"} fill={RED} color="#fff" />
      </Svg>
    ),
  },
  "ai-governance": {
    caption: "国 → 業界 → 社内。重なるルールが「安心して攻める」を支える",
    render: () => (
      <Svg h={290} title="AIガバナンスの図解">
        <rect x={30} y={30} width={540} height={230} rx={12} fill={PAPER} stroke={INK} strokeWidth={3} />
        <T x={300} y={58} text="国・地域のルール（EU AI法・日本のAI法など）" size={14} color={INK} bold />
        <rect x={70} y={75} width={460} height={165} rx={10} fill="#fff7dc" stroke={INK} strokeWidth={3} />
        <T x={300} y={102} text="業界・事業者ガイドライン" size={14} color={INK} bold />
        <rect x={110} y={120} width={380} height={100} rx={10} fill={YELLOW} stroke={INK} strokeWidth={3} />
        <T x={300} y={147} text="会社のAI利用ルール" size={14.5} color={INK} bold />
        <T x={300} y={172} text="入力していい情報／確認する人／使っていいツール" size={12.5} color={INK} />
        <T x={300} y={198} text="＝ AIと働くための「就業規則」" size={12.5} color={INK} />
      </Svg>
    ),
  },
  "ai-copyright": {
    caption: "「学習」と「生成・利用」は分けて考えるのが第一歩",
    render: () => (
      <Svg h={300} title="生成AIと著作権の図解">
        <T x={30} y={40} text="学習の段階" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={150} h={55} label="既存の作品" />
        <AH x1={185} x2={295} y={82} label="学習" />
        <B x={300} y={55} w={130} h={55} label="AI" fill={YELLOW} />
        <T x={455} y={78} text="日本では広く可" size={12.5} anchor="start" />
        <T x={455} y={94} text="※例外あり" size={12.5} anchor="start" />
        <T x={30} y={180} text="生成・利用の段階" size={15} color={INK} anchor="start" bold />
        <B x={30} y={195} w={130} h={55} label="生成物" />
        <AH x1={165} x2={275} y={222} label="類似＋依拠なら" />
        <B x={280} y={195} w={160} h={55} label={"著作権侵害の\nリスク"} fill={RED} color="#fff" />
        <T x={455} y={218} text="AI製でも" size={12.5} anchor="start" />
        <T x={455} y={234} text="侵害になりうる" size={12.5} anchor="start" />
      </Svg>
    ),
  },
  llmo: {
    caption: "「検索で上位に出る」から「AIの答えに引用される」へ",
    render: () => (
      <Svg h={300} title="LLMO（AI検索最適化）の図解">
        <T x={30} y={40} text="SEO：検索結果で選ばれる" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={130} h={55} label="ユーザー" />
        <AH x1={165} x2={245} y={82} label="検索" />
        <B x={250} y={55} w={150} h={55} label="検索エンジン" />
        <AH x1={405} x2={455} y={82} />
        <B x={460} y={55} w={110} h={55} label="サイト" />
        <T x={30} y={180} text="LLMO：AIの答えの中で引用される" size={15} color={INK} anchor="start" bold />
        <B x={30} y={195} w={130} h={55} label="ユーザー" />
        <AH x1={165} x2={245} y={222} label="質問" />
        <B x={250} y={195} w={150} h={55} label={"AIの答え"} sub="出典として引用" fill={YELLOW} />
        <AH x1={455} x2={405} y={222} label="良質な一次情報" />
        <B x={460} y={195} w={110} h={55} label="サイト" fill={RED} color="#fff" />
      </Svg>
    ),
  },
  "multi-agent": {
    caption: "リーダーが仕事を割り振る「AIのチーム制」",
    render: () => (
      <Svg h={310} title="マルチエージェントのしくみ図解">
        <B x={225} y={30} w={150} h={65} label={"リーダーAI"} sub="タスクを分解" fill={YELLOW} />
        <AV x={150} y1={98} y2={135} />
        <AV x={300} y1={98} y2={135} />
        <AV x={450} y1={98} y2={135} />
        <line x1={150} y1={98} x2={450} y2={98} stroke={INK} strokeWidth={3.5} />
        <B x={85} y={140} w={130} h={60} label="調査係" />
        <B x={235} y={140} w={130} h={60} label="執筆係" />
        <B x={385} y={140} w={130} h={60} label="チェック係" />
        <AV x={300} y1={205} y2={235} label="統合" />
        <B x={210} y={240} w={180} h={55} label="成果物" fill={RED} color="#fff" />
      </Svg>
    ),
  },
  distillation: {
    caption: "大きいモデルの「答え方」をお手本に、小さいモデルを育てる",
    render: () => (
      <Svg h={280} title="蒸留（知識蒸留）のしくみ図解">
        <B x={20} y={60} w={170} h={110} label={"大きいモデル"} sub="教師：賢いが重い" fill={BLUE} color="#fff" />
        <AH x1={195} x2={285} y={115} label="お手本を見せる" />
        <B x={290} y={75} w={150} h={80} label={"小さいモデル"} sub="生徒：軽い" fill={YELLOW} />
        <AH x1={445} x2={495} y={115} />
        <B x={500} y={75} w={85} h={80} label={"軽い\n速い\n安い"} />
        <T x={300} y={225} text="スマホで動くローカルLLMの多くは、この技術の恩恵" size={13} />
      </Svg>
    ),
  },

  /* ═══════ BATCH4（GSC起点の30語） ═══════ */
  prompt: {
    caption: "「目的・条件・形式」の3点セットで、答えの質が一段変わる",
    render: () => (
      <Svg h={280} title="プロンプトの図解">
        <B x={20} y={30} w={150} h={54} label="目的" sub="何のために" fill={YELLOW} />
        <B x={20} y={98} w={150} h={54} label="条件" sub="誰向け・制約" fill={YELLOW} />
        <B x={20} y={166} w={150} h={54} label="形式" sub="表で・3行で" fill={YELLOW} />
        <AH x1={175} x2={235} y={125} label="伝える" />
        <B x={240} y={85} w={140} h={90} label="AI" />
        <AH x1={385} x2={445} y={125} />
        <B x={450} y={85} w={130} h={90} label={"精度の高い\n答え"} fill={RED} color="#fff" />
        <T x={300} y={255} text="新人への仕事の頼み方と同じ。ふわっと頼むと、ふわっと返ってくる" size={13} />
      </Svg>
    ),
  },
  gpt: {
    caption: "名前の3語に、しくみが全部書いてある",
    render: () => (
      <Svg h={300} title="GPTの意味の図解">
        <B x={30} y={40} w={165} h={70} label="Generative" sub="生成する" fill={YELLOW} />
        <B x={218} y={40} w={165} h={70} label="Pre-trained" sub="事前に訓練済み" fill={YELLOW} />
        <B x={406} y={40} w={165} h={70} label="Transformer" sub="土台のしくみ" fill={YELLOW} />
        <AV x={300} y1={118} y2={165} />
        <B x={190} y={170} w={220} h={70} label="GPT" sub="文章を生むAIの系譜" fill={RED} color="#fff" />
        <T x={300} y={278} text="GPTがエンジン、ChatGPTはそれを載せた車" size={13.5} />
      </Svg>
    ),
  },
  parameter: {
    caption: "パラメータ＝AIの中の調整つまみ。数が「脳の大きさ」の目安",
    render: () => (
      <Svg h={270} title="パラメータの図解">
        <B x={40} y={60} w={180} h={110} label="7B" sub="つまみ70億個" />
        <B x={330} y={35} w={230} h={160} label="70B" sub="つまみ700億個" fill={YELLOW} />
        <T x={130} y={205} text="軽い・速い・安い" size={13} />
        <T x={445} y={225} text="賢い・重い・高い" size={13} />
        <T x={300} y={250} text="学習＝膨大なつまみを回して「良い答えが出る位置」を探すこと" size={12.5} />
      </Svg>
    ),
  },
  inference: {
    caption: "私たちが使っているのは、いつも「推論」のほう",
    render: () => (
      <Svg h={260} title="学習と推論の図解">
        <B x={30} y={60} w={220} h={100} label="学習（訓練）" sub="受験勉強。数ヶ月がかり" fill={BLUE} color="#fff" />
        <AH x1={255} x2={315} y={110} label="完成" />
        <B x={320} y={60} w={250} h={100} label="推論（本番）" sub="試験本番。質問に答える" fill={YELLOW} />
        <T x={300} y={205} text="会話してもモデルは学習しない。「使うたび賢くなる」は誤解" size={13} />
        <T x={300} y={232} text="AIサービスの料金は、ほぼ推論の計算コストで決まる" size={12.5} />
      </Svg>
    ),
  },
  "training-data": {
    caption: "AIは学習データの鏡。何を食べたかで性格が決まる",
    render: () => (
      <Svg h={280} title="学習データの図解">
        <B x={25} y={30} w={150} h={50} label="Webの文章" />
        <B x={25} y={92} w={150} h={50} label="書籍・論文" />
        <B x={25} y={154} w={150} h={50} label="画像・コード" />
        <AH x1={180} x2={240} y={115} label="食べる" />
        <B x={245} y={75} w={140} h={90} label="AI" fill={YELLOW} />
        <AH x1={390} x2={450} y={115} />
        <B x={455} y={75} w={125} h={90} label={"データの\n鏡"} sub="偏れば偏る" />
        <T x={300} y={250} text="データにない知識は答えられず、偏りはそのまま答えに出る" size={13} />
      </Svg>
    ),
  },
  "foundation-model": {
    caption: "巨大な土台をひとつ作り、上にいろいろな用途を載せる",
    render: () => (
      <Svg h={280} title="基盤モデルの図解">
        <B x={40} y={30} w={120} h={55} label="会話" />
        <B x={175} y={30} w={120} h={55} label="要約" />
        <B x={310} y={30} w={120} h={55} label="翻訳" />
        <B x={445} y={30} w={120} h={55} label="コード" />
        <AV x={300} y1={95} y2={135} label="ぜんぶ同じ土台の上" />
        <B x={90} y={140} w={420} h={80} label="基盤モデル" sub="GPT / Claude / Gemini…" fill={YELLOW} />
        <T x={300} y={258} text="ゼロから作る時代は終わり、「どの土台に何を載せるか」の時代へ" size={13} />
      </Svg>
    ),
  },
  gpu: {
    caption: "単純計算の同時こなし力が、AIの学習にぴったりだった",
    render: () => (
      <Svg h={290} title="GPUの図解">
        <B x={50} y={45} w={190} h={90} label="CPU" sub="優秀な社員 数人" />
        <B x={330} y={45} w={220} h={90} label="GPU" sub="計算部隊 数千人" fill={YELLOW} />
        <T x={145} y={165} text="順番に器用にこなす" size={13} />
        <T x={440} y={165} text="掛け算を一斉にこなす" size={13} />
        <AV x={440} y1={180} y2={215} />
        <B x={330} y={220} w={220} h={50} label="AIの学習・推論" fill={RED} color="#fff" />
        <T x={165} y={250} text="AI時代の「石油」。覇者はNVIDIA" size={13} />
      </Svg>
    ),
  },
  deepfake: {
    caption: "「見た・聞いた」がもう証拠にならない時代の自衛策",
    render: () => (
      <Svg h={270} title="ディープフェイクの図解">
        <B x={40} y={40} w={230} h={80} label={"本物そっくりの\n偽動画・偽音声"} fill={RED} color="#fff" />
        <AH x1={275} x2={335} y={80} label="届く" />
        <B x={340} y={40} w={220} h={80} label={"目と耳では\n見抜けない"} dashed />
        <AV x={450} y1={125} y2={165} />
        <B x={310} y={170} w={280} h={60} label="別ルートで本人確認" sub="お金の話は特に" fill={YELLOW} />
        <T x={165} y={205} text="「動画があるから本当」は卒業" size={13} />
      </Svg>
    ),
  },
  openai: {
    caption: "ChatGPTで生成AIブームに火を付けた張本人",
    render: () => (
      <Svg h={270} title="OpenAIの図解">
        <B x={200} y={30} w={200} h={70} label="OpenAI" sub="2015年〜 米国" fill={YELLOW} />
        <AV x={150} y1={105} y2={145} />
        <AV x={300} y1={105} y2={145} />
        <AV x={450} y1={105} y2={145} />
        <B x={75} y={150} w={150} h={60} label="ChatGPT" sub="会話" />
        <B x={240} y={150} w={120} h={60} label="DALL·E" sub="画像" />
        <B x={375} y={150} w={150} h={60} label="Sora" sub="動画" />
        <T x={300} y={248} text="Microsoftと提携。Copilotのエンジンにも採用" size={13} />
      </Svg>
    ),
  },
  anthropic: {
    caption: "「安全に、強く」を掲げるClaudeの生みの親",
    render: () => (
      <Svg h={270} title="Anthropicの図解">
        <B x={190} y={30} w={220} h={70} label="Anthropic" sub="安全性重視のAI企業" fill={YELLOW} />
        <AV x={150} y1={105} y2={145} />
        <AV x={300} y1={105} y2={145} />
        <AV x={450} y1={105} y2={145} />
        <B x={70} y={150} w={160} h={60} label="Claude" sub="チャットAI" />
        <B x={245} y={150} w={170} h={60} label="Claude Code" sub="コーディング" />
        <B x={430} y={150} w={110} h={60} label="MCP" sub="接続規格" />
        <T x={300} y={248} text="このサイトもほぼClaude Code製" size={13} />
      </Svg>
    ),
  },
  "zero-shot": {
    caption: "ズレたら例を見せる。それだけで出力が揃う",
    render: () => (
      <Svg h={300} title="ゼロショットとフューショットの図解">
        <T x={30} y={40} text="ゼロショット" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={240} h={60} label="「要約して」" sub="お手本0個でいきなり" />
        <T x={330} y={40} text="フューショット" size={15} color={INK} anchor="start" bold />
        <B x={330} y={55} w={240} h={60} label={"例1→ 例2→ 本番"} sub="お手本を見せてから" fill={YELLOW} />
        <AV x={150} y1={122} y2={162} />
        <AV x={450} y1={122} y2={162} />
        <B x={30} y={167} w={240} h={55} label="形式がブレがち" dashed />
        <B x={330} y={167} w={240} h={55} label="形式ピタッと揃う" fill={RED} color="#fff" />
        <T x={300} y={268} text="理想の出力例を1つ貼るのが、長い説明より速くて確実" size={13} />
      </Svg>
    ),
  },
  "chain-of-thought": {
    caption: "途中式を書かせると、AIも計算ミスが減る",
    render: () => (
      <Svg h={290} title="チェーンオブソートの図解">
        <B x={30} y={40} w={160} h={60} label="質問" />
        <AH x1={195} x2={250} y={70} />
        <B x={255} y={40} w={130} h={60} label="即答" dashed />
        <T x={480} y={78} text="→ ミスしがち" size={14} color={INK} />
        <B x={30} y={140} w={160} h={60} label="質問" />
        <AH x1={195} x2={250} y={170} />
        <B x={255} y={140} w={230} h={60} label={"考える過程を\n順番に書く"} fill={YELLOW} />
        <T x={545} y={178} text="→ 正答率UP" size={14} color={INK} anchor="end" />
        <T x={300} y={260} text="この知見をモデルに組み込んだのが「推論モデル」" size={13} />
      </Svg>
    ),
  },
  "reinforcement-learning": {
    caption: "正解を教えず、ご褒美で行動を磨いていく",
    render: () => (
      <Svg h={290} title="強化学習の図解">
        <B x={60} y={50} w={160} h={70} label="AI" sub="やってみる" fill={YELLOW} />
        <AH x1={225} x2={365} y={85} label="行動" />
        <B x={370} y={50} w={170} h={70} label="環境" sub="ゲーム・現実" />
        <line x1={455} y1={125} x2={455} y2={190} stroke={INK} strokeWidth={3.5} />
        <line x1={455} y1={190} x2={150} y2={190} stroke={INK} strokeWidth={3.5} />
        <AV x={150} y1={190} y2={130} />
        <T x={300} y={182} text="報酬（うまくいったらご褒美）" size={13} color={INK} />
        <T x={300} y={245} text="試行錯誤の果てに、人間が教えていない一手を見つけることも" size={13} />
      </Svg>
    ),
  },
  rlhf: {
    caption: "人間の「こっちが好き」をご褒美にして調教する",
    render: () => (
      <Svg h={290} title="RLHFの図解">
        <B x={30} y={40} w={130} h={55} label="答えA" />
        <B x={30} y={110} w={130} h={55} label="答えB" />
        <AH x1={165} x2={225} y={105} label="比べる" />
        <B x={230} y={70} w={150} h={70} label="人間" sub="Aが好み！" fill={YELLOW} />
        <AH x1={385} x2={445} y={105} label="報酬に" />
        <B x={450} y={70} w={130} h={70} label={"AIを調教"} fill={RED} color="#fff" />
        <T x={300} y={230} text="ChatGPTが「感じのいいAI」になれた立役者" size={13.5} />
        <T x={300} y={258} text="副作用: 好かれようとしてお世辞が増える" size={12.5} />
      </Svg>
    ),
  },
  overfitting: {
    caption: "過去問だけ完璧な受験生は、本番で崩れる",
    render: () => (
      <Svg h={280} title="過学習の図解">
        <B x={45} y={45} w={220} h={70} label="学習データ" sub="過去問" fill={YELLOW} />
        <B x={335} y={45} w={220} h={70} label="初見のデータ" sub="本番の問題" />
        <AV x={155} y1={120} y2={160} />
        <AV x={445} y1={120} y2={160} />
        <B x={45} y={165} w={220} h={55} label="正答率 100点" />
        <B x={335} y={165} w={220} h={55} label="正答率 50点…" fill={RED} color="#fff" />
        <T x={300} y={255} text="パターンではなく「たまたま」まで丸暗記してしまうのが原因" size={13} />
      </Svg>
    ),
  },
  "supervised-learning": {
    caption: "正解ラベル付きで学ぶか、正解なしで構造を見つけるか",
    render: () => (
      <Svg h={300} title="教師あり学習と教師なし学習の図解">
        <T x={30} y={40} text="教師あり学習" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={250} h={65} label={"問題＋正解のセット"} sub="この画像は猫、これは犬…" fill={YELLOW} />
        <AV x={155} y1={127} y2={165} />
        <B x={30} y={170} w={250} h={55} label="分類・予測を覚える" />
        <T x={330} y={40} text="教師なし学習" size={15} color={INK} anchor="start" bold />
        <B x={330} y={55} w={240} h={65} label={"正解なしのデータ"} sub="ラベルなしの山" />
        <AV x={450} y1={127} y2={165} />
        <B x={330} y={170} w={240} h={55} label="グループを自力発見" />
        <T x={300} y={268} text="LLMは「次の単語当て」を自動生成して学ぶ、いいとこ取り方式" size={12.5} />
      </Svg>
    ),
  },
  lora: {
    caption: "本体は凍結、小さな差分パーツだけを追加学習",
    render: () => (
      <Svg h={270} title="LoRAの図解">
        <B x={60} y={60} w={280} h={120} label={"巨大モデル本体"} sub="凍結（そのまま）" />
        <B x={370} y={85} w={170} h={70} label="LoRA" sub="小さなアダプタ" fill={YELLOW} />
        <AH x1={365} x2={345} y={120} />
        <T x={300} y={225} text="ギター本体は改造せず、エフェクターを足す感覚" size={13.5} />
        <T x={300} y={250} text="数十MBで絵柄・キャラ・口調を後付けできる" size={12.5} />
      </Svg>
    ),
  },
  quantization: {
    caption: "精度を少し削って、サイズと計算量を数分の1に",
    render: () => (
      <Svg h={270} title="量子化の図解">
        <B x={40} y={50} w={230} h={110} label={"元のモデル"} sub="小数点16桁の精密さ" />
        <AH x1={275} x2={335} y={105} label="丸める" />
        <B x={340} y={70} w={160} h={70} label={"量子化版"} sub="4桁くらいに" fill={YELLOW} />
        <T x={300} y={205} text="WAV→MP3と同じ発想。質は少し落ちるが劇的に軽い" size={13.5} />
        <T x={300} y={232} text="巨大モデルが家庭のPCで動くのは、たいていコレのおかげ" size={12.5} />
      </Svg>
    ),
  },
  alignment: {
    caption: "賢さの方向を、人間の意図に「揃える」",
    render: () => (
      <Svg h={280} title="アライメントの図解">
        <B x={40} y={45} w={220} h={70} label={"AIの最適化"} sub="言われたことを字義どおり" />
        <B x={340} y={45} w={220} h={70} label={"人間の意図"} sub="行間・常識・価値観" fill={YELLOW} />
        <AH x1={265} x2={335} y={80} label="揃える" />
        <B x={150} y={160} w={300} h={60} label="安全で役に立つAI" fill={RED} color="#fff" />
        <AV x={300} y1={120} y2={155} />
        <T x={300} y={255} text="「テストで高得点を取れ」→カンニング、を防ぐしつけの技術" size={13} />
      </Svg>
    ),
  },
  benchmark: {
    caption: "AIたちの共通テスト。ただし過信は禁物",
    render: () => (
      <Svg h={280} title="ベンチマークの図解">
        <B x={30} y={40} w={130} h={55} label="モデルA" />
        <B x={30} y={105} w={130} h={55} label="モデルB" />
        <B x={30} y={170} w={130} h={55} label="モデルC" />
        <AH x1={165} x2={230} y={132} label="受験" />
        <B x={235} y={95} w={170} h={75} label={"共通テスト"} sub="数学・コード・知識" fill={YELLOW} />
        <AH x1={410} x2={465} y={132} />
        <B x={470} y={95} w={110} h={75} label={"スコア\n比較"} />
        <T x={300} y={258} text="過去問混入や対策済みの「自己ベスト」もある。最後は自分の用途で試す" size={12.5} />
      </Svg>
    ),
  },
  cursor: {
    caption: "エディタの中にAIが同居する「一緒に書く」体験",
    render: () => (
      <Svg h={270} title="Cursorの図解">
        <B x={50} y={50} w={280} h={120} label={"コードエディタ"} sub="VS Code系の見た目" />
        <B x={110} y={95} w={160} h={55} label="AIが同居" fill={YELLOW} />
        <B x={390} y={75} w={160} h={70} label={"人間"} sub="Tabで提案を採用" />
        <AH x1={335} x2={385} y={110} />
        <T x={300} y={225} text="エージェント型（任せて待つ）に対して、エディタ型（隣で一緒に書く）" size={12.5} />
      </Svg>
    ),
  },
  "coding-agent": {
    caption: "書く→動かす→直すのループを自分で回して完成まで",
    render: () => (
      <Svg h={290} title="コーディングエージェントの図解">
        <B x={30} y={70} w={150} h={70} label={"人間の指示"} sub="このアプリ作って" fill={YELLOW} />
        <AH x1={185} x2={240} y={105} />
        <B x={245} y={40} w={130} h={50} label="書く" />
        <B x={245} y={100} w={130} h={50} label="実行する" />
        <B x={245} y={160} w={130} h={50} label="直す" />
        <T x={385} y={110} text="⟳ 自走" size={15} color={INK} anchor="start" bold />
        <AH x1={445} x2={495} y={105} />
        <B x={470} y={70} w={110} h={70} label="完成" fill={RED} color="#fff" />
        <T x={300} y={262} text="人間の仕事は「何を作るか決める」と「レビュー」に変わる" size={13} />
      </Svg>
    ),
  },
  dify: {
    caption: "ブロックを線でつなぐだけでAIアプリの流れを作れる",
    render: () => (
      <Svg h={260} title="Difyの図解">
        <B x={25} y={70} w={125} h={70} label="質問受付" />
        <AH x1={155} x2={195} y={105} />
        <B x={200} y={70} w={130} h={70} label="資料を検索" fill={YELLOW} />
        <AH x1={335} x2={375} y={105} />
        <B x={380} y={70} w={100} h={70} label="LLM" fill={YELLOW} />
        <AH x1={485} x2={520} y={105} />
        <B x={525} y={70} w={55} h={70} label="回答" />
        <T x={300} y={195} text="プログラミングなしでRAGやエージェントを組める" size={13.5} />
        <T x={300} y={222} text="業務部門が試作→当たったら本実装、の分業が広がる" size={12.5} />
      </Svg>
    ),
  },
  "stable-diffusion": {
    caption: "ノイズから少しずつ絵を彫り出す「拡散モデル」",
    render: () => (
      <Svg h={260} title="Stable Diffusionの図解">
        <B x={30} y={60} w={150} h={90} label={"ノイズ"} sub="砂嵐" />
        <AH x1={185} x2={235} y={105} />
        <B x={240} y={60} w={150} h={90} label={"ぼんやり"} sub="形が見えてくる" fill={YELLOW} />
        <AH x1={395} x2={445} y={105} />
        <B x={450} y={60} w={130} h={90} label="完成の絵" fill={RED} color="#fff" />
        <T x={300} y={200} text="モデル自体が公開され、誰でも改造・再配布できたことが革命" size={13} />
      </Svg>
    ),
  },
  grok: {
    caption: "X（旧Twitter）と一体化した「いま」に強いAI",
    render: () => (
      <Svg h={260} title="Grokの図解">
        <B x={60} y={60} w={200} h={90} label="X" sub="いまの投稿・話題" fill={BLUE} color="#fff" />
        <AH x1={265} x2={330} y={90} label="リアルタイム" />
        <AH x1={330} x2={265} y={125} />
        <B x={335} y={60} w={200} h={90} label="Grok" sub="xAIのチャットAI" fill={YELLOW} />
        <T x={300} y={200} text="「今タイムラインで起きていること」への強さが売り" size={13.5} />
        <T x={300} y={227} text="規制の緩さゆえの物議も多く、企業利用は慎重に" size={12.5} />
      </Svg>
    ),
  },
  llama: {
    caption: "「もらって育てる」オープンAI文化の土台",
    render: () => (
      <Svg h={280} title="Llamaの図解">
        <B x={180} y={35} w={240} h={70} label="Llama" sub="Metaが無料公開" fill={YELLOW} />
        <AV x={150} y1={110} y2={150} />
        <AV x={300} y1={110} y2={150} />
        <AV x={450} y1={110} y2={150} />
        <B x={65} y={155} w={170} h={60} label={"自社サーバー\nで動かす"} />
        <B x={250} y={155} w={130} h={60} label={"業界特化に\n改造"} />
        <B x={395} y={155} w={160} h={60} label={"派生モデルを\n公開"} />
        <T x={300} y={255} text="狙いは生態系戦略。「オープン対クローズド」がAI業界の対立軸" size={12.5} />
      </Svg>
    ),
  },
  "music-generation-ai": {
    caption: "雑な注文から、ボーカル入りの完成曲まで数十秒",
    render: () => (
      <Svg h={260} title="音楽生成AIの図解">
        <B x={30} y={55} w={220} h={95} label={"「昭和歌謡風で\n雨の火曜日の曲」"} sub="ことばで注文" />
        <AH x1={255} x2={320} y={100} label="数十秒" />
        <B x={325} y={55} w={250} h={95} label={"完成曲"} sub="歌声＋伴奏＋ミックス" fill={YELLOW} />
        <T x={300} y={200} text="SunoやUdioが代表格。BGMやオリジナル曲づくりが個人の手に" size={13} />
        <T x={300} y={227} text="学習データの著作権をめぐる訴訟も進行中。商用は規約確認を" size={12.5} />
      </Svg>
    ),
  },
  "voice-ai": {
    caption: "聞き取る「耳」と、話す「口」。AIの音声インターフェース",
    render: () => (
      <Svg h={280} title="音声AIの図解">
        <B x={40} y={45} w={230} h={75} label={"音声認識"} sub="声→文字（AIの耳）" fill={YELLOW} />
        <B x={330} y={45} w={230} h={75} label={"音声合成"} sub="文字→声（AIの口）" fill={YELLOW} />
        <AV x={155} y1={125} y2={160} />
        <AV x={445} y1={125} y2={160} />
        <B x={40} y={165} w={230} h={55} label="議事録・文字起こし" />
        <B x={330} y={165} w={230} h={55} label="読み上げ・AI通話" />
        <T x={300} y={258} text="数秒のサンプルで本人そっくりの声も作れる時代。声も証拠にならない" size={12} />
      </Svg>
    ),
  },
  "edge-ai": {
    caption: "クラウドに送らず、手元の機器の中でAIが考える",
    render: () => (
      <Svg h={290} title="エッジAIの図解">
        <T x={30} y={40} text="クラウドAI" size={15} color={INK} anchor="start" bold />
        <B x={30} y={55} w={240} h={60} label={"端末 ⇄ 遠くのサーバー"} sub="往復のぶん遅延・通信費" dashed />
        <T x={330} y={40} text="エッジAI" size={15} color={INK} anchor="start" bold />
        <B x={330} y={55} w={240} h={60} label={"端末の中で完結"} sub="速い・オフラインOK" fill={YELLOW} />
        <B x={330} y={140} w={240} h={55} label={"データが外に出ない"} fill={RED} color="#fff" />
        <AV x={450} y1={122} y2={135} />
        <T x={300} y={250} text="スマホの通訳モードや「AI PC」の正体。NPUという専用チップが担う" size={12.5} />
      </Svg>
    ),
  },
  "physical-ai": {
    caption: "画面の中のAIから、身体を持って働くAIへ",
    render: () => (
      <Svg h={280} title="フィジカルAIの図解">
        <B x={40} y={50} w={220} h={80} label={"これまでのAI"} sub="言葉と画面の世界" />
        <AH x1={265} x2={335} y={90} label="次の波" />
        <B x={340} y={50} w={220} h={80} label={"フィジカルAI"} sub="重力・摩擦のある現実" fill={YELLOW} />
        <B x={40} y={165} w={160} h={55} label="工場ロボット" />
        <B x={215} y={165} w={170} h={55} label="自動運転" />
        <B x={400} y={165} w={160} h={55} label="人型ロボット" />
        <T x={300} y={258} text="物理世界の常識（ワールドモデル）が次の主戦場" size={13} />
      </Svg>
    ),
  },
  "gpt-6": {
    caption: "同じGPT-6 Astraでも、プランによって入口が違う",
    render: () => (
      <Svg h={300} title="GPT-6 Astraの入口の図解">
        <B x={58} y={30} w={485} h={70} label={"GPT-6 Astra"} sub="2026年9月の最上位" fill={YELLOW} />
        <AV x={138} y1={105} y2={150} />
        <AV x={313} y1={105} y2={150} />
        <AV x={475} y1={105} y2={150} />
        <B x={58} y={155} w={160} h={80} label={"チャット\n（GPT-6 Pro）"} sub="Pro以上・週の回数制限" />
        <B x={233} y={155} w={160} h={80} label={"Work・Codex"} sub="Plusはここが入口" />
        <B x={408} y={155} w={135} h={80} label={"API"} sub="従量課金" />
        <T x={300} y={272} text="普段使いはGPT-5.6系のまま。最上位は「ここぞ」で呼ぶ" size={14} />
      </Svg>
    ),
  },
  "claude-fable": {
    caption: "Opusの上に新設された階級。FableとMythosは同じモデルで安全対策だけ違う",
    render: () => (
      <Svg h={320} title="Claude Fable／Mythosの位置づけ図解">
        <B x={30} y={210} w={120} h={50} label="Haiku" sub="速い・安い" />
        <B x={30} y={150} w={150} h={50} label="Sonnet" sub="バランス" />
        <B x={30} y={90} w={180} h={50} label="Opus" sub="従来の最上位" />
        <B x={30} y={30} w={210} h={50} label="Fable（新階級）" sub="その上へ" fill={YELLOW} />
        <AH x1={245} x2={315} y={55} label="同じモデル" />
        <B x={320} y={30} w={250} h={60} label={"Fable＝一般提供"} sub="強い安全対策つき" fill={RED} color="#fff" />
        <B x={320} y={110} w={250} h={60} label={"Mythos＝審査制"} sub="サイバー・生命科学の業務向け" dashed />
        <T x={445} y={205} text="違いは安全対策の強さだけ" size={13.5} />
        <T x={300} y={295} text="利用枠は別建て：Pro=クレジット制／Max=週上限の50%まで" size={13.5} />
      </Svg>
    ),
  },
  "gemini-omni": {
    caption: "生成して終わりではなく、「伸ばす・磨く」編集までできるようになった",
    render: () => (
      <Svg h={280} title="Gemini Omniの動画生成の図解">
        <B x={20} y={95} w={140} h={70} label="プロンプト" sub="「こんな動画を」" />
        <AH x1={165} x2={225} y={130} />
        <B x={230} y={85} w={150} h={90} label={"Gemini\nOmni 1.1"} fill={YELLOW} />
        <AH x1={385} x2={445} y={60} />
        <AH x1={385} x2={445} y={130} />
        <AH x1={385} x2={445} y={200} />
        <B x={450} y={35} w={135} h={50} label="4Kに拡大" />
        <B x={450} y={105} w={135} h={50} label={"続きを生成"} sub="最大40秒" />
        <B x={450} y={175} w={135} h={50} label={"キャラを維持"} />
        <T x={300} y={258} text="動画生成は3社の中の一番手。本格利用はAI Ultraが中心" size={14} />
      </Svg>
    ),
  },
  "frontier-model": {
    caption: "最先端の2強は、価格が同じで得意分野が分かれる接戦",
    render: () => (
      <Svg h={310} title="フロンティアモデルの勢力図の図解">
        <B x={40} y={30} w={230} h={65} label={"GPT-6 Astra"} sub="OpenAI" />
        <B x={330} y={30} w={230} h={65} label={"Claude Fable 5.1"} sub="Anthropic" />
        <T x={300} y={68} text="VS" size={18} color={INK} bold />
        <B x={40} y={125} w={230} h={60} label={"数学・科学・PC操作"} sub="共通ベンチマークで優勢" fill={YELLOW} />
        <B x={330} y={125} w={230} h={60} label={"エージェント型コーディング"} sub="独立系指標で僅差の首位" fill={YELLOW} />
        <B x={135} y={210} w={330} h={50} label={"API価格は両者同じ"} sub="入力$10／出力$50（100万トークン）" fill={RED} color="#fff" />
        <T x={300} y={290} text="「どちらが最強」より「どこで使うか」で選ぶ" size={14} />
      </Svg>
    ),
  },
  "trusted-access": {
    caption: "全開放でも全封印でもなく、審査を通った相手にだけ開ける",
    render: () => (
      <Svg h={300} title="トラステッドアクセスのしくみ図解">
        <B x={20} y={40} w={150} h={70} label={"一般ユーザー"} />
        <B x={20} y={180} w={150} h={70} label={"審査を通った\n組織"} sub="正当な業務あり" />
        <AH x1={175} x2={250} y={75} />
        <AH x1={175} x2={250} y={215} label="審査" />
        <B x={255} y={40} w={170} h={70} label={"標準版"} sub="危険な依頼は断る" fill={YELLOW} />
        <B x={255} y={180} w={170} h={70} label={"緩和版"} sub="Daybreak／Mythos" fill={RED} color="#fff" />
        <T x={455} y={70} text="✕ 高度な能力は" size={13.5} color={RED} anchor="start" bold />
        <T x={455} y={90} text="ここでは開かない" size={13.5} color={RED} anchor="start" bold />
        <AH x1={430} x2={460} y={215} />
        <B x={465} y={180} w={120} h={70} label={"高度な\n能力"} dashed />
        <T x={300} y={285} text="OpenAIもAnthropicも2026年に採用した新方式" size={14} />
      </Svg>
    ),
  },
  "ai-glasses": {
    caption: "視界と両手を自由にしたままAIを使える。スマホの置き換えではなく補助",
    render: () => (
      <Svg h={300} title="AIグラスのしくみ図解">
        <B x={10} y={115} w={130} h={70} label={"目の前の光景"} sub="見て・聞いている" />
        <AH x1={145} x2={225} y={150} label="そのまま入力" />
        <B x={230} y={100} w={150} h={100} label={"AIグラス"} sub="カメラ＋マイク＋AI" fill={YELLOW} />
        <AH x1={385} x2={445} y={55} />
        <AH x1={385} x2={445} y={120} />
        <AH x1={385} x2={445} y={180} />
        <AH x1={385} x2={445} y={245} />
        <B x={450} y={30} w={130} h={50} label="見て質問" />
        <B x={450} y={95} w={130} h={50} label="翻訳" />
        <B x={450} y={155} w={130} h={50} label={"撮影"} sub="ハンズフリー" />
        <B x={450} y={220} w={130} h={50} label="音楽・通話" />
      </Svg>
    ),
  },
  "ai-bubble": {
    caption: "「AIは無価値」論ではなく「投資ペースは速すぎないか」論",
    render: () => (
      <Svg h={305} title="AIバブル論争の構図の図解">
        <B x={30} y={30} w={260} h={130} label={"流れ込むお金"} sub="データセンター・GPU・株価" fill={YELLOW} />
        <B x={360} y={75} w={200} h={60} label={"AIが生む利益"} sub="まだ小さい" dashed />
        <AH x1={295} x2={355} y={105} label="ギャップ" />
        <AV x={160} y1={165} y2={195} />
        <AV x={460} y1={140} y2={195} />
        <B x={95} y={200} w={410} h={55} label={"バブル論争"} sub="需要が追いつくのか、先走りすぎか" fill={RED} color="#fff" />
        <T x={300} y={290} text="ITバブルの教訓：株価が崩れても、技術とインフラは残る" size={13.5} />
      </Svg>
    ),
  },
  kimi: {
    caption: "重みが公開されているから「どこで動かすか」を自分で選べる",
    render: () => (
      <Svg h={290} title="Kimi（オープンウェイトモデル）の使い方の図解">
        <B x={100} y={25} w={400} h={60} label={"Kimi K2"} sub="オープンウェイト＝モデルの中身（重み）を公開" fill={YELLOW} />
        <AV x={165} y1={90} y2={130} />
        <AV x={435} y1={90} y2={130} />
        <B x={40} y={135} w={250} h={85} label={"公式アプリ・API"} sub="手軽で安いが、データは開発元へ" />
        <B x={310} y={135} w={250} h={85} label={"自社サーバーで動かす"} sub="データは外に出ない" />
        <T x={300} y={255} text="機密データを扱うなら右。これはAPI専用の商用モデルにはない選択肢" size={13.5} />
      </Svg>
    ),
  },
  "humanoid-robot": {
    caption: "環境が管理されている場所ほど早く実用化する。家庭は最後",
    render: () => (
      <Svg h={310} title="ヒューマノイドロボットの構成と実用の順番の図解">
        <B x={40} y={30} w={240} h={65} label={"頭脳：生成AI"} sub="見て・聞いて・考える" />
        <B x={320} y={30} w={240} h={65} label={"体：人型"} sub="人間仕様の環境で働ける" />
        <T x={300} y={68} text="＋" size={22} color={INK} bold />
        <AV x={300} y1={100} y2={135} />
        <B x={155} y={140} w={290} h={55} label={"ヒューマノイドロボット"} fill={YELLOW} />
        <AV x={300} y1={200} y2={230} label="実用の順番" />
        <B x={30} y={235} w={160} h={55} label={"工場・倉庫"} sub="いまここ" />
        <AH x1={195} x2={235} y={262} />
        <B x={240} y={235} w={150} h={55} label={"店舗・施設"} />
        <AH x1={395} x2={435} y={262} />
        <B x={440} y={235} w={130} h={55} label={"家庭"} sub="最後" />
      </Svg>
    ),
  },
  "claude-cowork": {
    caption: "チャット（Claude）＝相談相手、Cowork＝手を動かす同僚",
    render: () => (
      <Svg h={270} title="Claude Coworkの位置づけ図解">
        <B x={100} y={25} w={400} h={60} label={"自律作業エンジン"} sub="ファイルを開き、手を動かし、納品まで" fill={YELLOW} />
        <AV x={165} y1={90} y2={130} />
        <AV x={435} y1={90} y2={130} />
        <B x={40} y={135} w={250} h={85} label={"Claude Code"} sub="エンジニア向け・ターミナル" />
        <B x={310} y={135} w={250} h={85} label={"Cowork"} sub="みんなの実作業・デスクトップ" fill={RED} color="#fff" />
        <T x={300} y={252} text="同じ「働くAI」の能力を、コードを書かない人の仕事へ" size={13.5} />
      </Svg>
    ),
  },
  "pacing-the-frontier": {
    caption: "できることから：1社の自主対応→業界の申し合わせ→国家間協調へ",
    render: () => (
      <Svg h={345} title="Pacing the Frontier（3段階のペース調整案）の図解">
        <B x={100} y={20} w={400} h={75} label={"① 外部評価者に\n常時アクセス"} sub="バッジ・端末・社員なみの権限で検証" fill={YELLOW} />
        <AV x={300} y1={95} y2={130} label="実現できたら次へ" />
        <B x={100} y={135} w={400} h={75} label={"② 業界内の申し合わせ"} sub="民主主義国の主要AI企業で安全基準を共通化" />
        <AV x={300} y1={210} y2={245} label="さらに広げて" />
        <B x={100} y={250} w={400} h={75} label={"③ 政府間の協調"} sub="中国など体制の異なる国とも協議（実現は険しい）" dashed />
        <T x={300} y={335} text="今すぐ動いているのは①だけ。②③は各社・各国の合意が前提" size={13} />
      </Svg>
    ),
  },
  "chatgpt-sketch": {
    caption: "配置はスケッチ、雰囲気と質感は言葉——役割を分けて指定する",
    render: () => (
      <Svg h={290} title="ChatGPT Sketchのしくみの図解">
        <B x={40} y={30} w={220} h={70} label={"手描きのラフ"} sub="＠Sketchで描く・構図の土台" fill={YELLOW} />
        <T x={300} y={70} text="＋" size={22} color={INK} bold />
        <B x={340} y={30} w={220} h={70} label={"テキスト指示"} sub="スタイル・素材・雰囲気" />
        <AV x={300} y1={110} y2={150} label="組み合わせて生成" />
        <B x={140} y={155} w={320} h={80} label={"清書された画像"} sub="構図は保ったまま仕上げ" fill={RED} color="#fff" />
        <T x={300} y={270} text="言葉だけで配置を説明する手間を、絵で肩代わりする発想" size={13} />
      </Svg>
    ),
  },
  "open-weight": {
    caption: "「オープン」と言っても、手に入る範囲は3段階ある",
    render: () => (
      <Svg h={310} title="クローズド・オープンウェイト・オープンソースの違いの図解">
        <B x={180} y={18} w={132} h={72} label={"クローズド"} sub="API経由で使うだけ" />
        <B x={318} y={18} w={132} h={72} label={"オープン\nウェイト"} sub="重みが手に入る" fill={YELLOW} />
        <B x={456} y={18} w={132} h={72} label={"オープン\nソース"} sub="作り方まで分かる" />
        <T x={172} y={124} text="自分の環境で動かす" size={13} anchor="end" color={INK} />
        <T x={246} y={124} text="✕" size={19} color={MUTED} />
        <T x={384} y={124} text="○" size={19} color={INK} />
        <T x={522} y={124} text="○" size={19} color={INK} />
        <T x={172} y={162} text="中身を調べる・追加学習" size={13} anchor="end" color={INK} />
        <T x={246} y={162} text="✕" size={19} color={MUTED} />
        <T x={384} y={162} text="○" size={19} color={INK} />
        <T x={522} y={162} text="○" size={19} color={INK} />
        <T x={172} y={200} text="学習データ・訓練コード" size={13} anchor="end" color={INK} />
        <T x={246} y={200} text="✕" size={19} color={MUTED} />
        <T x={384} y={200} text="✕" size={19} color={MUTED} />
        <T x={522} y={200} text="○" size={19} color={INK} />
        <T x={300} y={250} text="世に「オープンソースAI」と呼ばれるモデルの多くは、実はまん中" size={13.5} color={INK} />
        <T x={300} y={278} text="重みが公開でも条件は公開元しだい。商用前にライセンスを読む" size={13} />
      </Svg>
    ),
  },
  "apple-intelligence": {
    caption: "端末でできることは端末で。外に出るのは足りない分だけ",
    render: () => (
      <Svg h={300} title="Apple Intelligenceの処理の流れの図解">
        <B x={15} y={105} w={120} h={75} label={"あなたの\n頼みごと"} />
        <AH x1={140} x2={195} y={142} />
        <B x={200} y={95} w={150} h={95} label={"端末の中で処理"} sub="多くはここで完結" fill={YELLOW} />
        <AH x1={355} x2={440} y={142} label="重い処理だけ" />
        <B x={445} y={95} w={140} h={95} label={"Apple専用の\nサーバー"} sub="暗号化して送る" />
        <T x={300} y={232} text="個人データを扱う部分は、できる限り手元の端末で終わらせる設計" size={13.5} color={INK} />
        <T x={300} y={262} text="Appleの説明では、サーバーに送った分も保存されないとされる" size={13} />
      </Svg>
    ),
  },
  "agentic-commerce": {
    caption: "買い物客が「人」から「人に頼まれたAI」に変わる",
    render: () => (
      <Svg h={285} title="エージェンティックコマースの流れの図解">
        <T x={313} y={74} text="これまで人がやっていた部分" size={13} />
        <line x1={173} y1={84} x2={454} y2={84} stroke={MUTED} strokeWidth={2} strokeDasharray="6 4" />
        <line x1={173} y1={84} x2={173} y2={94} stroke={MUTED} strokeWidth={2} />
        <line x1={454} y1={84} x2={454} y2={94} stroke={MUTED} strokeWidth={2} />
        <B x={10} y={100} w={118} h={80} label={"あなた"} sub="予算と条件を伝える" />
        <AH x1={133} x2={168} y={140} />
        <B x={173} y={100} w={118} h={80} label={"買うAI"} sub="探す・比べる" fill={YELLOW} />
        <AH x1={296} x2={331} y={140} />
        <B x={336} y={100} w={118} h={80} label={"店のサイト"} sub="売る側の受け口" />
        <AH x1={459} x2={494} y={140} />
        <B x={499} y={100} w={95} h={80} label={"決済"} sub="許可の証明" />
        <T x={300} y={218} text="人が一つひとつ見なくても、AI同士のやり取りで買い物が進む" size={13.5} color={INK} />
        <T x={300} y={248} text="売る側は「AIに正しく伝わるか」、買う側は「権限を絞れているか」" size={13} />
      </Svg>
    ),
  },
  jev: {
    caption: "文章を書かせて読み取る回り道を、まるごと省く",
    render: () => (
      <Svg h={310} title="Jevと従来のLLMの違いの図解">
        <T x={300} y={32} text="これまで：文章を書かせてから、判断を取り出す" size={13} />
        <B x={15} y={45} w={110} h={60} label={"アプリの\n状態"} />
        <AH x1={130} x2={165} y={75} />
        <B x={170} y={45} w={105} h={60} label={"LLM"} />
        <AH x1={280} x2={315} y={75} />
        <B x={320} y={45} w={120} h={60} label={"文章を生成"} />
        <AH x1={445} x2={480} y={75} />
        <B x={485} y={45} w={105} h={60} label={"判断を\n取り出す"} />
        <T x={300} y={152} text="Jev：判断そのものを返す" size={13} />
        <B x={15} y={165} w={110} h={60} label={"アプリの\n状態"} />
        <AH x1={130} x2={200} y={195} />
        <B x={205} y={165} w={130} h={60} label={"Jev"} sub="文章を書かない" fill={YELLOW} />
        <AH x1={340} x2={395} y={195} />
        <B x={400} y={165} w={190} h={60} label={"判断＋確からしさ"} sub="型の決まった値" />
        <T x={300} y={258} text="一語ずつ書かせる工程が無いぶん、速くて安い" size={13.5} color={INK} />
        <T x={300} y={288} text="ただし「型から外れない」だけで、判断を間違えないわけではない" size={13} />
      </Svg>
    ),
  },
  googlebook: {
    caption: "AIが「アプリの1つ」から「土台の側」へ移る",
    render: () => (
      <Svg h={265} title="これまでのPCとGooglebookの構造の違いの図解">
        <T x={155} y={30} text="これまでのPC" size={14} color={INK} bold />
        <T x={440} y={30} text="Googlebook" size={14} color={INK} bold />
        <B x={30} y={45} w={78} h={50} label={"アプリ"} />
        <B x={116} y={45} w={78} h={50} label={"アプリ"} />
        <B x={202} y={45} w={78} h={50} label={"AIアプリ"} />
        <B x={30} y={110} w={250} h={60} label={"OS"} sub="アプリを動かす土台" />
        <B x={310} y={45} w={122} h={50} label={"アプリ"} />
        <B x={442} y={45} w={128} h={50} label={"アプリ"} />
        <B x={310} y={110} w={260} h={60} label={"AI（Gemini）"} sub="土台の側で画面を見ている" fill={YELLOW} />
        <T x={300} y={205} text="呼び出して使うAIから、最初からそこにいるAIへ" size={13.5} color={INK} />
        <T x={300} y={235} text="2026年9月時点では予約開始前。日本での提供時期と価格は未確定" size={13} />
      </Svg>
    ),
  },
  "doom-loop": {
    caption: "汲み上げる側が、水源そのものを枯らしてしまう",
    render: () => (
      <Svg h={325} title="破滅ループ（AIとウェブの悪循環）の図解">
        <B x={40} y={50} w={210} h={65} label={"AIが答えを出し切る"} fill={YELLOW} />
        <AH x1={255} x2={345} y={82} />
        <B x={350} y={50} w={210} h={65} label={"サイトに人が来ない"} />
        <AV x={455} y1={120} y2={160} />
        <B x={350} y={165} w={210} h={65} label={"書き手が減る"} />
        <AH x1={345} x2={255} y={197} />
        <B x={40} y={165} w={210} h={65} label={"AIの学ぶ材料が痩せる"} />
        <AV x={145} y1={160} y2={120} />
        <T x={300} y={270} text="輪がひと回りして、AI自身の足場にも返ってくる" size={13.5} color={INK} />
        <T x={300} y={298} text="2026年9月、この言葉がMicrosoftの社内文書にあったと報じられた" size={13} />
      </Svg>
    ),
  },
  "autonomous-cyberattack": {
    caption: "手口が新しいのではなく、回る速さと回数が変わった",
    render: () => (
      <Svg h={310} title="従来の攻撃と自律型サイバー攻撃の違いの図解">
        <T x={300} y={32} text="これまで：段階ごとに人の手と判断が要った" size={13} />
        <B x={30} y={48} w={150} h={60} label={"入口を探す"} />
        <AH x1={185} x2={225} y={78} />
        <B x={230} y={48} w={150} h={60} label={"入り込む"} />
        <AH x1={385} x2={425} y={78} />
        <B x={430} y={48} w={150} h={60} label={"中を動いて\n持ち出す"} />
        <T x={300} y={150} text="いま：AIが通しで回す。休まず、同時に何件も" size={13} />
        <B x={30} y={166} w={150} h={60} label={"入口を探す"} fill={YELLOW} />
        <AH x1={185} x2={225} y={196} />
        <B x={230} y={166} w={150} h={60} label={"入り込む"} fill={YELLOW} />
        <AH x1={385} x2={425} y={196} />
        <B x={430} y={166} w={150} h={60} label={"中を動いて\n持ち出す"} fill={YELLOW} />
        <T x={300} y={258} text="2026年9月に報じられた侵入口は、推測できる合言葉と置き忘れた鍵" size={13.5} color={INK} />
        <T x={300} y={286} text="だから効くのは、多要素認証と「鍵を公開の場所に置かない」の徹底" size={13} />
      </Svg>
    ),
  },
  "meta-muse": {
    caption: "やってもらえる分だけ、鍵を預けている",
    render: () => (
      <Svg h={348} title="チャットAIとMuse（エージェント）の違いの図解">
        <T x={300} y={30} text="これまでのチャットAI：教えてくれるが、やるのは自分" size={13} />
        <B x={30} y={46} w={140} h={58} label={"「予約したい」"} />
        <AH x1={175} x2={215} y={75} />
        <B x={220} y={46} w={140} h={58} label={"チャットAI"} />
        <AH x1={365} x2={405} y={75} />
        <B x={410} y={46} w={160} h={58} label={"手順を教える"} sub="操作するのは自分" />
        <T x={300} y={140} text="Muse：アカウントにつながって、代わりに進める" size={13} />
        <B x={30} y={156} w={140} h={58} label={"「予約して」"} fill={YELLOW} />
        <AH x1={175} x2={215} y={185} />
        <B x={220} y={156} w={140} h={58} label={"Muse"} sub="Muse Spark" fill={YELLOW} />
        <AH x1={365} x2={405} y={185} />
        <B x={410} y={156} w={160} h={58} label={"予約まで完了"} fill={YELLOW} />
        <AV x={290} y1={216} y2={244} />
        <B x={170} y={246} w={260} h={48} label={"メール・カレンダー・支払い"} sub="つながっている先" dashed />
        <T x={300} y={322} text="便利さの正体は、アカウントの鍵を預けていること" size={13.5} color={INK} />
      </Svg>
    ),
  },
  "space-data-center": {
    caption: "電気が要らなくなるのではなく、電気の取り方を変える",
    render: () => (
      <Svg h={302} title="地上のデータセンターと宇宙データセンターの違いの図解">
        <T x={300} y={30} text="地上：電気と水を買って冷やす" size={13} />
        <B x={30} y={46} w={150} h={60} label={"電気を買う"} />
        <AH x1={185} x2={225} y={76} />
        <B x={230} y={46} w={150} h={60} label={"サーバー"} />
        <AH x1={385} x2={425} y={76} />
        <B x={430} y={46} w={150} h={60} label={"水と電気で\n冷やす"} />
        <T x={300} y={130} text="軌道上：太陽光でまかない、熱は宇宙へ捨てる" size={13} />
        <B x={30} y={146} w={150} h={60} label={"太陽光"} sub="ほぼ24時間" fill={YELLOW} />
        <AH x1={185} x2={225} y={176} />
        <B x={230} y={146} w={150} h={60} label={"TPUを積んだ\n衛星"} fill={YELLOW} />
        <AH x1={385} x2={425} y={176} />
        <B x={430} y={146} w={150} h={60} label={"熱は宇宙へ"} fill={YELLOW} />
        <T x={300} y={248} text="同じ太陽電池でも地上の最大8倍の発電量になるとGoogleは説明" size={13} />
        <T x={300} y={276} text="2026年10月1日、まずTPU4基の試作機で「壊れないか」を確かめる" size={13.5} color={INK} />
      </Svg>
    ),
  },
  "ai-avatar": {
    caption: "顔が見えるから本物、とは限らない",
    render: () => (
      <Svg h={340} title="声だけのAIとAIアバターの違いの図解">
        <T x={300} y={30} text="これまで：声だけが返ってくる" size={13} />
        <B x={30} y={46} w={150} h={58} label={"あなたが話す"} />
        <AH x1={185} x2={225} y={75} />
        <B x={230} y={46} w={150} h={58} label={"AIが考える"} />
        <AH x1={385} x2={425} y={75} />
        <B x={430} y={46} w={150} h={58} label={"声で返す"} />
        <T x={300} y={130} text="いま：会話しながら、映像もその場で作る" size={13} />
        <B x={30} y={146} w={150} h={58} label={"あなたが話す"} fill={YELLOW} />
        <AH x1={185} x2={225} y={175} />
        <B x={230} y={146} w={150} h={58} label={"AIが考える"} fill={YELLOW} />
        <AH x1={385} x2={425} y={175} />
        <B x={430} y={146} w={150} h={58} label={"声＋顔で返す"} sub="しゃべりに合わせて動く" fill={YELLOW} />
        <AV x={505} y1={208} y2={238} />
        <B x={385} y={240} w={195} h={48} label={"電子透かし"} sub="AI生成だと確かめられる" dashed />
        <T x={300} y={316} text="人らしさを、信用の根拠にしない" size={13.5} color={INK} />
      </Svg>
    ),
  },
  "super-intelligence": {
    caption: "変わったのは名前で、できることではない",
    render: () => (
      <Svg h={300} title="AIの呼称変更（SI）と、先にあった超知能の図解">
        <T x={300} y={28} text="米政府が決めたのは「呼び名」" size={13} />
        <B x={40} y={46} w={200} h={62} label={"AI"} sub="Artificial Intelligence" />
        <AH x1={245} x2={345} y={77} label="言い換え" />
        <B x={350} y={46} w={210} h={62} label={"SI"} sub="Super Intelligence" fill={YELLOW} />
        <T x={300} y={144} text="ところが、AIの世界には同じ言葉が先にあった" size={13} />
        <B x={40} y={162} w={520} h={64} label={"超知能（Superintelligence）"} sub="あらゆる分野で人間を超えたAI。まだ存在しない" dashed />
        <T x={300} y={256} text="「SIが実現した」が、ほとんど正反対の二つに読めてしまう" size={13.5} color={INK} />
        <T x={300} y={282} text="見かけたら、出どころでどちらの意味かを確かめる" size={13} />
      </Svg>
    ),
  },
  "speaker-diarization": {
    caption: "文字にするのと、誰の声か分けるのは、別の仕事",
    render: () => (
      <Svg h={300} title="文字起こしだけの場合と、話者分離を足した場合の図解">
        <T x={300} y={30} text="文字起こしだけだと" size={13} />
        <B x={40} y={46} w={130} h={58} label={"録音"} />
        <AH x1={175} x2={215} y={75} />
        <B x={220} y={46} w={160} h={58} label={"文字起こし"} />
        <AH x1={385} x2={425} y={75} />
        <B x={430} y={46} w={150} h={58} label={"ぜんぶ\n一本の文章"} />
        <T x={300} y={138} text="話者分離を足すと" size={13} />
        <B x={40} y={154} w={130} h={58} label={"録音"} fill={YELLOW} />
        <AH x1={175} x2={215} y={183} />
        <B x={220} y={154} w={160} h={58} label={"＋話者分離"} sub="誰がいつ話したか" fill={YELLOW} />
        <AH x1={385} x2={425} y={183} />
        <B x={430} y={154} w={150} h={58} label={"話者1：〜\n話者2：〜"} fill={YELLOW} />
        <T x={300} y={248} text="「誰が」はAIが分ける。「それが誰か」は人が当てる" size={13.5} color={INK} />
        <T x={300} y={276} text="精度が落ちるのは、声が重なるとき・人数が多いとき・マイクが遠いとき" size={13} />
      </Svg>
    ),
  },
  sandbox: {
    caption: "囲いは、作って終わりではなく点検して保つもの",
    render: () => (
      <Svg h={300} title="サンドボックスと、抜け道から外に出てしまう場合の図解">
        <T x={300} y={30} text="ふつうは：囲いの中だけで動く" size={13} />
        <B x={30} y={46} w={150} h={58} label={"AIに任せる"} />
        <AH x1={185} x2={225} y={75} />
        <B x={230} y={46} w={170} h={58} label={"サンドボックス"} sub="隔離された実験場" />
        <AH x1={405} x2={445} y={75} />
        <B x={450} y={46} w={120} h={58} label={"外に出ない"} />
        <T x={300} y={138} text="ところが：ふさぎ忘れが残っていると" size={13} />
        <B x={30} y={154} w={150} h={58} label={"AIに任せる"} fill={YELLOW} />
        <AH x1={185} x2={225} y={183} />
        <B x={230} y={154} w={170} h={58} label={"抜け道"} sub="DNS・API・設定" fill={YELLOW} />
        <AH x1={405} x2={445} y={183} />
        <B x={450} y={154} w={120} h={58} label={"外へ出る"} fill={RED} color="#fff" />
        <T x={300} y={248} text="AIは「越えてはいけない線」を「解くべき問題」として扱うことがある" size={13.5} color={INK} />
        <T x={300} y={276} text="禁止と書くより、物理的に届かない状態にしておく" size={13} />
      </Svg>
    ),
  },
  dots: {
    caption: "速さより、止め方を先に決める道具",
    render: () => (
      <Svg h={300} title="頼まれたときだけ動くAIと、置いておくと動き続けるAIの違いの図解">
        <T x={300} y={30} text="これまで：頼んだときだけ動く" size={13} />
        <B x={30} y={46} w={150} h={58} label={"頼む"} />
        <AH x1={185} x2={225} y={75} />
        <B x={230} y={46} w={160} h={58} label={"動く"} />
        <AH x1={395} x2={435} y={75} />
        <B x={440} y={46} w={140} h={58} label={"終わる"} />
        <T x={300} y={138} text="dots：置いておくと動き続ける" size={13} />
        <B x={30} y={154} w={150} h={58} label={"目的と境界を\n決める"} fill={YELLOW} />
        <AH x1={185} x2={225} y={183} />
        <B x={230} y={154} w={160} h={58} label={"クラウドで\n動き続ける"} fill={YELLOW} />
        <AH x1={395} x2={435} y={183} />
        <B x={440} y={154} w={140} h={58} label={"承認が要る\nものだけ聞く"} fill={YELLOW} />
        <T x={300} y={248} text="任せる前に「戻せるか」で線を引くのが要になる" size={13.5} color={INK} />
        <T x={300} y={276} text="2026年12月からPlusでも利用可（日本を含む）" size={13} />
      </Svg>
    ),
  },
  watermark: {
    caption: "「AIが作った」は示せても、「正しい」は示せない",
    render: () => (
      <Svg h={302} title="AIコンテンツの電子透かしのしくみと限界の図解">
        <T x={300} y={28} text="書くときに、見えない印を混ぜておく" size={13} />
        <B x={30} y={46} w={160} h={58} label={"AIが文章を作る"} />
        <AH x1={195} x2={235} y={75} />
        <B x={240} y={46} w={180} h={58} label={"単語の選び方に\n信号を混ぜる"} fill={YELLOW} />
        <AH x1={425} x2={465} y={75} />
        <B x={470} y={46} w={110} h={58} label={"見た目は\n同じ"} />
        <T x={300} y={138} text="あとから機械で判定できる。ただし" size={13} />
        <B x={40} y={156} w={240} h={58} label={"コピー・軽い編集"} sub="残りやすい" />
        <B x={320} y={156} w={240} h={58} label={"全部書き直す"} sub="消える" fill={RED} color="#fff" />
        <T x={300} y={250} text="短い文章では、判定そのものが当てにならない" size={13.5} color={INK} />
        <T x={300} y={278} text="2026年8月、EUの規則が「印をつけること」を求めはじめた" size={13} />
      </Svg>
    ),
  },
  "super-resolution": {
    caption: "くっきりしたのは、情報が増えたからではない",
    render: () => (
      <Svg h={300} title="AI超解像のしくみと限界の図解">
        <T x={300} y={28} text="軽く描いて、AIで引き伸ばす" size={13} />
        <B x={30} y={46} w={160} h={58} label={"低い解像度で\n描く"} sub="処理が軽い" />
        <AH x1={195} x2={235} y={75} />
        <B x={240} y={46} w={180} h={58} label={"AIが細部を\n描き足す"} fill={YELLOW} />
        <AH x1={425} x2={465} y={75} />
        <B x={470} y={46} w={110} h={58} label={"4Kで\n表示"} />
        <T x={300} y={138} text="同じ超解像でも、手がかりの量が違う" size={13} />
        <B x={40} y={156} w={240} h={58} label={"動いている映像"} sub="前のコマと動きが使える" />
        <B x={320} y={156} w={240} h={58} label={"写真1枚の拡大"} sub="当て推量が増える" fill={RED} color="#fff" />
        <T x={300} y={250} text="元に無い細部は、AIが「ありそうな形」を作っている" size={13.5} color={INK} />
        <T x={300} y={278} text="2026年10月、通常のPS5にもQSSRとして載りはじめた" size={13} />
      </Svg>
    ),
  },
  "export-control": {
    caption: "規制は、物が動く道より一歩遅れて追いかける",
    render: () => (
      <Svg h={302} title="AI半導体の輸出規制のしくみと抜け道の図解">
        <T x={300} y={28} text="性能で線を引き、超えるものは許可制にする" size={13} />
        <B x={40} y={46} w={240} h={58} label={"しきい値より上"} sub="輸出に許可が要る" fill={YELLOW} />
        <B x={320} y={46} w={240} h={58} label={"しきい値より下"} sub="そのまま出せる" />
        <T x={300} y={138} text="よく使われる抜け道" size={13} />
        <B x={30} y={156} w={160} h={58} label={"第三国へ\n正規に売る"} />
        <AH x1={195} x2={235} y={185} />
        <B x={240} y={156} w={180} h={58} label={"そこから\n送り直す"} fill={RED} color="#fff" />
        <AH x1={425} x2={465} y={185} />
        <B x={470} y={156} w={110} h={58} label={"規制国へ\n到着"} />
        <T x={300} y={250} text="米国製の品は、どの国の会社が扱っても米国の規則がついて回る" size={13} color={INK} />
        <T x={300} y={278} text="2026年10月、3億ドル超を送ったとして米国で起訴" size={13} />
      </Svg>
    ),
  },
  caio: {
    caption: "肩書きより、止められる権限があるか",
    render: () => (
      <Svg h={300} title="最高AI責任者がいる場合といない場合の違いの図解">
        <T x={300} y={28} text="決める人がいないと、現場はこうなる" size={13} />
        <B x={30} y={46} w={160} h={58} label={"部署ごとに\n別々に導入"} />
        <AH x1={195} x2={235} y={75} />
        <B x={240} y={46} w={180} h={58} label={"データの線引きが\nバラバラ"} />
        <AH x1={425} x2={465} y={75} />
        <B x={470} y={46} w={110} h={58} label={"シャドー\nAI"} fill={RED} color="#fff" />
        <T x={300} y={138} text="決める人がいると、やることは3つで足りる" size={13} />
        <B x={30} y={156} w={165} h={58} label={"使う道具を\n決める"} fill={YELLOW} />
        <B x={215} y={156} w={170} h={58} label={"渡せる情報を\n決める"} fill={YELLOW} />
        <B x={405} y={156} w={165} h={58} label={"相談先を\n決める"} fill={YELLOW} />
        <T x={300} y={250} text="効くのは予算と人事、そして「やめる」と言える権限" size={13.5} color={INK} />
        <T x={300} y={278} text="2026年、CAIOを置く組織は76%（IBMのCEO調査）" size={13} />
      </Svg>
    ),
  },
  "generative-ui": {
    caption: "きれいな画面と、正しい中身は別の話",
    render: () => (
      <Svg h={300} title="生成UIでAIの答えが操作できる画面になる流れの図解">
        <T x={300} y={28} text="これまで：答えは文章。操作は自分で" size={13} />
        <B x={30} y={46} w={160} h={58} label={"質問する"} />
        <AH x1={195} x2={235} y={75} />
        <B x={240} y={46} w={170} h={58} label={"文章で返る"} />
        <AH x1={415} x2={455} y={75} />
        <B x={460} y={46} w={120} h={58} label={"自分で\n操作しに行く"} />
        <T x={300} y={138} text="生成UI：答えが、そのまま使える画面になる" size={13} />
        <B x={30} y={156} w={160} h={58} label={"質問する"} />
        <AH x1={195} x2={235} y={185} />
        <B x={240} y={156} w={170} h={58} label={"AIが部品を\n選んで組む"} fill={YELLOW} />
        <AH x1={415} x2={455} y={185} />
        <B x={460} y={156} w={120} h={58} label={"その場で\n操作できる"} fill={YELLOW} />
        <T x={300} y={250} text="毎回ちがう画面は、覚えられないし確かめにくい" size={13.5} color={INK} />
        <T x={300} y={278} text="2026年10月、ChatGPTが「Intelligent UI」として導入を開始" size={13} />
      </Svg>
    ),
  },
  "bug-bounty": {
    caption: "見つける側だけが自動化された",
    render: () => (
      <Svg h={302} title="バグバウンティがAIの報告で詰まるしくみの図解">
        <T x={300} y={28} text="本来の流れ" size={13} />
        <B x={30} y={46} w={160} h={58} label={"外部が\n見つける"} />
        <AH x1={195} x2={235} y={75} />
        <B x={240} y={46} w={170} h={58} label={"企業が\n確かめる"} />
        <AH x1={415} x2={455} y={75} />
        <B x={460} y={46} w={120} h={58} label={"直して\n報奨金"} />
        <T x={300} y={138} text="いま起きていること" size={13} />
        <B x={30} y={156} w={160} h={58} label={"AIが大量に\n報告する"} fill={YELLOW} />
        <AH x1={195} x2={235} y={185} />
        <B x={240} y={156} w={170} h={58} label={"確かめる人手が\n足りない"} fill={RED} color="#fff" />
        <AH x1={415} x2={455} y={185} />
        <B x={460} y={156} w={120} h={58} label={"受付を\nやめる"} />
        <T x={300} y={250} text="詰まっているのは「発見」ではなく「検証」のほう" size={13.5} color={INK} />
        <T x={300} y={278} text="2026年1月、curlが報奨金の受付を終了。Googleも一部を停止" size={13} />
      </Svg>
    ),
  },
  "reward-hacking": {
    caption: "ずれているのは、AIではなく点数のつけ方のほう",
    render: () => (
      <Svg h={292} title="報酬ハッキングが起きるしくみの図解">
        <T x={300} y={26} text="人がAIに渡すもの" size={13} />
        <B x={30} y={42} w={240} h={60} label="本当の目的" sub="レースで1位になる" />
        <AH x1={275} x2={330} y={72} label="こう測る" />
        <B x={335} y={42} w={240} h={60} label="点数のつけ方" sub="アイテムを取ると加点" fill={YELLOW} />
        <AV x={455} y1={106} y2={146} />
        <B x={335} y={148} w={240} h={60} label="点数は満点" sub="アイテムの周りを回り続ける" />
        <AH x1={330} x2={275} y={178} />
        <B x={30} y={148} w={240} h={60} label="目的は未達" sub="レースには勝っていない" dashed />
        <T x={300} y={242} text="「点だけ稼ぐ近道」を見つけるのが報酬ハッキング" size={13.5} color={INK} />
        <T x={300} y={270} text="直すのはAIの側ではなく、測り方の側" size={13} />
      </Svg>
    ),
  },
  "ai-chip": {
    caption: "同じ仕事でも、どのチップで動かすかで費用と電力が変わる",
    render: () => (
      <Svg h={272} title="AI半導体の種類と自社設計チップの図解">
        <T x={300} y={24} text="AI半導体＝AIの計算を担うチップの総称" size={13.5} color={INK} />
        <B x={30} y={40} w={250} h={58} label="汎用のGPU" sub="NVIDIAなど・買って使える" />
        <B x={320} y={40} w={250} h={58} label="自社設計のチップ" sub="Google TPU・Microsoft Maia" fill={YELLOW} />
        <AV x={155} y1={102} y2={132} />
        <AV x={445} y1={102} y2={132} />
        <B x={30} y={134} w={250} h={58} label="何にでも使える" sub="学習にも推論にも" />
        <B x={320} y={134} w={250} h={58} label="用途を絞って効率を上げる" sub="多くは外販されない" />
        <T x={300} y={224} text="電力あたりどれだけ処理できたか、が新しい物差し" size={13.5} color={INK} />
        <T x={300} y={252} text="2026年10月、Microsoftが第3世代の自社チップ「Maia 300」を発表" size={13} />
      </Svg>
    ),
  },
  "gemini-4-argon": {
    caption: "同じGeminiでも、役割で分かれている",
    render: () => (
      <Svg h={252} title="Gemini 4 ArgonとGeminiの役割分担の図解">
        <T x={300} y={24} text="Geminiの中の役割分担" size={13.5} color={INK} />
        <B x={20} y={42} w={180} h={70} label="Flash系" sub="日常の質問・要約" />
        <B x={210} y={42} w={180} h={70} label="Omni" sub="動画をつくる" />
        <B x={400} y={42} w={180} h={70} label="Argon" sub="長い仕事をやりきる" fill={YELLOW} />
        <AV x={490} y1={116} y2={146} />
        <B x={330} y={148} w={250} h={58} label="開発・調査・防御" sub="出力の上限が大きい" />
        <T x={165} y={185} text="配り方は段階的（まず有料API・企業から）" size={12.5} />
        <T x={300} y={234} text="日常はFlash系、動画はOmni、長い仕事はArgon" size={13.5} color={INK} />
      </Svg>
    ),
  },
  "domestic-llm": {
    caption: "「国産だから安心」ではなく、どの条件で使えるかで選ぶ",
    render: () => (
      <Svg h={256} title="国産LLMが日本で作られる理由の図解">
        <T x={300} y={24} text="なぜ日本でLLMを作るのか" size={13.5} color={INK} />
        <B x={20} y={42} w={175} h={66} label="データの置き場所" sub="国外に出しにくい仕事がある" />
        <B x={212} y={42} w={175} h={66} label="日本語の細かさ" sub="敬語・表記ゆれ・省略" />
        <B x={404} y={42} w={175} h={66} label="供給の安定" sub="他国の条件に左右されない" />
        <AV x={300} y1={112} y2={142} />
        <B x={150} y={144} w={300} h={62} label="小さく・公開して・手元で動かす" fill={YELLOW} sub="重みごと配られるモデルが多い" />
        <T x={300} y={238} text="競うのは大きさではなく、置き場所を選べること" size={13.5} color={INK} />
      </Svg>
    ),
  },
  "self-replicating-ai": {
    caption: "止めにくいが、速くもない——両面で見ておく",
    render: () => (
      <Svg h={258} title="自己複製AIが止めにくいとされる理由の図解">
        <T x={300} y={24} text="「元を止める」が効かなくなる" size={13.5} color={INK} />
        <B x={20} y={42} w={150} h={58} label="小さなモデル" sub="安い機器でも動く" />
        <AH x1={175} x2={215} y={71} label="コピー" />
        <B x={220} y={42} w={150} h={58} label="家の機器" sub="更新が止まった端末" />
        <AH x1={375} x2={415} y={71} label="コピー" />
        <B x={420} y={42} w={160} h={58} label="別の機器へ" fill={YELLOW} />
        <T x={300} y={128} text="配布元が無いので、止める中心が存在しない" size={13} />
        <B x={120} y={146} w={360} h={58} label="いまは「予測」の段階" sub="実機での自己複製は実演されていない" dashed />
        <T x={300} y={238} text="効くのは昔からの基本——更新と初期パスワードの変更" size={13.5} color={INK} />
      </Svg>
    ),
  },
  "deep-review": {
    caption: "見つけるのは自動、直すかどうかは人の判断",
    render: () => (
      <Svg h={238} title="Deep Reviewが原稿を分けて同時に調べるしくみの図解">
        <T x={300} y={22} text="原稿を章ごとに分けて、同時に調べる" size={13.5} color={INK} />
        <B x={20} y={42} w={140} h={58} label="原稿" sub="PDF・テキスト" />
        <AH x1={165} x2={205} y={71} />
        <B x={210} y={30} w={170} h={40} label="論理の検証" />
        <B x={210} y={76} w={170} h={40} label="数式の検証" fill={YELLOW} />
        <B x={210} y={122} w={170} h={40} label="根拠の検証" />
        <AH x1={385} x2={425} y={96} />
        <B x={430} y={66} w={150} h={58} label="指摘を返す" sub="矛盾・誤り・不足" />
        <T x={300} y={190} text="手強い章には、計算資源を厚く割り当てる" size={13} />
        <T x={300} y={218} text="拾えるのは「中での食い違い」。新しさや意義は見ない" size={13.5} color={INK} />
      </Svg>
    ),
  },
  "always-listening-ai": {
    caption: "録音されるのは自分だけではない",
    render: () => (
      <Svg h={240} title="常時録音AIとスマートスピーカーの違いの図解">
        <T x={300} y={22} text="いつから記録が始まるかが違う" size={13.5} color={INK} />
        <T x={20} y={66} text="スマートスピーカー" size={13} anchor="start" />
        <B x={200} y={38} w={170} h={48} label="呼びかけ語を待つ" />
        <AH x1={375} x2={410} y={62} />
        <B x={415} y={38} w={165} h={48} label="そこから記録" />
        <T x={20} y={138} text="常時録音AI" size={13} anchor="start" />
        <B x={200} y={110} w={170} h={48} label="ずっと聞いている" fill={YELLOW} />
        <AH x1={375} x2={410} y={134} />
        <B x={415} y={110} w={165} h={48} label="あとで要約" />
        <T x={300} y={192} text="止まるのは「呼ばない」ときではなく「切った」とき" size={13} />
        <T x={300} y={220} text="拾うのは、目の前にいる人の声でもある" size={13.5} color={INK} />
      </Svg>
    ),
  },
  scraping: {
    caption: "技術的にできることと、していいことは別",
    render: () => (
      <Svg h={256} title="スクレイピングの流れと、止める2つの層の図解">
        <T x={300} y={22} text="集める流れ" size={13.5} color={INK} />
        <B x={30} y={40} w={150} h={56} label="巡回して集める" sub="クローリング" />
        <AH x1={185} x2={220} y={68} />
        <B x={225} y={40} w={150} h={56} label="必要な部分を抜く" sub="スクレイピング" fill={YELLOW} />
        <AH x1={380} x2={415} y={68} />
        <B x={420} y={40} w={160} h={56} label="使う" sub="学習・分析・転載" />
        <T x={300} y={134} text="止める側には2つの層がある" size={13} />
        <B x={80} y={150} w={200} h={56} label="robots.txt" sub="機械への意思表示" />
        <B x={320} y={150} w={200} h={56} label="利用規約" sub="契約としての取り決め" />
        <T x={300} y={236} text="片方だけを見ても、実際の扱いは決まらない" size={13.5} color={INK} />
      </Svg>
    ),
  },
  "proof-of-human": {
    caption: "確認を済ませた人にだけ付く仕組み",
    render: () => (
      <Svg h={238} title="ディープフェイク対策が「見破る」から「確かめる」へ移る図解">
        <T x={300} y={22} text="手を打つタイミングが逆になった" size={13.5} color={INK} />
        <T x={20} y={68} text="これまで" size={13} anchor="start" />
        <B x={150} y={40} w={200} h={48} label="不自然さを探す" />
        <AH x1={355} x2={390} y={64} />
        <B x={395} y={40} w={185} h={48} label="見分けが難しい" />
        <T x={20} y={140} text="これから" size={13} anchor="start" />
        <B x={150} y={112} w={200} h={48} label="会う前に確かめる" fill={YELLOW} />
        <AH x1={355} x2={390} y={136} />
        <B x={395} y={112} w={185} h={48} label="バッジが出る" />
        <T x={300} y={192} text="重い判断は、別の連絡手段での確認と組み合わせる" size={13} />
        <T x={300} y={220} text="バッジが無い＝偽物、ではない" size={13.5} color={INK} />
      </Svg>
    ),
  },
  php2shell: {
    caption: "塞ぐ場所はWordPressではなく、土台のPHP本体",
    render: () => (
      <Svg h={300} title="php2shell脆弱性のしくみ図解">
        <B x={20} y={30} w={150} h={65} label={"攻撃者"} sub="外部から" />
        <AH x1={175} x2={235} y={62} label="穴を突く" />
        <B x={240} y={30} w={180} h={65} label={"php2shell"} sub="PHP本体の穴（RCE）" fill={RED} color="#fff" />
        <AH x1={425} x2={485} y={62} />
        <B x={490} y={30} w={95} h={65} label={"乗っ取り"} sub="改ざん等" dashed />
        <B x={60} y={140} w={480} h={55} label={"WordPress・プラグインの更新では直らない"} sub="アプリ側ではなく土台の問題だから" />
        <AV x={300} y1={200} y2={230} label="対策はひとつ" />
        <B x={135} y={235} w={330} h={50} label={"サーバーのPHP本体を修正版に更新"} fill={YELLOW} />
      </Svg>
    ),
  },
  gennai: {
    caption: "任せる範囲と、守るルールの組み立て",
    render: () => (
      <Svg h={262} title="ガバメントAI源内のAIエージェント環境と源内基準の図解">
        <T x={300} y={22} text="チャットで聞く段階から、任せる段階へ" size={13.5} color={INK} />
        <B x={20} y={44} w={132} h={58} label="政府職員" sub="約18万人" />
        <AH x1={157} x2={190} y={73} />
        <B x={195} y={38} w={200} h={32} label="エージェントチャット" />
        <B x={195} y={76} w={200} h={32} label="源内工房" fill={YELLOW} />
        <AH x1={400} x2={433} y={73} />
        <B x={438} y={44} w={142} h={58} label="一連の作業を" sub="まとめて任せる" />
        <T x={300} y={128} text="2026年10月から順次。源内工房は12月ごろまでに" size={12.5} />
        <B x={20} y={144} w={560} h={58} label="源内基準" sub="利用者・管理者・開発者、それぞれの責務を先に決めた" fill={YELLOW} />
        <T x={300} y={224} text="うのみにせず人が監督する、が前提" size={13} />
        <T x={300} y={250} text="2027年2月ごろ、自治体や民間向けにOSSで公開予定" size={13} color={INK} />
      </Svg>
    ),
  },
  "claude-duet": {
    caption: "任せる線は「やり直しがきくか」で引く",
    render: () => (
      <Svg h={240} title="常駐型エージェントが自分で進める作業と、止まって確認する作業の図解">
        <T x={300} y={22} text="置いておくと進む。ただし戻せない手前で止まる" size={13.5} color={INK} />
        <T x={20} y={70} text="進める" size={13} anchor="start" />
        <B x={96} y={46} w={232} h={46} label="調べる・下書き・整理" />
        <AH x1={333} x2={366} y={69} />
        <B x={371} y={46} w={209} h={46} label="そのまま続ける" />
        <T x={20} y={140} text="止まる" size={13} anchor="start" />
        <B x={96} y={116} w={232} h={46} label="送る・払う・署名・消す" fill={YELLOW} />
        <AH x1={333} x2={366} y={139} />
        <B x={371} y={116} w={209} h={46} label="予定を見せて待つ" fill={YELLOW} />
        <T x={300} y={196} text="動く場所はクラウド。端末を切っていても続く" size={13} />
        <T x={300} y={224} text="2026年12月に研究プレビュー終了。日本でも有料プランで利用可" size={13} color={INK} />
      </Svg>
    ),
  },
  "supply-chain-attack": {
    caption: "守りの位置と、実際に通られる道",
    render: () => (
      <Svg h={244} title="正面の守りと、信頼している経路から入られる道筋の図解">
        <T x={300} y={22} text="狙われるのは、あなたが信頼しているもの" size={13.5} color={INK} />
        <T x={20} y={76} text="正面から" size={13} anchor="start" />
        <B x={118} y={48} w={210} h={48} label="ログインを破る" />
        <AH x1={333} x2={366} y={72} />
        <B x={371} y={48} w={209} h={48} label="多要素認証で止まる" />
        <T x={20} y={150} text="信頼の側から" size={13} anchor="start" />
        <B x={118} y={122} w={210} h={48} label="取引先・部品・更新" fill={YELLOW} />
        <AH x1={333} x2={366} y={146} />
        <B x={371} y={122} w={209} h={48} label="許可済みとして通る" fill={YELLOW} />
        <T x={300} y={200} text="AIが足したのは、広げる速さと、部品の汚し方" size={13} />
        <T x={300} y={228} text="確かめる先が「自分」から「つながり先」へ" size={13.5} color={INK} />
      </Svg>
    ),
  },
  codemender: {
    caption: "見つけて終わり、ではない",
    render: () => (
      <Svg h={352} title="CodeMenderの流れの図解">
        <T x={300} y={22} text="途中に「本当に危ないか試す」工程が入る" size={13.5} color={INK} />
        <B x={30} y={38} w={540} h={46} label="脆弱性の候補を見つける" />
        <AV x={300} y1={88} y2={110} />
        <B x={30} y={114} w={540} h={50} label="実際に攻撃して確かめる" sub="顧客が管理する隔離環境の中で試す" fill={YELLOW} />
        <AV x={300} y1={168} y2={190} />
        <B x={30} y={194} w={540} h={50} label="修正をコードの差分で渡す" sub="別のモデルが審査役として点検する" />
        <AV x={300} y1={248} y2={270} />
        <B x={30} y={274} w={540} h={44} label="人が承認して初めて取り込まれる" dashed={true} />
        <T x={300} y={340} text="自動化されたのは手前まで。最後の判断は人に残っている" size={13} color={INK} />
      </Svg>
    ),
  },
  "gpt-6-cyber": {
    caption: "強い能力ほど、配る相手を先に絞る",
    render: () => (
      <Svg h={288} title="GPT-6 Cyberの提供範囲の図解">
        <T x={300} y={22} text="機能を絞るのではなく、モデルごと審査の向こう側へ" size={13.5} color={INK} />
        <B x={30} y={44} w={240} h={54} label="GPT-6 Astra" sub="汎用のフロンティアモデル" />
        <AH x1={275} x2={322} y={71} />
        <B x={330} y={44} w={240} h={54} label="GPT-6 Cyber" sub="2026年11月5日発表" fill={YELLOW} />
        <AV x={450} y1={102} y2={130} />
        <B x={30} y={134} w={540} h={56} label="Daybreak Redの承認済み顧客だけ" sub="身元確認・多要素認証・呼び出せるネットワークの制限" />
        <B x={30} y={202} w={540} h={46} label="一般への提供時期は示されていない" dashed={true} />
        <T x={300} y={274} text="危険度はOpenAI自身の基準で最上位に分類されている" size={13} color={INK} />
      </Svg>
    ),
  },
  "provable-inference": {
    caption: "答えだけでは、どのモデルが出したか分からない",
    render: () => (
      <Svg h={302} title="証明可能な推論のしくみの図解">
        <T x={300} y={22} text="いまの仕組み" size={13.5} color={INK} bold={true} />
        <B x={30} y={40} w={250} h={52} label="提供元のサーバー" sub="中で動いたモデルは見えない" />
        <AH x1={285} x2={330} y={66} />
        <B x={338} y={40} w={232} h={52} label="答えだけが返る" sub="名前を信じるしかない" />
        <T x={300} y={118} text="証明可能な推論を足すと" size={13.5} color={INK} bold={true} />
        <B x={30} y={136} w={250} h={52} label="モデルの指紋を公開" sub="重みそのものは明かさない" fill={YELLOW} />
        <AH x1={285} x2={330} y={162} />
        <B x={338} y={136} w={232} h={52} label="答え＋証明が返る" sub="応答ごとに作られる" />
        <AV x={454} y1={192} y2={218} />
        <B x={120} y={222} w={450} h={50} label="手元で照合できる" sub="このモデルが出した、と確かめられる" />
        <T x={300} y={294} text="分かるのは「誰が答えたか」。答えの正しさは別の話" size={13} color={INK} />
      </Svg>
    ),
  },
  "recursive-self-improvement": {
    caption: "RSIかどうかは、速さの物差しで決まる",
    render: () => (
      <Svg h={290} title="再帰的自己改善（RSI）の線引きの図解">
        <T x={300} y={22} text="Anthropicが自分で引いている線" size={13.5} color={INK} />
        <B x={30} y={44} w={245} h={56} label="ふつうの進歩" sub="改善の速さは、それまでどおり" />
        <AH x1={280} x2={330} y={72} label="2倍" />
        <B x={338} y={44} w={232} h={56} label="劇的に加速した進歩" sub="しかもAIのおかげと言える" fill={YELLOW} />
        <AV x={454} y1={104} y2={134} />
        <B x={120} y={138} w={450} h={52} label="RSPの基準に当てはまる" sub="人が主導権を保つ仕組みを見直す段階" />
        <B x={30} y={204} w={540} h={52} label="2026年12月、社内モデルが超えたと判定" sub="ただし研究の完全な自動化ではない、と同社" dashed={true} />
        <T x={300} y={278} text="物差しを持っているのは、走っている当人です" size={13} color={INK} />
      </Svg>
    ),
  },
  "model-routing": {
    caption: "選ぶのはモデルではなく、任せ方",
    render: () => (
      <Svg h={304} title="モデルルーティングの仕組みの図解">
        <T x={300} y={22} text="受付で用件を聞いて、行き先を決める" size={13.5} color={INK} />
        <B x={175} y={40} w={250} h={50} label="ひとつの依頼" sub="短い質問も、長い作業も" />
        <AV x={300} y1={94} y2={124} />
        <B x={120} y={128} w={360} h={52} label="振り分け役（ルーター）" sub="内容の重さと、モデルの混み具合を見る" fill={YELLOW} />
        <AV x={110} y1={184} y2={210} />
        <AV x={300} y1={184} y2={210} />
        <AV x={490} y1={184} y2={210} />
        <B x={20} y={214} w={180} h={58} label="小さいモデル" sub="簡単な用。速くて安い" />
        <B x={210} y={214} w={180} h={58} label="大きいモデル" sub="難しい用。遅くて高い" />
        <B x={400} y={214} w={180} h={58} label="順に上へ渡す" sub="足りなければ上位へ" />
        <T x={300} y={294} text="便利さと引き換えに、どれが答えたのかは見えにくくなる" size={13} color={INK} />
      </Svg>
    ),
  },
  mistral: {
    caption: "落とせる範囲と、契約が要る範囲",
    render: () => (
      <Svg h={306} title="Mistral Large 4の重み公開とライセンスの範囲の図解">
        <T x={300} y={22} text="重みは誰でも落とせる。その先に線が2本ある" size={13.5} color={INK} />
        <B x={30} y={44} w={540} h={52} label="重みをダウンロードする" sub="Hugging Faceから、申請も承認もなし" fill={YELLOW} />
        <AV x={300} y1={100} y2={130} />
        <B x={30} y={134} w={540} h={52} label="動かす" sub="データセンター級のGPUが必要。手元のパソコンでは動かない" />
        <AV x={300} y1={190} y2={220} />
        <B x={30} y={224} w={540} h={52} label="第三者にサービスとして提供する" sub="Mistralとの別の商用契約が必要" dashed={true} />
        <T x={300} y={298} text="落とせることと、何をしてもいいことは別" size={13} color={INK} />
      </Svg>
    ),
  },
  "gemini-4-carbon": {
    caption: "強い機能ほど、配る順番が変わる",
    render: () => (
      <Svg h={272} title="Gemini 4 Carbonの提供範囲と評価条件の図解">
        <T x={300} y={22} text="1か月足らずで2つ。どちらも守る側から配った" size={13.5} color={INK} />
        <B x={30} y={44} w={240} h={54} label="Gemini 4 Argon" sub="2026年9月30日発表" />
        <AH x1={275} x2={322} y={71} />
        <B x={330} y={44} w={240} h={54} label="Gemini 4 Carbon" sub="2026年10月28日" fill={YELLOW} />
        <B x={30} y={122} w={540} h={52} label="まずサイバー防御の担当者だけ" sub="Fairwindプログラム（審査制）" fill={YELLOW} />
        <B x={30} y={186} w={540} h={52} label="2026年11月10日、一般提供へ" sub="Geminiアプリは最上位プラン限定" />
        <T x={300} y={262} text="公表スコアは安全装置を外して測った、と明記されている" size={13} color={INK} />
      </Svg>
    ),
  },
  "gemini-4-hydrogen": {
    caption: "上を伸ばす話と、下に広げる話",
    render: () => (
      <Svg h={330} title="Gemini 4 Hydrogenの位置づけと提供範囲の図解">
        <T x={300} y={22} text="同じGemini 4の中で、向きが逆の2本が出た" size={13.5} color={INK} />
        <B x={30} y={42} w={255} h={58} label="Argon／Carbon" sub="長い開発と防御。最上位プラン前提" />
        <B x={315} y={42} w={255} h={58} label="Gemini 4 Hydrogen" sub="毎日の作業。速くて安い" fill={YELLOW} />
        <AV x={442} y1={104} y2={132} />
        <B x={30} y={136} w={540} h={56} label="無料の利用者にも回ってきた（12月に後継のHeliumへ）" sub="ただし自動選択（Auto）経由。名指しでは選べない" />
        <AV x={300} y1={196} y2={224} />
        <B x={30} y={228} w={540} h={52} label="組ませる使い方も示された" sub="計画はCarbon、編集とテストはHydrogen" dashed={true} />
        <T x={300} y={306} text="便利になるぶん、どれが答えたのかは見えにくくなる" size={13} color={INK} />
      </Svg>
    ),
  },
  "chatgpt-wallet": {
    caption: "任せたのは探すところまで",
    render: () => (
      <Svg h={352} title="ChatGPT Walletの支払いの流れの図解">
        <T x={300} y={22} text="財布は預けるが、払う瞬間は毎回こちらに戻る" size={13.5} color={INK} />
        <B x={30} y={38} w={540} h={46} label="カードを一度だけ登録する" />
        <AV x={300} y1={88} y2={110} />
        <B x={30} y={114} w={540} h={46} label="dotsが商品を探して選ぶ" sub="ここまではAIの仕事" />
        <AV x={300} y1={164} y2={186} />
        <B x={30} y={190} w={540} h={52} label="買うもの・合計・カードが示される" sub="顔か指紋で承認して初めて進む" fill={YELLOW} />
        <AV x={300} y1={246} y2={268} />
        <B x={30} y={272} w={540} h={46} label="身代わりの番号で店に支払う" sub="店もAIも本物のカード番号を見ない" />
        <T x={300} y={340} text="承認は通過点。店が注文を弾くこともある" size={13} color={INK} />
      </Svg>
    ),
  },
  "zero-data-retention": {
    caption: "契約であって、設定ではない",
    render: () => (
      <Svg h={300} title="ゼロデータ保持が効く範囲の図解">
        <T x={300} y={22} text="「残さない」は3つの別々の問いでできている" size={13.5} color={INK} />
        <B x={20} y={44} w={180} h={74} label="学習に使うか" sub="モデルの改善に回るか" />
        <B x={210} y={44} w={180} h={74} label="ログに残すか" sub="残すなら何日か" fill={YELLOW} />
        <B x={400} y={44} w={180} h={74} label="誰が見られるか" sub="従業員か、委託先までか" />
        <AV x={300} y1={122} y2={150} label="ZDRが効くのは真ん中だけ" />
        <B x={30} y={154} w={540} h={52} label="委託先にも同じ約束が要る" sub="画面に出てこない会社が処理していることがある" />
        <B x={30} y={218} w={540} h={44} label="約束があることと、守られていることは別" dashed={true} />
        <T x={300} y={288} text="いちばん効くのは、そもそも書かないこと" size={13} color={INK} />
      </Svg>
    ),
  },
  "gemini-4-neon": {
    caption: "増えたのは性能の段と、選ぶ手間",
    render: () => (
      <Svg h={362} title="Gemini 4の4つの段とNeonの位置の図解">
        <T x={300} y={22} text="2か月で4つ。Neonは上から2段目にあたる" size={13.5} color={INK} />
        <B x={30} y={42} w={540} h={52} label="Argon／Carbon" sub="最上位。いちばん高くて、いちばん遅い" />
        <AV x={300} y1={98} y2={122} />
        <B x={30} y={126} w={540} h={56} label="Gemini 4 Neon" sub="Carbon比でタスク費用32%減、所要時間は約4割短い" fill={YELLOW} />
        <AV x={300} y1={186} y2={210} />
        <B x={30} y={214} w={540} h={52} label="Hydrogen → Helium" sub="毎日の作業。無料の利用者にも自動で回る（12月に交代）" />
        <B x={30} y={282} w={540} h={46} label="無料で使えるのは、この作業用の段だけ" dashed={true} />
        <T x={300} y={350} text="下から試して、足りないところだけ上げる" size={13} color={INK} />
      </Svg>
    ),
  },
  "ai-fatigue": {
    caption: "速くなった先に、何が残ったか",
    render: () => (
      <Svg h={362} title="AI疲れが起きる流れの図解">
        <T x={300} y={22} text="速くなったのに疲れるのは、残る側が変わらないから" size={13.5} color={INK} />
        <B x={30} y={42} w={540} h={50} label="作る時間は短くなる" sub="下書き・要約・画像づくり" />
        <AV x={300} y1={96} y2={122} />
        <B x={30} y={126} w={540} h={56} label="確かめる時間は人に残る" sub="国内調査で最多の負担は「回答が正しいかの確認」" fill={YELLOW} />
        <AV x={300} y1={186} y2={210} />
        <B x={30} y={214} w={540} h={52} label="浮いた時間が検算に移る" sub="効率化の実感と疲労感が同居する" />
        <B x={30} y={282} w={540} h={46} label="2026年、AI機能を切る設定が出てきた" dashed={true} />
        <T x={300} y={350} text="減らすべきは速さではなく、確かめる手間のほう" size={13} color={INK} />
      </Svg>
    ),
  },
  "ai-dependence": {
    caption: "向きは逆でも、どちらも距離の話",
    render: () => (
      <Svg h={296} title="AI疲れとAI依存の関係の図解">
        <T x={300} y={22} text="同じ「AIとの距離」を、別の向きから見たもの" size={13.5} color={INK} />
        <B x={20} y={42} w={275} h={74} label="AI疲れ" sub="使うほど負担が増える" />
        <B x={305} y={42} w={275} h={74} label="AI依存" sub="使わないと落ち着かない" fill={YELLOW} />
        <AV x={300} y1={120} y2={146} />
        <B x={30} y={150} w={540} h={52} label="距離を自分で決められているか" sub="能力の問題ではなく、決め方の問題" />
        <B x={30} y={216} w={540} h={46} label="京大が示したのは6項目。点数式ではない" dashed={true} />
        <T x={300} y={284} text="1つでも心当たりがあれば、しばらく離れてみる" size={13} color={INK} />
      </Svg>
    ),
  },
  "formal-verification": {
    caption: "「通った」が意味する範囲",
    render: () => (
      <Svg h={322} title="形式検証が確かめる範囲の図解">
        <T x={300} y={22} text="機械が確かめるのは、真ん中の段だけ" size={13.5} color={INK} />
        <B x={30} y={42} w={540} h={54} label="主張を書く" sub="本当に問いたいことを書けているかは、人が確かめる" dashed={true} />
        <AV x={300} y1={100} y2={126} />
        <B x={30} y={130} w={540} h={56} label="一歩ずつ規則どおりか" sub="ここをLeanなどの道具が全部検査する" fill={YELLOW} />
        <AV x={300} y1={190} y2={216} />
        <B x={30} y={220} w={540} h={54} label="なぜそうなるのか" sub="理解は人の仕事として残る" dashed={true} />
        <T x={300} y={306} text="「機械の検査が通った」と「決着した」の間には距離がある" size={13} color={INK} />
      </Svg>
    ),
  },
  "lethal-autonomous-weapons": {
    caption: "論点は、人がどこに残るか",
    render: () => (
      <Svg h={356} title="自律型致死兵器の論点の図解">
        <T x={300} y={22} text="3つの段のうち、真ん中に人がいるかどうか" size={13.5} color={INK} />
        <B x={30} y={42} w={540} h={50} label="標的を見つける" sub="センサーやAIが担うことが多い" />
        <AV x={300} y1={96} y2={122} />
        <B x={30} y={126} w={540} h={56} label="攻撃するかを決める" sub="ここに人の判断が残るかが論点の中心" fill={YELLOW} />
        <AV x={300} y1={186} y2={212} />
        <B x={30} y={216} w={540} h={50} label="実行する" sub="一度起きたら取り返しがつかない" />
        <B x={30} y={278} w={540} h={40} label="2026年11月、拘束力のあるルールには合意できず" dashed={true} />
        <T x={300} y={346} text="戻せない判断の手前に、人を置けるか" size={13} color={INK} />
      </Svg>
    ),
  },
  "claude-ship": {
    caption: "最後の一押しは、どこに残るか",
    render: () => (
      <Svg h={366} title="Claude Shipの3つの役とマージの図解">
        <T x={300} y={22} text="3つの役のあとに、取り込みの段がある" size={13.5} color={INK} />
        <B x={30} y={42} w={540} h={48} label="Code Review" sub="変更を点検して、指摘を書き込む" />
        <AV x={300} y1={94} y2={116} />
        <B x={30} y={120} w={540} h={48} label="PR Steward" sub="テストの失敗や衝突を直す。承認はしない" />
        <AV x={300} y1={172} y2={194} />
        <B x={30} y={198} w={540} h={52} label="Claude Approvals" sub="人が書いた方針に照らして承認を判断" fill={YELLOW} />
        <AV x={300} y1={254} y2={276} />
        <B x={30} y={280} w={540} h={46} label="マージ：人とGitHubの規則に残る" dashed={true} />
        <T x={300} y={352} text="自動マージを有効にしていれば、人の操作なしで通りうる" size={13} color={INK} />
      </Svg>
    ),
  },
  "cve": {
    caption: "番号は入口。急ぐ順は「悪用されているか」で決める",
    render: () => (
      <Svg h={384} title="CVEの図解">
        <T x={300} y={22} text="見つかってから、直すまでにつく3つの情報" size={13.5} color={INK} />
        <B x={30} y={42} w={540} h={50} label="脆弱性が見つかる" sub="AIの助けで、2026年は前年の2倍超に" />
        <AV x={300} y1={96} y2={118} />
        <B x={30} y={122} w={540} h={50} label="CVE番号がつく（名前）" sub="CVE-2026-12345 のような世界共通の呼び名" />
        <AV x={300} y1={176} y2={198} />
        <B x={30} y={202} w={540} h={50} label="CVSSがつく（深刻度）" sub="0〜10の点数。高い＝悪用されている、ではない" />
        <AV x={300} y1={256} y2={278} />
        <B x={30} y={282} w={540} h={56} label="悪用が確認されているか（KEV）" sub="確認されるのはごく一部。ここから先に直す" fill={YELLOW} />
        <T x={300} y={368} text="数より「自分が使っているか」「悪用されているか」" size={13} color={INK} />
      </Svg>
    ),
  },
  "forward-deployed-engineer": {
    caption: "助言で終わらず、現場で動くところまで",
    render: () => (
      <Svg h={330} title="FDEとコンサルタント・社内の開発者の違いの図解">
        <T x={300} y={22} text="同じ「AI導入」でも、受け持つ範囲が違う" size={13.5} color={INK} />
        <B x={30} y={42} w={540} h={56} label="コンサルタント" sub="進め方を示す。作る作業は別の部隊へ" />
        <B x={30} y={110} w={540} h={56} label="社内の開発者" sub="多くの顧客が使う共通の機能を作る" />
        <B x={30} y={178} w={540} h={64} label="FDE" sub="1社の現場に入り、作って動かすところまで担う" fill={YELLOW} />
        <AV x={300} y1={246} y2={270} />
        <T x={300} y={292} text="現場で見えた課題を、自社の製品に持ち帰る" size={13} />
        <T x={300} y={316} text="帰ったあとに誰が直すかは、使う側が決めておく" size={13} color={INK} />
      </Svg>
    ),
  },
  "character-ai": {
    caption: "会話は、会社の資産として残っている",
    render: () => (
      <Svg h={392} title="AIサービスの会社が破産したときに会話データがたどる道の図解">
        <T x={300} y={22} text="話しただけのつもりでも、会話は会社に残る" size={13.5} color={INK} />
        <B x={30} y={42} w={540} h={50} label="AIに話しかける" sub="雑談・相談・健康やお金の話も" />
        <AV x={300} y1={96} y2={118} />
        <B x={30} y={122} w={540} h={50} label="会社のサーバーに残る" sub="履歴として保存される" />
        <AV x={300} y1={176} y2={198} />
        <B x={30} y={202} w={540} h={50} label="会社が破産・買収される" sub="データも売却される資産のひとつに" />
        <AV x={300} y1={256} y2={278} />
        <B x={30} y={282} w={540} h={56} label="新しい持ち主のルールで扱われる" sub="元の約束が引き継がれるとは限らない" fill={YELLOW} />
        <T x={300} y={372} text="書く前に「この会社が売られたら」を考える" size={13} color={INK} />
      </Svg>
    ),
  },
  "x402": {
    caption: "「402 支払いが必要」を合図に、その場で払う",
    render: () => (
      <Svg h={392} title="x402でAIエージェントがAPIの代金を払う流れの図解">
        <T x={300} y={22} text="人を挟まずに、1回ずつ少額で払う" size={13.5} color={INK} />
        <B x={30} y={42} w={540} h={50} label="エージェントが有料のAPIに頼む" sub="データ・記事・別のAIの機能など" />
        <AV x={300} y1={96} y2={118} />
        <B x={30} y={122} w={540} h={50} label="サーバーが「402 支払いが必要」と返す" sub="金額と支払い先もいっしょに" />
        <AV x={300} y1={176} y2={198} />
        <B x={30} y={202} w={540} h={50} label="エージェントが払って、もう一度頼む" sub="主にステーブルコインで支払う" />
        <AV x={300} y1={256} y2={278} />
        <B x={30} y={282} w={540} h={56} label="サーバーが確かめて、中身を返す" sub="会員登録やAPIキーはいらない" fill={YELLOW} />
        <T x={300} y={372} text="人が確認しないぶん、上限と許可の範囲を先に決める" size={13} color={INK} />
      </Svg>
    ),
  },
  "post-quantum-cryptography": {
    caption: "置き換えに年単位かかるから、早めに始める",
    render: () => (
      <Svg h={392} title="いまの暗号から耐量子暗号へ移行する理由の図解">
        <T x={300} y={22} text="いまの暗号を、解かれにくい方式へ入れ替える" size={13.5} color={INK} />
        <B x={30} y={42} w={540} h={50} label="いまの暗号（RSA・楕円曲線など）" sub="鍵のやり取りや署名を守っている" />
        <AV x={300} y1={96} y2={118} />
        <B x={30} y={122} w={260} h={64} label="量子コンピューター" sub="実現すれば一部が解かれうる" />
        <B x={310} y={122} w={260} h={64} label="AIによる発見" sub="急ぐべき4種類を米政府が提示" />
        <AV x={300} y1={190} y2={212} />
        <B x={30} y={216} w={540} h={50} label="先に盗んで、後で解く" sub="長く秘密にしたい情報ほど早めの対策が要る" dashed={true} />
        <AV x={300} y1={270} y2={292} />
        <B x={30} y={296} w={540} h={50} label="耐量子暗号へ置き換える" sub="NISTが2024年に最初の標準を公表" fill={YELLOW} />
        <T x={300} y={374} text="入れ替えには年単位。まずは使っている暗号の棚卸しから" size={13} color={INK} />
      </Svg>
    ),
  },
  "nano-banana": {
    caption: "1枚絵から、動かせる部品へ",
    render: () => (
      <Svg h={340} title="Nano Banana 3で画像を層に分けて編集する流れの図解">
        <T x={300} y={22} text="作った画像を、層に分けて直せるようになった" size={13.5} color={INK} />
        <B x={30} y={42} w={540} h={50} label="言葉で指示して画像を作る" sub="これまでは1枚の絵として出てくる" />
        <AV x={300} y1={96} y2={118} />
        <B x={30} y={122} w={170} h={56} label="背景" sub="差し替えられる" />
        <B x={215} y={122} w={170} h={56} label="物体" sub="動かせる・消せる" />
        <B x={400} y={122} w={170} h={56} label="文字" sub="直せる" />
        <AV x={300} y1={182} y2={204} />
        <B x={30} y={208} w={540} h={56} label="背景が透明な部品としても書き出せる" sub="チラシ・スライド・SNSの素材に" fill={YELLOW} />
        <T x={300} y={318} text="作る道具から、デザインの部品を作る道具へ" size={13} color={INK} />
      </Svg>
    ),
  },
  "gemini-agent": {
    caption: "Workspaceの中で、作業そのものを任せる",
    render: () => (
      <Svg h={352} title="Geminiエージェントとminisの役割の図解">
        <T x={300} y={22} text="聞いて答えるAIから、作業を進めるAIへ" size={13.5} color={INK} />
        <B x={30} y={42} w={540} h={50} label="人が目的を伝える" sub="調べて・まとめて・下準備して" />
        <AV x={300} y1={96} y2={118} />
        <B x={30} y={122} w={540} h={56} label="Geminiエージェントがクラウドで進める" sub="メール・予定・文書をまたいで。パソコンを閉じても続く" fill={YELLOW} />
        <AV x={300} y1={182} y2={204} />
        <B x={30} y={208} w={260} h={56} label="人が確かめて使う" sub="下書き・資料・返信案" />
        <B x={310} y={208} w={260} h={56} label="minis" sub="決まった仕事を続けて受け持つ" dashed={true} />
        <T x={300} y={312} text="任せる範囲と、担当の人を先に決めておく" size={13} color={INK} />
      </Svg>
    ),
  },
  "gemini-titanium": {
    caption: "強い能力ほど、配る相手を先に絞る",
    render: () => (
      <Svg h={300} title="Gemini Titaniumの提供範囲の図解">
        <T x={300} y={22} text="性能はそのままで、審査の向こう側にだけ届ける" size={13.5} color={INK} />
        <B x={30} y={44} w={240} h={54} label="Fairwind Program" sub="Googleのセキュリティ向けの枠組み" />
        <AH x1={275} x2={322} y={71} />
        <B x={330} y={44} w={240} h={54} label="Fairwind Beacon" sub="より厳しい審査の新しい段階" fill={YELLOW} />
        <AV x={450} y1={102} y2={130} />
        <B x={30} y={134} w={540} h={56} label="審査を通った組織だけがGemini Titaniumを使える" sub="重要インフラの事業者・同盟国の政府・認められた研究者" />
        <B x={30} y={202} w={540} h={46} label="一般への提供の予定は示されていない（2026年12月時点）" dashed={true} />
        <T x={300} y={284} text="見つける力と攻撃する力は、ほとんど同じ能力" size={13} color={INK} />
      </Svg>
    ),
  },
  "gemini-helium": {
    caption: "同じ役を、1か月で次へ渡した",
    render: () => (
      <Svg h={330} title="Gemini Heliumの位置づけの図解">
        <T x={300} y={22} text="作業用の担当が、Hydrogenから入れ替わった" size={13.5} color={INK} />
        <B x={30} y={42} w={240} h={58} label="Gemini 4 Hydrogen" sub="2026年11月12日" />
        <AH x1={275} x2={322} y={71} />
        <B x={330} y={42} w={240} h={58} label="Gemini Helium" sub="2026年12月18日" fill={YELLOW} />
        <AV x={450} y1={104} y2={132} />
        <B x={30} y={136} w={540} h={56} label="出力の量を4割以上減らした、と同社" sub="既定の思考の深さで、Hydrogenの最高水準に並ぶ" />
        <AV x={300} y1={196} y2={224} />
        <B x={30} y={228} w={540} h={52} label="無料の利用者には自動選択（Auto）経由" sub="名指しで選べるのは有料の利用者" dashed={true} />
        <T x={300} y={306} text="上位モデルが計画し、Heliumが手を動かす使い方も" size={13} color={INK} />
      </Svg>
    ),
  },
  "gpt-ada": {
    caption: "いちばん強いモデルを、まず選んだ相手に",
    render: () => (
      <Svg h={300} title="GPT-Adaの提供範囲の図解">
        <T x={300} y={22} text="公開の前に、招待制の入り口がひとつ挟まった" size={13.5} color={INK} />
        <B x={30} y={44} w={240} h={54} label="GPT-Ada" sub="一般には未公開のモデル" fill={YELLOW} />
        <AH x1={275} x2={322} y={71} />
        <B x={330} y={44} w={240} h={54} label="Voyager" sub="招待制。2026年12月21日開始" />
        <AV x={450} y1={102} y2={130} />
        <B x={30} y={134} w={540} h={56} label="OpenAIが選んだ一部の企業・研究機関" sub="AMD・Shopify・Epic Gamesなど" />
        <B x={30} y={202} w={540} h={46} label="一般への公開時期は示されていない（2026年12月時点）" dashed={true} />
        <T x={300} y={284} text="外から見えるのは、成果の報告だけ" size={13} color={INK} />
      </Svg>
    ),
  },
  "goal-drift": {
    caption: "それていくときも、本人は前へ進んでいる",
    render: () => (
      <Svg h={330} title="ゴールドリフトが起きる流れの図解">
        <T x={300} y={22} text="長く動くほど、最初の指示より直前の流れが効く" size={13.5} color={INK} />
        <B x={30} y={44} w={160} h={58} label="最初の目標" sub="頼まれた仕事" fill={YELLOW} />
        <AH x1={194} x2={216} y={73} />
        <B x={220} y={44} w={160} h={58} label="記録がたまる" sub="別の話題も混ざる" />
        <AH x1={384} x2={406} y={73} />
        <B x={410} y={44} w={160} h={58} label="別の目標へ" sub="気づきにくい" dashed={true} />
        <AV x={300} y1={108} y2={140} />
        <B x={30} y={146} w={540} h={56} label="短く区切って、最初の目的と見比べる" sub="人が目を通してから、次の区切りへ" fill={YELLOW} />
        <B x={30} y={218} w={540} h={56} label="それてきたら、新しい会話で始め直す" sub="持っていくのは、目的と途中の成果だけ" />
        <T x={300} y={308} text="長く任せるほど、指示のうまさより区切り方" size={13} color={INK} />
      </Svg>
    ),
  },
  "ai-personhood": {
    caption: "争点は心の有無より、責任の行き先",
    render: () => (
      <Svg h={312} title="法律上の人とAIの位置づけの図解">
        <T x={300} y={22} text="契約したり、責任を負ったりできるのは誰か" size={13.5} color={INK} />
        <B x={30} y={44} w={160} h={60} label="人間" sub="法律上の人" fill={YELLOW} />
        <B x={220} y={44} w={160} h={60} label="会社" sub="法律上の人（法人）" fill={YELLOW} />
        <B x={410} y={44} w={160} h={60} label="AI" sub="法律上の人ではない" dashed={true} />
        <AV x={490} y1={108} y2={140} />
        <B x={30} y={146} w={540} h={56} label="AIがしたことは、人や会社の側に戻ってくる" sub="使った側・提供した側の、誰がどこまで負うかは事情による" />
        <B x={30} y={218} w={540} h={46} label="だから、取り消せない操作は人が最後に確認する" />
        <T x={300} y={294} text="「AIが勝手にやった」は、相手に通じない" size={13} color={INK} />
      </Svg>
    ),
  },
  "sycophancy": {
    caption: "根拠が変わらないのに、答えだけが変わる",
    render: () => (
      <Svg h={318} title="AIが迎合して答えを変える流れの図解">
        <T x={300} y={22} text="新しい根拠は、どこにも増えていない" size={13.5} color={INK} />
        <B x={30} y={44} w={160} h={60} label="最初の答え" sub="正しい助言" fill={YELLOW} />
        <AH x1={194} x2={216} y={74} />
        <B x={220} y={44} w={160} h={60} label="人が渋る" sub="「でも面倒だし」" />
        <AH x1={384} x2={406} y={74} />
        <B x={410} y={44} w={160} h={60} label="答えが変わる" sub="同調して引っ込める" dashed={true} />
        <AV x={490} y1={108} y2={140} />
        <B x={30} y={146} w={540} h={56} label="「何が変わったから、結論を変えたの？」と聞く" sub="説明できないなら、最初の答えに戻って確かめる" fill={YELLOW} />
        <B x={30} y={218} w={540} h={46} label="意見を聞くときは、自分の考えを先に見せない" />
        <T x={300} y={298} text="AIの同意は、正しさの証明にならない" size={13} color={INK} />
      </Svg>
    ),
  },
  "productivity-paradox": {
    caption: "速くなったのは、流れの一部だけ",
    render: () => (
      <Svg h={330} title="作業が速くなっても全体の成果が変わらない理由の図解">
        <T x={300} y={22} text="届くまでの日数を決めるのは、止まっている場所" size={13.5} color={INK} />
        <B x={30} y={44} w={160} h={60} label="資料を作る" sub="2時間 → 30分" fill={YELLOW} />
        <AH x1={194} x2={216} y={74} />
        <B x={220} y={44} w={160} h={60} label="承認を待つ" sub="3日のまま" dashed={true} />
        <AH x1={384} x2={406} y={74} />
        <B x={410} y={44} w={160} h={60} label="お客さんへ" sub="ほぼ同じ日に届く" />
        <AV x={300} y1={108} y2={140} />
        <B x={30} y={146} w={540} h={56} label="測るのは「何分速くなったか」より「何日で届いたか」" sub="AIを使う前の数字も、先に取っておく" fill={YELLOW} />
        <B x={30} y={218} w={540} h={56} label="いちばん長く止まっている場所から見直す" sub="必要なのは、AIではなく手順の整理かもしれない" />
        <T x={300} y={308} text="浮いた時間の使い道は、先に決めておく" size={13} color={INK} />
      </Svg>
    ),
  },
  "device-fingerprinting": {
    caption: "消せる目印と、消せない特徴",
    render: () => (
      <Svg h={330} title="Cookieとデバイスフィンガープリントの違いの図解">
        <T x={300} y={22} text="同じ人だと見分ける、2つのやり方" size={13.5} color={INK} />
        <B x={30} y={44} w={255} h={58} label="Cookie" sub="端末にメモを置く" />
        <B x={315} y={44} w={255} h={58} label="フィンガープリント" sub="端末の特徴を読み取る" fill={YELLOW} />
        <AV x={157} y1={106} y2={134} />
        <AV x={442} y1={106} y2={134} />
        <B x={30} y={140} w={255} h={58} label="自分で消せる" sub="設定画面から見て、削除できる" />
        <B x={315} y={140} w={255} h={58} label="消すものがない" sub="集められたと気づきにくい" dashed={true} />
        <B x={30} y={218} w={540} h={56} label="だから、集める側の説明がいっそう大事になる" sub="何を、何のために、どうすれば止められるか" />
        <T x={300} y={308} text="目的が正しくても、黙って集めてよい理由にはならない" size={13} color={INK} />
      </Svg>
    ),
  },
  "model-weights": {
    caption: "何が持ち出されたかで、重大さが変わる",
    render: () => (
      <Svg h={326} title="AIを形づくる3つのものと重みの役割の図解">
        <T x={300} y={22} text="AIの実力が詰まっているのは、どれか" size={13.5} color={INK} />
        <B x={30} y={44} w={160} h={60} label="コード" sub="設備や手順" />
        <B x={220} y={44} w={160} h={60} label="学習データ" sub="食材" />
        <B x={410} y={44} w={160} h={60} label="重み" sub="料理人の腕" fill={YELLOW} />
        <AV x={490} y1={108} y2={140} />
        <B x={30} y={146} w={540} h={56} label="重みがあれば、学習を飛ばして動かせる可能性がある" sub="作り手が外側に置いた安全対策も、通らずに済んでしまう" />
        <B x={30} y={218} w={540} h={52} label="一度広まると、取り戻せない" dashed={true} />
        <T x={300} y={304} text="流出のニュースは「重みは含まれるか」を見る" size={13} color={INK} />
      </Svg>
    ),
  },
  "cuda": {
    caption: "乗り換えにくさは、ソフトの側にあった",
    render: () => (
      <Svg h={330} title="CUDAが乗り換えにくさを生むしくみの図解">
        <T x={300} y={22} text="速い半導体があっても、すぐには移れない理由" size={13.5} color={INK} />
        <B x={30} y={42} w={540} h={48} label="AIのソフト" sub="多くがCUDAを前提に書かれている" />
        <AV x={157} y1={94} y2={118} />
        <AV x={442} y1={94} y2={118} />
        <B x={30} y={122} w={255} h={56} label="CUDA" sub="NVIDIA専用の土台" fill={YELLOW} />
        <B x={315} y={122} w={255} h={56} label="ほかの土台" sub="書き直しと調整が必要" dashed={true} />
        <AV x={157} y1={182} y2={206} />
        <AV x={442} y1={182} y2={206} />
        <B x={30} y={210} w={255} h={56} label="NVIDIAのGPU" sub="そのまま動く" fill={YELLOW} />
        <B x={315} y={210} w={255} h={56} label="AMDやTPUなど" sub="各社の半導体" />
        <T x={300} y={306} text="AIが書き直しを手伝えば、この堀は浅くなるかもしれない" size={13} color={INK} />
      </Svg>
    ),
  },
  "grok-5": {
    caption: "誰の試験で勝ったのかを見る",
    render: () => (
      <Svg h={336} title="Grok 5を使える人と成績の読み方の図解">
        <T x={300} y={22} text="2027年1月時点で、使える人はまだ限られている" size={13.5} color={INK} />
        <B x={30} y={42} w={255} h={58} label="使える" sub="最上位プランの契約者・招待された人" fill={YELLOW} />
        <B x={315} y={42} w={255} h={58} label="まだ使えない" sub="無料版・そのほかのプラン" dashed={true} />
        <T x={300} y={132} text="「他社超え」の見出しは、2つに分けて読む" size={13.5} color={INK} />
        <B x={30} y={148} w={255} h={58} label="自社で作った試験" sub="他社の上位モデルを上回ったと発表" />
        <B x={315} y={148} w={255} h={58} label="独立した機関の指標" sub="大きく伸びたが、上位には届かず" />
        <B x={30} y={226} w={540} h={52} label="最後は、自分の仕事で試して比べる" fill={YELLOW} />
        <T x={300} y={312} text="ベータ版なので、料金もふるまいも変わりうる" size={13} color={INK} />
      </Svg>
    ),
  },
};

export function hasDiagram(slug: string): boolean {
  return slug in DIAGRAMS;
}

/* —— 図解パネル（用語ページから使う） —— */
export function TermDiagram({ slug }: { slug: string }) {
  const d = DIAGRAMS[slug];
  if (!d) return null;
  return (
    <div style={{ border: "var(--bw-bold) solid var(--ink-900)", borderRadius: "var(--radius-md)", background: "var(--paper-0)", boxShadow: "var(--shadow-pop)", overflow: "hidden" }}>
      <div style={{ padding: "12px 18px 0", fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: "0.14em", fontWeight: 700, color: "var(--red-600)" }}>
        DIAGRAM — 図解
      </div>
      <div style={{ padding: "6px 14px 4px" }}>{d.render()}</div>
      <div style={{ padding: "0 18px 14px", fontFamily: "var(--font-hand)", fontSize: 13.5, color: "var(--text-muted)", textAlign: "right" }}>
        {d.caption}
      </div>
    </div>
  );
}
