import { Alert } from "@openai/apps-sdk-ui/components/Alert";
import { AppsSDKUIProvider } from "@openai/apps-sdk-ui/components/AppsSDKUIProvider";
import { Button } from "@openai/apps-sdk-ui/components/Button";
import {
  ArrowLeftSm,
  ArrowRightSm,
  Info,
} from "@openai/apps-sdk-ui/components/Icon";
import { LoadingIndicator } from "@openai/apps-sdk-ui/components/Indicator";
import { Tooltip } from "@openai/apps-sdk-ui/components/Tooltip";
import { AnimateLayout } from "@openai/apps-sdk-ui/components/Transition";
import { useEffect, useRef, useState } from "react";

import { createHostRuntime, extractToolResult } from "./runtime";

const SUBMIT_TOOL_NAME = "submit_questionnaire_answers";
const PANEL_FRAME_CLASS =
  "mx-auto w-full max-w-[1600px] overflow-hidden bg-surface";
const SECONDARY_PILL_BUTTON_CLASS = "rounded-full px-5 shadow-none";
const REVIEW_CARD_CLASS =
  "rounded-[28px] border border-subtle bg-surface-secondary px-5 py-4 shadow-sm";

function trimString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function getDisplayOptionLabel(option) {
  return option.recommended ? `${option.label} (Recommended)` : option.label;
}

function getOptionDescription(option) {
  return (
    trimString(option.description) ||
    "More detail about what this answer means and when to choose it."
  );
}

function getNextQuestionIndex(questionnaire, currentQuestionIndex) {
  return Math.min(questionnaire.questions.length - 1, currentQuestionIndex + 1);
}

function getDismissActionLabel(label) {
  return trimString(label).toLowerCase() === "dismiss" ? "Cancel" : label;
}

function getSubmitActionLabel(label) {
  const normalizedLabel = trimString(label).toLowerCase();
  return normalizedLabel === "continue" ? "Submit" : label;
}

export function createEmptyAnswerState(questionnaire) {
  return Object.fromEntries(
    questionnaire.questions.map((question) => [
      question.id,
      { mode: null, optionId: "", customAnswer: "" },
    ]),
  );
}

export function normalizePersistedAnswers(rawAnswers, questionnaire) {
  const normalizedAnswers = createEmptyAnswerState(questionnaire);

  if (!rawAnswers || typeof rawAnswers !== "object") {
    return normalizedAnswers;
  }

  questionnaire.questions.forEach((question) => {
    const rawAnswer = rawAnswers[question.id];
    if (!rawAnswer || typeof rawAnswer !== "object") {
      return;
    }

    const mode =
      rawAnswer.mode === "option" || rawAnswer.mode === "custom"
        ? rawAnswer.mode
        : null;
    const optionId = trimString(rawAnswer.optionId);
    const customAnswer = trimString(rawAnswer.customAnswer);

    if (
      mode === "option" &&
      question.options.some((option) => option.id === optionId)
    ) {
      normalizedAnswers[question.id] = {
        mode: "option",
        optionId,
        customAnswer: "",
      };
      return;
    }

    if (mode === "custom" && question.allowCustom) {
      normalizedAnswers[question.id] = {
        mode: "custom",
        optionId: "",
        customAnswer,
      };
    }
  });

  return normalizedAnswers;
}

export function isQuestionAnswered(question, answer) {
  if (!answer?.mode) {
    return question.required === false;
  }

  if (answer.mode === "option") {
    return question.options.some((option) => option.id === answer.optionId);
  }

  return question.allowCustom && trimString(answer.customAnswer).length > 0;
}

export function buildSubmissionAnswers(questionnaire, answers) {
  return questionnaire.questions.flatMap((question) => {
    const answer = answers[question.id];

    if (!answer?.mode) {
      return [];
    }

    if (answer.mode === "option") {
      return [
        {
          questionId: question.id,
          mode: "option",
          optionId: answer.optionId,
        },
      ];
    }

    return [
      {
        questionId: question.id,
        mode: "custom",
        customAnswer: trimString(answer.customAnswer),
      },
    ];
  });
}

function getQuestionnaireFromToolResult(toolResult) {
  return toolResult?._meta?.questionnaire ?? null;
}

function shouldShowStandaloneNotice(runtime, hostWindow) {
  return (
    runtime?.kind === "host-bridge" &&
    hostWindow &&
    !hostWindow.openai &&
    hostWindow.parent === hostWindow
  );
}

