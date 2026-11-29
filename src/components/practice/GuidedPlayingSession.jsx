import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Headphones, Mic, Music2, RotateCcw, Sparkles, Target } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageContext'

const TASKS = [
  { midi: 62, note: 'D', octave: 4, string: 2, fret: 3, lesson: 'Find D on the second string', lessonId: 'Temukan D pada senar kedua', cue: 'Play the note cleanly and let it ring.', cueId: 'Petik satu nada dengan bersih dan biarkan berbunyi.' },
  { midi: 53, note: 'F', octave: 3, string: 4, fret: 3, lesson: 'Move to F on the fourth string', lessonId: 'Pindah ke F pada senar keempat', cue: 'Keep your fretting hand relaxed. Avoid touching nearby strings.', cueId: 'Jaga tangan fret tetap rileks. Hindari menyentuh senar di sebelahnya.' },
  { midi: 59, note: 'B', octave: 3, string: 3, fret: 4, lesson: 'Reach B on the third string', lessonId: 'Jangkau B pada senar ketiga', cue: 'Use a small, accurate movement. Listen before you play.', cueId: 'Lakukan perpindahan kecil dan akurat. Dengarkan sebelum bermain.' },
  { midi: 60, note: 'C', octave: 4, string: 2, fret: 1, lesson: 'Resolve to C on the second string', lessonId: 'Selesaikan ke C pada senar kedua', cue: 'Aim for a steady pitch rather than playing louder.', cueId: 'Sasar pitch yang stabil, bukan petikan yang lebih keras.' },
  { midi: 65, note: 'F', octave: 4, string: 1, fret: 1, lesson: 'Finish on F high on the neck', lessonId: 'Akhiri dengan F di senar tertinggi', cue: 'Let the final note sustain. Notice how it feels as a musical landing point.', cueId: 'Biarkan nada terakhir berbunyi. Rasakan bagaimana nada ini menjadi titik akhir frase.' },
]

const frequencyFor = (midi) => 440 * (2 ** ((midi - 69) / 12))

function playReference(midi) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return
  const context = new AudioContextClass()
  context.resume().then(() => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = frequencyFor(midi)
    gain.gain.setValueAtTime(0.0001, context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.14, context.currentTime + 0.035)
    gain.gain.setValueAtTime(0.14, context.currentTime + 0.55)
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.85)
    oscillator.connect(gain).connect(context.destination)
    oscillator.onended = () => context.close()
    oscillator.start()
    oscillator.stop(context.currentTime + 0.88)
  }).catch(() => context.close())
}

