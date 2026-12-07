import type { ReadingTestConfig } from "@/components/student/ReadingTestPlayer";
import type { MathWorksheet } from "@/lib/math/geometry/types";
import type { FractionWorksheet } from "@/lib/math/fractions/types";
import type { FractionAutoGrade } from "@/lib/math/fractions/gradeWorksheet";
import type { ArithmeticWorksheet } from "@/lib/math/arithmetic/types";
import type { LengthWorksheet } from "@/lib/math/length/worksheet";
import type { PercentageWorksheet } from "@/lib/math/percentage/worksheet";
import type { EquationWorksheet } from "@/lib/math/equations/worksheet";
import type { AlgebraWorksheet } from "@/lib/math/algebra/worksheet";
import type { PowersWorksheet } from "@/lib/math/powers/worksheet";
import type { FactorizationWorksheet } from "@/lib/math/factorization/worksheet";
import type { PlaceValueWorksheet } from "@/lib/math/place-value/worksheet";
import type { WordProblemsWorksheet } from "@/lib/math/word-problems/worksheet";
import type { VolumeWorksheet } from "@/lib/math/volume/worksheet";
import type { PythagorasWorksheet } from "@/lib/math/pythagoras/worksheet";
import type { SequencesWorksheet } from "@/lib/math/sequences/worksheet";
import type { OrderOperationsWorksheet } from "@/lib/math/order-operations/worksheet";
import type { FunctionsWorksheet } from "@/lib/math/functions/worksheet";
import type { AnglesWorksheet } from "@/lib/math/angles/worksheet";
import type { ProbabilityWorksheet } from "@/lib/math/probability/worksheet";
import type { ScaleWorksheet } from "@/lib/math/scale/worksheet";
import type { CoordinatesWorksheet } from "@/lib/math/coordinates/worksheet";
import type { StatisticsWorksheet } from "@/lib/math/statistics/worksheet";
import type { ClockWorksheet } from "@/lib/math/clock/worksheet";
import type { NumberLineWorksheet } from "@/lib/math/number-line/worksheet";
import type { ComparisonWorksheet } from "@/lib/math/comparison/worksheet";

export type TextSize = "normal" | "large" | "xlarge";

export type Lesson = {
    title?: string;
    level?: string;
    topic?: string;
    language?: string;
    sourceText?: string;
    text?: string;
    textType?: string;
    texttype?: string;
    highFrequencyWord?: string;
    highFrequencyReadingSentences?: string;
    highFrequencyExplanation?: string;
    tasks?: unknown;
    coverImageUrl?: string;
    learningPosterAttachments?: unknown;
    imageTasks?: unknown;
    isActive?: boolean;
    status?: string;
    lessonType?: string;
    taskType?: string;
    readingTestConfig?: ReadingTestConfig | null;
    textSize?: TextSize;
    allowAnswerPaste?: boolean;
    mathWorksheet?: MathWorksheet | LengthWorksheet | ComparisonWorksheet | PercentageWorksheet | EquationWorksheet | AlgebraWorksheet | PowersWorksheet | FactorizationWorksheet | PlaceValueWorksheet | WordProblemsWorksheet | VolumeWorksheet | PythagorasWorksheet | SequencesWorksheet | OrderOperationsWorksheet | FunctionsWorksheet | AnglesWorksheet | ProbabilityWorksheet | ScaleWorksheet | CoordinatesWorksheet | StatisticsWorksheet | ClockWorksheet | NumberLineWorksheet | null;
    lengthWorksheet?: LengthWorksheet | null;
    measurementWorksheet?: LengthWorksheet | null;
    fractionWorksheet?: FractionWorksheet | null;
    arithmeticWorksheet?: ArithmeticWorksheet | null;
    mathType?: string;
    contentType?: string;
    audioReadingEnabled?: boolean;
    audioReadingRequired?: boolean;
    podcastWorkshopConfig?: unknown;
};

export type SourceType = "myContent" | "library";

