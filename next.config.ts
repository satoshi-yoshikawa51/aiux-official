import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // キャラクター工房（/character-workshop/）は相対URLで通信するので、末尾スラッシュが要る。
  // Nextの「末尾スラッシュを外す」既定を切り、下の redirects で工房以外にだけ掛け直している
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return [
      // 自己完結の3DゲームHTML（public/game/index.html）を /game で配信
      { source: "/game", destination: "/game/index.html" },
      // 白紙のLP（public/lp/index.html）を /lp で配信。
      // LP設計の生成は /api/lp がClaude APIへプロキシする
      { source: "/lp", destination: "/lp/index.html" },
    ];
  },
  async redirects() {
    return [
      // 末尾スラッシュつきのURLは、これまでどおり外した方へ恒久（308）で送る。
      // 例外は /character-workshop/ だけ（→ src/app/character-workshop/）
      { source: "/:path((?!character-workshop/$).+)/", destination: "/:path", permanent: true },
      // 「いぬがたり」は /cheer で公開したあとに /inugatari へ移した。
      // 旧URLで貼られたリンクが死なないよう恒久（308）で送る
      { source: "/cheer", destination: "/inugatari", permanent: true },
      { source: "/cheer/:path*", destination: "/inugatari/:path*", permanent: true },
      // 旧URL aiux-official.vercel.app へのアクセスを正規ドメイン
      // comixai.dev へ恒久（308）リダイレクトし、評価を集約する。
      // プレビューデプロイ(aiux-official-xxxx.vercel.app)は対象外。
      {
        source: "/:path*",
        has: [{ type: "host", value: "aiux-official.vercel.app" }],
        destination: "https://comixai.dev/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
