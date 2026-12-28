"use client";
/* ============================================================
   COMIXAI AI受付 — 全画面チャット型お問い合わせ。
   通常時: /api/uketsuke（Claude）が用件をヒアリング → 要約
   API未設定/エラー時: スクリプト受付モード（選択式）に自動切替
   要約確定後: お名前+メールを入力して Formspree で送信
   レイアウトは一般的なAIチャットアプリ風:
   中央カラム・下部固定入力・会話前はセンターの空状態
   ============================================================ */
import React from "react";
import { Badge, Button, Card, Input } from "../ds";
import { track } from "../ga";
import { FORMSPREE_ENDPOINT, CONTACT_EMAIL } from "../data";

/* —— 型 —— */
interface Msg {
  role: "user" | "assistant";
  text: string;
  /** 表示専用（システム案内など）。APIには送らない */
  localOnly?: boolean;
}
interface Summary {
  category: string;
  summary: string;
  details: string;
}

const GREETING =
  "こんにちは！COMIXAI AI受付です。講演・寄稿・制作・取材などのご相談の一次受付を担当しています。まずは、どんなご用件か教えてください。";

const QUESTION_GREETING =
  "質問モードです。AIのこと、匿名でなんでも聞いてください。まず私がその場で答えます。そのまま吉川に届けることもできます。";

const CATEGORY_CHIPS = ["講演のご相談", "記事・寄稿の依頼", "制作のご相談", "取材・メディア", "コラボの提案", "その他"];
const TIMING_CHIPS = ["できるだけ早く", "1ヶ月以内をめどに", "2〜3ヶ月以内をめどに", "時期は未定"];
const QUESTION_CHIPS = ["AI、何から始めればいい？", "ChatGPTとClaude、どっちがいい？", "仕事で使うとき何に気をつける？"];

/* 入口の分岐：気軽な「質問」と、返信が前提の「仕事の相談・問い合わせ」。
   1つの重いフォームに混ざっていたせいで両方とも来なくなっていたので、
   冒頭で分けて、それぞれに最適化する（2026-12） */
type Kind = "question" | "inquiry";

/* チップ表示テキスト → 要約カテゴリ */
function chipToCategory(chip: string): string {
  if (chip.startsWith("講演")) return "講演";
  if (chip.startsWith("記事")) return "寄稿";
  if (chip.startsWith("制作")) return "制作";
  if (chip.startsWith("取材")) return "取材";
  if (chip.startsWith("コラボ")) return "コラボ";
  return "その他";
}

const COL = "min(760px, 94vw)"; // チャットカラム幅

/* —— スクリプト受付モードの進行 —— */
type ScriptStep = "category" | "detail" | "timing" | "extra" | "done";

