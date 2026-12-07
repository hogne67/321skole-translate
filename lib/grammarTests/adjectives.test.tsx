import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { ADJECTIVE_BANK } from "./adjectiveBank";
import { PRACTICE_LEVELS, PRACTICE_TOPICS, DEFAULT_PRACTICE_SELECTION } from "./catalog";
import { createPracticeWorksheet } from "./practice";
import { gradeGrammar, parseGrammarTest, GRAMMAR_TASK_COUNTS } from "./types";
import { grammarTargets } from "./targets";
import { parseGenerated, reviewAccepted } from "./generation";
import { acceptedReviewFixture } from "./fixtures";
import { grammarLanguageIssues } from "./languageQuality";
import { grammarFeedbackInput } from "./feedback";
import GrammarTestPlayer from "../../components/assessments/GrammarTestPlayer";
import ReadingTestWorksheet from "../../components/assessments/ReadingTestWorksheet";

test("adjectives are offered as grammar, with fifteen authored rows per level and a twelve-item default", () => {
  assert.equal(PRACTICE_TOPICS.find(topic => topic.id === "adjective")?.area, "grammar");
  assert.equal(DEFAULT_PRACTICE_SELECTION.count, 12);
  for (const level of PRACTICE_LEVELS) {
    const rows = ADJECTIVE_BANK[level]; assert.equal(rows.length, 15);
    assert.equal(new Set(rows.map(row => row.prompt)).size, 15);
    for (const row of rows) {
      assert.ok(row.prompt.toLocaleLowerCase("nb").includes(row.frame));
      assert.equal(new Set([row.correctAnswer, ...row.alternatives]).size, 1 + row.alternatives.length);
    }
  }
});

test("every adjective count and level parses, stays editable and marks correct, wrong and absent answers", () => {
  for (const level of PRACTICE_LEVELS) for (const count of GRAMMAR_TASK_COUNTS) {
    const set = createPracticeWorksheet({ ...DEFAULT_PRACTICE_SELECTION, focus: "adjective", level, count })!;
    assert.deepEqual(parseGrammarTest(set), set); assert.equal(set.tasks.length, count);
    assert.equal(set.level, level); assert.ok(set.tasks.every(task => task.focus === "adjective"));
    assert.deepEqual(grammarLanguageIssues(set.tasks), []);
    const answers = Object.fromEntries(set.tasks.map(task => [task.id, task.correctAnswer]));
    answers[set.tasks[1].id] = set.tasks[1].options.find(option => option !== set.tasks[1].correctAnswer)!;
    delete answers[set.tasks[2].id];
    const grade = gradeGrammar(set.tasks, answers);
    assert.equal(grade.correctAuto, count - 2); assert.equal(grade.wrongAuto, 1); assert.equal(grade.unansweredAuto, 1);
    set.tasks[0].prompt = "Endret ___ setning."; set.tasks[0].options.reverse();
    assert.equal(createPracticeWorksheet({ ...DEFAULT_PRACTICE_SELECTION, focus: "adjective", level, count })!.tasks[0].prompt, ADJECTIVE_BANK[level][0].prompt);
  }
});

test("adjective dropdowns hide explanations until marking; learner sheets and separate keys keep all items", () => {
  for (const level of PRACTICE_LEVELS) for (const count of GRAMMAR_TASK_COUNTS) {
    const set = createPracticeWorksheet({ ...DEFAULT_PRACTICE_SELECTION, focus: "adjective", level, count })!;
    const before = renderToStaticMarkup(<GrammarTestPlayer tasks={set.tasks} answers={{}}/>);
    const after = renderToStaticMarkup(<GrammarTestPlayer tasks={set.tasks} answers={{}} showResults/>);
    const content = { ...set, sourceText: "", modality: "grammar" as const };
    const pupil = renderToStaticMarkup(<ReadingTestWorksheet content={content} locale="nb" mode="learner"/>);
    const key = renderToStaticMarkup(<ReadingTestWorksheet content={content} locale="nb" mode="key"/>);
    assert.equal(load(before)("select").length, count);
    assert.ok(!before.includes(set.tasks[0].explanation)); assert.ok(after.includes(set.tasks[0].explanation));
    assert.equal(load(pupil)(".reading-test-sheet-prompt").length, count);
    assert.ok(!pupil.includes(set.tasks[0].explanation)); assert.equal(load(key)(".reading-test-sheet-answer").length, count);
    assert.ok(key.includes(set.tasks.at(-1)!.explanation));
  }
});

test("optional themed adjective targets keep curated forms, independent review and visible-answer hint checks", () => {
  for (const level of PRACTICE_LEVELS) for (const count of GRAMMAR_TASK_COUNTS) {
    const targets = grammarTargets(level, "adjective", count);
    const draft = { title: "Adjektiv", tasks: targets.map((target, i) => ({ prompt: ADJECTIVE_BANK[level][i].prompt, explanation: ADJECTIVE_BANK[level][i].explanation, correctAnswer: "injected", options: ["injected"] })) };
    const parsed = parseGenerated(draft, level, "adjective", "Hverdag", count)!; assert.ok(parsed);
    assert.equal(parsed.tasks[0].correctAnswer, ADJECTIVE_BANK[level][0].correctAnswer);
    assert.ok(reviewAccepted(acceptedReviewFixture(parsed.tasks), parsed.tasks));
    parsed.tasks[0].prompt += ` Svaret er ${parsed.tasks[0].correctAnswer}.`;
    assert.equal(grammarLanguageIssues(parsed.tasks)[0]?.code, "answer_revealed");
    assert.equal(reviewAccepted(acceptedReviewFixture(parsed.tasks), parsed.tasks), false);
  }
});

test("adjective feedback uses concrete selected forms and distinguishes incorrect from unanswered", () => {
  const set = createPracticeWorksheet({ ...DEFAULT_PRACTICE_SELECTION, focus: "adjective" })!;
  const answers = { [set.tasks[0].id]: set.tasks[0].correctAnswer, [set.tasks[1].id]: set.tasks[1].options.find(option => option !== set.tasks[1].correctAnswer) };
  const input = grammarFeedbackInput(set.tasks, answers, set.title)!;
  assert.deepEqual(input.result, { total: 12, correct: 1, wrong: 1, unanswered: 10 });
  assert.equal(input.items[0].focus, "Riktig form av adjektivet"); assert.equal(input.items[0].result, "correct");
  assert.equal(input.items[1].result, "wrong"); assert.equal(input.items[2].result, "unanswered");
});
