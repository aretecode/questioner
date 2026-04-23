import { WIDGET_HTML } from "./generated/widget-html.generated";

const MISSING_WIDGET_HTML_MESSAGE =
  'Missing built widget asset "questioner-widget.html". Run "bun run build:widget" before starting the server.';

export function readWidgetHtml(): Promise<string> {
  if (!WIDGET_HTML) {
    return Promise.reject(new Error(MISSING_WIDGET_HTML_MESSAGE));
  }

  return Promise.resolve(WIDGET_HTML);
}
