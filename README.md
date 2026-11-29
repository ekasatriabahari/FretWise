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
- Guided Playing Session: a five-step, bilingual guided exercise with generated reference tones, guitar/USB pitch capture, short stability confirmation, and a saved session score.
- Five-round ear-training exercise: listen to generated ascending interval pairs, identify the interval by ear, replay each example, and receive immediate feedback in Indonesian or English.
- Local practice progress tracking: save completed note-location, chord-tone, ear-training, and guided-playing sessions, show recent history and average accuracy on the dashboard (up to 50 sessions).
- First deterministic adaptive-learning recommendations: analyze up to five recent sessions per exercise, identify the weakest practice area, and suggest a focused next activity. Requires at least two sessions before flagging an area as needing attention; three strong sessions are required for a consistently-strong label.
- Solo & Melody Lab: genre-inspired melodic metal, groove metal, Indonesian melodic rock, and modern metal pathways; chord progression presets transposed to any root; scale/chord-tone analysis; editable eight-note melody builder; synthesized progression and melody playback; 17-fret scale map; and technique primers for alternate picking, legato, bending/vibrato, sweep picking, tapping, and rhythmic phrasing. All generated learning phrases are original rather than copied artist solos.\n- AI Tutor: lesson-aware Indonesian/English text chat using the OpenAI Responses API, plus a Realtime Voice mode using WebRTC for two-way speech conversations. The backend mints short-lived client secrets; the main API key stays server-side. Voice mode supports selecting microphone / USB audio input when exposed by the browser and shows conversation transcripts. A learner can explicitly share a single monophonic pitch estimate from Practice Lab into either tutor mode; raw guitar audio is not yet analyzed by the voice tutor.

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
- WebRTC + OpenAI Realtime API for browser-based two-way voice tutoring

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
    practice/    NoteLocationChallenge.jsx, ChordToneChallenge.jsx, EarTrainingChallenge.jsx, GuidedPlayingSession.jsx
    tutor/       RealtimeVoicePanel.jsx
    layout/      AppLayout.jsx, Sidebar.jsx
  data/          quizData.js, curriculumData.js, lessonData.js
  i18n/          LanguageContext.jsx
  pages/         HomePage.jsx, AssessmentPage.jsx, CurriculumPage.jsx,
                 PracticePage.jsx, LearnPage.jsx, TutorPage.jsx, SoloLabPage.jsx
  hooks/         usePitchDetection.js
  utils/         guitarTheory.js, soloTheory.js, quizScoring.js, assessmentInsights.js,
                 assessmentStorage.js
  App.jsx
  index.css
  main.jsx
api/
  tutor/       chat.js, session.js (Vercel-compatible serverless endpoints)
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
- Text chat sends learner summaries and typed / browser-transcribed messages to the backend. Realtime Voice sends microphone audio to the Realtime model for speech conversation; it does not run the FretWise pitch detector and must not be used as proof that a guitar note or chord was recognized. Use Practice Lab for separate instrument pitch analysis. The learner can explicitly send the latest detected note, octave, frequency, cents deviation, and signal level to the tutor; this is a single monophonic estimate, not chord recognition or a guarantee that the source was a guitar.
- The AI Tutor backend has Vercel-compatible endpoints at `/api/tutor/chat` (Responses API) and `/api/tutor/session` (Realtime ephemeral client secret). Configure server-side `OPENAI_API_KEY`, optionally `OPENAI_MODEL` and `OPENAI_REALTIME_MODEL`; never use a `VITE_` prefix for secrets. `APP_ORIGIN` is optional for an explicitly allowed separate frontend origin. Both endpoints validate input and use best-effort per-instance IP rate limits. The Realtime client secret expires after 10 minutes; an established session can continue after the token expires. API usage is billed by OpenAI. Local Vite preview does not execute serverless functions, so deploy on a compatible host or proxy the endpoints to a backend.

## Roadmap
1. Bilingual core learning experience and guided lesson foundation (current).
2. Expand practical assessment with saved progress, more chord progressions, and adaptive ear training.
3. Interactive theory and lesson practice engine.
4. Personalized AI curriculum generation.
5. Expand Solo Lab with custom chord progression entry, tempo/rhythm editing, backing-track export, and AI-guided phrase feedback.\n6. Expand the Realtime voice tutor with lesson-aware actions and verified guitar-analysis handoff.
7. Improve guitar audio analysis, calibrate latency, and add scored playing feedback.
