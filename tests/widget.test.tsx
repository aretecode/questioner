// @vitest-environment happy-dom

import "@testing-library/jest-dom/vitest";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildPresentQuestionnaireResult,
  buildSubmitQuestionnaireResult,
  prepareQuestionnaire,
  verifyQuestionnaireToken,
} from "../src/questionnaire-domain";
import { QuestionerWidgetApp } from "../src/widget/questioner-widget-app";
import type { ToolResult } from "../src/widget/runtime";

const TEST_KEY = ["widget", "fixture"].join("-");

function createQuestionnaireInput(revision: string) {
  return {
    questionnaireId: "delivery-scope",
    revision,
    title: "Planning pass",
    intro:
      'Answer the questionnaire inline. Use the last "Other" option when you need to type your own answer.',
    submitLabel: "Continue",
    dismissLabel: "Dismiss",
    questions: [
      {
        id: "core_deliverable",
        prompt: "What should this planning pass treat as the core deliverable?",
        subprompt: "Pick the closest fit.",
        required: true,
        allowCustom: true,
        customLabel: "Other",
        customPlaceholder: "Describe your choice",
        options: [
          {
            id: "core_importer",
            label: "Core importer",
            description: "Importer only.",
            recommended: true,
          },
          {
            id: "breeder_intake",
            label: "Importer + breeder intake",
            description: "Importer and breeder intake.",
          },
        ],
      },
      {
        id: "timeline",
        prompt: "What time horizon should this plan optimize for?",
        required: true,
        allowCustom: false,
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
  };
}

type RuntimeStubOptions = {
  initialToolResult?: ToolResult | null;
  widgetState?: unknown;
  callToolImpl?: (toolName: string, args: unknown) => Promise<unknown>;
};
type StandaloneHostWindow = Window & {
  openai?: unknown;
  parent: unknown;
};

function createRuntimeStub({
  initialToolResult,
  widgetState = null,
  callToolImpl,
}: RuntimeStubOptions = {}) {
  let listener: (payload: unknown) => void = () => undefined;

  return {
    kind: "test-runtime",
    initialize: vi.fn<() => Promise<void>>(async () => undefined),
    getInitialToolResult: vi.fn<() => ToolResult | null>(
      () => initialToolResult ?? null,
    ),
    getPersistedWidgetState: vi.fn<() => unknown>(() => widgetState),
    persistWidgetState: vi.fn<(widgetState: unknown) => void>(),
    callTool: vi.fn<(toolName: string, args: unknown) => Promise<unknown>>(
      callToolImpl ?? (async () => null),
    ),
    sendFollowUpMessage: vi.fn<(prompt: string) => Promise<void>>(
      async () => undefined,
    ),
    notifyIntrinsicHeight: vi.fn<() => void>(),
    requestClose: vi.fn<() => void>(),
    subscribeToToolResults: vi.fn<
      (nextListener: (payload: unknown) => void) => () => void
    >((nextListener: (payload: unknown) => void) => {
      listener = nextListener;
      return () => {
        listener = () => undefined;
      };
    }),
    emitToolResult(nextToolResult: ToolResult) {
      listener({ result: nextToolResult });
    },
    destroy: vi.fn<() => void>(),
  };
}

afterEach(() => {
  cleanup();
});

describe("questionnaire widget", () => {
  it("shows a structured loading skeleton before the questionnaire result arrives", async () => {
    let resolveInitialize: ((value?: undefined) => void) | undefined;
    const runtime = createRuntimeStub();
    runtime.initialize = vi.fn<() => Promise<undefined>>(
      () =>
        new Promise((resolve) => {
          resolveInitialize = resolve;
        }),
    );
    runtime.getInitialToolResult = vi.fn<() => ToolResult>(() =>
      buildPresentQuestionnaireResult(createQuestionnaireInput("loading-v1"), {
        secret: TEST_KEY,
      }),
    );

    render(
      <QuestionerWidgetApp
        runtime={runtime}
        initialToolResult={null}
        hostWindow={window}
      />,
    );

    expect(screen.getByTestId("questionnaire-loading")).toBeInTheDocument();
    expect(
      screen.getByTestId("questionnaire-loading-indicator"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("questionnaire-loading-progress"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("questionnaire-loading-skeleton"),
    ).toBeInTheDocument();

    await act(async () => {
      resolveInitialize?.();
    });

    await screen.findByTestId("questionnaire-progress");
    expect(screen.queryByTestId("questionnaire-loading")).toBeNull();
  });

  it("renders one question at a time and preserves answers across navigation", async () => {
    const presentation = buildPresentQuestionnaireResult(
      createQuestionnaireInput("v1"),
      { secret: TEST_KEY },
    );
    const runtime = createRuntimeStub({ initialToolResult: presentation });
    const user = userEvent.setup();

    render(
      <QuestionerWidgetApp
        runtime={runtime}
        initialToolResult={presentation}
        hostWindow={window}
      />,
    );

    await screen.findByTestId("questionnaire-progress");
    expect(
      screen.queryByText(
        'Answer the questionnaire inline. Use the last "Other" option when you need to type your own answer.',
      ),
    ).toBeNull();
    expect(screen.queryByText("Pick the closest fit.")).toBeNull();
    expect(screen.getByTestId("questionnaire-progress")).toHaveTextContent(
      "1 of 2",
    );
    await user.click(
      screen.getByTestId("option-button-core_deliverable-core_importer"),
    );

    await waitFor(() => {
      expect(screen.getByTestId("questionnaire-progress")).toHaveTextContent(
        "2 of 2",
      );
    });
    await user.click(screen.getByTestId("questionnaire-previous"));
    expect(screen.getByTestId("questionnaire-progress")).toHaveTextContent(
      "1 of 2",
    );
    expect(
      screen.getByTestId("option-row-core_deliverable-core_importer"),
    ).toHaveAttribute("data-selected", "true");
  });

  it("keeps mobile progress controls below the action row", async () => {
    const presentation = buildPresentQuestionnaireResult(
      createQuestionnaireInput("v1-mobile-layout"),
      { secret: TEST_KEY },
    );
    const runtime = createRuntimeStub({ initialToolResult: presentation });

    render(
      <QuestionerWidgetApp
        runtime={runtime}
        initialToolResult={presentation}
        hostWindow={window}
      />,
    );

    const actionRow = screen.getByTestId("questionnaire-dismiss").parentElement;
    const mobileProgress = screen.getByTestId("questionnaire-mobile-progress");
    const optionRow = screen.getByTestId(
      "option-row-core_deliverable-core_importer",
    );

    expect(actionRow?.nextElementSibling).toContainElement(mobileProgress);
    expect(mobileProgress).toHaveTextContent("1 of 2");
    expect(screen.getByTestId("questionnaire-mobile-previous")).toHaveClass(
      "h-10",
    );
    expect(screen.getByTestId("questionnaire-mobile-next")).toHaveClass("h-10");
    expect(optionRow).toHaveClass("gap-3");
    expect(optionRow).toHaveClass("sm:gap-4");
  });

  it("reveals the custom input, submits normalized answers, and sends a follow-up prompt", async () => {
    const prepared = prepareQuestionnaire(createQuestionnaireInput("v2"));
    const presentation = buildPresentQuestionnaireResult(
      createQuestionnaireInput("v2"),
      { secret: TEST_KEY },
    );
    const runtime = createRuntimeStub({
      initialToolResult: presentation,
      callToolImpl: async (toolName, args) => {
        const submitArgs = args as { questionnaireToken: string };
        expect(toolName).toBe("submit_questionnaire_answers");
        expect(
          verifyQuestionnaireToken(submitArgs.questionnaireToken, TEST_KEY),
        ).toEqual(prepared.questionnaire);
        return buildSubmitQuestionnaireResult(args, { secret: TEST_KEY });
      },
    });
    const user = userEvent.setup();

    render(
      <QuestionerWidgetApp
        runtime={runtime}
        initialToolResult={presentation}
        hostWindow={window}
      />,
    );

    await user.type(
      screen.getByTestId("custom-input-core_deliverable"),
      "Pilot launch{Enter}",
    );

    await waitFor(() => {
      expect(screen.getByTestId("questionnaire-progress")).toHaveTextContent(
        "2 of 2",
      );
    });
    await user.click(screen.getByTestId("option-button-timeline-two_weeks"));

    expect(screen.getByTestId("questionnaire-progress")).toHaveTextContent(
      "2 of 2",
    );
    expect(screen.getByTestId("questionnaire-primary")).toHaveTextContent(
      "Submit",
    );
    await user.click(screen.getByTestId("questionnaire-primary"));

    await waitFor(() => {
      expect(runtime.callTool).toHaveBeenCalledTimes(1);
      expect(runtime.sendFollowUpMessage).toHaveBeenCalledTimes(1);
    });
    expect(
      screen.getByTestId("questionnaire-submitted-summary"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("questionnaire-status")).toHaveTextContent(
      "questionnaire answers captured.",
    );
    expect(screen.queryByTestId("questionnaire-primary")).toBeNull();

    const showAnswersButton = screen.getByTestId("questionnaire-show-answers");
    expect(showAnswersButton).toHaveClass("bg-transparent");
    expect(showAnswersButton).toHaveClass("text-secondary");
    expect(showAnswersButton).toHaveClass("hover:text-primary");
    expect(showAnswersButton).toHaveClass("transition-colors");
    expect(showAnswersButton).not.toHaveClass("min-h-[72px]");
    expect(showAnswersButton.querySelector("svg")).toBeInTheDocument();

    await user.click(showAnswersButton);
    expect(screen.getByTestId("questionnaire-review")).toBeInTheDocument();
    expect(
      screen.getByTestId("questionnaire-review-answer-core_deliverable"),
    ).toHaveTextContent("Pilot launch");
    expect(
      screen.getByTestId("questionnaire-review-answer-timeline"),
    ).toHaveTextContent("2 weeks");
    expect(screen.queryByTestId("questionnaire-primary")).toBeNull();
  });

  it("opens and closes tooltips", async () => {
    const presentation = buildPresentQuestionnaireResult(
      createQuestionnaireInput("v3"),
      { secret: TEST_KEY },
    );
    const runtime = createRuntimeStub({ initialToolResult: presentation });
    const user = userEvent.setup();

    render(
      <QuestionerWidgetApp
        runtime={runtime}
        initialToolResult={presentation}
        hostWindow={window}
      />,
    );

    const tooltipButton = screen.getByTestId(
      "tooltip-button-core_deliverable-core_importer",
    );

    expect(tooltipButton).toHaveAccessibleName("About Core importer");
    expect(tooltipButton).not.toHaveTextContent("(i)");
    expect(tooltipButton.querySelector("svg")).toBeInTheDocument();

    await user.hover(tooltipButton);
    expect(
      await screen.findByTestId("questionnaire-tooltip"),
    ).toHaveTextContent("Importer only.");

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByTestId("questionnaire-tooltip")).toBeNull();
    });
  });

  it("opens tooltips on hover", async () => {
    const presentation = buildPresentQuestionnaireResult(
      createQuestionnaireInput("v3-hover"),
      { secret: TEST_KEY },
    );
    const runtime = createRuntimeStub({ initialToolResult: presentation });
    const user = userEvent.setup();

    render(
      <QuestionerWidgetApp
        runtime={runtime}
        initialToolResult={presentation}
        hostWindow={window}
      />,
    );

    await user.hover(
      screen.getByTestId("tooltip-button-core_deliverable-core_importer"),
    );
    expect(
      await screen.findByTestId("questionnaire-tooltip"),
    ).toHaveTextContent("Importer only.");
  });

  it("toggles tooltips on touch without selecting the option", async () => {
    const presentation = buildPresentQuestionnaireResult(
      createQuestionnaireInput("v3-touch"),
      { secret: TEST_KEY },
    );
    const runtime = createRuntimeStub({ initialToolResult: presentation });

    render(
      <QuestionerWidgetApp
        runtime={runtime}
        initialToolResult={presentation}
        hostWindow={window}
      />,
    );

    const tooltipButton = screen.getByTestId(
      "tooltip-button-core_deliverable-core_importer",
    );
    const optionRow = screen.getByTestId(
      "option-row-core_deliverable-core_importer",
    );

    expect(tooltipButton).toHaveClass("h-11");
    expect(tooltipButton).toHaveClass("w-11");

    fireEvent.pointerDown(tooltipButton, { pointerType: "touch" });
    fireEvent.click(tooltipButton);
    expect(
      await screen.findByTestId("questionnaire-tooltip"),
    ).toHaveTextContent("Importer only.");
    expect(optionRow).toHaveAttribute("data-selected", "false");
    expect(screen.getByTestId("questionnaire-progress")).toHaveTextContent(
      "1 of 2",
    );

    fireEvent.pointerDown(tooltipButton, { pointerType: "touch" });
    fireEvent.click(tooltipButton);
    await waitFor(() => {
      expect(screen.queryByTestId("questionnaire-tooltip")).toBeNull();
    });
  });

  it("resets persisted state when a new questionnaire revision arrives", async () => {
    const firstPresentation = buildPresentQuestionnaireResult(
      createQuestionnaireInput("v4"),
      { secret: TEST_KEY },
    );
    const secondPresentation = buildPresentQuestionnaireResult(
      createQuestionnaireInput("v5"),
      { secret: TEST_KEY },
    );
    const runtime = createRuntimeStub({
      initialToolResult: firstPresentation,
      widgetState: {
        questionnaireId: firstPresentation.structuredContent.questionnaireId,
        revision: firstPresentation.structuredContent.revision,
        currentQuestionIndex: 1,
        submitSucceeded: false,
        answers: {
          core_deliverable: {
            mode: "option",
            optionId: "breeder_intake",
            customAnswer: "",
          },
          timeline: {
            mode: "option",
            optionId: "one_month",
            customAnswer: "",
          },
        },
      },
    });

    render(
      <QuestionerWidgetApp
        runtime={runtime}
        initialToolResult={firstPresentation}
        hostWindow={window}
      />,
    );

    await screen.findByTestId("questionnaire-progress");
    expect(screen.getByTestId("questionnaire-progress")).toHaveTextContent(
      "2 of 2",
    );

    await act(async () => {
      runtime.emitToolResult(secondPresentation);
    });

    await waitFor(() => {
      expect(screen.getByTestId("questionnaire-progress")).toHaveTextContent(
        "1 of 2",
      );
    });
    expect(
      screen.getByTestId("option-row-core_deliverable-breeder_intake"),
    ).toHaveAttribute("data-selected", "false");
  });

  it("renders a stable invalid payload state", async () => {
    const invalidPresentation = buildPresentQuestionnaireResult(
      { questionnaireId: "invalid-questionnaire" },
      { secret: TEST_KEY },
    );
    const runtime = createRuntimeStub({
      initialToolResult: invalidPresentation,
    });

    render(
      <QuestionerWidgetApp
        runtime={runtime}
        initialToolResult={invalidPresentation}
        hostWindow={window}
      />,
    );

    expect(await screen.findByTestId("questionnaire-status")).toHaveTextContent(
      "The questionnaire payload was invalid.",
    );
  });

  it("shows a direct-open diagnostic when the widget has no ChatGPT parent", () => {
    const presentation = buildPresentQuestionnaireResult(
      createQuestionnaireInput("v6"),
      { secret: TEST_KEY },
    );
    const runtime = {
      kind: "host-bridge",
      initialize: vi.fn<() => Promise<void>>(async () => undefined),
      getInitialToolResult: vi.fn<() => ToolResult>(() => presentation),
      callTool: vi.fn<() => Promise<null>>(async () => null),
      sendFollowUpMessage: vi.fn<() => Promise<void>>(async () => undefined),
    };
    const standaloneWindow = {
      parent: null,
      openai: undefined,
    } as StandaloneHostWindow;
    standaloneWindow.parent = standaloneWindow;

    render(
      <QuestionerWidgetApp
        runtime={runtime}
        initialToolResult={presentation}
        hostWindow={standaloneWindow}
      />,
    );

    expect(
      screen.getByTestId("questionnaire-standalone-notice"),
    ).toHaveTextContent(
      "This widget is meant to run inside ChatGPT Developer Mode.",
    );
  });

  it("uses cancel wording and hides the primary action until the final step for option selections", async () => {
    const presentation = buildPresentQuestionnaireResult(
      createQuestionnaireInput("v7"),
      { secret: TEST_KEY },
    );
    const runtime = createRuntimeStub({ initialToolResult: presentation });
    const user = userEvent.setup();

    render(
      <QuestionerWidgetApp
        runtime={runtime}
        initialToolResult={presentation}
        hostWindow={window}
      />,
    );

    expect(screen.getByTestId("questionnaire-dismiss")).toHaveTextContent(
      "Cancel",
    );
    expect(screen.queryByTestId("questionnaire-primary")).toBeNull();
    expect(screen.getByTestId("questionnaire-previous").className).toContain(
      "text-tertiary",
    );
    expect(screen.getByTestId("custom-input-core_deliverable")).toHaveAttribute(
      "placeholder",
      "Other",
    );

    await user.click(screen.getByTestId("custom-input-core_deliverable"));
    await user.keyboard("Something narrower");
    expect(screen.getByTestId("questionnaire-next").className).toContain(
      "text-primary",
    );

    await user.click(
      screen.getByTestId("option-button-core_deliverable-core_importer"),
    );

    await waitFor(() => {
      expect(screen.getByTestId("questionnaire-progress")).toHaveTextContent(
        "2 of 2",
      );
    });
    await user.click(screen.getByTestId("questionnaire-previous"));
    await waitFor(() => {
      expect(screen.getByTestId("questionnaire-progress")).toHaveTextContent(
        "1 of 2",
      );
    });
    expect(
      screen.getByTestId("option-row-core_deliverable-core_importer"),
    ).toHaveAttribute("data-selected", "true");
    expect(screen.getByTestId("questionnaire-next").className).toContain(
      "text-primary",
    );
    expect(screen.queryByTestId("questionnaire-primary")).toBeNull();
    await user.click(screen.getByTestId("questionnaire-next"));
    await waitFor(() => {
      expect(screen.getByTestId("questionnaire-progress")).toHaveTextContent(
        "2 of 2",
      );
    });
    expect(screen.getByTestId("questionnaire-next").className).toContain(
      "text-tertiary",
    );
    expect(screen.getByTestId("questionnaire-primary")).toHaveTextContent(
      "Submit",
    );
    await user.click(screen.getByTestId("option-button-timeline-two_weeks"));
    expect(screen.getByTestId("questionnaire-primary").className).toContain(
      "bg-primary-solid",
    );
  });

  it("confirms before cancelling and lets the user resume answering", async () => {
    const presentation = buildPresentQuestionnaireResult(
      createQuestionnaireInput("v8"),
      { secret: TEST_KEY },
    );
    const runtime = createRuntimeStub({ initialToolResult: presentation });
    const user = userEvent.setup();

    render(
      <QuestionerWidgetApp
        runtime={runtime}
        initialToolResult={presentation}
        hostWindow={window}
      />,
    );

    await user.click(screen.getByTestId("questionnaire-dismiss"));

    expect(
      screen.getByTestId("questionnaire-cancel-confirmation"),
    ).toHaveTextContent("Cancel this questionnaire?");
    expect(screen.queryByTestId("questionnaire-shell")).toBeNull();
    expect(screen.getByTestId("questionnaire-confirm-cancel")).toHaveAttribute(
      "data-color",
      "secondary",
    );
    expect(screen.getByTestId("questionnaire-confirm-cancel")).toHaveAttribute(
      "data-variant",
      "soft",
    );
    expect(screen.getByTestId("questionnaire-confirm-cancel")).toHaveClass(
      "text-[#ef4444]",
    );

    await user.click(screen.getByTestId("questionnaire-resume"));
    expect(screen.getByTestId("questionnaire-shell")).toBeInTheDocument();

    await user.click(screen.getByTestId("questionnaire-dismiss"));
    await user.click(screen.getByTestId("questionnaire-confirm-cancel"));

    await waitFor(() => {
      expect(runtime.sendFollowUpMessage).toHaveBeenCalledTimes(1);
      expect(runtime.requestClose).toHaveBeenCalledTimes(1);
    });
  });

  it("shows the custom option as a direct inline input and darkens on focus", async () => {
    const presentation = buildPresentQuestionnaireResult(
      createQuestionnaireInput("v9"),
      { secret: TEST_KEY },
    );
    const runtime = createRuntimeStub({ initialToolResult: presentation });
    const user = userEvent.setup();

    render(
      <QuestionerWidgetApp
        runtime={runtime}
        initialToolResult={presentation}
        hostWindow={window}
      />,
    );

    const customInput = screen.getByTestId("custom-input-core_deliverable");
    const customRowNumber = screen.getByTestId(
      "option-row-core_deliverable-__custom__",
    ).firstElementChild;

    expect(customRowNumber).toHaveClass("w-6");
    expect(customInput).toHaveAttribute("placeholder", "Other");
    expect(customInput.className).toContain("text-secondary");

    await user.click(customInput);
    expect(customInput.className).toContain("text-primary");
  });
});
