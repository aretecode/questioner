import {
  RESOURCE_MIME_TYPE,
  registerAppResource,
  registerAppTool,
} from "@modelcontextprotocol/ext-apps/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import {
  APP_NAME,
  APP_VERSION,
  PRESENT_TOOL_NAME,
  SECURITY_SCHEMES,
  SUBMIT_TOOL_NAME,
  WIDGET_UI_CSP,
  WIDGET_URI,
} from "./constants";
import {
  buildPresentQuestionnaireResult,
  buildSubmitQuestionnaireResult,
  getQuestionnaireTokenSecret,
  presentQuestionnaireInputSchema,
  presentQuestionnaireOutputSchema,
  submitQuestionnaireInputSchema,
  submitQuestionnaireOutputSchema,
} from "./questionnaire-domain";
import { readWidgetHtml } from "./widget-html";

type TextToolResult = {
  content: Array<{ type: "text"; text: string }>;
  structuredContent: Record<string, unknown>;
  _meta: Record<string, unknown>;
};

type ToolVisibility = "model" | "app";
type ToolMetaOptions = {
  resourceUri: string;
  visibility?: ToolVisibility[];
  invoking: string;
  invoked: string;
  includeTemplate?: boolean;
};

function logToolEvent(event: string, details: Record<string, unknown>) {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.QUESTIONER_ENABLE_REQUEST_LOGS !== "1"
  ) {
    return;
  }

  console.info(
    JSON.stringify({
      scope: APP_NAME,
      event,
      timestamp: new Date().toISOString(),
      ...details,
    }),
  );
}

export function buildToolMeta({
  resourceUri,
  visibility,
  invoking,
  invoked,
  includeTemplate = true,
}: ToolMetaOptions) {
  const meta: {
    securitySchemes: typeof SECURITY_SCHEMES;
    ui: Record<string, unknown>;
    "openai/toolInvocation/invoking": string;
    "openai/toolInvocation/invoked": string;
    "openai/outputTemplate"?: string;
  } = {
    securitySchemes: SECURITY_SCHEMES,
    ui: visibility ? { visibility } : {},
    "openai/toolInvocation/invoking": invoking,
    "openai/toolInvocation/invoked": invoked,
  };

  if (includeTemplate) {
    meta.ui = {
      ...meta.ui,
      resourceUri,
    };
    meta["openai/outputTemplate"] = resourceUri;
  }

  return meta;
}

export function createQuestionerServer({
  tokenSecret = getQuestionnaireTokenSecret(),
  widgetDomain,
}: {
  tokenSecret?: string;
  widgetDomain?: string;
} = {}) {
  const server = new McpServer({
    name: APP_NAME,
    version: APP_VERSION,
  });
  const widgetHtmlPromise = readWidgetHtml();

  registerAppResource(
    server,
    "questioner-widget",
    WIDGET_URI,
    {
      description:
        "A paged questionnaire UI with single-select options, optional custom answers, and inline tooltips.",
    },
    async () => {
      const widgetHtml = await widgetHtmlPromise;

      return {
        contents: [
          {
            uri: WIDGET_URI,
            mimeType: RESOURCE_MIME_TYPE,
            text: widgetHtml,
            _meta: {
              ui: {
                prefersBorder: true,
                csp: WIDGET_UI_CSP,
                ...(widgetDomain ? { domain: widgetDomain } : {}),
              },
              "openai/widgetDescription":
                "An inline questionnaire widget that shows one question at a time with multiple-choice answers, optional custom answers, and info tooltips.",
            },
          },
        ],
      };
    },
  );

  registerAppTool(
    server,
    PRESENT_TOOL_NAME,
    {
      title: "Present questionnaire",
      description:
        "Use this when ChatGPT should ask the user a structured questionnaire inside the widget one question at a time.",
      inputSchema: presentQuestionnaireInputSchema,
      outputSchema: presentQuestionnaireOutputSchema,
      annotations: {
        readOnlyHint: true,
        openWorldHint: false,
        destructiveHint: false,
      },
      _meta: buildToolMeta({
        resourceUri: WIDGET_URI,
        visibility: ["model"],
        invoking: "Preparing Questioner…",
        invoked: "Questioner ready",
      }),
    },
    async (args) => {
      logToolEvent("tool_call", {
        tool: PRESENT_TOOL_NAME,
        questionnaireId: args?.questionnaireId ?? null,
        questionCount: Array.isArray(args?.questions)
          ? args.questions.length
          : null,
      });

      const result = buildPresentQuestionnaireResult(args, {
        secret: tokenSecret,
      });

      logToolEvent("tool_result", {
        tool: PRESENT_TOOL_NAME,
        questionnaireId: result?.structuredContent?.questionnaireId ?? null,
        revision: result?.structuredContent?.revision ?? null,
        status: result?.structuredContent?.status ?? null,
      });

      return result as TextToolResult;
    },
  );

  registerAppTool(
    server,
    SUBMIT_TOOL_NAME,
    {
      title: "Submit questionnaire answers",
      description:
        "Use this when the questionnaire widget needs to validate and normalize the user's final answers before ChatGPT continues.",
      inputSchema: submitQuestionnaireInputSchema,
      outputSchema: submitQuestionnaireOutputSchema,
      annotations: {
        readOnlyHint: true,
        openWorldHint: false,
        destructiveHint: false,
      },
      _meta: buildToolMeta({
        resourceUri: WIDGET_URI,
        visibility: ["app"],
        invoking: "Validating answers…",
        invoked: "Answers recorded",
        includeTemplate: false,
      }),
    },
    async (args) => {
      logToolEvent("tool_call", {
        tool: SUBMIT_TOOL_NAME,
        questionnaireId: args?.questionnaireId ?? null,
        revision: args?.revision ?? null,
        answerCount: Array.isArray(args?.answers) ? args.answers.length : null,
      });

      const result = buildSubmitQuestionnaireResult(args, {
        secret: tokenSecret,
      });

      logToolEvent("tool_result", {
        tool: SUBMIT_TOOL_NAME,
        questionnaireId: result?.structuredContent?.questionnaireId ?? null,
        revision: result?.structuredContent?.revision ?? null,
        status: result?.structuredContent?.status ?? null,
        answerCount: result?.structuredContent?.answerCount ?? null,
      });

      return result as TextToolResult;
    },
  );

  return server;
}
