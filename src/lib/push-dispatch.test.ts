import { afterEach, describe, expect, it, vi } from "vitest";
import { dispatchPush, type PushTarget } from "./push-dispatch";
import { testPush } from "./domain/push";

const target = (id: string): PushTarget => ({
  id,
  endpoint: `https://push.example/${id}`,
  p256dh: "k",
  auth: "a",
});
const payload = testPush();

afterEach(() => vi.restoreAllMocks());

describe("dispatchPush", () => {
  it("sends the JSON payload to every device", async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const remove = vi.fn();
    const result = await dispatchPush({
      targets: [target("a"), target("b")],
      payload,
      send,
      remove,
    });
    expect(result).toEqual({ sent: 2, removed: 0, failed: 0 });
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0][1]).toBe(JSON.stringify(payload));
    expect(remove).not.toHaveBeenCalled();
  });

  it("removes subscriptions that the push service reports gone", async () => {
    const send = vi.fn(async (t: PushTarget) => {
      if (t.id === "mati")
        throw Object.assign(new Error("gone"), { statusCode: 410 });
    });
    const remove = vi.fn().mockResolvedValue(undefined);
    const result = await dispatchPush({
      targets: [target("hidup"), target("mati")],
      payload,
      send,
      remove,
    });
    expect(result).toEqual({ sent: 1, removed: 1, failed: 0 });
    expect(remove).toHaveBeenCalledWith(["mati"]);
  });

  it("logs other errors without throwing or removing", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const send = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error("boom"), { statusCode: 500 }));
    const remove = vi.fn();
    const result = await dispatchPush({
      targets: [target("a")],
      payload,
      send,
      remove,
    });
    expect(result).toEqual({ sent: 0, removed: 0, failed: 1 });
    expect(remove).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalled();
  });

  it("gives up on a device that does not answer in time", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const send = vi.fn(() => new Promise<never>(() => {}));
    const result = await dispatchPush({
      targets: [target("lambat")],
      payload,
      send,
      remove: vi.fn(),
      timeoutMs: 20,
    });
    expect(result.failed).toBe(1);
  });

  it("does nothing without devices", async () => {
    const send = vi.fn();
    expect(
      await dispatchPush({ targets: [], payload, send, remove: vi.fn() }),
    ).toEqual({ sent: 0, removed: 0, failed: 0 });
    expect(send).not.toHaveBeenCalled();
  });
});
