"use client";

import type { ReactNode } from "react";
import StudentAssignmentTextSection from "./StudentAssignmentTextSection";
import StudentPosterAttachments from "@/components/learning-posters/StudentPosterAttachments";
import type { ReadingPracticeStage } from "@/lib/a1start/readingPractice";
import AssignmentTasksHeader from "./AssignmentTasksHeader";
import AssignmentTaskCard from "./AssignmentTaskCard";
import type {
    AnswersMap,
    AutoGrade,
    SentenceSeg,
    Task,
    TextSize,
    TranslatedTask,
    TranslatingState,
    TtsLang,
} from "./types";
import type { LessonTextSection, LessonTextSectionKey } from "./lessonTextSections";

type Props = {
    learningPosterAttachments?: unknown;
    lessonLanguage?: string;
    textSize: TextSize;
    textSizeOptions?: TextSize[];
    onTextSizeChange?: (value: TextSize) => void;
    sourceTextSafe: string;
    readingPracticeStage: ReadingPracticeStage | null;
    translatedText: string | null;
    lessonTextSections: LessonTextSection[];
    translatedSectionMap: Map<string, string>;

    originalSegs: SentenceSeg[];
    translationSegs: SentenceSeg[];
    activeTextSectionKey: LessonTextSectionKey | null;

    translating: TranslatingState;

    ttsBusy: null | "original" | "translation";
    ttsErr: string | null;

    showTextTranslation: boolean;
    onToggleTextTranslation: () => void;

    activeTextMode: null | "original" | "translation";
    activeSentenceIndex: number | null;

    hasAudio: boolean;

    originalLangForTTS: TtsLang;
    translationLangForTTS: TtsLang;

    autoGrade: AutoGrade | null;

    t: (key: string, values?: Record<string, unknown>) => string;

    onTranslateText: () => void;
    onTranslateSection: (key: string, text: string) => void;

    onPlayTTS: (
        text: string,
        lang: TtsLang,
        mode: "original" | "translation"
    ) => Promise<void>;

    onPlaySectionTTS: (
        key: LessonTextSectionKey,
        text: string,
        lang: TtsLang,
        mode: "original" | "translation"
    ) => void;

    onPlayTaskTTS: (text: string, lang: TtsLang) => void;

    onSeekSentence: (
        mode: "original" | "translation",
        idx: number
    ) => void;

    tasksOriginal: Task[];
    answers: AnswersMap;

    translatedTasksMap: Map<string, TranslatedTask>;

    lock: boolean;
    allowAnswerPaste?: boolean;

    getStableTaskId: (task: Task, idx: number) => string;

    isTaskTranslationVisible: (stableId: string) => boolean;

    getMcqSelectedIndex: (
        stableId: string,
        options: unknown[]
    ) => number | null;

    isTrueSelected: (
        stableId: string,
        v: boolean
    ) => boolean;

    onToggleTranslation: (stableId: string) => void;

    onAnswer: (taskId: string, value: unknown) => void;

    onTranslateTask: (task: Task, idx: number) => void;

    showTaskTranslations: boolean;

    onToggleTaskTranslations: () => void;

    beforeText?: ReactNode;

    hideTasksWhenEmpty?: boolean;
};