function matchesPersistedState(questionnaire, widgetState) {
  return (
    widgetState &&
    widgetState.questionnaireId === questionnaire.questionnaireId &&
    widgetState.revision === questionnaire.revision
  );
}

function buildDismissPrompt(questionnaire) {
  return [
    `The user dismissed the questionnaire "${questionnaire.title}".`,
    "Continue naturally without forcing the same questionnaire again unless clarification is genuinely needed.",
  ].join("\n");
}

function getStatusTone(status) {
  if (status === "accepted") {
    return "success";
  }

  if (status === "invalid_payload" || status === "stale_revision") {
    return "danger";
  }

  return "info";
}

function buildStatusFromToolResult(toolResult) {
  const nextStatus = toolResult?.structuredContent?.status;
  const nextMessage = toolResult?.structuredContent?.message;

  if (!nextStatus || !nextMessage || nextStatus === "ready") {
    return null;
  }

  return {
    status: nextStatus,
    message: nextMessage,
  };
}

function buildAcceptedSubmission(toolResult) {
  const structuredContent = toolResult?.structuredContent;
  if (!structuredContent || structuredContent.status !== "accepted") {
    return null;
  }

  return {
    questionnaireId: structuredContent.questionnaireId,
    revision: structuredContent.revision,
    title: structuredContent.title,
    questionCount: structuredContent.questionCount,
    answerCount: structuredContent.answerCount,
    answers: Array.isArray(structuredContent.answers)
      ? structuredContent.answers
      : [],
    message: structuredContent.message,
  };
}

function StandaloneNotice() {
  return (
    <div
      className="mx-auto w-full max-w-[960px] rounded-[24px] bg-surface px-6 py-6 text-primary shadow-[0_8px_28px_rgba(0,0,0,0.08)]"
      data-testid="questionnaire-standalone-notice"
    >
      <p className="m-0 text-[18px] font-semibold leading-7">
        This widget is meant to run inside ChatGPT Developer Mode.
      </p>
      <p className="mt-3 text-[15px] leading-6 text-secondary">
        Opening the `web-sandbox.oaiusercontent.com` URL directly will not work
        because the widget expects a ChatGPT host parent window for the Apps SDK
        bridge.
      </p>
      <p className="mt-3 text-[15px] leading-6 text-secondary">
        Test it from ChatGPT using the configured app endpoint instead of
        opening the sandbox URL by itself.
      </p>
    </div>
  );
}

function LoadingSkeletonRow({ widthClass }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-[28px] border border-subtle bg-surface-secondary px-5 py-5">
      <div className="flex items-center gap-4">
        <div className="h-8 w-8 rounded-full bg-surface-tertiary" />
        <div className={`h-5 rounded-full bg-surface-tertiary ${widthClass}`} />
      </div>
      <div className="h-8 w-8 rounded-full bg-surface-tertiary" />
    </div>
  );
}

function LoadingPanel() {
  return (
    <div className={PANEL_FRAME_CLASS} data-testid="questionnaire-loading">
      <div className="flex min-h-[420px] flex-col gap-7 px-6 py-7 sm:px-8 sm:py-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex items-center gap-3">
              <LoadingIndicator
                size={22}
                strokeWidth={2.5}
                className="text-primary"
                data-testid="questionnaire-loading-indicator"
              />
              <div>
                <p className="m-0 text-[17px] font-semibold leading-7 text-primary">
                  Preparing Questioner…
                </p>
                <p className="mt-1 text-[14px] leading-6 text-secondary">
                  Loading the question set and getting the widget ready.
                </p>
              </div>
            </div>
            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-surface-secondary"
              data-testid="questionnaire-loading-progress"
            >
              <div className="h-full w-[34%] rounded-full bg-primary-solid" />
            </div>
          </div>
          <div className="flex items-center gap-2 self-end text-secondary sm:self-start">
            <div className="h-9 w-9 rounded-full bg-surface-secondary" />
            <div className="h-5 w-14 rounded-full bg-surface-secondary" />
            <div className="h-9 w-9 rounded-full bg-surface-secondary" />
          </div>
        </div>

        <div className="space-y-3" data-testid="questionnaire-loading-skeleton">
          <div className="space-y-2">
            <div className="h-4 w-40 rounded-full bg-surface-secondary" />
            <div className="h-8 w-[82%] rounded-full bg-surface-secondary" />
          </div>
          <div className="space-y-4 pt-2">
            <LoadingSkeletonRow widthClass="w-56" />
            <LoadingSkeletonRow widthClass="w-64" />
            <LoadingSkeletonRow widthClass="w-40" />
          </div>
        </div>
      </div>
    </div>
  );
}

