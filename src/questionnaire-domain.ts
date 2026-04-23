import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

import { z } from "zod";

import {
  DEFAULT_CUSTOM_LABEL,
  DEFAULT_CUSTOM_PLACEHOLDER,
  DEFAULT_DISMISS_LABEL,
  DEFAULT_SUBMIT_LABEL,
  DEFAULT_TITLE,
} from "./constants";

const QUESTIONER_TOKEN_TTL_MS = 2 * 60 * 60 * 1000;
const DEVELOPMENT_TOKEN_SECRET = randomBytes(32).toString("base64url");

const questionnaireIdSchema = z.string().min(1).max(120);
const revisionHintSchema = z.string().min(1).max(80);
const labelSchema = z.string().min(1).max(160);
const shortTextSchema = z.string().max(320);
const mediumTextSchema = z.string().max(600);
const longTextSchema = z.string().max(1200);

const optionInputSchema = z
  .object({
    id: questionnaireIdSchema,
    label: labelSchema,
    description: z.string().min(1).max(320),
    recommended: z.boolean().optional(),
  })
  .strict();

const questionInputSchema = z
  .object({
    id: questionnaireIdSchema,
    prompt: z.string().min(1).max(220),
    subprompt: mediumTextSchema.optional(),
    required: z.boolean().optional(),
    allowCustom: z.boolean().optional(),
    customLabel: z.string().max(80).optional(),
    customPlaceholder: z.string().max(140).optional(),
    options: z.array(optionInputSchema).min(1).max(8),
  })
  .strict();

export const presentQuestionnaireInputSchema = z
  .object({
    questionnaireId: questionnaireIdSchema,
    revision: revisionHintSchema.optional(),
    title: z.string().max(140).optional(),
    intro: longTextSchema.optional(),
    submitLabel: z.string().max(40).optional(),
    dismissLabel: z.string().max(40).optional(),
    questions: z.array(questionInputSchema).min(1).max(12),
  })
  .strict()
  .superRefine((value, ctx) => {
    addDuplicateIdIssues({
      values: value.questions,
      pathPrefix: ["questions"],
      itemLabel: "Question",
      ctx,
    });

    value.questions.forEach((question, questionIndex) => {
      addDuplicateIdIssues({
        values: question.options,
        pathPrefix: ["questions", questionIndex, "options"],
        itemLabel: "Option",
        ctx,
      });
    });
  });

export const widgetOptionSchema = z.object({
  id: questionnaireIdSchema,
  label: labelSchema,
  description: shortTextSchema,
  recommended: z.boolean(),
});

export const widgetQuestionSchema = z.object({
  id: questionnaireIdSchema,
  number: z.number().int().positive(),
  prompt: z.string().min(1).max(220),
  subprompt: mediumTextSchema,
  required: z.boolean(),
  allowCustom: z.boolean(),
  customLabel: z.string().min(1).max(80),
  customPlaceholder: z.string().min(1).max(140),
  options: z.array(widgetOptionSchema).min(1).max(8),
});

export const widgetQuestionnaireSchema = z.object({
  questionnaireId: questionnaireIdSchema,
  revision: z.string().min(1).max(128),
  title: z.string().min(1).max(140),
  intro: longTextSchema,
  submitLabel: z.string().min(1).max(40),
  dismissLabel: z.string().min(1).max(40),
  questions: z.array(widgetQuestionSchema).max(12),
});

export const presentQuestionnaireOutputSchema = z.object({
  status: z.enum(["ready", "invalid_payload"]),
  questionnaireId: questionnaireIdSchema,
  revision: z.string().min(1).max(128),
  title: z.string().min(1).max(140),
  questionCount: z.number().int().nonnegative(),
  currentQuestionIndex: z.number().int().nonnegative().nullable(),
  message: z.string().min(1).max(240),
});

const answerInputSchema = z
  .object({
    questionId: questionnaireIdSchema,
    mode: z.enum(["option", "custom"]),
    optionId: questionnaireIdSchema.optional(),
    customAnswer: z.string().max(1000).optional(),
  })
  .strict();

export const submitQuestionnaireInputSchema = z
  .object({
    questionnaireId: questionnaireIdSchema,
    revision: z.string().min(1).max(128),
    questionnaireToken: z.string().min(1).max(20000),
    answers: z.array(answerInputSchema).max(12),
  })
  .strict()
  .superRefine((value, ctx) => {
    addDuplicateIdIssues({
      values: value.answers,
      pathPrefix: ["answers"],
      itemLabel: "Answer",
      ctx,
      idKey: "questionId",
    });
  });

