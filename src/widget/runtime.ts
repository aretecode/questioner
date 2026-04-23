import { APP_VERSION } from "../constants";

type OpenAIHost = {
  toolOutput?: unknown;
  toolResponseMetadata?: unknown;
  widgetState?: unknown;
  setWidgetState?: (value: unknown) => void;
  callTool?: (name: string, args: unknown) => Promise<unknown>;
  sendFollowUpMessage?: (message: {
    prompt: string;
    scrollToBottom: boolean;
  }) => Promise<unknown>;
  notifyIntrinsicHeight?: () => void;
  requestClose?: () => void;
};

type HostWindow = Window & {
  openai?: OpenAIHost;
};

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function createRpcBridge(hostWindow: HostWindow) {
  let requestId = 0;
  let initialized = null;
  let latestToolResult = null;
  const pending = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (reason?: unknown) => void }
  >();
  const toolResultListeners = new Set<(payload: unknown) => void>();

  const handleMessage = (event) => {
    if (event.source !== hostWindow.parent) {
      return;
    }

    const message = event.data;
    if (!isPlainObject(message) || message.jsonrpc !== "2.0") {
      return;
    }

    if (typeof message.id === "number") {
      const request = pending.get(message.id);
      if (!request) {
        return;
      }

      pending.delete(message.id);
      if (message.error) {
        request.reject(message.error);
        return;
      }

      request.resolve(message.result);
      return;
    }

    if (message.method === "ui/notifications/tool-result") {
      latestToolResult = message.params ?? null;
      toolResultListeners.forEach((listener) => {
        listener(message.params ?? null);
      });
    }
  };

  hostWindow.addEventListener("message", handleMessage, { passive: true });

  const rawRequest = (method, params) =>
    new Promise((resolve, reject) => {
      const id = ++requestId;
      pending.set(id, { resolve, reject });
      hostWindow.parent.postMessage(
        { jsonrpc: "2.0", id, method, params },
        "*",
      );
    });

  const rawNotify = (method, params) => {
    hostWindow.parent.postMessage({ jsonrpc: "2.0", method, params }, "*");
  };

  async function ensureInitialized() {
    if (initialized) {
      return initialized;
    }

    initialized = (async () => {
      await rawRequest("ui/initialize", {
        appInfo: { name: "questioner-widget", version: APP_VERSION },
        appCapabilities: {},
        protocolVersion: "2026-01-26",
      });
      rawNotify("ui/notifications/initialized", {});
    })();

    return initialized;
  }

  return {
    async initialize() {
      await ensureInitialized();
    },
    async request(method, params) {
      await ensureInitialized();
      return rawRequest(method, params);
    },
    subscribeToToolResults(listener) {
      toolResultListeners.add(listener);
      if (latestToolResult) {
        queueMicrotask(() => listener(latestToolResult));
      }
      return () => toolResultListeners.delete(listener);
    },
    getLatestToolResult() {
      return latestToolResult;
    },
    destroy() {
      hostWindow.removeEventListener("message", handleMessage);
      pending.forEach((request) => {
        request.reject(
          new Error("Bridge destroyed before the request completed."),
        );
      });
      pending.clear();
      toolResultListeners.clear();
    },
  };
}

function getToolResultFromGlobals(hostWindow) {
  const openai = hostWindow.openai;
  if (!openai) {
    return null;
  }

  const hasOutput = typeof openai.toolOutput !== "undefined";
  const hasMeta = typeof openai.toolResponseMetadata !== "undefined";
  if (!hasOutput && !hasMeta) {
    return null;
  }

  return {
    structuredContent: openai.toolOutput ?? null,
    _meta: openai.toolResponseMetadata ?? null,
  };
}

function getToolResultSignature(toolResult) {
  if (!toolResult || typeof toolResult !== "object") {
    return "";
  }

  const questionnaire = toolResult?._meta?.questionnaire;
  if (
    questionnaire &&
    typeof questionnaire.questionnaireId === "string" &&
    typeof questionnaire.revision === "string"
  ) {
    return [
      questionnaire.questionnaireId,
      questionnaire.revision,
      toolResult?.structuredContent?.status ?? "",
    ].join(":");
  }

  return JSON.stringify(toolResult);
}

export function extractToolResult(payload) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  if ("structuredContent" in payload || "_meta" in payload) {
    return payload;
  }

  if (isPlainObject(payload.result)) {
    return payload.result;
  }

  return null;
}

export function createHostRuntime(hostWindow) {
  const bridge = createRpcBridge(hostWindow);

  return {
    kind: "host-bridge",
    async initialize() {
      try {
        await bridge.initialize();
      } catch (error) {
        if (!hostWindow.openai) {
          throw error;
        }
      }
    },
    getInitialToolResult() {
      return (
        getToolResultFromGlobals(hostWindow) ?? bridge.getLatestToolResult()
      );
    },
    getPersistedWidgetState() {
      return hostWindow.openai?.widgetState ?? null;
    },
    persistWidgetState(widgetState) {
      if (typeof hostWindow.openai?.setWidgetState === "function") {
        hostWindow.openai.setWidgetState(widgetState);
      }
    },
    async callTool(name, args) {
      if (typeof hostWindow.openai?.callTool === "function") {
        return hostWindow.openai.callTool(name, args);
      }

      return bridge.request("tools/call", { name, arguments: args });
    },
    async sendFollowUpMessage(prompt) {
      if (typeof hostWindow.openai?.sendFollowUpMessage === "function") {
        return hostWindow.openai.sendFollowUpMessage({
          prompt,
          scrollToBottom: true,
        });
      }

      return bridge.request("ui/message", {
        role: "user",
        content: [{ type: "text", text: prompt }],
      });
    },
    notifyIntrinsicHeight() {
      if (typeof hostWindow.openai?.notifyIntrinsicHeight === "function") {
        try {
          hostWindow.openai.notifyIntrinsicHeight();
        } catch {
          // Optional helper in ChatGPT.
        }
      }
    },
    requestClose() {
      if (typeof hostWindow.openai?.requestClose === "function") {
        return hostWindow.openai.requestClose();
      }

      return undefined;
    },
    subscribeToToolResults(listener) {
      let lastSignature = "";

      const emitNext = (payload) => {
        const nextToolResult = extractToolResult(payload);
        if (!nextToolResult) {
          return;
        }

        const nextSignature = getToolResultSignature(nextToolResult);
        if (nextSignature && nextSignature === lastSignature) {
          return;
        }

        lastSignature = nextSignature;
        listener(nextToolResult);
      };

      emitNext(getToolResultFromGlobals(hostWindow));
      const unsubscribeBridge = bridge.subscribeToToolResults(emitNext);

      const pollForGlobals =
        typeof hostWindow.setInterval === "function" &&
        typeof hostWindow.clearInterval === "function"
          ? hostWindow.setInterval(() => {
              emitNext(getToolResultFromGlobals(hostWindow));
            }, 100)
          : null;

      return () => {
        unsubscribeBridge();
        if (pollForGlobals !== null) {
          hostWindow.clearInterval(pollForGlobals);
        }
      };
    },
    destroy() {
      bridge.destroy();
    },
  };
}
