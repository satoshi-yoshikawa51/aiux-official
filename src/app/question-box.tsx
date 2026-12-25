"use client";
/* ============================================================
   本文の直後に置く「ひとことボックス」。

   もとは最下部に置いた白紙の質問欄だったが、公開から2週間で送信0件。
   GAで見ると、設置ページの閲覧85PVのうち最下部まで来たのは約22人で、
   そもそも見られていなかった。加えて「なんでも質問どうぞ」の白紙は
   何を書けばいいか分からず、書き出しの負担が大きい。

   そこで2段階にしている：
     ①まず1タップ（わかった／まだモヤモヤ）。これは匿名の反応として
       GAにだけ送る（メールは飛ばさない）。
     ②押した答えに合わせて一言欄を出す。候補のチップを押せば
       文字を打たずに「送る」だけで済む。

   「まだモヤモヤ」が多いページは説明を直す候補になるので、
   質問が来なくても反応だけで意味がある。

   いますぐ答えがほしい人は /uketsuke の質問モード（AIが即答）へ。
   送信先は AI受付と同じ Formspree。
   ============================================================ */
import React from "react";
import { Button, Card } from "./ds";
import { track } from "./ga";
import { FORMSPREE_ENDPOINT } from "./data";

type Kind = "term" | "recipe" | "compare";
type Reaction = "clear" | "unclear";

const COPY: Record<
  Kind,
  {
    ask: string;
    clear: string;
    unclear: string;
    clearFollow: string;
    clearPlaceholder: string;
    unclearFollow: string;
    unclearPlaceholder: string;
    chips: string[];
  }
> = {
  term: {
    ask: "この説明、わかりましたか？",
    clear: "わかった！",
    unclear: "まだモヤモヤ",
    clearFollow: "よかった！ほかに気になることがあれば一言どうぞ。",
    clearPlaceholder: "例：仕事だとどう使うの？",
    unclearFollow: "どこが引っかかりましたか？",
    unclearPlaceholder: "例：〇〇との違いがわからない",
    chips: ["言葉がむずかしい", "具体例がほしい", "自分の仕事でどう使う？"],
  },
  recipe: {
    ask: "このレシピ、使えそうですか？",
    clear: "使えそう！",
    unclear: "イマイチ",
    clearFollow: "よかった！ほかにほしいレシピがあれば一言どうぞ。",
    clearPlaceholder: "例：議事録のレシピもほしい",
    unclearFollow: "どこが合わなそうですか？",
    unclearPlaceholder: "例：うちの業種だと使いにくい",
    chips: ["自分の仕事に合わない", "試したけど出力がイマイチ", "別の場面のレシピがほしい"],
  },
  compare: {
    ask: "違い、スッキリしましたか？",
    clear: "スッキリ！",
    unclear: "まだモヤモヤ",
    clearFollow: "よかった！ほかに比べてほしいものがあれば一言どうぞ。",
    clearPlaceholder: "例：〇〇と△△の違いも知りたい",
    unclearFollow: "どこが引っかかりましたか？",
    unclearPlaceholder: "例：結局どっちを使えばいい？",
    chips: ["まだ違いがあいまい", "具体例がほしい", "結局どっちを使えばいい？"],
  },
};