export const normalizedAnswerSchema = z.object({
  questionId: questionnaireIdSchema,
  prompt: z.string().min(1).max(220),
  required: z.boolean(),
  answerType: z.enum(["option", "custom", "unanswered"]),
  optionId: questionnaireIdSchema.nullable(),
  optionLabel: z.string().max(160).nullable(),
  customText: z.string().max(1000).nullable(),
  text: z.string().max(1000).nullable(),
});

export const submitQuestionnaireOutputSchema = z.object({
  status: z.enum(["accepted", "invalid_payload", "stale_revision"]),
  questionnaireId: questionnaireIdSchema,
  revision: z.string().min(1).max(128),
  title: z.string().min(1).max(140),
  questionCount: z.number().int().nonnegative(),
  answerCount: z.number().int().nonnegative(),
  answers: z.array(normalizedAnswerSchema).max(12),
  message: z.string().min(1).max(320),
});

export type PresentQuestionnaireInput = z.infer<
  typeof presentQuestionnaireInputSchema
>;
export type WidgetOption = z.infer<typeof widgetOptionSchema>;
export type WidgetQuestion = z.infer<typeof widgetQuestionSchema>;
export type WidgetQuestionnaire = z.infer<typeof widgetQuestionnaireSchema> & {
  invalid?: boolean;
  errorMessage?: string;
  validationIssues?: unknown;
  submitToken?: string;
};
export type AnswerInput = z.infer<typeof answerInputSchema>;
export type NormalizedAnswer = z.infer<typeof normalizedAnswerSchema>;
export type SubmitQuestionnaireOutput = z.infer<
  typeof submitQuestionnaireOutputSchema
>;

type DuplicateIdValue = Record<string, unknown>;
type PathSegment = string | number;
type AnswerLookupEntry = {
  questionId: string;
  mode: AnswerInput["mode"];
  optionId: string;
  customAnswer: string;
};
type SubmitErrorStatus = SubmitQuestionnaireOutput["status"];

function addDuplicateIdIssues({
  values,
  pathPrefix,
  itemLabel,
  ctx,
  idKey = "id",
}: {
  values: DuplicateIdValue[];
  pathPrefix: PathSegment[];
  itemLabel: string;
  ctx: z.RefinementCtx;
  idKey?: string;
}) {
  const seen = new Map<string, number>();

  values.forEach((value, index) => {
    const rawId = value?.[idKey];
    if (typeof rawId !== "string") {
      return;
    }

    const id = rawId.trim();
    if (!id) {
      return;
    }

    const previousIndex = seen.get(id);
    if (typeof previousIndex === "number") {
      ctx.addIssue({
        code: "custom",
        path: [...pathPrefix, index, idKey],
        message: `${itemLabel} ids must be unique.`,
      });
      return;
    }

    seen.set(id, index);
  });
}

function trimString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function defaultString(value: unknown, fallback: string) {
  const trimmed = trimString(value);
  return trimmed || fallback;
}

function summarizeQuestionCount(questionCount: number) {
  return questionCount === 1
    ? "Questioner ready with 1 question."
    : `Questioner ready with ${questionCount} questions.`;
}

function buildRevision(
  normalizedQuestionnaire: Omit<WidgetQuestionnaire, "revision">,
  revisionHint: string,
) {
  const revisionSeed = JSON.stringify({
    revisionHint,
    questionnaireId: normalizedQuestionnaire.questionnaireId,
    title: normalizedQuestionnaire.title,
    intro: normalizedQuestionnaire.intro,
    submitLabel: normalizedQuestionnaire.submitLabel,
    dismissLabel: normalizedQuestionnaire.dismissLabel,
    questions: normalizedQuestionnaire.questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      subprompt: question.subprompt,
      required: question.required,
      allowCustom: question.allowCustom,
      customLabel: question.customLabel,
      customPlaceholder: question.customPlaceholder,
      options: question.options.map((option) => ({
        id: option.id,
        label: option.label,
        description: option.description,
        recommended: option.recommended,
      })),
    })),
  });

  const digest = createHash("sha256").update(revisionSeed).digest("hex");
  return `qnr_${digest.slice(0, 16)}`;
}