export type AssignmentDoc = {
    grammarAudioEnabled?: boolean;
    status?: "active" | "archived" | string;
    sourceType?: SourceType;
    sourceId?: string;
    title?: string;
    level?: string;
    language?: string;
    topic?: string;
    description?: string;
    createdAt?: unknown;
    assignedAt?: unknown;
    assignedByUid?: string;

    sourceText?: string;
    text?: string;
    textType?: string;
    texttype?: string;
    highFrequencyWord?: string;
    highFrequencyReadingSentences?: string;
    highFrequencyExplanation?: string;
    tasks?: unknown;
    coverImageUrl?: string;
    learningPosterAttachments?: unknown;
    imageTasks?: unknown;
    lessonType?: string;
    taskType?: string;
    readingTestConfig?: ReadingTestConfig | null;
    textSize?: TextSize;
    allowAnswerPaste?: boolean;

    mathWorksheet?: MathWorksheet | LengthWorksheet | ComparisonWorksheet | PercentageWorksheet | EquationWorksheet | AlgebraWorksheet | PowersWorksheet | FactorizationWorksheet | PlaceValueWorksheet | WordProblemsWorksheet | VolumeWorksheet | PythagorasWorksheet | SequencesWorksheet | OrderOperationsWorksheet | FunctionsWorksheet | AnglesWorksheet | ProbabilityWorksheet | ScaleWorksheet | CoordinatesWorksheet | StatisticsWorksheet | ClockWorksheet | NumberLineWorksheet | null;
    lengthWorksheet?: LengthWorksheet | null;
    measurementWorksheet?: LengthWorksheet | null;
    fractionWorksheet?: FractionWorksheet | null;
    arithmeticWorksheet?: ArithmeticWorksheet | null;

    mathType?: string;
    contentType?: string;
    audioReadingEnabled?: boolean;
    audioReadingRequired?: boolean;
    podcastWorkshopConfig?: unknown;
};

export type TaskType = "mcq" | "truefalse" | "open";

export type Task = {
    id?: string;
    order?: number;
    type?: TaskType | string;
    prompt?: string;
    options?: unknown[];
    correctAnswer?: unknown;
    supportWords?: unknown[];
    successCriteria?: unknown[];
    imageDescription?: string;
    imageUrl?: string;
};

export type AnswersMap = Record<string, unknown>;

export type TranslatedTask = {
    stableId: string;
    translatedPrompt?: string;
    translatedOptions?: string[];
};

export type TranslatedSection = {
    key: string;
    translatedText: string;
};

export type TranslatingState =
    | null
    | "text"
    | `section:${string}`
    | `task:${string}`;

export type TtsLang = string;

export type SubmissionStatus =
    | "draft"
    | "submitted"
    | "needs_work"
    | "reviewed"
    | "approved"
    | "rejected"
    | string;

export type TeacherFeedback = {
    text?: string;
    updatedAt?: unknown;
    teacherUid?: string | null;
};

export type AutoGradeEntry = {
    type: "mcq" | "truefalse" | "arithmetic" | "length" | "measurement" | "comparison" | "percentage" | "equations" | "algebra" | "powers" | "factorization" | "place_value" | "word_problems" | "volume" | "pythagoras" | "sequences" | "order_operations" | "functions" | "angles" | "probability" | "scale" | "coordinates" | "statistics" | "clock" | "number_line";
    isCorrect: boolean;
    studentAnswer: unknown;
    correctAnswer: unknown;
};

export type AutoGrade = {
    totalAuto: number;
    correctAuto: number;
    partialAuto?: number;
    wrongAuto: number;
    unansweredAuto: number;
    percentAuto: number | null;
    byTask: Record<string, AutoGradeEntry>;
};

export type { FractionAutoGrade } from "@/lib/math/fractions/gradeWorksheet";

export type SubmissionDoc = {
    uid?: string;
    participantId?: string;
    status?: SubmissionStatus;
    title?: string | null;
    teacherFeedback?: TeacherFeedback | null;
    updatedAt?: unknown;
    createdAt?: unknown;
    answers?: AnswersMap | unknown;
    answersByTaskId?: AnswersMap | unknown;
    auto?: AutoGrade | FractionAutoGrade | unknown;
    aiFeedback?: unknown;
    podcastWorkshop?: unknown;
};

export type SentenceSeg = {
    text: string;
    startChar: number;
    endChar: number;
    startRatio: number;
    endRatio: number;
};
