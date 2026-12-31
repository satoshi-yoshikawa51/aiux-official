/* ============================================================
   キャラクター工房｜キャラの中身（文章＋画像）を置く非公開の保存先。

   本番は Vercel Blob の**非公開ストア**。URLを知っていても外からは読めず、
   必ずこのサーバーを通して、本人の分だけを返す。
   手元（Vercel外）はメモリに置く。再起動で消える。

   Vercelの関数は1回に4.5MBまでしか受け渡しできないので、
   大きなキャラは shelf.ts が3MBごとの切れ端にしてここへ置く。
   ============================================================ */
import { del, get, list, put } from "@vercel/blob";
import { HOSTED } from "./config";

export interface Objects {
  put(key: string, bytes: Uint8Array, ttlDays?: number): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
  list(prefix: string): Promise<string[]>;
  del(keys: string[]): Promise<void>;
}

function blobObjects(token: string): Objects {
  return {
    async put(key, bytes, ttlDays) {
      await put(key, Buffer.from(bytes), {
        access: "private",
        token,
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/octet-stream",
        ...(ttlDays ? { ttlDays } : {}),
      });
    },
    async get(key) {
      const found = await get(key, { access: "private", token, useCache: false });
      if (!found || found.statusCode !== 200 || !found.stream) return null;
      return new Uint8Array(await new Response(found.stream).arrayBuffer());
    },
    async list(prefix) {
      const keys: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await list({ prefix, cursor, limit: 1000, token });
        keys.push(...page.blobs.map((b) => b.pathname));
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
      return keys;
    },
    async del(keys) {
      for (let i = 0; i < keys.length; i += 100) await del(keys.slice(i, i + 100), { token });
    },
  };
}

function memoryObjects(): Objects {
  const g = globalThis as { __cwObjects?: Map<string, Uint8Array> };
  const files = (g.__cwObjects ??= new Map());
  return {
    async put(key, bytes) {
      files.set(key, bytes.slice());
    },
    async get(key) {
      return files.get(key) ?? null;
    },
    async list(prefix) {
      return [...files.keys()].filter((k) => k.startsWith(prefix));
    },
    async del(keys) {
      for (const k of keys) files.delete(k);
    },
  };
}

/** Vercel上で Blob が未接続なら null（＝一覧に保存できない、と正直に返す） */
export function objects(): Objects | null {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (token) return blobObjects(token);
  return HOSTED ? null : memoryObjects();
}
