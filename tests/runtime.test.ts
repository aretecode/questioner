import { afterEach, describe, expect, it, vi } from "vitest";

import { createHostRuntime } from "../src/widget/runtime";

function createFakeHostWindow({ openai } = {}) {
  const listeners = new Map();
  const postMessages = [];
  let nextRequestId = 0;

  const hostWindow: any = {
    openai,
    parent: null,
    addEventListener(type, handler) {
      const handlers = listeners.get(type) ?? new Set();
      handlers.add(handler);
      listeners.set(type, handlers);
    },
    removeEventListener(type, handler) {
      listeners.get(type)?.delete(handler);
    },
    setInterval,
    clearInterval,
  };

  const parent: any = {
    postMessage(message) {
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
  };

  hostWindow.parent = parent;

  function dispatchMessage(data) {
    listeners.get("message")?.forEach((handler) => {
      handler({
        source: parent,
        data,
      });
    });
  }

  return {
    hostWindow,
    postMessages,
    dispatchToolResult(toolResult) {
      dispatchMessage({
        jsonrpc: "2.0",
        method: "ui/notifications/tool-result",
        params: toolResult,
      });
    },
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
    const received = [];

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

    const openai: any = {};
    const { hostWindow } = createFakeHostWindow({ openai });
    const runtime = createHostRuntime(hostWindow);
    const received = [];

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
