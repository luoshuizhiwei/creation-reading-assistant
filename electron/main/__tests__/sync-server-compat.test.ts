import crypto from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const tempDirs: string[] = [];

vi.mock("electron", () => ({
  app: {
    getPath: (name: string) => path.join(os.tmpdir(), `cra-sync-mock-${name}`),
    getName: () => "creation-reading-assistant",
    isPackaged: false
  }
}));

import { setActiveDataRoot } from "../storage";
import { normalizeInspirationItem } from "../inspiration-store";
import { saveProgress } from "../progress-store";
import {
  applySyncPush,
  createPairingTokenUnlocked,
  mergeByUpdatedAt,
  startSyncServerUnlocked,
  stopSyncServerUnlocked
} from "../sync-server";

function md5(buf: Buffer): string {
  return crypto.createHash("md5").update(buf).digest("hex");
}

function sha256(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

async function setupRoot(): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "cra-lan-compat-"));
  tempDirs.push(dir);
  setActiveDataRoot(dir);
  return dir;
}

afterEach(async () => {
  await stopSyncServerUnlocked();
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await rm(dir, { recursive: true, force: true });
  }
});

describe("LAN sync Android compatibility contracts", () => {
  it("accepts Android MD5, fp1, SHA-256 and empty contentHash uploads without clobbering Android hash", async () => {
    const dataRoot = await setupRoot();
    const status = await startSyncServerUnlocked();
    const base = `http://${status.addresses[0]}:${status.port}`;
    const pairing = await createPairingTokenUnlocked();
    const iso = new Date().toISOString();
    const device = { deviceId: "android-dev-1", name: "Test Phone", platform: "android", pairedAt: iso, lastSeenAt: iso };

    const pairResp = await fetch(`${base}/sync/pair`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ device, token: pairing.token })
    });
    expect(pairResp.status).toBe(200);
    const { authToken } = (await pairResp.json()) as { authToken: string };
    const authHeaders = { "content-type": "application/json", "x-device-id": device.deviceId, "x-sync-token": authToken };

    const smallBytes = Buffer.from("测试 TXT\n第一章 内容。\n", "utf8");
    const bookMd5 = md5(smallBytes);
    const bigBytes = Buffer.alloc(256 * 1024 + 16, 0x41);
    bigBytes[bigBytes.length - 1] = 0x42;
    const fp1Hash = `fp1|${bigBytes.length}|${md5(bigBytes.subarray(0, 256 * 1024))}|${md5(bigBytes.subarray(bigBytes.length - 256 * 1024))}`;
    const shaBytes = Buffer.from("sha256 book body", "utf8");
    const shaHash = sha256(shaBytes);
    const emptyBytes = Buffer.from("no hash book body", "utf8");

    const mkBook = (id: string, bytes: Buffer, contentHash?: string) => ({
      id,
      type: "book" as const,
      revision: 1,
      deviceId: device.deviceId,
      updatedAt: iso,
      payload: {
        id,
        title: `测试-${id}`,
        format: "txt",
        size: bytes.length,
        importedAt: iso,
        originalFileName: `${id}.txt`,
        ...(contentHash ? { contentHash } : {}),
        revision: 1,
        deviceId: device.deviceId,
        updatedAt: iso
      }
    });

    const pushResp = await fetch(`${base}/sync/push`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        device,
        books: [
          mkBook("b-md5", smallBytes, bookMd5),
          mkBook("b-fp1", bigBytes, fp1Hash),
          mkBook("b-sha", shaBytes, shaHash),
          mkBook("b-empty", emptyBytes)
        ],
        progress: [],
        sessions: [],
        inspirations: []
      })
    });
    expect(pushResp.status).toBe(200);

    const putMd5 = await fetch(`${base}/sync/books/b-md5/file`, { method: "PUT", headers: authHeaders, body: smallBytes });
    expect(putMd5.status).toBe(200);
    expect(((await putMd5.json()) as { contentHash: string }).contentHash).toBe(bookMd5);

    const putFp1 = await fetch(`${base}/sync/books/b-fp1/file`, { method: "PUT", headers: authHeaders, body: bigBytes });
    expect(putFp1.status).toBe(200);
    expect(((await putFp1.json()) as { contentHash: string }).contentHash).toBe(fp1Hash);

    const putSha = await fetch(`${base}/sync/books/b-sha/file`, { method: "PUT", headers: authHeaders, body: shaBytes });
    expect(putSha.status).toBe(200);
    expect(((await putSha.json()) as { contentHash: string }).contentHash).toBe(shaHash);

    const putEmpty = await fetch(`${base}/sync/books/b-empty/file`, { method: "PUT", headers: authHeaders, body: emptyBytes });
    expect(putEmpty.status).toBe(200);
    expect(((await putEmpty.json()) as { contentHash: string }).contentHash).toBe(sha256(emptyBytes));

    // 错误字节仍须拒绝
    const badPut = await fetch(`${base}/sync/books/b-md5/file`, {
      method: "PUT",
      headers: authHeaders,
      body: Buffer.from("tampered", "utf8")
    });
    expect(badPut.status).toBe(500);

    const lib = JSON.parse(await readFile(path.join(dataRoot, "AppLibrary", "library.json"), "utf8"));
    expect(lib.books.find((b: { id: string }) => b.id === "b-md5").contentHash).toBe(bookMd5);
  });

  it("preserves Android conflict/reviewing values and R5 inspiration fields", () => {
    const iso = "2026-12-25T00:00:00.000Z";
    const normalized = normalizeInspirationItem({
      id: "insp-r5",
      title: "测试灵感",
      body: "正文",
      type: "conflict",
      status: "reviewing",
      tags: ["标签A"],
      categoryIds: ["cat-1"],
      adoptions: [{ kind: "text", value: "采用", createdAt: iso }],
      excerpts: [{ bookId: "b1", excerpt: "摘录" }],
      mergedInto: null,
      source: { bookId: "b1", locatorJson: "{\"offset\":12}", createdAt: iso },
      createdAt: iso,
      updatedAt: iso,
      revision: 1,
      deviceId: "android-1"
    });
    expect(normalized?.type).toBe("conflict");
    expect(normalized?.status).toBe("reviewing");
    expect(normalized?.categoryIds).toEqual(["cat-1"]);
    expect(normalized?.adoptions).toEqual([{ kind: "text", value: "采用", createdAt: iso }]);
    expect(normalized?.excerpts).toEqual([{ bookId: "b1", excerpt: "摘录" }]);
    expect(normalized?.mergedInto).toBeNull();
    expect(normalized?.source?.locatorJson).toBe("{\"offset\":12}");
  });

  it("keeps completed and unread sticky when saving rolled-back progress on desktop", async () => {
    await setupRoot();
    const iso = "2026-12-25T00:00:00.000Z";
    const device = { deviceId: "android-dev-2", name: "Phone", platform: "android" as const, pairedAt: iso, lastSeenAt: iso };
    await applySyncPush({
      device,
      books: [
        {
          id: "b-fin",
          type: "book",
          revision: 1,
          deviceId: device.deviceId,
          updatedAt: iso,
          payload: { id: "b-fin", title: "已读完测试书", format: "txt", size: 10, importedAt: iso, revision: 1, deviceId: device.deviceId, updatedAt: iso }
        },
        {
          id: "b-shelved",
          type: "book",
          revision: 1,
          deviceId: device.deviceId,
          updatedAt: iso,
          payload: { id: "b-shelved", title: "搁置测试书", format: "txt", size: 10, importedAt: iso, revision: 1, deviceId: device.deviceId, updatedAt: iso }
        }
      ],
      progress: [
        {
          id: "b-fin",
          type: "progress",
          revision: 1,
          deviceId: device.deviceId,
          updatedAt: iso,
          payload: {
            bookId: "b-fin",
            progressPercent: 1,
            completionState: "completed",
            completedAt: iso,
            currentLocation: { format: "txt", mode: "scroll", progressPercent: 1, updatedAt: iso },
            revision: 1,
            deviceId: device.deviceId,
            updatedAt: iso
          }
        },
        {
          id: "b-shelved",
          type: "progress",
          revision: 1,
          deviceId: device.deviceId,
          updatedAt: iso,
          payload: {
            bookId: "b-shelved",
            progressPercent: 0.4,
            completionState: "unread",
            currentLocation: { format: "txt", mode: "scroll", progressPercent: 0.4, updatedAt: iso },
            revision: 1,
            deviceId: device.deviceId,
            updatedAt: iso
          }
        }
      ],
      sessions: [],
      inspirations: []
    });

    const rolled = await saveProgress({
      bookId: "b-fin",
      location: { format: "txt", mode: "scroll", progressPercent: 0.799, updatedAt: iso }
    });
    expect(rolled.completionState).toBe("completed");
    expect(rolled.completedAt).toBe(iso);

    const shelved = await saveProgress({
      bookId: "b-shelved",
      location: { format: "txt", mode: "scroll", progressPercent: 0.6, updatedAt: iso }
    });
    expect(shelved.completionState).toBe("unread");
    expect(shelved.completedAt).toBeUndefined();
  });

  it("prefers higher revision before updatedAt, matching Android SyncMergePolicy", () => {
    const olderRevNewerTime = { revision: 2, updatedAt: "2026-12-25T02:00:00.000Z", deviceId: "d" };
    const higherRevOlderTime = { revision: 3, updatedAt: "2026-12-25T01:00:00.000Z", deviceId: "a" };
    expect(mergeByUpdatedAt(olderRevNewerTime, higherRevOlderTime)).toBe(higherRevOlderTime);
    expect(mergeByUpdatedAt(higherRevOlderTime, olderRevNewerTime)).toBe(higherRevOlderTime);

    const sameRevOlder = { revision: 2, updatedAt: "2026-12-25T01:00:00.000Z", deviceId: "d" };
    const sameRevNewer = { revision: 2, updatedAt: "2026-12-25T02:00:00.000Z", deviceId: "a" };
    expect(mergeByUpdatedAt(sameRevOlder, sameRevNewer)).toBe(sameRevNewer);
    expect(mergeByUpdatedAt(sameRevNewer, sameRevOlder)).toBe(sameRevNewer);
  });
});