function normalizeQuestionnaire(
  parsedValue: PresentQuestionnaireInput,
): WidgetQuestionnaire {
  const normalized = {
    questionnaireId: trimString(parsedValue.questionnaireId),
    title: defaultString(parsedValue.title, DEFAULT_TITLE),
    intro: trimString(parsedValue.intro),
    submitLabel: defaultString(parsedValue.submitLabel, DEFAULT_SUBMIT_LABEL),
    dismissLabel: defaultString(
      parsedValue.dismissLabel,
      DEFAULT_DISMISS_LABEL,
    ),
    questions: parsedValue.questions.map((question, index) => ({
      id: trimString(question.id),
      number: index + 1,
      prompt: trimString(question.prompt),
      subprompt: trimString(question.subprompt),
      required: question.required !== false,
      allowCustom: question.allowCustom === true,
      customLabel: defaultString(question.customLabel, DEFAULT_CUSTOM_LABEL),
      customPlaceholder: defaultString(
        question.customPlaceholder,
        DEFAULT_CUSTOM_PLACEHOLDER,
      ),
      options: question.options.map((option) => ({
        id: trimString(option.id),
        label: trimString(option.label),
        description: trimString(option.description),
        recommended: Boolean(option.recommended),
      })),
    })),
  };

  return {
    ...normalized,
    revision: buildRevision(normalized, trimString(parsedValue.revision)),
  };
}

function buildInvalidQuestionnaire(
  rawArgs: unknown,
  validationIssues: unknown,
): WidgetQuestionnaire {
  const rawObject =
    rawArgs && typeof rawArgs === "object"
      ? (rawArgs as Record<string, unknown>)
      : null;
  const questionnaireId =
    typeof rawObject?.questionnaireId === "string" &&
    rawObject.questionnaireId.trim()
      ? rawObject.questionnaireId.trim()
      : "invalid-questionnaire";
  const title =
    typeof rawObject?.title === "string" && rawObject.title.trim()
      ? rawObject.title.trim()
      : DEFAULT_TITLE;

  return {
    questionnaireId,
    revision: "qnr_invalid",
    title,
    intro: "",
    submitLabel: DEFAULT_SUBMIT_LABEL,
    dismissLabel: DEFAULT_DISMISS_LABEL,
    questions: [],
    invalid: true,
    errorMessage: "The questionnaire payload was invalid.",
    validationIssues,
  };
}

function serializeZodError(error: z.ZodError) {
  return error.flatten();
}

export function getQuestionnaireTokenSecret(
  env: NodeJS.ProcessEnv = process.env,
) {
  const configuredSecret = trimString(env.QUESTIONER_APP_SECRET);
  if (configuredSecret) {
    return configuredSecret;
  }

  const isProductionRuntime =
    env.NODE_ENV === "production" ||
    typeof env.VERCEL_ENV === "string" ||
    env.QUESTIONER_REQUIRE_SECRET === "1";

  if (isProductionRuntime) {
    throw new Error("QUESTIONER_APP_SECRET must be set for hosted runtimes.");
  }

  return DEVELOPMENT_TOKEN_SECRET;
}

export function createQuestionnaireToken(
  questionnaire: WidgetQuestionnaire,
  secret: string,
) {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + QUESTIONER_TOKEN_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ questionnaire, iat: issuedAt, exp: expiresAt }),
    "utf8",
  ).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

export function verifyQuestionnaireToken(token: string, secret: string) {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) {
    return null;
  }

  const expectedSignature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  const actualBuffer = Buffer.from(signature, "utf8");
  const expectedBuffer = Buffer.from(expectedSignature, "utf8");

  if (
    actualBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(actualBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const parsedPayload = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    const parseResult = z
      .object({
        questionnaire: widgetQuestionnaireSchema,
        iat: z.number().int().nonnegative(),
        exp: z.number().int().positive(),
      })
      .safeParse(parsedPayload);

    if (!parseResult.success) {
      return null;
    }

    if (parseResult.data.exp < Date.now()) {
      return null;
    }

    return parseResult.data.questionnaire;
  } catch {
    return null;
  }
}

export function prepareQuestionnaire(rawArgs: unknown) {
  const parseResult = presentQuestionnaireInputSchema.safeParse(rawArgs ?? {});

  if (!parseResult.success) {
    return {
      ok: false,
      questionnaire: buildInvalidQuestionnaire(
        rawArgs,
        serializeZodError(parseResult.error),
      ),
    };
  }

  return {
    ok: true,
    questionnaire: normalizeQuestionnaire(parseResult.data),
  };
}