function CancelConfirmation({ onResume, onConfirm }) {
  return (
    <div
      className={`${PANEL_FRAME_CLASS} flex min-h-[320px] flex-col justify-between px-5 py-6 sm:px-8 sm:py-7`}
      data-testid="questionnaire-cancel-confirmation"
    >
      <div className="max-w-[560px]">
        <h2 className="m-0 text-[18px] font-semibold leading-8 text-primary sm:text-[19px]">
          Cancel this questionnaire?
        </h2>
        <p className="mt-3 text-[15px] leading-6 text-secondary">
          Your current answers are still here. If you cancel now, ChatGPT will
          stop this questionnaire and continue the conversation without it.
        </p>
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Button
          color="secondary"
          variant="soft"
          size="lg"
          className={SECONDARY_PILL_BUTTON_CLASS}
          onClick={onResume}
          data-testid="questionnaire-resume"
        >
          Resume answering
        </Button>
        <Button
          color="primary"
          size="lg"
          className="rounded-full px-5 shadow-none"
          onClick={onConfirm}
          data-testid="questionnaire-confirm-cancel"
        >
          Confirm cancel
        </Button>
      </div>
    </div>
  );
}

function SubmittedPanel({ submission, reviewOpen, onToggleReview }) {
  return (
    <div className={PANEL_FRAME_CLASS} data-testid="questionnaire-submitted">
      <AnimateLayout
        as="div"
        layoutEnter={{ duration: 220 }}
        layoutExit={{ duration: 180 }}
        layoutMove={{ duration: 220 }}
        initial={{ opacity: 0 }}
        enter={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {reviewOpen ? (
          <div
            key="review"
            className="flex flex-col gap-5 px-5 py-6 sm:px-8 sm:py-7"
            data-testid="questionnaire-review"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="m-0 text-[18px] font-semibold leading-7 text-primary">
                  Submitted answers
                </p>
                <p className="mt-1 text-[14px] leading-6 text-secondary">
                  Readonly review of the answers already sent to ChatGPT.
                </p>
              </div>
              <Button
                color="secondary"
                variant="soft"
                size="lg"
                className={SECONDARY_PILL_BUTTON_CLASS}
                onClick={onToggleReview}
                data-testid="questionnaire-hide-answers"
              >
                Hide answers
              </Button>
            </div>
            <div className="space-y-3">
              {submission.answers.map((answer, index) => (
                <div
                  key={answer.questionId}
                  className={REVIEW_CARD_CLASS}
                  data-testid={`questionnaire-review-answer-${answer.questionId}`}
                >
                  <div className="flex items-start gap-4">
                    <span className="w-6 shrink-0 pt-0.5 text-[18px] font-medium leading-none text-secondary">
                      {index + 1}.
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 text-[16px] font-semibold leading-6 text-primary">
                        {answer.prompt}
                      </p>
                      <p className="mt-2 text-[15px] leading-6 text-secondary">
                        {answer.text || "No answer provided."}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div
            key="summary"
            className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-7"
            data-testid="questionnaire-submitted-summary"
          >
            <div className="min-w-0">
              <div
                className="flex items-center gap-4 text-[16px] font-medium leading-6 text-success"
                data-testid="questionnaire-status"
              >
                <span className="flex h-12 w-12 items-center justify-center text-[26px] leading-none">
                  ✓
                </span>
                <span className="text-[18px] leading-7">
                  {submission.message}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-2 self-start rounded-full bg-transparent px-0 py-1 text-[18px] font-medium leading-7 text-secondary transition-colors duration-150 hover:text-primary focus-visible:text-primary focus-visible:outline-none sm:self-auto"
              onClick={onToggleReview}
              data-testid="questionnaire-show-answers"
            >
              <span>Look at answers</span>
              <svg
                aria-hidden="true"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 20 20"
              >
                <path
                  d="M5 7.5 10 12.5 15 7.5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
              </svg>
            </button>
          </div>
        )}
      </AnimateLayout>
    </div>
  );
}

function OptionRow({
  index,
  question,
  option,
  selected,
  onSelect,
  tooltipKey,
  openTooltipKey,
  onTooltipChange,
}) {
  const optionDescription = getOptionDescription(option);

  return (
    <div
      className={[
        "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[24px] border px-4 transition-[border-color,background-color,box-shadow] duration-150 sm:gap-4 sm:rounded-[28px] sm:px-5 sm:py-1",
        selected
          ? "border-primary-surface bg-primary-surface"
          : "border-transparent bg-transparent hover:border-secondary-soft-alt hover:bg-surface-secondary",
      ].join(" ")}
      data-selected={selected ? "true" : "false"}
      data-testid={`option-row-${question.id}-${option.id}`}
    >
      <button
        type="button"
        className="flex min-w-0 items-center gap-3 bg-transparent py-3 text-left sm:gap-4 sm:py-4"
        onClick={onSelect}
        data-testid={`option-button-${question.id}-${option.id}`}
      >
        <span className="w-6 shrink-0 text-[18px] font-medium leading-none text-secondary">
          {index + 1}.
        </span>
        <span className="min-w-0 text-[16px] font-semibold leading-6 text-primary">
          {getDisplayOptionLabel(option)}
        </span>
      </button>
      <div className="flex items-center gap-2 pl-2">
        <Tooltip.Root
          open={openTooltipKey === tooltipKey}
          onOpenChange={(nextOpen) =>
            onTooltipChange(nextOpen ? tooltipKey : null)
          }
        >
          <Tooltip.Trigger asChild>
            <button
              type="button"
              aria-label={`About ${option.label}`}
              className="flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-[13px] font-semibold leading-none text-secondary transition-colors hover:bg-secondary-soft hover:text-primary"
              onMouseEnter={() => onTooltipChange(tooltipKey)}
              onMouseLeave={() => onTooltipChange(null)}
              onFocus={() => onTooltipChange(tooltipKey)}
              onBlur={() => onTooltipChange(null)}
              onClick={(event) => {
                event.stopPropagation();
                onTooltipChange(
                  openTooltipKey === tooltipKey ? null : tooltipKey,
                );
              }}
              data-testid={`tooltip-button-${question.id}-${option.id}`}
            >
              <Info aria-hidden="true" className="h-5 w-5" />
            </button>
          </Tooltip.Trigger>
          <Tooltip.Content
            side="top"
            align="center"
            sideOffset={12}
            className="max-w-[340px] rounded-[22px] border border-default bg-surface px-5 py-4 text-[15px] leading-6 text-primary shadow-[0_10px_30px_rgba(0,0,0,0.12)]"
            data-testid="questionnaire-tooltip"
          >
            {optionDescription}
          </Tooltip.Content>
        </Tooltip.Root>
      </div>
    </div>
  );
}

function CustomAnswerRow({
  question,
  customAnswer,
  onChange,
  onCommit,
  onFocusAnswer,
}) {
  const inputRef = useRef(null);
  const [isFocused, setIsFocused] = useState(false);
  const hasValue = trimString(customAnswer).length > 0;
  const isActive = isFocused || hasValue;
  const customInputId = `custom-input-${question.id}`;

  return (
    <label
      className={[
        "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-[24px] border px-4 transition-[border-color,background-color,box-shadow] duration-150 sm:gap-4 sm:rounded-[28px] sm:px-5",
        isActive
          ? "border-primary-surface bg-primary-surface"
          : "border-transparent bg-transparent hover:border-secondary-soft-alt hover:bg-surface-secondary",
      ].join(" ")}
      data-selected={isActive ? "true" : "false"}
      data-testid={`option-row-${question.id}-__custom__`}
      htmlFor={customInputId}
    >
      <span
        className={[
          "shrink-0 text-[18px] font-medium leading-none transition-colors duration-150",
          isActive ? "text-primary" : "text-secondary",
        ].join(" ")}
      >
        {question.options.length + 1}.
      </span>
      <div className="min-w-0">
        <input
          id={customInputId}
          ref={inputRef}
          type="text"
          value={customAnswer}
          onFocus={() => {
            setIsFocused(true);
            onFocusAnswer();
          }}
          onBlur={() => setIsFocused(false)}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") {
              return;
            }

            event.preventDefault();
            onCommit();
          }}
          placeholder={question.customLabel}
          aria-label={question.customPlaceholder}
          className={[
            "w-full border-0 bg-transparent py-4 pr-2 text-[16px] font-semibold leading-7 outline-none sm:py-5",
            hasValue || isFocused ? "text-primary" : "text-secondary",
            "placeholder:text-secondary",
          ].join(" ")}
          data-testid={`custom-input-${question.id}`}
        />
      </div>
    </label>
  );
}

function QuestionNavigationControls({
  currentQuestionIndex,
  questionCount,
  canAdvanceToNextStep,
  onPrevious,
  onNextStep,
  className = "",
  previousTestId = "questionnaire-previous",
  progressTestId = "questionnaire-progress",
  nextTestId = "questionnaire-next",
}) {
  return (
    <div className={className}>
      <Button
        color="secondary"
        variant="soft"
        size="sm"
        className={[
          "h-10 w-10 rounded-full border-0 bg-transparent p-0 shadow-none sm:h-11 sm:w-11",
          currentQuestionIndex === 0
            ? "text-tertiary"
            : "text-primary hover:text-primary-soft",
        ].join(" ")}
        disabled={currentQuestionIndex === 0}
        onClick={onPrevious}
        data-testid={previousTestId}
      >
        <ArrowLeftSm className="h-4 w-4" />
      </Button>
      <span
        className="min-w-[52px] text-center text-[15px] font-medium"
        data-testid={progressTestId}
      >
        {currentQuestionIndex + 1} of {questionCount}
      </span>
      <Button
        color="secondary"
        variant="soft"
        size="sm"
        className={[
          "h-10 w-10 rounded-full border-0 bg-transparent p-0 shadow-none sm:h-11 sm:w-11",
          !canAdvanceToNextStep
            ? "text-tertiary"
            : "text-primary hover:text-primary-soft",
        ].join(" ")}
        disabled={!canAdvanceToNextStep}
        onClick={onNextStep}
        data-testid={nextTestId}
      >
        <ArrowRightSm className="h-4 w-4" />
      </Button>
    </div>
  );
}

function QuestionerPanel({
  questionnaire,
  answers,
  currentQuestionIndex,
  openTooltipKey,
  submitState,
  status,
  onPrevious,
  onNextStep,
  onPrimaryAction,
  onDismiss,
  onConfirmDismiss,
  onResumeDismiss,
  onSelectOption,
  onSelectCustom,
  onCustomAnswerChange,
  onTooltipChange,
}) {
  const currentQuestion = questionnaire.questions[currentQuestionIndex];
  const currentAnswer = answers[currentQuestion.id];
  const isLastQuestion =
    currentQuestionIndex === questionnaire.questions.length - 1;
  const isCurrentQuestionValid = isQuestionAnswered(
    currentQuestion,
    currentAnswer,
  );
  const canAdvanceToNextStep = !isLastQuestion && isCurrentQuestionValid;
  const needsManualAdvance =
    !isLastQuestion && currentAnswer?.mode === "custom";

  if (status?.status === "confirm_cancel") {
    return (
      <CancelConfirmation
        onResume={onResumeDismiss}
        onConfirm={onConfirmDismiss}
      />
    );
  }

  return (
    <div className={PANEL_FRAME_CLASS} data-testid="questionnaire-shell">
      <div className="flex min-h-[320px] flex-col">
        <div className="flex flex-col gap-3 px-5 pb-2 pt-5 sm:flex-row sm:items-start sm:justify-between sm:px-8 sm:pb-3 sm:pt-7">
          <div className="min-w-0 flex-1">
            <h1
              className="m-0 text-[18px] font-semibold leading-[1.35] tracking-[-0.01em] text-primary sm:text-[19px]"
              data-testid="questionnaire-title"
            >
              {currentQuestion.prompt}
            </h1>
          </div>
          <QuestionNavigationControls
            currentQuestionIndex={currentQuestionIndex}
            questionCount={questionnaire.questions.length}
            canAdvanceToNextStep={canAdvanceToNextStep}
            onPrevious={onPrevious}
            onNextStep={onNextStep}
            className="hidden items-center justify-end gap-2 text-secondary sm:flex"
          />
        </div>
        <div className="space-y-2 px-5 pb-3 pt-1 sm:space-y-4 sm:px-8 sm:pb-6 sm:pt-2">
          {currentQuestion.options.map((option, optionIndex) => (
            <OptionRow
              key={option.id}
              index={optionIndex}
              question={currentQuestion}
              option={option}
              selected={
                currentAnswer?.mode === "option" &&
                currentAnswer.optionId === option.id
              }
              onSelect={() => onSelectOption(currentQuestion.id, option.id)}
              tooltipKey={`${currentQuestion.id}::${option.id}`}
              openTooltipKey={openTooltipKey}
              onTooltipChange={onTooltipChange}
            />
          ))}
          {currentQuestion.allowCustom ? (
            <CustomAnswerRow
              question={currentQuestion}
              customAnswer={currentAnswer?.customAnswer ?? ""}
              onChange={(value) =>
                onCustomAnswerChange(currentQuestion.id, value)
              }
              onCommit={onPrimaryAction}
              onFocusAnswer={() => onSelectCustom(currentQuestion.id)}
            />
          ) : null}
        </div>
        {status ? (
          <div className="px-5 pb-2 sm:px-8">
            <Alert
              color={getStatusTone(status.status)}
              variant="soft"
              description={status.message}
              data-testid="questionnaire-status"
            />
          </div>
        ) : null}
        <div className="mt-auto flex flex-col gap-2 px-5 pb-4 pt-1 sm:flex-row sm:items-center sm:justify-end sm:gap-3 sm:px-8 sm:pb-7 sm:pt-2">
          <Button
            color="secondary"
            variant="soft"
            size="lg"
            className={SECONDARY_PILL_BUTTON_CLASS}
            onClick={onDismiss}
            data-testid="questionnaire-dismiss"
          >
            {getDismissActionLabel(questionnaire.dismissLabel)}
          </Button>
          {isLastQuestion || needsManualAdvance ? (
            <Button
              color="primary"
              size="lg"
              className={[
                "rounded-full px-5 shadow-none",
                submitState === "submitting" || !isCurrentQuestionValid
                  ? "bg-surface-secondary text-tertiary"
                  : "bg-primary-solid text-primary-solid hover:bg-primary-solid-hover",
              ].join(" ")}
              loading={submitState === "submitting"}
              disabled={!isCurrentQuestionValid || submitState === "submitting"}
              onClick={onPrimaryAction}
              data-testid="questionnaire-primary"
            >
              {isLastQuestion
                ? getSubmitActionLabel(questionnaire.submitLabel)
                : "Continue"}
              <ArrowRightSm className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
        <QuestionNavigationControls
          currentQuestionIndex={currentQuestionIndex}
          questionCount={questionnaire.questions.length}
          canAdvanceToNextStep={canAdvanceToNextStep}
          onPrevious={onPrevious}
          onNextStep={onNextStep}
          className="flex items-center justify-center gap-3 px-5 pb-5 text-secondary sm:hidden"
          previousTestId="questionnaire-mobile-previous"
          progressTestId="questionnaire-mobile-progress"
          nextTestId="questionnaire-mobile-next"
        />
      </div>
    </div>
  );
}

export function QuestionerWidgetRoot({
  runtime,
  initialToolResult = null,
  hostWindow = typeof window !== "undefined" ? window : undefined,
}) {
  const [toolResult, setToolResult] = useState(initialToolResult);
  const [questionnaire, setQuestionnaire] = useState(
    getQuestionnaireFromToolResult(initialToolResult),
  );
  const [answers, setAnswers] = useState(
    questionnaire && !questionnaire.invalid
      ? createEmptyAnswerState(questionnaire)
      : {},
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [openTooltipKey, setOpenTooltipKey] = useState(null);
  const [submitState, setSubmitState] = useState("idle");
  const [status, setStatus] = useState(
    buildStatusFromToolResult(initialToolResult),
  );
  const [submittedResult, setSubmittedResult] = useState(
    buildAcceptedSubmission(initialToolResult),
  );
  const [reviewOpen, setReviewOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe = () => undefined;

    async function initialize() {
      await runtime.initialize();
      if (cancelled) {
        return;
      }

      const nextInitial = runtime.getInitialToolResult?.() ?? initialToolResult;
      if (nextInitial) {
        setToolResult(nextInitial);
      }

      unsubscribe =
        runtime.subscribeToToolResults?.((payload) => {
          const nextResult = extractToolResult(payload);
          if (nextResult?._meta?.questionnaire) {
            setToolResult(nextResult);
          }
        }) ?? (() => undefined);
    }

    void initialize();

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [initialToolResult, runtime]);

  useEffect(() => {
    const nextQuestionnaire = getQuestionnaireFromToolResult(toolResult);
    if (!nextQuestionnaire) {
      return;
    }

    setQuestionnaire(nextQuestionnaire);
    setOpenTooltipKey(null);
    setSubmitState("idle");
    setStatus(buildStatusFromToolResult(toolResult));
    setSubmittedResult(buildAcceptedSubmission(toolResult));
    setReviewOpen(false);

    if (nextQuestionnaire.invalid) {
      setAnswers({});
      setCurrentQuestionIndex(0);
      return;
    }

    const persistedState = runtime.getPersistedWidgetState?.();
    if (matchesPersistedState(nextQuestionnaire, persistedState)) {
      setAnswers(
        normalizePersistedAnswers(persistedState.answers, nextQuestionnaire),
      );
      setCurrentQuestionIndex(
        Math.max(
          0,
          Math.min(
            Number(persistedState.currentQuestionIndex ?? 0),
            nextQuestionnaire.questions.length - 1,
          ),
        ),
      );
      setReviewOpen(Boolean(persistedState.reviewOpen));
      if (persistedState.submitSucceeded && persistedState.submittedResult) {
        setSubmitState("accepted");
        setSubmittedResult(persistedState.submittedResult);
      }
      return;
    }

    setAnswers(createEmptyAnswerState(nextQuestionnaire));
    setCurrentQuestionIndex(0);
  }, [runtime, toolResult]);

  useEffect(() => {
    setOpenTooltipKey(null);
  }, [currentQuestionIndex]);

  useEffect(() => {
    if (!questionnaire || questionnaire.invalid) {
      return;
    }

    runtime.persistWidgetState?.({
      questionnaireId: questionnaire.questionnaireId,
      revision: questionnaire.revision,
      currentQuestionIndex,
      submitSucceeded: submitState === "accepted",
      submittedResult,
      reviewOpen,
      answers,
    });
  }, [
    answers,
    currentQuestionIndex,
    questionnaire,
    reviewOpen,
    runtime,
    submitState,
    submittedResult,
  ]);

  useEffect(() => {
    runtime.notifyIntrinsicHeight?.();
  }, [
    answers,
    currentQuestionIndex,
    openTooltipKey,
    questionnaire,
    reviewOpen,
    runtime,
    status,
    submitState,
    submittedResult,
  ]);

  useEffect(() => {
    if (!hostWindow) {
      return;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (status?.status === "confirm_cancel") {
          setStatus(null);
          return;
        }

        setOpenTooltipKey(null);
      }
    };

    hostWindow.addEventListener("keydown", handleKeyDown);
    return () => hostWindow.removeEventListener("keydown", handleKeyDown);
  }, [hostWindow, status]);

  let shell = null;

  if (!questionnaire) {
    shell = <LoadingPanel key="loading" />;
  } else if (questionnaire.invalid) {
    shell = (
      <div
        className="mx-auto w-full max-w-[1600px]"
        data-testid="questionnaire-shell"
        key="invalid"
      >
        <Alert
          color="danger"
          variant="soft"
          title="Questioner unavailable"
          description={questionnaire.errorMessage}
          data-testid="questionnaire-status"
        />
      </div>
    );
  } else {
    if (submitState === "accepted" && submittedResult) {
      shell = (
        <SubmittedPanel
          key={`submitted:${submittedResult.questionnaireId}:${submittedResult.revision}`}
          submission={submittedResult}
          reviewOpen={reviewOpen}
          onToggleReview={() => setReviewOpen((currentValue) => !currentValue)}
        />
      );
      return (
        <AnimateLayout
          as="div"
          className="mx-auto w-full max-w-[1600px]"
          hideOverflow
          layoutEnter={{ duration: 240 }}
          layoutExit={{ duration: 180 }}
          layoutMove={{ duration: 220 }}
          initial={{ opacity: 0 }}
          enter={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          data-testid="questionnaire-transition-shell"
        >
          {shell}
        </AnimateLayout>
      );
    }

    const currentQuestion = questionnaire.questions[currentQuestionIndex];
    const isLastQuestion =
      currentQuestionIndex === questionnaire.questions.length - 1;

    async function handlePrimaryAction() {
      if (!isQuestionAnswered(currentQuestion, answers[currentQuestion.id])) {
        return;
      }

      if (!isLastQuestion) {
        setCurrentQuestionIndex((currentIndex) =>
          Math.min(questionnaire.questions.length - 1, currentIndex + 1),
        );
        return;
      }

      setSubmitState("submitting");
      setStatus(null);

      const result = await runtime.callTool(SUBMIT_TOOL_NAME, {
        questionnaireId: questionnaire.questionnaireId,
        revision: questionnaire.revision,
        questionnaireToken: questionnaire.submitToken,
        answers: buildSubmissionAnswers(questionnaire, answers),
      });

      const nextResult = extractToolResult(result) ?? result;
      const nextStatus =
        nextResult?.structuredContent?.status &&
        nextResult?.structuredContent?.message
          ? {
              status: nextResult.structuredContent.status,
              message: nextResult.structuredContent.message,
            }
          : {
              status: "invalid_payload",
              message:
                "The questionnaire submission returned an unexpected response.",
            };

      setStatus(nextStatus);

      if (nextStatus.status !== "accepted") {
        setSubmitState("idle");
        return;
      }

      const acceptedSubmission = buildAcceptedSubmission(nextResult);
      setSubmitState("accepted");
      setSubmittedResult(acceptedSubmission);
      setReviewOpen(false);
      const followUpPrompt =
        trimString(nextResult?._meta?.followUpPrompt) || nextStatus.message;
      await runtime.sendFollowUpMessage(followUpPrompt);
    }

    function handleSelectOption(questionId, optionId) {
      setAnswers((currentAnswers) => ({
        ...currentAnswers,
        [questionId]: {
          mode: "option",
          optionId,
          customAnswer: "",
        },
      }));

      if (!isLastQuestion && questionId === currentQuestion.id) {
        setCurrentQuestionIndex((currentIndex) =>
          getNextQuestionIndex(questionnaire, currentIndex),
        );
      }
    }

    shell = (
      <QuestionerPanel
        key={`questionnaire:${questionnaire.questionnaireId}:${questionnaire.revision}`}
        questionnaire={questionnaire}
        answers={answers}
        currentQuestionIndex={currentQuestionIndex}
        openTooltipKey={openTooltipKey}
        submitState={submitState}
        status={status}
        onPrevious={() =>
          setCurrentQuestionIndex((currentIndex) =>
            Math.max(0, currentIndex - 1),
          )
        }
        onNextStep={() => {
          if (
            !isQuestionAnswered(currentQuestion, answers[currentQuestion.id])
          ) {
            return;
          }

          if (!isLastQuestion) {
            setCurrentQuestionIndex((currentIndex) =>
              Math.min(questionnaire.questions.length - 1, currentIndex + 1),
            );
          }
        }}
        onPrimaryAction={handlePrimaryAction}
        onDismiss={() => {
          setStatus({
            status: "confirm_cancel",
            message: "",
          });
        }}
        onConfirmDismiss={async () => {
          await runtime.sendFollowUpMessage(buildDismissPrompt(questionnaire));
          runtime.requestClose?.();
        }}
        onResumeDismiss={() => setStatus(null)}
        onSelectOption={handleSelectOption}
        onSelectCustom={(questionId) =>
          setAnswers((currentAnswers) => ({
            ...currentAnswers,
            [questionId]: {
              mode: "custom",
              optionId: "",
              customAnswer: currentAnswers[questionId]?.customAnswer ?? "",
            },
          }))
        }
        onCustomAnswerChange={(questionId, value) =>
          setAnswers((currentAnswers) => ({
            ...currentAnswers,
            [questionId]: {
              mode: "custom",
              optionId: "",
              customAnswer: value,
            },
          }))
        }
        onTooltipChange={setOpenTooltipKey}
      />
    );
  }

  return (
    <AnimateLayout
      as="div"
      className="mx-auto w-full max-w-[1600px]"
      hideOverflow
      layoutEnter={{ duration: 240 }}
      layoutExit={{ duration: 180 }}
      layoutMove={{ duration: 220 }}
      initial={{ opacity: 0 }}
      enter={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      data-testid="questionnaire-transition-shell"
    >
      {shell}
    </AnimateLayout>
  );
}

export function QuestionerWidgetApp({
  runtime,
  initialToolResult = null,
  hostWindow = typeof window !== "undefined" ? window : undefined,
}) {
  if (shouldShowStandaloneNotice(runtime, hostWindow)) {
    return <StandaloneNotice />;
  }

  return (
    <AppsSDKUIProvider linkComponent="a">
      <QuestionerWidgetRoot
        runtime={runtime}
        initialToolResult={initialToolResult}
        hostWindow={hostWindow}
      />
    </AppsSDKUIProvider>
  );
}

export function mountQuestionerWidget({
  target,
  runtime = createHostRuntime(window),
  initialToolResult = null,
  hostWindow = window,
  createRoot,
}) {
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