export default function StandardAssignmentSection({
    learningPosterAttachments,
    lessonLanguage,
    textSize,
    textSizeOptions,
    onTextSizeChange,
    sourceTextSafe,
    readingPracticeStage,
    translatedText,
    lessonTextSections,
    translatedSectionMap,
    originalSegs,
    translationSegs,
    activeTextSectionKey,
    translating,
    ttsBusy,
    ttsErr,
    showTextTranslation,
    onToggleTextTranslation,
    activeTextMode,
    activeSentenceIndex,
    hasAudio,
    originalLangForTTS,
    translationLangForTTS,
    autoGrade,
    t,
    onTranslateText,
    onTranslateSection,
    onPlayTTS,
    onPlaySectionTTS,
    onPlayTaskTTS,
    onSeekSentence,
    tasksOriginal,
    answers,
    translatedTasksMap,
    lock,
    allowAnswerPaste = false,
    getStableTaskId,
    isTaskTranslationVisible,
    getMcqSelectedIndex,
    isTrueSelected,
    onToggleTranslation,
    onAnswer,
    onTranslateTask,
    showTaskTranslations,
    onToggleTaskTranslations,
    beforeText,
    hideTasksWhenEmpty = false,
}: Props) {
    const shouldShowTasks = tasksOriginal.length > 0 || !hideTasksWhenEmpty;

    return (
        <div style={{ display: "grid", gap: 18 }}>
            {beforeText}
            <StudentPosterAttachments attachments={learningPosterAttachments} sourceText={sourceTextSafe} />

            {sourceTextSafe.trim() ? (
                <StudentAssignmentTextSection
                    sourceTextSafe={sourceTextSafe}
                    readingPracticeStage={readingPracticeStage}
                    textSize={textSize}
                    textSizeOptions={textSizeOptions}
                    onTextSizeChange={onTextSizeChange}
                    translatedText={translatedText}
                    lessonTextSections={lessonTextSections}
                    translatedSectionMap={translatedSectionMap}
                    originalSegs={originalSegs}
                    translationSegs={translationSegs}
                    activeTextSectionKey={activeTextSectionKey}
                    translating={translating}
                    ttsBusy={ttsBusy}
                    ttsErr={ttsErr}
                    showTextTranslation={showTextTranslation}
                    onToggleTextTranslation={onToggleTextTranslation}
                    activeTextMode={activeTextMode}
                    activeSentenceIndex={activeSentenceIndex}
                    hasAudio={hasAudio}
                    originalLangForTTS={originalLangForTTS}
                    translationLangForTTS={translationLangForTTS}
                    t={t}
                    onTranslateText={onTranslateText}
                    onTranslateSection={onTranslateSection}
                    onPlayTTS={onPlayTTS}
                    onPlaySectionTTS={onPlaySectionTTS}
                    onSeekSentence={onSeekSentence}
                />
            ) : null}

            {shouldShowTasks ? (
                <section>
                <AssignmentTasksHeader
                    tasksCount={tasksOriginal.length}
                    hasTranslatedTasks={translatedTasksMap.size > 0}
                    showTaskTranslations={showTaskTranslations}
                    t={t}
                    onToggleTranslations={onToggleTaskTranslations}
                />

                <div
                    style={{
                        marginTop: 10,
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                    }}
                >
                    {tasksOriginal.length === 0 ? (
                        <div style={{ opacity: 0.75 }}>{t("tasks.none")}</div>
                    ) : (
                        tasksOriginal.map((task, idx) => {
                            const stableId = getStableTaskId(task, idx);

                            return (
                                <AssignmentTaskCard
                                    key={stableId}
                                    task={task}
                                    language={lessonLanguage}
                                    stableId={stableId}
                                    answers={answers}
                                    translatedTask={translatedTasksMap.get(stableId)}
                                    showTranslation={isTaskTranslationVisible(stableId)}
                                    autoGrade={autoGrade}
                                    locked={lock}
                                    allowAnswerPaste={allowAnswerPaste}
                                    t={t}
                                    getMcqSelectedIndex={getMcqSelectedIndex}
                                    isTrueSelected={isTrueSelected}
                                    onToggleTranslation={onToggleTranslation}
                                    onAnswer={onAnswer}
                                    translating={translating}
                                    ttsBusy={ttsBusy}
                                    textSize={textSize}
                                    onTranslateTask={() => onTranslateTask(task, idx)}
                                    onPlayOriginal={(text) => onPlayTaskTTS(text, originalLangForTTS)}
                                    onPlayTranslation={(text) => onPlayTaskTTS(text, translationLangForTTS)}
                                />
                            );
                        })
                    )}
                </div>
                </section>
            ) : null}
        </div>
    );
}
