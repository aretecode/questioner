import { buildPresentQuestionnaireResult } from "./questionnaire-domain";
import { readWidgetHtml } from "./widget-html";

const PREVIEW_SECRET = "questioner-preview-secret";

type PreviewOptions = {
  delayedGlobals?: boolean;
};
type PreviewToolResult = ReturnType<typeof createPreviewQuestionnaire>;

function createPreviewQuestionnaire() {
  return buildPresentQuestionnaireResult(
    {
      questionnaireId: "widget-preview",
      title: "Preview Questioner flow",
      intro:
        'Use this local preview to inspect the Questioner UI. Choose an option, or use the last "Other" row to type your own answer.',
      submitLabel: "Continue",
      dismissLabel: "Dismiss",
      questions: [
        {
          id: "core_deliverable",
          prompt:
            "What should this planning pass treat as the core deliverable?",
          subprompt: "Choose the narrowest useful scope.",
          required: true,
          allowCustom: true,
          options: [
            {
              id: "core_importer",
              label: "Core importer",
              description: "Importer only.",
              recommended: true,
            },
            {
              id: "intake",
              label: "Importer + breeder intake",
              description: "Importer plus intake workflow.",
            },
          ],
        },
        {
          id: "timeline",
          prompt: "What time horizon should this plan optimize for?",
          required: true,
          options: [
            {
              id: "two_weeks",
              label: "2 weeks",
              description: "Fastest possible milestone.",
            },
            {
              id: "one_month",
              label: "1 month",
              description: "A more complete first-pass plan.",
            },
          ],
        },
      ],
    },
    { secret: PREVIEW_SECRET },
  );
}

function buildPreviewBootstrap(
  toolResult: PreviewToolResult,
  { delayedGlobals = false }: PreviewOptions = {},
) {
  const toolOutput = JSON.stringify(toolResult.structuredContent);
  const toolResponseMetadata = JSON.stringify(toolResult._meta);

  if (delayedGlobals) {
    return `<script>
window.openai = {
  widgetState: null,
  setWidgetState(value) { this.widgetState = value; },
  notifyIntrinsicHeight() {},
  async callTool() { return { structuredContent: { status: "accepted", questionnaireId: "widget-preview", revision: "preview-revision", title: "Preview Questioner flow", questionCount: 2, answerCount: 2, answers: [], message: "Answers captured." }, _meta: { followUpPrompt: "Preview follow-up prompt." } }; },
  async sendFollowUpMessage() {},
  requestClose() {}
};
setTimeout(() => {
  window.openai.toolOutput = ${toolOutput};
  window.openai.toolResponseMetadata = ${toolResponseMetadata};
}, 400);
</script><div id="app"></div>`;
  }

  return `<script>
window.openai = {
  toolOutput: ${toolOutput},
  toolResponseMetadata: ${toolResponseMetadata},
  widgetState: null,
  setWidgetState(value) { this.widgetState = value; },
  notifyIntrinsicHeight() {},
  async callTool() { return { structuredContent: { status: "accepted", questionnaireId: "widget-preview", revision: "preview-revision", title: "Preview Questioner flow", questionCount: 2, answerCount: 2, answers: [], message: "Answers captured." }, _meta: { followUpPrompt: "Preview follow-up prompt." } }; },
  async sendFollowUpMessage() {},
  requestClose() {}
};
</script><div id="app"></div>`;
}

export async function createWidgetPreviewHtml({
  delayedGlobals = false,
}: PreviewOptions = {}) {
  const toolResult = createPreviewQuestionnaire();
  const bootstrap = buildPreviewBootstrap(toolResult, { delayedGlobals });

  return (await readWidgetHtml()).replace('<div id="app"></div>', bootstrap);
}
