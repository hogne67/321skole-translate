# Grammatikk og rettskriving (beta)

Entry: `/{locale}/tools/grammar-tests`, linked from the assessment overview.

The **Grammatikk og rettskriving** card on `/{locale}/tools` opens the existing editor's controls. Choose practice language, area, topic, level and item count; then **Hent oppgaveark** or **Lag med KI**. No sentences open automatically, including through older `?preset=og-aa` links. Existing `?edit=` links still restore saved content. A new worksheet opens in a separate tab to preserve the current draft. See [local version 2 acceptance](prosjekt/grammatikk-rettskriving-lokal-v2.md).

The default is twelve Norwegian Bokmål gap sentences, with ten and fifteen also supported. Spelling offers og/å; grammar offers den/det, verb forms, noun forms and mixed word choices. Ready worksheets are explicitly A2; other levels use AI rather than relabelling an A2 worksheet. A1 Start–C2 changes vocabulary and surrounding syntax; these focused exercises do not establish a learner's CEFR level. Bokmål is currently the only available content-language package, independently of whether the interface uses Norwegian, English or Portuguese. Further languages require their own rules, targets and reviewed content; punctuation is not offered yet.

The item-count allowlist is shared within grammar validation. Generation schemas, target banks, reconstruction and independent review all use the exact requested count. Existing clients which omit `count` retain ten; the new editor explicitly sends twelve by default. Mixed sets have ceil(count/2) og/å items and floor(count/2) den/det items. Saved data retains the existing `grammar_test`, version 1 and MCQ structure.

`lib/grammarTests/targets.ts` supplies reviewed forms and grammatical frames. Generation writes context and explanations. A separate semantic review must accept every item, including all distractors and explanations. Invalid structures, duplicate sentences and failed reviews are rejected. The request has a 110-second total deadline and at most two attempts. Only accepted generation consumes the existing assessment quota.

Language quality has a separate gate. Before review, local checks reject malformed capitalization of common Bokmål function words (such as `FØr`) and verb/noun answer forms copied elsewhere in the prompt. Legitimate names, acronyms, and recurring conjunctions/pronouns are preserved. The independent review must explicitly approve natural word order, spelling/capitalization and absence of answer hints, in addition to the existing grammatical checks. It must return the literal completed sentence; silently rewriting a defective sentence in the audit cannot approve the original. Known local defects and any missing/false review check trigger repair of the draft within the same bounded attempt budget. Two failed attempts return 422 with no worksheet and no worksheet quota consumption. These generation gates do not alter the saved content format or retroactively reject teacher-edited or older saved worksheets. See [the language-control acceptance note](prosjekt/grammatikk-sprakkontroll-20261130.md).

The teacher can edit every item, preview dropdowns, and print a learner sheet and separate key. Teacher edits require teacher review. Learner-preview answers stay in component state.

Optional audio is off for existing and newly generated tests. The teacher enables it before saving and sharing. `grammarAudioEnabled` is copied into the Space assignment snapshot; changing the original requires saving and sharing again. The teacher's submission view shows whether audio was allowed.

`/api/grammar-tests/audio` accepts a task identity and mode, not a client-supplied sentence or answer. Before submission, it reads the two sides separately and the player inserts a one-second pause. The voice model never receives the gap. After submission/correction, the endpoint can read the full sentence using the snapshot's correct answer. The saved-test owner can preview both modes. Every request checks login, account state, source access and the teacher's audio flag; student solution requests additionally require a submitted/reviewed/approved submission. School/anonymous students use their Space, not personal-tool access.

The general `/api/tts` route now requires authentication too; all four existing callers send the Firebase token, and Space callers send the Space identity. It does not serve arbitrary grammar audio for a Space assignment. Existing teacher-feedback playback has a separate purpose marker and requires the caller's own delivered/reviewed submission and an available teacher feedback text. This preserves feedback playback independently of the question-audio setting.

Both routes enforce atomic server-side limits: 60 requests/minute and 600/day (150/day for anonymous Space accounts). Actual voice-generation attempts reserve character usage: 150,000/day for authors, 50,000/day for individual students, 12,000/day for anonymous Space accounts. One private operational counter per account stores counts and current time windows, without text, answers or task identities. A bounded per-account process cache retains audio for up to ten minutes and avoids repeat provider charges; every request still checks access and the request limit. Text is limited to 4,000 characters per voice call. Playback is manual, one sentence at a time; stop, changing task/source/mode and logout cancel the current sequence.

Saving creates a private `lessons` document with `lessonType: grammar_test`, beta metadata, standard MCQ tasks and a revision token. Reopening and updates require the owner; concurrent revisions cannot overwrite newer edits. Existing account, verification and school/student restrictions apply.

To collect answers: save → share to Space → pupil selects answers → Send til lærer. Spaces stores its ordinary frozen assignment snapshot and submission. The student submission API recomputes grammar marks from the snapshot, and the teacher view independently derives marks from the same tasks. Wrong answers and unanswered items are separate. Existing teacher feedback and review actions remain available. There is no new aggregated learner profile or external message delivery.

Verification:

- `node --import tsx --test lib/grammarTests/grammar.test.tsx lib/readingTests/print.test.tsx lib/listeningTests/listening.test.tsx lib/listeningTests/start.test.tsx`
- Version 2 count/catalogue coverage: `node --import tsx --test lib/grammarTests/practice.test.tsx`.
- Language regressions: `node --import tsx --test lib/grammarTests/languageQuality.test.ts`.
- Language route/repair/usage coverage: isolated `FIRESTORE_EMULATOR_HOST=127.0.0.1:8314`, `GOOGLE_CLOUD_PROJECT=demo-grammar-practice-v2-20261130`, then `node --conditions=react-server --import tsx --test lib/grammarTests/languageReview.integration.test.ts`. The provider is mocked; this test uses only its own synthetic profile and usage document and never clears the emulator.
- Integration tests require an isolated Firestore emulator on `127.0.0.1:8286`, `GOOGLE_CLOUD_PROJECT=demo-grammar-beta-local` and `node --conditions=react-server --import tsx --test lib/grammarTests/spaces.integration.test.ts`.
- Browser QA covers generation, save/reopen, sharing controls, dropdown marking, mobile width and print output. Synthetic live-generation checks cover all three modes and A1 Start/C2.

To extend: add a focus, its labels, a target bank and validation rules; retain a unique answer and independent review. Additional languages need their own grammar rules and target banks.

Rollback for version 2 must retain a reader accepting twelve and fifteen items. The local compatibility revision is `65154ac053ff8d7e763503f5c1b1ceb9e50a33fb`; reverting directly to `e4ee950` would leave new sets unreadable in the editor. Select an equivalent verified compatibility point before any eventual production rollout.