export function QuestionBox({ place, kind = "term" }: { place: string; kind?: Kind }) {
  const c = COPY[kind];
  const [reaction, setReaction] = React.useState<Reaction | null>(null);
  const [text, setText] = React.useState("");
  const [viaChip, setViaChip] = React.useState(false);
  const [state, setState] = React.useState<"idle" | "sending" | "done" | "error">("idle");
  const followRef = React.useRef<HTMLDivElement>(null);

  /* 押した直後に一言欄が下へ伸びる。スマホだと「送る」が画面外に
     出てしまうので、欄ごと見える位置まで送る */
  React.useEffect(() => {
    if (reaction) followRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [reaction]);

  function react(r: Reaction) {
    if (reaction === r) return;
    setReaction(r);
    /* 反応はページと2択だけ。個人を特定する情報は含まない */
    track("question_react", { place, reaction: r });
  }

  function pickChip(label: string) {
    setText(label);
    setViaChip(true);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = text.trim();
    if (!q || !reaction || state === "sending") return;
    setState("sending");
    const data = new FormData();
    data.set("_subject", `【質問ボックス】${place}`);
    data.set("name", "匿名の読者");
    data.set("message", `■ 反応：${reaction === "clear" ? c.clear : c.unclear}\n■ 一言（${place} のページから）\n${q}`);
    try {
      const res = await fetch(FORMSPREE_ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } });
      if (res.ok) {
        /* 本文はGAに送らない（自由入力に個人情報が混ざりうるため） */
        track("question_submit", { place, reaction, via_chip: viaChip });
        setState("done");
      } else {
        track("question_error", { place, reason: "rejected" });
        setState("error");
      }
    } catch {
      track("question_error", { place, reason: "network" });
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <Card variant="pop" padding={20} style={{ background: "var(--yellow-400)", textAlign: "center" }}>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 17, marginBottom: 6 }}>
          <i className="ph-bold ph-paper-plane-tilt" style={{ marginRight: 6 }} />
          届きました、ありがとう！
        </div>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.9, color: "var(--ink-900)" }}>
          ページの改善や、用語集・Xでの回答に使います。いますぐ答えがほしいときは{" "}
          <a href="/uketsuke?kind=question" style={{ color: "var(--ink-900)", fontWeight: 700 }}>
            AIに質問
          </a>
          もどうぞ。
        </p>
      </Card>
    );
  }

  const reactBtn = (r: Reaction, label: string, icon: string) => {
    const on = reaction === r;
    return (
      <button
        type="button"
        onClick={() => react(r)}
        aria-pressed={on}
        style={{
          flex: "1 1 130px",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 7,
          fontFamily: "var(--font-heading)",
          fontWeight: 900,
          fontSize: 15,
          color: on ? "var(--paper-0)" : "var(--ink-900)",
          background: on ? "var(--ink-900)" : "var(--paper-0)",
          border: "var(--bw-line) solid var(--ink-900)",
          borderRadius: "var(--radius-full)",
          boxShadow: on ? "none" : "var(--shadow-pop-sm)",
          padding: "11px 16px",
          cursor: "pointer",
        }}
      >
        <i className={`ph-bold ${icon}`} />
        {label}
      </button>
    );
  };

  return (
    <Card variant="pop" padding={20} style={{ background: "var(--yellow-200)" }}>
      <div style={{ fontFamily: "var(--font-heading)", fontWeight: 900, fontSize: 16, marginBottom: 12 }}>
        <i className="ph-bold ph-chat-teardrop-text" style={{ color: "var(--red-600)", marginRight: 6 }} />
        {c.ask}
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {reactBtn("clear", c.clear, "ph-check-circle")}
        {reactBtn("unclear", c.unclear, "ph-question")}
      </div>

      {reaction && (
        <div ref={followRef} style={{ marginTop: 16, scrollMarginBottom: 16 }}>
          <p style={{ margin: "0 0 10px", fontSize: 13.5, lineHeight: 1.8, color: "var(--ink-900)", fontWeight: 700 }}>
            {reaction === "clear" ? c.clearFollow : c.unclearFollow}
          </p>
          {reaction === "unclear" && (
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 10 }}>
              {c.chips.map((label) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => pickChip(label)}
                  style={{
                    fontFamily: "var(--font-body)",
                    fontSize: 13,
                    fontWeight: 700,
                    color: "var(--ink-900)",
                    background: "var(--paper-0)",
                    border: "1.5px solid var(--ink-900)",
                    borderRadius: "var(--radius-full)",
                    padding: "6px 12px",
                    cursor: "pointer",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={onSubmit} style={{ display: "grid", gap: 8 }}>
            <input
              type="text"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setViaChip(false);
              }}
              placeholder={reaction === "clear" ? c.clearPlaceholder : c.unclearPlaceholder}
              maxLength={500}
              aria-label="匿名の一言"
              style={{
                width: "100%",
                minWidth: 0,
                fontFamily: "var(--font-body)",
                fontSize: 16,
                color: "var(--text-strong)",
                background: "var(--paper-0)",
                border: "var(--bw-line) solid var(--ink-900)",
                borderRadius: "var(--radius-full)",
                padding: "10px 16px",
                boxSizing: "border-box",
              }}
            />
            <Button type="submit" variant="primary" size="md" disabled={state === "sending" || !text.trim()} iconRight={<i className="ph-bold ph-paper-plane-tilt" />}>
              {state === "sending" ? "送信中…" : "送る"}
            </Button>
          </form>
          {state === "error" && (
            <p style={{ margin: "10px 0 0", fontSize: 12.5, color: "var(--red-600)", fontWeight: 700 }}>
              <i className="ph-bold ph-warning" /> 送信に失敗しました。時間をおいてもう一度どうぞ。
            </p>
          )}
          <p style={{ margin: "10px 2px 0", fontSize: 11.5, lineHeight: 1.7, color: "var(--ink-900)", opacity: 0.75 }}>
            名前もメールもいりません。「送る」を押した一言だけが吉川に届きます。
          </p>
        </div>
      )}

      <p style={{ margin: "14px 2px 0", fontSize: 12.5, lineHeight: 1.7, color: "var(--ink-900)" }}>
        いますぐ答えがほしいなら{" "}
        <a
          href="/uketsuke?kind=question"
          data-ga="cta_click"
          data-ga-place="question-box"
          style={{ color: "var(--red-600)", fontWeight: 700 }}
        >
          AIに質問する
        </a>
      </p>
    </Card>
  );
}
