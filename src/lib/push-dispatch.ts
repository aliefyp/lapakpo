import type { PushPayload } from "./domain/push";

export type PushTarget = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

/** Mengirim satu pesan; melempar error dengan `statusCode` bila layanan push menolak. */
export type PushSender = (target: PushTarget, body: string) => Promise<unknown>;

export type DispatchResult = { sent: number; removed: number; failed: number };

const TIMEOUT_MS = 5000;

/**
 * Kirim ke semua perangkat secara paralel. Tidak pernah melempar: push hanya pelengkap, jadi
 * kegagalan dicatat saja. Langganan yang dijawab 404/410 sudah mati dan dihapus lewat `remove`.
 */
export async function dispatchPush({
  targets,
  payload,
  send,
  remove,
  timeoutMs = TIMEOUT_MS,
}: {
  targets: PushTarget[];
  payload: PushPayload;
  send: PushSender;
  remove: (ids: string[]) => Promise<unknown>;
  timeoutMs?: number;
}): Promise<DispatchResult> {
  const body = JSON.stringify(payload);
  const dead: string[] = [];
  let sent = 0;
  let failed = 0;
  await Promise.all(
    targets.map(async (target) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          send(target, body),
          new Promise<never>((_, reject) => {
            timer = setTimeout(
              () => reject(new Error("push timeout")),
              timeoutMs,
            );
          }),
        ]);
        sent++;
      } catch (error) {
        const status = (error as { statusCode?: number })?.statusCode;
        if (status === 404 || status === 410) dead.push(target.id);
        else {
          failed++;
          console.error("push gagal", status ?? "", error);
        }
      } finally {
        clearTimeout(timer);
      }
    }),
  );
  if (dead.length > 0) {
    try {
      await remove(dead);
    } catch (error) {
      console.error("hapus langganan push gagal", error);
    }
  }
  return { sent, removed: dead.length, failed };
}
