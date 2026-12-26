# Listening assessments, beta

Entry point: `/{locale}/tools/listening-tests`, linked from the assessment overview.

- A1 Start uses four independent short messages and four multiple-choice questions. A1–C2 retain one single-voice recording and the three reading-test question types. A1 Start is an introductory practice format, not an official CEFR level.
- The A1 Start learner sees one question and one recording at a time, advances with Next and receives results only at the end. The question is narrated before each message; the default is two plays per clip. The teacher can prompt a theme, edit or replace individual clips and download each recording.
- Generation shares the reading service, validation and independent A2–C2 content review. Listening adds checks against visual information and multiple voices. A failed review cannot return an approved test.
- Speech uses an authenticated, metered endpoint and returns an MP3 without persisting the recording. Realtime audio is limited to Bokmål (`nb`), English (`en`) and Brazilian Portuguese (`pt-BR`). Other languages use teacher-uploaded audio. `OPENAI_LISTENING_MODEL` configures script generation; legacy TTS is not a fallback. The audio route returns `AUDIO_UPLOAD_REQUIRED` when upload should be offered.
- New uploads are decoded in the browser before acceptance; limits are 2 MB per A1 Start clip and 8 MB per continuous recording. All four A1 Start clips must be ready before digital use. Existing saved audio remains readable without revalidation or conversion.
- The teacher can upload audio, edit tasks and choose 1–3 plays per recording. A1 Start script or prompt edits clear only the matching recording. Level or language changes clear all recordings.
- Learner HTML is a self-contained offline activity. It excludes the script, performs scoring in memory, and makes no requests or submissions. Its answer key is necessarily embedded for local scoring; it is intended for classroom practice and teacher-led assessment, not secure examinations.
- Individual mode embeds audio in the HTML. Teacher playback mode excludes it; the teacher plays the separate audio file while learners use either the HTML questions or the printed sheet.
- Save to My Content stores a private `listening_test` lesson, including script and keys. Audio is uploaded directly to private Firebase Storage through a single-use upload session, checked for size, type, privacy and SHA-256 before committing the lesson. Reopening fetches version-bound authenticated audio chunks. Concurrent edits fail rather than overwrite another revision.
- The JSON package remains a **teacher file** with the script, questions, key and audio, usable for offline backup. The beta does not assign tests in Spaces or create learner profiles or learner-result records.
- Printing reuses the assessment worksheet. Learner sheets omit the script; teacher sheets include the script, playback guidance and answer key.

Run the domain and rendering checks with:

```sh
node --import tsx --test lib/listeningTests/*.test.tsx
```

Persistence checks use a local Firestore emulator only (`127.0.0.1:8286`, project `demo-listening-beta-local`) and a controlled Storage transport:

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8286 GOOGLE_CLOUD_PROJECT=demo-listening-beta-local node --conditions=react-server --import tsx --test lib/listeningTests/saved.integration.test.ts
```