export default function UketsukeChat() {
  const [kind, setKind] = React.useState<Kind | null>(null);
  const kindRef = React.useRef(kind);
  kindRef.current = kind;
  const [messages, setMessages] = React.useState<Msg[]>([]);
  const [input, setInput] = React.useState("");

  /* 質問モード：直近の質問と回答（「吉川に届ける」カードの材料） */
  const [lastAsk, setLastAsk] = React.useState<{ q: string; a: string | null; links: { title: string; url: string }[] } | null>(null);
  const [fwdState, setFwdState] = React.useState<"idle" | "sending" | "done" | "error">("idle");
  const [fwdOpen, setFwdOpen] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [sending, setSending] = React.useState(false);
  const [mode, setMode] = React.useState<"ai" | "scripted">("ai");
  const [script, setScript] = React.useState<{ step: ScriptStep; category: string; detail: string; timing: string }>({
    step: "category",
    category: "",
    detail: "",
    timing: "",
  });
  const [summary, setSummary] = React.useState<Summary | null>(null);
  const [phase, setPhase] = React.useState<"chat" | "confirm" | "done">("chat");
  const [sendState, setSendState] = React.useState<"idle" | "sending" | "error">("idle");
  const [sendErr, setSendErr] = React.useState("");
  const logRef = React.useRef<HTMLDivElement>(null);
  const modeRef = React.useRef(mode);
  modeRef.current = mode;

  /* 空状態のキャラを透過アニメで動かす。
     透過webm(VP9)対応ブラウザは動画、Safari等はアニメWebPに切替。
     Xアプリ等のiOS WKWebViewはUAに"Safari"を含まないので、iOS端末
     そのものでも判定する（Mac風UAのiPadOSはタッチ点数で検出） */
  const [alphaVideo, setAlphaVideo] = React.useState(false);
  React.useEffect(() => {
    const ua = navigator.userAgent;
    const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isSafari = /^((?!chrome|android).)*safari/i.test(ua);
    const v = document.createElement("video");
    if (!isIOS && !isSafari && v.canPlayType('video/webm; codecs="vp9"')) setAlphaVideo(true);
  }, []);

  const started = messages.some((m) => m.role === "user");

  /* 新しい発言が増えたらログ末尾へスクロール。
     「吉川に直接聞く」でフォームが開いたときも下に伸びるので、
     送信ボタンが画面外に隠れないよう同じく末尾へ送る */
  React.useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending, phase, fwdOpen, fwdState]);

  function push(msg: Msg) {
    setMessages((prev) => [...prev, msg]);
  }

  /* ---- 計測 ----------------------------------------------------------
     どの段階まで進んだかだけを送る。会話の本文・氏名・メールは
     絶対に載せない（GAに個人情報を入れてはいけない）。
     種別（講演/寄稿/制作/取材/コラボ/その他）は本人を特定しないので、
     どの相談が多いか分かるように付けている。
     ここが無かったせいで、AI受付から実際に依頼が届いているのか、
     1件も届いていないのかすら分からない状態だった。 -------------------- */
  const startedRef = React.useRef(false);
  function markStarted() {
    if (startedRef.current) return;
    startedRef.current = true;
    track("uketsuke_start", { mode: modeRef.current, kind: kindRef.current ?? "unknown" });
  }

  function chooseKind(k: Kind, via: "choice" | "link" = "choice") {
    setKind(k);
    track("uketsuke_mode", { kind: k, via });
    setMessages([{ role: "assistant", text: k === "inquiry" ? GREETING : QUESTION_GREETING }]);
  }

  /* 記事の「AIに質問する」から来た人（?kind=question）は、
     2択の入口を飛ばして質問モードから始める */
  React.useEffect(() => {
    if (new URLSearchParams(window.location.search).get("kind") === "question") chooseKind("question", "link");
  }, []);

  /* —— 質問モード：AI司書（/api/search）に即答させる。
     直近のやりとりをhistoryで渡すので「もっと詳しく」等の追い質問も通じる。
     回答中の【1】等の資料番号は、検索ページと違って資料一覧を出さないため
     ここでは意味を持たない——表示前に取り除く —— */
  const qHistoryRef = React.useRef<{ q: string; a: string }[]>([]);
  async function questionRespond(q: string) {
    setSending(true);
    setLastAsk(null);
    setFwdState("idle");
    setFwdOpen(false);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ q, history: qHistoryRef.current }),
      });
      const data = await res.json().catch(() => ({}));
      const raw = typeof data.answer === "string" ? data.answer : "";
      const answer = raw.replace(/【\d+】/g, "").replace(/[ \t]+([。、])/g, "$1").trim() || null;
      const links = Array.isArray(data.results)
        ? (data.results as { title?: unknown; url?: unknown }[])
            .slice(0, 3)
            .map((r) => ({ title: String(r.title ?? ""), url: String(r.url ?? "") }))
            .filter((l) => l.title && l.url)
        : [];
      push({
        role: "assistant",
        text:
          answer ??
          "うまく即答できませんでした…。そのまま続けて聞いてもらうか、下の「吉川に直接聞く」からどうぞ。",
      });
      if (answer) qHistoryRef.current = [...qHistoryRef.current.slice(-2), { q, a: answer }];
      setLastAsk({ q, a: answer, links });
    } catch {
      push({ role: "assistant", text: "通信エラーで答えられませんでした。下の「吉川に直接聞く」からそのまま送れます。" });
      setLastAsk({ q, a: null, links: [] });
    } finally {
      setSending(false);
    }
  }

  /* 質問をFormspreeで転送。匿名のまま送れる（メールは返事がほしい人だけ） */
  async function onForward(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!lastAsk || fwdState === "sending") return;
    const email = String(new FormData(e.currentTarget).get("email") || "").trim();
    const data = new FormData();
    data.set("_subject", "【質問ボックス】AI受付");
    data.set("name", "匿名の読者");
    if (email) data.set("email", email);
    const transcript = messages
      .filter((m) => !m.localOnly)
      .map((m) => `[${m.role === "user" ? "質問者" : "AI司書"}] ${m.text}`)
      .join("\n");
    data.set(
      "message",
      `■ 匿名質問（AI受付・質問モード）\n${lastAsk.q}` +
        (lastAsk.a ? "" : "\n（AIは即答できなかった質問です）") +
        `\n\n—— やりとりの全文 ——\n${transcript}`,
    );
    setFwdState("sending");
    try {
      const res = await fetch(FORMSPREE_ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } });
      if (res.ok) {
        /* 質問本文はGAに送らない。メール有無だけ見る（返信希望率） */
        track("uketsuke_forward", { answered: lastAsk.a ? "yes" : "no", with_email: email ? "yes" : "no" });
        setFwdState("done");
      } else {
        track("uketsuke_error", { mode: "question", reason: "rejected" });
        setFwdState("error");
      }
    } catch {
      track("uketsuke_error", { mode: "question", reason: "network" });
      setFwdState("error");
    }
  }
  const summarizedRef = React.useRef(false);
  React.useEffect(() => {
    if (!summary || summarizedRef.current) return;
    summarizedRef.current = true;
    track("uketsuke_summary", { mode: modeRef.current, category: summary.category });
  }, [summary]);

  /* —— スクリプト受付モード —— */
  function scriptedRespond(userText: string, state = script) {
    if (state.step === "category") {
      const category = chipToCategory(userText);
      setScript({ ...state, step: "detail", category });
      push({
        role: "assistant",
        text: `「${category}」のご相談ですね、ありがとうございます。内容をできるだけ具体的に教えてください。（例: テーマ、対象、規模、参考リンクなど）`,
      });
    } else if (state.step === "detail") {
      setScript({ ...state, step: "timing", detail: userText });
      push({ role: "assistant", text: "ありがとうございます。ご希望の時期はありますか？" });
    } else if (state.step === "timing") {
      setScript({ ...state, step: "extra", timing: userText });
      push({
        role: "assistant",
        text: "承知しました。最後に、補足しておきたいことがあればどうぞ。（なければ「特になし」でOKです）",
      });
    } else if (state.step === "extra") {
      const extra = userText.trim() === "特になし" ? "" : userText;
      const s: Summary = {
        category: state.category,
        summary: `${state.category}のご相談（${state.timing}）`,
        details:
          `・ご相談内容: ${state.detail}\n・ご希望時期: ${state.timing}` + (extra ? `\n・補足: ${extra}` : ""),
      };
      setScript({ ...state, step: "done" });
      setSummary(s);
      push({ role: "assistant", text: "ありがとうございます。内容をまとめました。確認のうえ、送信にお進みください。" });
      setPhase("confirm");
    }
  }

  /* —— AI受付モード —— */
  async function aiRespond(history: Msg[]) {
    setSending(true);
    try {
      const res = await fetch("/api/uketsuke", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: history.filter((m) => !m.localOnly).map((m) => ({ role: m.role, content: m.text })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.fallback || (!data.reply && !data.summary)) {
        switchToScripted(history);
        return;
      }
      if (data.reply) push({ role: "assistant", text: String(data.reply) });
      if (data.summary) {
        setSummary(data.summary as Summary);
        setPhase("confirm");
      }
    } catch {
      switchToScripted(history);
    } finally {
      setSending(false);
    }
  }

  /* AI→スクリプトへの切替。すでに聞けている内容は引き継ぐ */
  function switchToScripted(history: Msg[]) {
    setMode("scripted");
    push({
      role: "assistant",
      localOnly: true,
      text: "（ただいまAI受付が混み合っているため、かんたん受付モードに切り替えました。このまま続けられます）",
    });
    const firstUser = history.find((m) => m.role === "user");
    if (firstUser) {
      /* 最初の発言をカテゴリ回答として流用し、次の質問へ */
      scriptedRespond(firstUser.text, { step: "category", category: "", detail: "", timing: "" });
    } else {
      push({ role: "assistant", text: "ご用件の種類を選んでください。" });
    }
  }

  function send(text: string) {
    const t = text.trim();
    if (!t || sending || phase !== "chat" || !kindRef.current) return;
    markStarted();
    setInput("");
    const userMsg: Msg = { role: "user", text: t };
    const history = [...messages, userMsg];
    push(userMsg);
    if (kindRef.current === "question") {
      void questionRespond(t);
    } else if (modeRef.current === "scripted") {
      scriptedRespond(t);
    } else {
      void aiRespond(history);
    }
  }

  /* いま表示すべきクイック返信チップ */
  function currentChips(): string[] {
    if (phase !== "chat" || sending) return [];
    if (kind === "question") return started ? [] : QUESTION_CHIPS;
    if (mode === "scripted") {
      if (script.step === "category") return CATEGORY_CHIPS;
      if (script.step === "timing") return TIMING_CHIPS;
      if (script.step === "extra") return ["特になし"];
      return [];
    }
    /* AIモードは最初の一言だけチップで補助 */
    return started ? [] : CATEGORY_CHIPS;
  }

  /* —— Formspree 送信 —— */
  async function onConfirmSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!summary) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const transcript = messages
      .filter((m) => !m.localOnly)
      .map((m) => `[${m.role === "user" ? "訪問者" : "AI受付"}] ${m.text}`)
      .join("\n");
    const message = [
      `■ 種別: ${summary.category}`,
      `■ 要約: ${summary.summary}`,
      "■ 詳細:",
      summary.details,
      "",
      "—— AI受付の会話ログ ——",
      transcript,
    ].join("\n");
    const data = new FormData();
    data.set("_subject", `【AI受付】お問い合わせ（${summary.category}）`);
    data.set("name", String(fd.get("name") || ""));
    data.set("email", String(fd.get("email") || ""));
    data.set("message", message);

    const configured = !FORMSPREE_ENDPOINT.includes("REPLACE_WITH_FORM_ID");
    if (!configured) {
      /* メーラーが開いたところまでしか分からないので method で区別する */
      track("uketsuke_submit", { mode: modeRef.current, category: summary.category, method: "mailto" });
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("【AI受付】お問い合わせ")}&body=${encodeURIComponent(message)}`;
      return;
    }
    setSendState("sending");
    setSendErr("");
    try {
      const res = await fetch(FORMSPREE_ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } });
      if (res.ok) {
        track("uketsuke_submit", { mode: modeRef.current, category: summary.category, method: "form" });
        setSendState("idle");
        setPhase("done");
      } else {
        const j = await res.json().catch(() => ({}));
        setSendErr((j.errors && j.errors.map((x: { message: string }) => x.message).join(" / ")) || "送信に失敗しました。");
        /* 失敗も数えないと、届いていないことに永遠に気づけない */
        track("uketsuke_error", { mode: modeRef.current, reason: "rejected" });
        setSendState("error");
      }
    } catch {
      setSendErr("通信エラーが発生しました。");
      track("uketsuke_error", { mode: modeRef.current, reason: "network" });
      setSendState("error");
    }
  }

  /* 確認画面から会話に戻る */
  function backToChat() {
    setPhase("chat");
    if (mode === "scripted") {
      /* スクリプトモードは補足ステップに戻して追記してもらう */
      setScript((s) => ({ ...s, step: "extra" }));
      push({ role: "assistant", text: "追加・修正したい内容をどうぞ。（この内容で補足として反映します）" });
    } else {
      push({ role: "assistant", localOnly: true, text: "（修正したい点をそのまま伝えてください。要約を作り直します）" });
    }
  }

  const chips = currentChips();

  const avatar = (size: number) => (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src="/uketsuke/char-icon.webp"
      alt=""
      style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", objectPosition: "50% 4%", border: "1.5px solid var(--ink-900)", background: "var(--paper-0)", flex: "none" }}
    />
  );

  const chipBtn = (c: string, big = false) => (
    <button
      key={c}
      type="button"
      onClick={() => send(c)}
      className="uke-chip"
      style={{
        fontFamily: "var(--font-heading)",
        fontWeight: 700,
        fontSize: big ? 14 : 13,
        color: "var(--ink-900)",
        background: "var(--paper-0)",
        border: "1.5px solid var(--ink-900)",
        borderRadius: "var(--radius-full)",
        padding: big ? "10px 18px" : "7px 14px",
        cursor: "pointer",
        boxShadow: big ? "2px 2px 0 rgba(20,17,15,0.85)" : "none",
      }}
    >
      {c}
    </button>
  );

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      {/* ═══ 会話ログ（空状態はセンター表示） ═══ */}
      <div ref={logRef} style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
        {!started && phase === "chat" ? (
          /* —— 空状態: AIチャットアプリの初期画面風 —— */
          <div style={{ minHeight: "100%", display: "flex", alignItems: "center", justifyContent: "center", padding: "30px 0" }}>
            <div style={{ width: COL, textAlign: "center" }}>
              {/* Reactはmuted属性をSSRで落とすためvideoは生HTMLで埋め込む */}
              <span
                role="img"
                aria-label="COMIXAI AI受付のキャラクター"
                style={{ display: "block", width: 124, aspectRatio: "488 / 522", margin: "0 auto 16px", filter: "drop-shadow(3px 4px 0 rgba(20,17,15,0.22))" }}
                dangerouslySetInnerHTML={{
                  __html: alphaVideo
                    ? '<video src="/uketsuke/char-alpha.webm" autoplay muted loop playsinline preload="auto" aria-hidden="true" style="width:100%;height:100%;object-fit:contain;display:block;"></video>'
                    : '<img src="/uketsuke/char-anim.webp" alt="" style="width:100%;height:100%;object-fit:contain;display:block;">',
                }}
              />
              {kind === null ? (
                /* —— 入口の分岐：質問か、仕事の相談か —— */
                <>
                  <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(24px,4vw,34px)", lineHeight: 1.4, margin: "0 0 10px" }}>
                    こんにちは、AI受付です。
                  </h1>
                  <p style={{ fontSize: 14.5, lineHeight: 2, color: "var(--text-body)", margin: "0 0 22px" }}>
                    気軽な質問も、仕事のご相談も、ここでどうぞ。近いほうを選んでください。
                  </p>
                  <div style={{ display: "grid", gap: 12, textAlign: "left" }}>
                    <button type="button" onClick={() => chooseKind("question")} style={{ all: "unset", cursor: "pointer" }}>
                      <Card variant="pop" padding={18} hover>
                        <div style={{ fontFamily: "var(--font-heading)", fontWeight: 900, fontSize: 16, marginBottom: 4 }}>
                          <i className="ph-bold ph-chat-teardrop-text" style={{ color: "var(--red-500)", marginRight: 8 }} />
                          質問する（匿名OK）
                        </div>
                        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.9, color: "var(--text-body)" }}>
                          AIのこと、なんでも一言でどうぞ。まずAIがその場で答えます。いい質問は用語集やXで吉川が回答することも。名前・メールは不要です。
                        </p>
                      </Card>
                    </button>
                    <button type="button" onClick={() => chooseKind("inquiry")} style={{ all: "unset", cursor: "pointer" }}>
                      <Card variant="pop" padding={18} hover>
                        <div style={{ fontFamily: "var(--font-heading)", fontWeight: 900, fontSize: 16, marginBottom: 4 }}>
                          <i className="ph-bold ph-briefcase" style={{ color: "var(--red-500)", marginRight: 8 }} />
                          仕事の相談・問い合わせ
                        </div>
                        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.9, color: "var(--text-body)" }}>
                          講演・執筆・マンガ制作・AI導入相談など。内容はAIが整理して吉川本人に直接届き、メールでご返信します。
                        </p>
                      </Card>
                    </button>
                  </div>
                </>
              ) : kind === "question" ? (
                <>
                  <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(24px,4vw,34px)", lineHeight: 1.4, margin: "0 0 10px" }}>
                    匿名でどうぞ。
                  </h1>
                  <p style={{ fontSize: 14.5, lineHeight: 2, color: "var(--text-body)", margin: "0 0 26px" }}>
                    AIのこと、なんでも一言で聞いてください。まずAIがその場で答えて、そのまま吉川に届けることもできます。
                  </p>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                    {QUESTION_CHIPS.map((c) => chipBtn(c, true))}
                  </div>
                  <p style={{ margin: "22px 0 0", fontSize: 12.5, color: "var(--text-muted)" }}>
                    仕事のご相談は{" "}
                    <button type="button" onClick={() => chooseKind("inquiry")} style={{ all: "unset", cursor: "pointer", color: "var(--red-600)", fontWeight: 700 }}>
                      仕事の相談・問い合わせ
                    </button>{" "}
                    へ
                  </p>
                </>
              ) : (
                <>
                  <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(24px,4vw,34px)", lineHeight: 1.4, margin: "0 0 10px" }}>
                    ご用件をどうぞ。
                  </h1>
                  <p style={{ fontSize: 14.5, lineHeight: 2, color: "var(--text-body)", margin: "0 0 26px" }}>
                    講演・寄稿・制作・取材などのご相談をチャットでヒアリングして、そのまま吉川本人にお届けします。
                  </p>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                    {CATEGORY_CHIPS.map((c) => chipBtn(c, true))}
                  </div>
                  <p style={{ margin: "22px 0 0", fontSize: 12.5, color: "var(--text-muted)" }}>
                    気軽な質問だけなら{" "}
                    <button type="button" onClick={() => chooseKind("question")} style={{ all: "unset", cursor: "pointer", color: "var(--red-600)", fontWeight: 700 }}>
                      質問する（匿名OK）
                    </button>{" "}
                    へ
                  </p>
                </>
              )}
            </div>
          </div>
        ) : (
          /* —— 会話ビュー —— */
          <div style={{ width: COL, margin: "0 auto", padding: "22px 0 16px", display: "grid", gap: 14 }}>
            {messages.map((m, i) =>
              m.role === "assistant" ? (
                <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-end", maxWidth: "88%" }}>
                  {avatar(30)}
                  <div
                    style={{
                      background: m.localOnly ? "transparent" : "var(--paper-0)",
                      border: m.localOnly ? "1.5px dashed rgba(20,17,15,0.3)" : "var(--bw-line) solid var(--ink-900)",
                      borderRadius: "14px 14px 14px 4px",
                      padding: "11px 15px",
                      fontSize: 15,
                      lineHeight: 1.9,
                      color: m.localOnly ? "var(--text-muted)" : "var(--text-body)",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {m.text}
                  </div>
                </div>
              ) : (
                <div key={i} style={{ justifySelf: "end", maxWidth: "82%" }}>
                  <div style={{ background: "var(--red-500)", color: "#fff", borderRadius: "14px 14px 4px 14px", border: "var(--bw-line) solid var(--ink-900)", padding: "11px 15px", fontSize: 15, lineHeight: 1.9, whiteSpace: "pre-wrap" }}>
                    {m.text}
                  </div>
                </div>
              )
            )}
            {sending && (
              <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
                {avatar(30)}
                <div style={{ background: "var(--paper-0)", border: "var(--bw-line) solid var(--ink-900)", borderRadius: "14px 14px 14px 4px", padding: "11px 15px", fontSize: 14, color: "var(--text-muted)" }}>
                  考え中…
                </div>
              </div>
            )}

            {/* 質問モード：関連ページ＋「吉川に届ける」カード */}
            {kind === "question" && lastAsk && !sending && (
              <Card variant="soft" padding={18} style={{ marginTop: 4 }}>
                {lastAsk.links.length > 0 && (
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: 13, color: "var(--text-muted)", marginBottom: 6 }}>
                      <i className="ph-bold ph-book-open" style={{ marginRight: 5 }} />
                      あわせて読むなら
                    </div>
                    <div style={{ display: "grid", gap: 4 }}>
                      {lastAsk.links.map((l) => (
                        <a key={l.url} href={l.url} data-ga="card_click" data-ga-place="uketsuke-question" data-ga-path={l.url} style={{ fontSize: 13.5, fontWeight: 700, color: "var(--red-600)", textDecoration: "none" }}>
                          → {l.title}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {fwdState === "done" ? (
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.9, color: "var(--text-body)", fontWeight: 700 }}>
                    <i className="ph-bold ph-paper-plane-tilt" style={{ color: "var(--red-500)", marginRight: 6 }} />
                    吉川に届きました！いい質問は用語集やXで回答します。続けて別の質問もどうぞ。
                  </p>
                ) : !fwdOpen ? (
                  /* 次のアクションは2択：AIに続けて聞く／吉川に直接聞く */
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => inputRef.current?.focus()}
                      iconRight={<i className="ph-bold ph-chat-circle-dots" />}
                    >
                      続けてAIに聞く
                    </Button>
                    <Button variant="primary" size="md" onClick={() => setFwdOpen(true)} iconRight={<i className="ph-bold ph-user" />}>
                      吉川に直接聞く
                    </Button>
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>（匿名のまま送れます）</span>
                  </div>
                ) : (
                  <>
                    <p style={{ margin: "0 0 10px", fontSize: 13.5, lineHeight: 1.9, color: "var(--text-body)" }}>
                      ここまでのやりとりごと、<b>吉川に届けます</b>（匿名のまま・いい質問は公開で回答することがあります）。
                    </p>
                    {/* スマホ幅で送信ボタンが折返しの行末に埋もれないよう、縦積み＋全幅にする */}
                    <form onSubmit={onForward} style={{ display: "grid", gap: 8 }}>
                      <input
                        type="email"
                        name="email"
                        placeholder="返事がほしい場合だけメールを（任意）"
                        aria-label="メールアドレス（任意）"
                        style={{
                          width: "100%",
                          minWidth: 0,
                          fontFamily: "var(--font-body)",
                          fontSize: 14,
                          color: "var(--text-strong)",
                          background: "var(--paper-0)",
                          border: "1.5px solid var(--ink-900)",
                          borderRadius: "var(--radius-full)",
                          padding: "9px 14px",
                          boxSizing: "border-box",
                        }}
                      />
                      <Button type="submit" variant="primary" size="md" disabled={fwdState === "sending"} iconRight={<i className="ph-bold ph-paper-plane-tilt" />}>
                        {fwdState === "sending" ? "送信中…" : "吉川に届ける"}
                      </Button>
                    </form>
                    {fwdState === "error" && (
                      <p style={{ margin: "8px 0 0", fontSize: 12.5, color: "var(--red-600)", fontWeight: 700 }}>
                        <i className="ph-bold ph-warning" /> 送信に失敗しました。時間をおいてもう一度どうぞ。
                      </p>
                    )}
                  </>
                )}
              </Card>
            )}

            {/* 確認カード */}
            {phase === "confirm" && summary && (
              <Card variant="pop" padding={20} style={{ marginTop: 4 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                  <Badge tone="red">{summary.category}</Badge>
                  <span style={{ fontFamily: "var(--font-heading)", fontWeight: 900, fontSize: 15 }}>お問い合わせ内容の確認</span>
                </div>
                <p style={{ margin: "0 0 8px", fontSize: 14.5, fontWeight: 700, color: "var(--text-strong)", lineHeight: 1.8 }}>{summary.summary}</p>
                <p style={{ margin: "0 0 14px", fontSize: 13.5, lineHeight: 1.9, color: "var(--text-body)", whiteSpace: "pre-wrap", background: "var(--paper-100)", border: "1px solid rgba(20,17,15,0.12)", borderRadius: "var(--radius-sm)", padding: "10px 12px" }}>
                  {summary.details}
                </p>
                <form onSubmit={onConfirmSubmit} style={{ display: "grid", gap: 12 }}>
                  <Input label="お名前" name="name" placeholder="山田 太郎" required />
                  <Input label="メールアドレス" name="email" type="email" placeholder="you@example.com" hint="ご返信先になります" required />
                  {sendState === "error" && (
                    <div style={{ fontSize: 13, color: "var(--red-600)", fontWeight: 700 }}>
                      <i className="ph-bold ph-warning" /> {sendErr}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <Button type="submit" variant="primary" size="md" disabled={sendState === "sending"} iconRight={<i className="ph-bold ph-paper-plane-tilt" />}>
                      {sendState === "sending" ? "送信中…" : "この内容で送信する"}
                    </Button>
                    <Button variant="secondary" size="md" onClick={backToChat}>
                      内容を追加・修正する
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            {/* 送信完了 */}
            {phase === "done" && (
              <Card variant="pop" padding={22} style={{ background: "var(--yellow-400)", textAlign: "center", marginTop: 4 }}>
                <div style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 20, marginBottom: 8 }}>送信できました！</div>
                <p style={{ margin: "0 0 16px", fontSize: 14, lineHeight: 1.9, color: "var(--ink-900)" }}>
                  お問い合わせありがとうございます。
                  <br />
                  内容を確認のうえ、吉川本人よりメールでご返信します。
                </p>
                <p style={{ margin: "0 0 16px", fontSize: 12.5, lineHeight: 1.8, color: "var(--ink-900)", opacity: 0.75 }}>
                  ※ 3日たっても返信がない場合は、お手数ですが {CONTACT_EMAIL} へ直接ご連絡ください。
                </p>
                <a href="/" style={{ textDecoration: "none" }}>
                  <Button variant="ink" size="md" iconRight={<i className="ph-bold ph-house" />}>
                    トップへ戻る
                  </Button>
                </a>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* ═══ 下部固定の入力バー ═══ */}
      <div style={{ borderTop: "var(--bw-line) solid var(--ink-900)", background: "var(--paper-50)" }}>
        <div style={{ width: COL, margin: "0 auto", padding: "12px 0 10px" }}>
          {/* クイック返信チップ（会話中のみ。空状態はセンターに出す） */}
          {started && chips.length > 0 && phase === "chat" && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>{chips.map((c) => chipBtn(c))}</div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            style={{ display: "flex", gap: 10 }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                kind === null ? "まず上でどちらか選んでください" : phase === "chat" ? (kind === "question" ? "質問を一言でどうぞ…" : "AIに話しかける…") : "上のカードから送信できます"
              }
              maxLength={800}
              disabled={phase !== "chat" || kind === null}
              aria-label="メッセージ"
              style={{
                flex: 1,
                minWidth: 0,
                fontFamily: "var(--font-body)",
                fontSize: 16,
                color: "var(--text-strong)",
                background: "var(--paper-0)",
                border: "var(--bw-line) solid var(--ink-900)",
                borderRadius: "var(--radius-full)",
                padding: "12px 18px",
                boxSizing: "border-box",
                opacity: phase === "chat" && kind !== null ? 1 : 0.55,
              }}
            />
            {/* ▍「送信」と書かない
                紙飛行機＋送信だと、この時点で問い合わせが吉川に届くように
                見えて押しにくい。実際に届くのは最後の確認カードの
                「この内容で送信する」だけなので、ここは会話のボタンにする */}
            <Button type="submit" variant="primary" size="md" disabled={phase !== "chat" || kind === null || sending || !input.trim()} iconRight={<i className="ph-bold ph-chat-circle-dots" />}>
              {kind === "question" ? "AIに聞く" : "AIに話す"}
            </Button>
          </form>
          <p style={{ margin: "8px 2px 0", fontFamily: "var(--font-mono)", fontSize: 10.5, lineHeight: 1.7, color: "var(--text-muted)" }}>
            {kind === "question"
              ? "匿名のままでOK。質問は「吉川に届ける」を押すまで送信されません。公開で回答することがあります。"
              : "AIによる一次受付です。この会話はまだ送信されません——内容がまとまったら、最後の確認画面で見てから送れます。"}
            <a href="/#contact" style={{ color: "var(--red-600)" }}>通常フォーム</a>／
            <a href="/works/uketsuke" style={{ color: "var(--red-600)" }}>この作品について</a>
          </p>
        </div>
      </div>
    </div>
  );
}
