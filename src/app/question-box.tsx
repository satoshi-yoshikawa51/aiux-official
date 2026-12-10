"use client";
/* ============================================================
   記事下の「匿名一言質問ボックス」。

   問い合わせフォームは「名前・メール・用件」の時点で重く、
   月1件も使われていなかった（2026-12の月次レポート）。
   こちらは入力欄1つ・匿名・送りっぱなしOKに振り切った
   「質問の入口」。いい質問は用語集のFAQやXでの回答ネタになる
   前提なので、雑多な質問ほど歓迎。

   きちんと返信がほしい相談は /uketsuke（AI受付）の
   「仕事の相談・問い合わせ」側に誘導する。
   送信先はどちらも同じ Formspree。
   ============================================================ */
import React from "react";
import { Button, Card } from "./ds";
import { track } from "./ga";
import { FORMSPREE_ENDPOINT } from "./data";

export function QuestionBox({ place }: { place: string }) {
  const [text, setText] = React.useState("");
  const [state, setState] = React.useState<"idle" | "sending" | "done" | "error">("idle");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = text.trim();
    if (!q || state === "sending") return;
    setState("sending");
    const data = new FormData();
    data.set("_subject", `【質問ボックス】${place}`);
    data.set("name", "匿名の読者");
    data.set("message", `■ 質問（${place} のページから）\n${q}`);
    try {
      const res = await fetch(FORMSPREE_ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } });
      if (res.ok) {
        /* 本文はGAに送らない（自由入力に個人情報が混ざりうるため） */
        track("question_submit", { place });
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
          質問、届きました！
        </div>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.9, color: "var(--ink-900)" }}>
          いい質問は用語集やXで回答します。
          返信がほしい相談は{" "}
          <a href="/uketsuke" style={{ color: "var(--ink-900)", fontWeight: 700 }}>
            AI受付
          </a>
          からどうぞ。
        </p>
      </Card>
    );
  }

  return (
    <Card variant="soft" padding={20}>
      <div style={{ fontFamily: "var(--font-heading)", fontWeight: 900, fontSize: 15, marginBottom: 6 }}>
        <i className="ph-bold ph-chat-teardrop-text" style={{ color: "var(--red-500)", marginRight: 6 }} />
        AIのこと、匿名でなんでも質問どうぞ
      </div>
      <p style={{ margin: "0 0 12px", fontSize: 12.5, lineHeight: 1.8, color: "var(--text-muted)" }}>
        名前・メール不要の送りっぱなしOK。いい質問は用語集やXで回答することがあります。
      </p>
      <form onSubmit={onSubmit} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="例：結局なにから始めればいい？"
          maxLength={500}
          aria-label="匿名の質問"
          style={{
            flex: "1 1 220px",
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
          <i className="ph-bold ph-warning" /> 送信に失敗しました。時間をおいて試すか、
          <a href="/uketsuke" style={{ color: "var(--red-600)" }}>
            AI受付
          </a>
          からどうぞ。
        </p>
      )}
      <p style={{ margin: "10px 2px 0", fontSize: 11.5, lineHeight: 1.7, color: "var(--text-muted)" }}>
        仕事の相談・返信がほしい方は{" "}
        <a href="/uketsuke" style={{ color: "var(--red-600)", fontWeight: 700 }}>
          AI受付（仕事の相談・問い合わせ）
        </a>
        へ。
      </p>
    </Card>
  );
}
