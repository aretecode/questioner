import type { Root } from "react-dom/client";

import { QuestionerWidgetApp } from "./questioner-widget-app";
import type { ToolResult } from "./runtime";
import { createHostRuntime } from "./runtime";

type WidgetRuntime = {
  initialize: () => Promise<void> | void;
  callTool: (name: string, args: unknown) => Promise<unknown>;
  sendFollowUpMessage: (prompt: string) => Promise<unknown>;
  destroy?: () => void;
};
type WidgetHostWindow = Window & { openai?: unknown };
type MountOptions = {
  target: Element | DocumentFragment;
  runtime?: WidgetRuntime;
  initialToolResult?: ToolResult | null;
  hostWindow?: WidgetHostWindow;
  createRoot: (container: Element | DocumentFragment) => Root;
};

export function mountQuestionerWidget({
  target,
  runtime = createHostRuntime(window),
  initialToolResult = null,
  hostWindow = window,
  createRoot,
}: MountOptions) {
  const root = createRoot(target);
  root.render(
    <QuestionerWidgetApp
      runtime={runtime}
      initialToolResult={initialToolResult}
      hostWindow={hostWindow}
    />,
  );

  return {
    destroy() {
      root.unmount();
      runtime.destroy?.();
    },
  };
}