export function buildPresentQuestionnaireResult(
  rawArgs: unknown,
  { secret }: { secret: string },
) {
  const prepared = prepareQuestionnaire(rawArgs);

  if (!prepared.ok) {
    const questionnaire = prepared.questionnaire;
    return {
      content: [
        {
          type: "text" as const,
          text: "The questionnaire payload was invalid.",
        },
      ],
      structuredContent: {
        status: "invalid_payload",
        questionnaireId: questionnaire.questionnaireId,
        revision: questionnaire.revision,
        title: questionnaire.title,
        questionCount: 0,
        currentQuestionIndex: null,
        message: "The questionnaire payload was invalid.",
      },
      _meta: {
        questionnaire,
      },
    };
  }

  const questionnaire = prepared.questionnaire;
  const submitToken = createQuestionnaireToken(questionnaire, secret);

  return {
    content: [
      {
        type: "text" as const,
        text: summarizeQuestionCount(questionnaire.questions.length),
      },
    ],
    structuredContent: {
      status: "ready",
      questionnaireId: questionnaire.questionnaireId,
      revision: questionnaire.revision,
      title: questionnaire.title,
      questionCount: questionnaire.questions.length,
      currentQuestionIndex: 0,
      message: summarizeQuestionCount(questionnaire.questions.length),
    },
    _meta: {
      questionnaire: {
        ...questionnaire,
        submitToken,
      },
    },
  };
}

function buildAnswerLookup(answers: AnswerInput[]) {
  const answerMap = new Map<string, AnswerLookupEntry>();

  answers.forEach((answer) => {
    answerMap.set(trimString(answer.questionId), {
      questionId: trimString(answer.questionId),
      mode: answer.mode,
      optionId: answer.optionId ? trimString(answer.optionId) : "",
      customAnswer: answer.customAnswer ? trimString(answer.customAnswer) : "",
    });
  });

  return answerMap;
}

function normalizeAnswersForQuestionnaire(
  questionnaire: WidgetQuestionnaire,
  rawAnswers: AnswerInput[],
) {
  const answerLookup = buildAnswerLookup(rawAnswers);
  const normalizedAnswers: NormalizedAnswer[] = [];
  const errors: string[] = [];

  questionnaire.questions.forEach((question) => {
    const answer = answerLookup.get(question.id);

    if (!answer) {
      if (question.required) {
        errors.push(`Question "${question.prompt}" is required.`);
      }

      normalizedAnswers.push({
        questionId: question.id,
        prompt: question.prompt,
        required: question.required,
        answerType: "unanswered",
        optionId: null,
        optionLabel: null,
        customText: null,
        text: null,
      });
      return;
    }

    if (answer.mode === "option") {
      if (!answer.optionId) {
        errors.push(`Question "${question.prompt}" is missing an option id.`);
      }

      if (answer.customAnswer) {
        errors.push(
          `Question "${question.prompt}" cannot include custom text when an option is selected.`,
        );
      }

      const matchedOption = question.options.find(
        (option) => option.id === answer.optionId,
      );

      if (!matchedOption) {
        errors.push(`Question "${question.prompt}" has an unknown option id.`);
      }

      normalizedAnswers.push({
        questionId: question.id,
        prompt: question.prompt,
        required: question.required,
        answerType: matchedOption ? "option" : "unanswered",
        optionId: matchedOption?.id ?? null,
        optionLabel: matchedOption?.label ?? null,
        customText: null,
        text: matchedOption?.label ?? null,
      });
      return;
    }

    if (!question.allowCustom) {
      errors.push(
        `Question "${question.prompt}" does not allow a custom answer.`,
      );
    }

    if (!answer.customAnswer) {
      errors.push(
        `Question "${question.prompt}" is missing custom answer text.`,
      );
    }

    if (answer.optionId) {
      errors.push(
        `Question "${question.prompt}" cannot include an option id when using a custom answer.`,
      );
    }

    normalizedAnswers.push({
      questionId: question.id,
      prompt: question.prompt,
      required: question.required,
      answerType: answer.customAnswer ? "custom" : "unanswered",
      optionId: null,
      optionLabel: null,
      customText: answer.customAnswer || null,
      text: answer.customAnswer || null,
    });
  });

  rawAnswers.forEach((answer) => {
    const exists = questionnaire.questions.some(
      (question) => question.id === trimString(answer.questionId),
    );
    if (!exists) {
      errors.push(`Unknown question id "${trimString(answer.questionId)}".`);
    }
  });

  return {
    ok: errors.length === 0,
    errors,
    normalizedAnswers,
  };
}