export default function GuidedPlayingSession({ frequency, note, level, status, onStartListening, onStopListening, onComplete }) {
  const { language, t } = useLanguage()
  const [step, setStep] = useState(0)
  const [stage, setStage] = useState('ready')
  const [score, setScore] = useState(0)
  const [stableCount, setStableCount] = useState(0)
  const stableRef = useRef(0)
  const task = TASKS[step]
  const targetFrequency = frequencyFor(task.midi)
  const cents = frequency && level > 5 ? Math.round(1200 * Math.log2(frequency / targetFrequency)) : null
  const matched = cents !== null && Math.abs(cents) <= 30

  useEffect(() => {
    if (stage !== 'playing' || status !== 'listening') {
      stableRef.current = 0
      setStableCount(0)
      return
    }
    if (level > 5 && frequency && Math.abs(1200 * Math.log2(frequency / targetFrequency)) <= 30) {
      stableRef.current += 1
      setStableCount(stableRef.current)
      if (stableRef.current >= 4) {
        setScore((value) => value + 1)
        setStage('passed')
        onStopListening()
      }
    } else {
      stableRef.current = 0
      setStableCount(0)
    }
  }, [frequency, level, status, stage, targetFrequency, onStopListening])

  const next = () => {
    if (step === TASKS.length - 1) {
      setStage('finished')
      onComplete?.({ type: 'guided-playing', score: score, total: TASKS.length })
      return
    }
    setStep((value) => value + 1)
    stableRef.current = 0
    setStableCount(0)
    setStage('ready')
  }

  const restart = () => {
    onStopListening()
    setStep(0)
    setScore(0)
    stableRef.current = 0
    setStableCount(0)
    setStage('ready')
  }

  const statusMessage = status !== 'listening'
    ? t('guidedWaiting')
    : cents === null
      ? t('guidedListening')
      : matched
        ? t('guidedHold')
        : cents > 0 ? t('challengePitchSharp') : t('challengePitchFlat')

  return <section className="panel rounded-2xl p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-amber-300"><Sparkles size={14}/>{t('guidedSession')}</div>
        <h2 className="mt-2 text-lg font-semibold">{t('guidedSessionTitle')}</h2>
        <p className="mt-1 max-w-2xl text-xs leading-5 text-zinc-500">{t('guidedSessionCopy')}</p>
      </div>
      <div className="rounded-lg border border-white/[.08] px-3 py-2 text-right">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500">{t('step')}</div>
        <div className="text-sm font-semibold tabular-nums">{stage === 'finished' ? TASKS.length : step + 1} / {TASKS.length}</div>
      </div>
    </div>

    {stage === 'finished' ? <div className="mt-5 rounded-xl border border-emerald-400/20 bg-emerald-400/[.05] p-5 text-center">
      <CheckCircle2 className="mx-auto text-emerald-300" size={28}/>
      <h3 className="mt-2 text-lg font-semibold">{t('guidedFinished')}</h3>
      <p className="mt-1 text-sm text-zinc-400">{t('assessmentResult')}: {score} / {TASKS.length}</p>
      <button onClick={restart} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 text-xs font-semibold text-[#17130a]"><RotateCcw size={13}/>{t('tryAgain')}</button>
    </div> : <>
      <div className="mt-5 grid gap-4 lg:grid-cols-[.8fr_1.2fr]">
        <div className="rounded-xl border border-white/[.07] bg-[#0b0d13] p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{t('guidedTarget')}</div>
          <div className="mt-1 flex items-end gap-3">
            <div className="text-4xl font-semibold text-amber-300">{task.note}{task.octave}</div>
            <div className="pb-1 text-xs text-zinc-500">{t('string')} {task.string} · {t('fret')} {task.fret}</div>
          </div>
          <h3 className="mt-4 text-sm font-semibold text-zinc-200">{language === 'id' ? task.lessonId : task.lesson}</h3>
          <p className="mt-1 text-xs leading-5 text-zinc-400">{language === 'id' ? task.cueId : task.cue}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => playReference(task.midi)} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2.5 text-xs font-medium text-zinc-200 hover:border-amber-300/40"><Headphones size={14}/>{t('guidedReference')}</button>
            {stage === 'ready' && <button onClick={() => { stableRef.current = 0; setStableCount(0); setStage('playing'); onStartListening() }} disabled={status === 'requesting'} className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-3 py-2.5 text-xs font-semibold text-[#17130a] disabled:opacity-50"><Mic size={13}/>{t('guidedStart')}</button>}
            {stage === 'playing' && status === 'listening' && <button onClick={() => { onStopListening(); setStage('ready') }} className="rounded-lg border border-white/10 px-3 py-2.5 text-xs text-zinc-300">{t('stopListening')}</button>}
            {stage === 'playing' && status !== 'listening' && <button onClick={onStartListening} disabled={status === 'requesting'} className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-3 py-2.5 text-xs font-semibold text-[#17130a] disabled:opacity-50"><Mic size={13}/>{t('guidedRetry')}</button>}
          </div>
          {stage === 'playing' && <div className="mt-4 rounded-lg bg-white/[.035] p-3">
            <div className="flex items-center gap-2 text-xs text-zinc-300"><Music2 size={14}/>{statusMessage}</div>
            {cents !== null && <p className="mt-1 text-[11px] tabular-nums text-zinc-500">{note?.name}{note?.octave} · {frequency?.toFixed(1)} Hz · {cents > 0 ? '+' : ''}{cents} {t('cents')}</p>}
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${stableCount / 4 * 100}%` }}/></div>
            <p className="mt-1 text-[10px] text-zinc-600">{t('guidedStability')}</p>
          </div>}
          {stage === 'passed' && <div className="mt-4 rounded-lg border border-emerald-400/20 bg-emerald-400/[.05] p-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300"><CheckCircle2 size={16}/>{t('guidedCorrect')}</div>
            <p className="mt-1 text-xs text-zinc-400">{t('guidedCorrectCopy')}</p>
            <button onClick={next} className="mt-3 w-full rounded-lg bg-amber-400 px-3 py-2.5 text-xs font-semibold text-[#17130a]">{step === TASKS.length - 1 ? t('seeResult') : t('guidedNext')}</button>
          </div>}
        </div>
        <div className="rounded-xl border border-white/[.07] bg-white/[.02] p-4">
          <div className="flex items-center justify-between gap-2"><div className="text-xs font-medium text-zinc-300">{t('guidedProgress')}</div><div className="text-xs tabular-nums text-zinc-500">{score} / {TASKS.length}</div></div>
          <div className="mt-3 grid grid-cols-5 gap-2">{TASKS.map((item, index) => <div key={item.midi} className={`h-1.5 rounded-full ${index < score ? 'bg-emerald-400' : index === step ? 'bg-amber-300' : 'bg-white/10'}`}/>)}</div>
          <div className="mt-5 space-y-2">
            {TASKS.map((item, index) => <div key={item.midi} className={`flex items-center gap-3 rounded-lg p-2.5 ${index === step ? 'bg-amber-400/[.07]' : 'bg-transparent'}`}>
              <span className={`grid h-8 w-8 place-items-center rounded-lg text-xs font-semibold ${index < score ? 'bg-emerald-400/10 text-emerald-300' : 'bg-white/[.05] text-zinc-500'}`}>{index < score ? '✓' : index + 1}</span>
              <div className="min-w-0 flex-1"><div className="text-xs font-medium text-zinc-200">{item.note}{item.octave}</div><div className="text-[10px] text-zinc-600">{t('string')} {item.string} · {t('fret')} {item.fret}</div></div>
              {index === step && <Target size={14} className="text-amber-300"/>}
            </div>)}
          </div>
          <p className="mt-4 text-[10px] leading-5 text-zinc-600">{t('guidedLimit')}</p>
        </div>
      </div>
    </>}
  </section>
}
