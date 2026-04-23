import { describe, expect, it } from "vitest";
import type { WidgetQuestionnaire } from "../src/questionnaire-domain";
import {
  buildPresentQuestionnaireResult,
  buildSubmitQuestionnaireResult,
  createQuestionnaireToken,
  prepareQuestionnaire,
  presentQuestionnaireInputSchema,
} from "../src/questionnaire-domain";

const SECRET = "test-secret";

function createQuestionnaireInput(overrides = {}) {
  return {
    questionnaireId: "delivery-scope",
    title: " Planning pass ",
    intro: " Answer these questions so ChatGPT can keep going. ",
    submitLabel: "Continue",
    dismissLabel: "Dismiss",
    questions: [
      {
        id: "core_deliverable",
        prompt: "What should this planning pass treat as the core deliverable?",
        subprompt: "Choose the narrowest useful scope.",
        required: true,
        allowCustom: true,
        customLabel: "Enter your own",
        customPlaceholder: "Describe the deliverable",
        options: [
          {
            id: "core_importer",
            label: "Core importer",
            description: "Importer only.",
            recommended: true,
          },
          {
            id: "importer_plus_intake",
            label: "Importer + breeder intake",
            description: "Importer and intake workflow.",
          },
        ],
      },
      {
        id: "timeline",
        prompt: "What time horizon should this plan optimize for?",
        required: false,
        options: [
          {
            id: "two_weeks",
            label: "2 weeks",
            description: "Optimized for short delivery.",
          },
          {
            id: "one_month",
            label: "1 month",
            description: "Optimized for a complete first pass.",
          },
        ],
      },
    ],
    ...overrides,
  };
}

describe("questionnaire tools", () => {
  it("normalizes valid questionnaire input and computes a deterministic revision", () => {
    const prepared = prepareQuestionnaire(createQuestionnaireInput());

    expect(prepared.ok).toBe(true);
    const questionnaire = prepared.questionnaire as WidgetQuestionnaire;
    expect(questionnaire.title).toBe("Planning pass");
    expect(questionnaire.intro).toBe(
      "Answer these questions so ChatGPT can keep going.",
    );
    expect(questionnaire.questions[0]?.allowCustom).toBe(true);
    expect(questionnaire.questions[1]?.allowCustom).toBe(false);
    expect(questionnaire.questions[0]?.required).toBe(true);
    expect(questionnaire.revision).toMatch(/^qnr_[a-f0-9]{16}$/);
  });

  it("rejects duplicate question ids during schema validation", () => {
    const parseResult = presentQuestionnaireInputSchema.safeParse(
      createQuestionnaireInput({
        questions: [
          createQuestionnaireInput().questions[0],
          {
            ...createQuestionnaireInput().questions[1],
            id: "core_deliverable",
          },
        ],
      }),
    );

    expect(parseResult.success).toBe(false);
  });

  it("returns a minimal model-visible result and full widget payload in _meta", () => {
    const result = buildPresentQuestionnaireResult(createQuestionnaireInput(), {
      secret: SECRET,
    });

    expect(result.structuredContent).toEqual({
      status: "ready",
      questionnaireId: "delivery-scope",
      revision: expect.stringMatching(/^qnr_[a-f0-9]{16}$/),
      title: "Planning pass",
      questionCount: 2,
      currentQuestionIndex: 0,
      message: "Questioner ready with 2 questions.",
    });
    const questionnaire = result._meta.questionnaire as WidgetQuestionnaire;
    expect(questionnaire.questions).toHaveLength(2);
    expect(questionnaire.submitToken).toEqual(expect.any(String));
    expect(
      (result.structuredContent as Record<string, unknown>).questions,
    ).toBeUndefined();
  });

  it("normalizes accepted submissions and is idempotent for retries", () => {
    const prepared = prepareQuestionnaire(createQuestionnaireInput());
    const questionnaire = prepared.questionnaire as WidgetQuestionnaire;
    const questionnaireToken = createQuestionnaireToken(questionnaire, SECRET);

    const payload = {
      questionnaireId: questionnaire.questionnaireId,
      revision: questionnaire.revision,
      questionnaireToken,
      answers: [
        {
          questionId: "core_deliverable",
          mode: "option",
          optionId: "core_importer",
        },
        {
          questionId: "timeline",
          mode: "option",
          optionId: "two_weeks",
        },
      ],
    };

    const firstResult = buildSubmitQuestionnaireResult(payload, {
      secret: SECRET,
    });
    const secondResult = buildSubmitQuestionnaireResult(payload, {
      secret: SECRET,
    });

    expect(firstResult).toEqual(secondResult);
    expect(firstResult.structuredContent.status).toBe("accepted");
    expect(firstResult.structuredContent.answerCount).toBe(2);
    expect(firstResult.structuredContent.answers).toEqual([
      {
        questionId: "core_deliverable",
        prompt: "What should this planning pass treat as the core deliverable?",
        required: true,
        answerType: "option",
        optionId: "core_importer",
        optionLabel: "Core importer",
        customText: null,
        text: "Core importer",
      },
      {
        questionId: "timeline",
        prompt: "What time horizon should this plan optimize for?",
        required: false,
        answerType: "option",
        optionId: "two_weeks",
        optionLabel: "2 weeks",
        customText: null,
        text: "2 weeks",
      },
    ]);
    expect(
      (firstResult._meta as { followUpPrompt: string }).followUpPrompt,
    ).toContain('The user submitted the questionnaire "Planning pass".');
  });

  it("rejects invalid custom and option answer combinations", () => {
    const prepared = prepareQuestionnaire(createQuestionnaireInput());
    const questionnaire = prepared.questionnaire as WidgetQuestionnaire;
    const questionnaireToken = createQuestionnaireToken(questionnaire, SECRET);

    const result = buildSubmitQuestionnaireResult(
      {
        questionnaireId: questionnaire.questionnaireId,
        revision: questionnaire.revision,
        questionnaireToken,
        answers: [
          {
            questionId: "core_deliverable",
            mode: "option",
            optionId: "core_importer",
            customAnswer: "not allowed",
          },
        ],
      },
      { secret: SECRET },
    );

    expect(result.structuredContent.status).toBe("invalid_payload");
    expect(result.structuredContent.message).toContain(
      "cannot include custom text",
    );
  });

  it("rejects stale questionnaire revisions", () => {
    const prepared = prepareQuestionnaire(createQuestionnaireInput());
    const questionnaire = prepared.questionnaire as WidgetQuestionnaire;
    const questionnaireToken = createQuestionnaireToken(questionnaire, SECRET);

    const result = buildSubmitQuestionnaireResult(
      {
        questionnaireId: questionnaire.questionnaireId,
        revision: "qnr_stale_revision",
        questionnaireToken,
        answers: [
          {
            questionId: "core_deliverable",
            mode: "option",
            optionId: "core_importer",
          },
        ],
      },
      { secret: SECRET },
    );

    expect(result.structuredContent.status).toBe("stale_revision");
  });
});