function buildAnswerSummary(
  questionnaire: WidgetQuestionnaire,
  normalizedAnswers: NormalizedAnswer[],
) {
  const answeredQuestions = normalizedAnswers.filter(
    (answer) => answer.answerType !== "unanswered",
  );
  const answerCount = answeredQuestions.length;

  return answerCount === questionnaire.questions.length
    ? "questionnaire answers captured."
    : "questionnaire answers captured with optional questions left unanswered.";
}

function buildFollowUpPrompt(
  questionnaire: WidgetQuestionnaire,
  normalizedAnswers: NormalizedAnswer[],
) {
  const answerLines = normalizedAnswers
    .filter((answer) => answer.answerType !== "unanswered")
    .map((answer) => `- ${answer.prompt}: ${answer.text}`)
    .join("\n");

  return [
    `The user submitted the questionnaire "${questionnaire.title}".`,
    answerLines ? "Use these answers to continue naturally:" : "",
    answerLines,
    "Do not repeat the same questions unless clarification is genuinely needed.",
  ]
    .filter(Boolean)
    .join("\n");
}

function buildSubmitErrorResult({
  status,
  questionnaireId,
  revision,
  title,
  message,
}: {
  status: SubmitErrorStatus;
  questionnaireId: string;
  revision: string;
  title: string;
  message: string;
}) {
  return {
    content: [{ type: "text" as const, text: message }],
    structuredContent: {
      status,
      questionnaireId,
      revision,
      title,
      questionCount: 0,
      answerCount: 0,
      answers: [],
      message,
    },
    _meta: {
      errorMessage: message,
    },
  };
}

export function buildSubmitQuestionnaireResult(
  rawArgs: unknown,
  { secret }: { secret: string },
) {
  const parseResult = submitQuestionnaireInputSchema.safeParse(rawArgs ?? {});
  const rawObject =
    rawArgs && typeof rawArgs === "object"
      ? (rawArgs as Record<string, unknown>)
      : null;

  if (!parseResult.success) {
    return buildSubmitErrorResult({
      status: "invalid_payload",
      questionnaireId:
        typeof rawObject?.questionnaireId === "string" &&
        rawObject.questionnaireId.trim()
          ? rawObject.questionnaireId.trim()
          : "invalid-questionnaire",
      revision:
        typeof rawObject?.revision === "string" && rawObject.revision.trim()
          ? rawObject.revision.trim()
          : "qnr_invalid",
      title: DEFAULT_TITLE,
      message: "The questionnaire submission payload was invalid.",
    });
  }

  const parsedValue = parseResult.data;
  const questionnaire = verifyQuestionnaireToken(
    parsedValue.questionnaireToken,
    secret,
  );

  if (!questionnaire) {
    return buildSubmitErrorResult({
      status: "invalid_payload",
      questionnaireId: parsedValue.questionnaireId,
      revision: parsedValue.revision,
      title: DEFAULT_TITLE,
      message: "The questionnaire submission token was invalid.",
    });
  }

  if (
    questionnaire.questionnaireId !== parsedValue.questionnaireId ||
    questionnaire.revision !== parsedValue.revision
  ) {
    return buildSubmitErrorResult({
      status: "stale_revision",
      questionnaireId: questionnaire.questionnaireId,
      revision: questionnaire.revision,
      title: questionnaire.title,
      message:
        "This questionnaire was refreshed before the answers were submitted.",
    });
  }

  const normalized = normalizeAnswersForQuestionnaire(
    questionnaire,
    parsedValue.answers,
  );

  if (!normalized.ok) {
    return buildSubmitErrorResult({
      status: "invalid_payload",
      questionnaireId: questionnaire.questionnaireId,
      revision: questionnaire.revision,
      title: questionnaire.title,
      message: normalized.errors.join(" "),
    });
  }

  const message = buildAnswerSummary(
    questionnaire,
    normalized.normalizedAnswers,
  );

  return {
    content: [{ type: "text", text: message }],
    structuredContent: {
      status: "accepted",
      questionnaireId: questionnaire.questionnaireId,
      revision: questionnaire.revision,
      title: questionnaire.title,
      questionCount: questionnaire.questions.length,
      answerCount: normalized.normalizedAnswers.filter(
        (answer) => answer.answerType !== "unanswered",
      ).length,
      answers: normalized.normalizedAnswers,
      message,
    },
    _meta: {
      followUpPrompt: buildFollowUpPrompt(
        questionnaire,
        normalized.normalizedAnswers,
      ),
      questionnaireTitle: questionnaire.title,
    },
  };
}
