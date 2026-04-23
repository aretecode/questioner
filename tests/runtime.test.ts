import { afterEach, describe, expect, it, vi } from "vitest";
import type { ToolResult } from "../src/widget/runtime";
import { createHostRuntime } from "../src/widget/runtime";

type MessageHandler = (event: { source: unknown; data: unknown }) => void;
type FakeHostWindow = Window & {
  openai?: Record<string, unknown>;
  parent: unknown;
};

function createFakeHostWindow({
  openai,
}: {
  openai?: Record<string, unknown>;
} = {}) {
  const listeners = new Map<string, Set<MessageHandler>>();
  const postMessages: Array<Record<string, unknown>> = [];
  let nextRequestId = 0;

  const hostWindow = {
    openai,
    parent: null,
    addEventListener(type: string, handler: MessageHandler) {
      const handlers = listeners.get(type) ?? new Set();
      handlers.add(handler);
      listeners.set(type, handlers);
    },
    removeEventListener(type: string, handler: MessageHandler) {
      listeners.get(type)?.delete(handler);
    },
    setInterval,
    clearInterval,
  } as unknown as FakeHostWindow;

  const parent = {
    postMessage(message: Record<string, unknown>) {
      postMessages.push(message);
      if (message.method === "ui/initialize") {
        queueMicrotask(() => {
          dispatchMessage({
            jsonrpc: "2.0",
            id: message.id,
            result: { ok: true, requestId: ++nextRequestId },
          });
        });
      }
    },
  } as unknown as Window;

  hostWindow.parent = parent;

  function dispatchMessage(data: unknown) {
    listeners.get("message")?.forEach((handler) => {
      handler({
        source: parent,
        data,
      });
    });
  }

  const dispatchToolResult = (toolResult: ToolResult) => {
    dispatchMessage({
      jsonrpc: "2.0",
      method: "ui/notifications/tool-result",
      params: toolResult,
    });
  };

  return {
    hostWindow,
    postMessages,
    dispatchToolResult,
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("widget host runtime", () => {
  it("initializes the MCP Apps bridge even when window.openai exists", async () => {
    const { hostWindow, postMessages } = createFakeHostWindow({
      openai: {},
    });
    const runtime = createHostRuntime(hostWindow);

    await runtime.initialize();

    expect(
      postMessages.some((message) => message.method === "ui/initialize"),
    ).toBe(true);
  });

  it("replays tool results that arrive before the widget subscribes", async () => {
    const { hostWindow, dispatchToolResult } = createFakeHostWindow();
    const runtime = createHostRuntime(hostWindow);
    const received: ToolResult[] = [];

    dispatchToolResult({
      structuredContent: {
        status: "ready",
      },
      _meta: {
        questioner: {
          questionnaireId: "buffered",
          revision: "qnr_buffered",
        },
      },
    });

    const unsubscribe = runtime.subscribeToToolResults((toolResult) => {
      received.push(toolResult);
    });

    await Promise.resolve();

    expect(received).toEqual([
      {
        structuredContent: {
          status: "ready",
        },
        _meta: {
          questioner: {
            questionnaireId: "buffered",
            revision: "qnr_buffered",
          },
        },
      },
    ]);

    unsubscribe();
  });

  it("detects delayed window.openai globals after subscription", async () => {
    vi.useFakeTimers();

    const openai: Record<string, unknown> = {};
    const { hostWindow } = createFakeHostWindow({ openai });
    const runtime = createHostRuntime(hostWindow);
    const received: ToolResult[] = [];

    const unsubscribe = runtime.subscribeToToolResults((toolResult) => {
      received.push(toolResult);
    });

    openai.toolOutput = {
      status: "ready",
    };
    openai.toolResponseMetadata = {
      questioner: {
        questionnaireId: "delayed",
        revision: "qnr_delayed",
      },
    };

    await vi.advanceTimersByTimeAsync(150);

    expect(received).toEqual([
      {
        structuredContent: {
          status: "ready",
        },
        _meta: {
          questioner: {
            questionnaireId: "delayed",
            revision: "qnr_delayed",
          },
        },
      },
    ]);

    unsubscribe();
  });
});
