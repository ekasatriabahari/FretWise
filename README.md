# FretWise
**Play beyond the patterns.**

FretWise is a bilingual (Bahasa Indonesia and English) guitar-learning workspace for intermediate players. It helps players connect fretboard knowledge, chord tones, modes, ear training, and musical phrasing.

## Current prototype
- Responsive dark dashboard with Bahasa Indonesia and English language switching.
- Interactive 24-fret SVG fretboard (standard tuning, note labels, selectable strings/frets).
- Eight-question assessment across four skill pillars, with local scoring and answer explanations in both languages.
- Assessment insights, recommended exercises, and up to ten locally saved assessment results.
- Four-week curriculum with assessment-based priority focus.
- Guided lesson prototype using the FretWise five-stage learning method: Understand, Visualize, Hear, Play, Create.
- One complete sample lesson: making chord changes audible through chord-tone targeting.
- Live guitar input monitor with microphone / USB audio-interface selection, signal level, detected note, frequency, and cents deviation.
- First interactive note challenge: play a generated D4 reference tone, then play D4 on the 2nd string, 3rd fret; browser compares the incoming pitch against the target.
- Five-round practical note assessment: identify the exact string/fret for a randomized note, then verify the played pitch through microphone or USB audio input. Results and attempts are shown for the current session.
- Four-round chord-tone assessment: hear a synthesized Dm7–G7 progression, locate the 3rd or 7th of each chord at the exact string/fret/octave, and verify the played pitch through audio input.
- Five-round ear-training exercise: listen to generated ascending interval pairs, identify the interval by ear, replay each example, and receive immediate feedback in Indonesian or English.
- Local practice progress tracking: save completed note-location, chord-tone, and ear-training sessions, show recent history and average accuracy on the dashboard (up to 50 sessions).
- First deterministic adaptive-learning recommendations: analyze up to five recent sessions per exercise, identify the weakest practice area, and suggest a focused next activity. Requires at least two sessions before flagging an area as needing attention; three strong sessions are required for a consistently-strong label.
- AI Tutor chat foundation: lesson-aware Indonesian/English guitar mentor using the OpenAI Responses API through a server-side endpoint. Includes browser speech-to-text input where supported and text-to-speech replies. Guitar audio is not streamed to the tutor yet.

## Teaching method
Every lesson follows five connected stages:
1. **Understand** — learn the musical concept and why it matters.
2. **Visualize** — locate notes, intervals, and chord tones on the fretboard.
3. **Hear** — sing and recognize the sound and tension of the concept.
4. **Play** — practice with a focused, measurable task.
5. **Create** — use the concept to make an original phrase or improvisation.

The aim is musical understanding and application, not memorizing shapes or maximizing speed.

## Stack
- React + Vite
- Tailwind CSS v4
- lucide-react
- Web Audio API for live input capture, initial monophonic pitch estimation, and generated reference tones

## Getting started
```bash
npm install
npm run dev
```

## Project structure
```
src/
  components/
    assessment/  AssessmentQuiz.jsx
    fretboard/   Fretboard.jsx
    practice/    NoteLocationChallenge.jsx, ChordToneChallenge.jsx, EarTrainingChallenge.jsx
    layout/      AppLayout.jsx, Sidebar.jsx
  data/          quizData.js, curriculumData.js, lessonData.js
  i18n/          LanguageContext.jsx
  pages/         HomePage.jsx, AssessmentPage.jsx, CurriculumPage.jsx,
                 PracticePage.jsx, LearnPage.jsx, TutorPage.jsx
  hooks/         usePitchDetection.js
  utils/         guitarTheory.js, quizScoring.js, assessmentInsights.js,
                 assessmentStorage.js
  App.jsx
  index.css
  main.jsx
api/
  tutor/       chat.js (Vercel-compatible serverless endpoint)
```

## Audio input prototype
- Uses the browser MediaDevices API to request audio input and enumerate available input devices after permission is granted.
- USB guitar processors and audio interfaces can be selected when the operating system exposes them as audio input devices. A USB port alone does not guarantee audio-interface support.
- Input capture disables browser echo cancellation, noise suppression, and automatic gain control where the browser/device honors those constraints.
- The current tuner and practical assessments are early monophonic prototypes. The note-location assessment scores five rounds in the current session; results are not yet saved. The chord-tone assessment is a four-round prototype using synthesized Dm7–G7 chord tones and single-note pitch verification. Ear training currently uses six synthesized ascending intervals (major 2nd, minor 3rd, major 3rd, perfect 4th, perfect 5th, octave) and scores five randomly selected rounds; it is a listening quiz, not yet adaptive or based on recorded instrument audio. It does not yet detect full chords or evaluate free-form improvisation. Effects-heavy signals and latency calibration also need further work.
- Use HTTPS in deployment (localhost is also treated as a secure context by browsers).

## Product principles
- Teach musical connections, not isolated shapes.
- Assessment scoring is deterministic and local.
- Language preference and assessment history are stored in browser localStorage.
- AI credentials must remain on the server; never expose secret API keys in Vite client variables.
- Adaptive recommendations are local heuristics, not AI-generated diagnoses. They use saved exercise scores and do not yet change exercise difficulty automatically.
- The chat tutor currently receives learner summaries and typed/transcribed messages, not live guitar audio. Browser speech recognition is optional and varies by browser. Instrument pitch analysis remains a separate Practice Lab workflow.
- The AI Tutor API is implemented as a Vercel-compatible serverless function at `/api/tutor/chat`. Set `OPENAI_API_KEY` and optionally `OPENAI_MODEL` in the server/deployment environment. Never prefix the secret with `VITE_`. `APP_ORIGIN` is optional for an explicitly allowed separate frontend origin. The endpoint uses the OpenAI Responses API with `store: false`, validates message sizes, and applies a best-effort per-instance IP rate limit; API usage is billed by OpenAI. Local Vite preview does not execute serverless functions, so the endpoint must be deployed on a compatible host or proxied to a separate backend.

## Roadmap
1. Bilingual core learning experience and guided lesson foundation (current).
2. Expand practical assessment with saved progress, more chord progressions, and adaptive ear training.
3. Interactive theory and lesson practice engine.
4. Personalized AI curriculum generation.
5. Expand AI tutor into voice conversation and add lesson-aware actions.
6. Improve guitar audio analysis, calibrate latency, and add scored playing feedback.
