import { useEffect, useRef, useState } from 'react'
import { Bot, Mic, MicOff, Send, Sparkles, Volume2, VolumeX, Trash2, LoaderCircle, MessageCircle, Guitar, BookOpen, Target } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { analyzeLearningProgress } from '../utils/adaptiveLearning'
import RealtimeVoicePanel from '../components/tutor/RealtimeVoicePanel'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const QUICK_PROMPTS = {
  id: ['Jelaskan chord tone dengan contoh sederhana.', 'Buatkan latihan gitar 10 menit untuk saya.', 'Apa perbedaan Dorian dan Mixolydian?', 'Bantu saya memahami interval dan ear training.'],
  en: ['Explain chord tones with a simple example.', 'Create a 10-minute guitar practice for me.', 'What is the difference between Dorian and Mixolydian?', 'Help me understand intervals and ear training.'],
}

function makeGreeting(language, assessmentResult, adaptive) {
  if (language === 'id') {
    const score = assessmentResult ? ` Saya melihat hasil evaluasi awalmu ${assessmentResult.percentage}%.` : ''
    const focus = adaptive?.hasData ? ` Fokus latihanmu saat ini: ${adaptive.title.toLowerCase()}.` : ''
    return `Halo! Saya FretWise, mentor gitarmu. Kita akan belajar memahami hubungan nada, chord, dan melodi—bukan sekadar menghafal bentuk.${score}${focus} Apa yang ingin kamu pelajari hari ini?`
  }
  const score = assessmentResult ? ` I can see your initial assessment score of ${assessmentResult.percentage}%.` : ''
  const focus = adaptive?.hasData ? ` Your current practice focus is ${adaptive.title.toLowerCase()}.` : ''
  return `Hi! I'm FretWise, your guitar mentor. We'll connect notes, chords, and melodies instead of just memorizing shapes.${score}${focus} What would you like to work on today?`
}

export default function TutorPage({ assessmentResult, practiceHistory = [], latestPitchAnalysis = null, onNavigate }) {
  const { language } = useLanguage()
  const id = language === 'id'
  const adaptive = analyzeLearningProgress(practiceHistory, language)
  const [voiceMode, setVoiceMode] = useState(false)
  const pillars = assessmentResult?.pillars
    ? Object.entries(assessmentResult.pillars).map(([name, value]) => ({ name, percentage: value.percentage }))
    : []
  const learnerContext = {
    assessmentPercentage: assessmentResult?.percentage ?? null,
    assessmentPillars: pillars,
    adaptiveFocus: adaptive.hasData ? adaptive.title : null,
    recentPractice: practiceHistory.slice(0, 5).map(item => ({ type: item.type, score: item.score, total: item.total })),
    latestPitchAnalysis,
  }
  const [messages, setMessages] = useState(() => [{ role: 'assistant', content: makeGreeting(language, assessmentResult, adaptive) }])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const endRef = useRef(null)
  const recognitionRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages, sending])

  useEffect(() => () => {
    recognitionRef.current?.stop()
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  }, [])

  const speak = (content) => {
    if (!voiceEnabled || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(content)
    utterance.lang = id ? 'id-ID' : 'en-US'
    utterance.rate = 0.96
    utterance.onstart = () => setSpeaking(true)
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(utterance)
  }

  const sendMessage = async (text = draft) => {
    const content = text.trim()
    if (!content || sending) return
    const nextMessages = [...messages, { role: 'user', content }]
    setMessages(nextMessages)
    setDraft('')
    setError('')
    setSending(true)
    try {
      const response = await fetch(`${API_BASE}/api/tutor/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, messages: nextMessages.slice(-12), learnerContext }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || (id ? 'Tutor belum dapat menjawab. Periksa koneksi server.' : 'The tutor could not respond. Check the server connection.'))
      if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error(id ? 'Tutor mengirim jawaban kosong.' : 'The tutor returned an empty reply.')
      const assistantMessage = { role: 'assistant', content: data.reply.trim() }
      setMessages(current => [...current, assistantMessage])
      speak(assistantMessage.content)
    } catch (err) {
      setError(err.message || (id ? 'Tidak dapat terhubung ke tutor.' : 'Could not connect to the tutor.'))
    } finally {
      setSending(false)
    }
  }

  const startVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setError(id ? 'Input suara belum didukung browser ini. Kamu tetap bisa mengetik.' : 'Voice input is not supported in this browser. You can still type.')
      return
    }
    recognitionRef.current?.stop()
    const recognition = new SpeechRecognition()
    recognition.lang = id ? 'id-ID' : 'en-US'
    recognition.interimResults = true
    recognition.continuous = false
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map(result => result[0].transcript).join(' ')
      setDraft(transcript)
    }
    recognition.onerror = () => { setListening(false); setError(id ? 'Input suara terganggu. Coba lagi atau ketik pertanyaan.' : 'Voice input failed. Try again or type your question.') }
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
    setError('')
    setListening(true)
    recognition.start()
  }

  const resetChat = () => {
    if (sending) return
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    setSpeaking(false)
    setMessages([{ role: 'assistant', content: makeGreeting(language, assessmentResult, adaptive) }])
    setError('')
  }

  const prompts = QUICK_PROMPTS[language]
  return <div className="mx-auto grid max-w-6xl gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
    <div className="flex justify-end gap-2 xl:col-span-2">
      <button onClick={() => setVoiceMode(false)} className={`rounded-lg px-3 py-2 text-xs font-medium ${!voiceMode ? 'bg-amber-400 text-[#17130a]' : 'border border-white/[.09] text-zinc-400 hover:bg-white/[.05]'}`}>{id ? 'Chat teks' : 'Text chat'}</button>
      <button onClick={() => setVoiceMode(true)} className={`rounded-lg px-3 py-2 text-xs font-medium ${voiceMode ? 'bg-amber-400 text-[#17130a]' : 'border border-white/[.09] text-zinc-400 hover:bg-white/[.05]'}`}>{id ? 'Suara langsung' : 'Realtime voice'}</button>
    </div>
    {voiceMode ? <RealtimeVoicePanel language={language} learnerContext={learnerContext} latestPitchAnalysis={latestPitchAnalysis}/> : <section className="panel flex min-h-[70vh] flex-col overflow-hidden rounded-2xl">
      <header className="flex items-center justify-between gap-3 border-b border-white/[.07] p-4 sm:p-5">
        <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-amber-400/10 text-amber-300"><Bot size={21}/></div><div><h1 className="font-semibold">FretWise AI Tutor</h1><p className="mt-0.5 text-[11px] text-zinc-500">{id ? 'Mentor gitar personal · Indonesia / English' : 'Personal guitar mentor · English / Indonesian'}</p></div></div>
        <div className="flex items-center gap-1">
          <button onClick={() => { setVoiceEnabled(value => !value); if (voiceEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel() }} title={id ? 'Aktifkan/nonaktifkan suara jawaban' : 'Toggle spoken replies'} className="rounded-lg p-2 text-zinc-400 hover:bg-white/[.06]">{voiceEnabled ? <Volume2 size={16} className={speaking ? 'animate-pulse text-amber-300' : 'text-amber-300'}/> : <VolumeX size={16}/>}</button>
          <button onClick={resetChat} disabled={sending} title={id ? 'Mulai percakapan baru' : 'New conversation'} className="rounded-lg p-2 text-zinc-400 hover:bg-white/[.06] disabled:opacity-40"><Trash2 size={16}/></button>
        </div>
      </header>
        {latestPitchAnalysis && <div className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-400/20 bg-blue-400/[.05] px-4 py-3 sm:mx-6"><div><div className="text-[10px] font-semibold uppercase tracking-wider text-blue-300">{id ? 'Hasil analisis nada terakhir' : 'Latest pitch analysis'}</div><div className="mt-1 text-sm font-semibold text-zinc-100">{latestPitchAnalysis.note}{latestPitchAnalysis.octave} <span className="text-xs font-normal text-zinc-400">· {latestPitchAnalysis.frequency} Hz · {latestPitchAnalysis.cents > 0 ? '+' : ''}{latestPitchAnalysis.cents} cents</span></div><p className="mt-1 text-[10px] text-zinc-500">{id ? 'Estimasi monofonik dari Practice Lab · belum diverifikasi secara musikal' : 'Monophonic estimate from Practice Lab · not independently verified'}</p></div><button onClick={() => sendMessage(id ? 'Tolong jelaskan hasil analisis nada terakhir saya dan berikan satu latihan untuk memperbaiki intonasi.' : 'Please explain my latest pitch analysis and give me one exercise to improve intonation.')} disabled={sending} className="rounded-lg border border-blue-400/25 px-3 py-2 text-xs text-blue-200 hover:bg-blue-400/10 disabled:opacity-40">{id ? 'Bahas hasil ini' : 'Discuss this reading'}</button></div>}
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-xl rounded-xl border border-amber-400/15 bg-amber-400/[.04] px-4 py-3 text-center text-xs leading-5 text-zinc-400">{id ? 'Tanyakan teori, minta contoh, atau minta tutor menyusun latihan. Jawaban suara menggunakan fitur text-to-speech browser.' : 'Ask about theory, request examples, or ask for a practice plan. Spoken replies use browser text-to-speech.'}</div>
        {messages.map((message, index) => <div key={index} className={`flex items-start gap-2.5 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
          {message.role === 'assistant' && <div className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-400/10 text-blue-300"><Bot size={16}/></div>}
          <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === 'user' ? 'rounded-tr-sm bg-amber-400 text-[#17130a]' : 'rounded-tl-sm border border-white/[.07] bg-white/[.035] text-zinc-200'}`}><p className="whitespace-pre-wrap">{message.content}</p></div>
          {message.role === 'user' && <div className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[.06] text-zinc-400"><MessageCircle size={15}/></div>}
        </div>)}
        {sending && <div className="flex items-center gap-2 text-xs text-zinc-500"><LoaderCircle size={15} className="animate-spin"/>{id ? 'Tutor sedang berpikir…' : 'Tutor is thinking…'}</div>}
        {error && <div role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[.05] px-3 py-2 text-xs leading-5 text-red-300">{error}</div>}
        <div ref={endRef}/>
      </div>
      {messages.length <= 1 && <div className="flex flex-wrap gap-2 px-4 pb-3 sm:px-6">{prompts.map(prompt => <button key={prompt} onClick={() => sendMessage(prompt)} disabled={sending} className="rounded-full border border-white/[.09] px-3 py-2 text-left text-[11px] text-zinc-400 transition hover:border-amber-400/30 hover:text-amber-200 disabled:opacity-40">{prompt}</button>)}</div>}
      <form onSubmit={event => { event.preventDefault(); sendMessage() }} className="border-t border-white/[.07] p-3 sm:p-4">
        <div className="flex items-end gap-2 rounded-xl border border-white/[.09] bg-[#0b0d13] p-2 focus-within:border-amber-400/40">
          <textarea value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage() } }} rows={1} placeholder={id ? 'Tanyakan sesuatu tentang gitar…' : 'Ask anything about guitar…'} className="max-h-32 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-zinc-200 outline-none placeholder:text-zinc-600" />
          <button type="button" onClick={() => listening ? recognitionRef.current?.stop() : startVoiceInput()} title={id ? 'Input suara' : 'Voice input'} className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${listening ? 'bg-red-400/15 text-red-300' : 'text-zinc-400 hover:bg-white/[.06] hover:text-white'}`}>{listening ? <MicOff size={17}/> : <Mic size={17}/>}</button>
          <button type="submit" disabled={!draft.trim() || sending} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-amber-400 text-[#17130a] hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"><Send size={16}/></button>
        </div>
        <p className="mt-2 px-1 text-[10px] text-zinc-600">{id ? 'Enter untuk mengirim · Shift + Enter untuk baris baru' : 'Enter to send · Shift + Enter for a new line'}</p>
      </form>
    </section>}

    <aside className="space-y-4">
      <section className="panel rounded-2xl p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.14em] text-amber-300"><Target size={14}/>{id ? 'Konteks belajarmu' : 'Your learning context'}</div>
        <div className="mt-4 rounded-xl bg-white/[.03] p-3"><div className="text-[10px] text-zinc-500">{id ? 'Evaluasi awal' : 'Initial assessment'}</div><div className="mt-1 text-2xl font-semibold">{assessmentResult ? `${assessmentResult.percentage}%` : '—'}</div><p className="mt-1 text-[10px] leading-4 text-zinc-600">{id ? 'Hasil ini hanya titik awal, bukan label kemampuan permanen.' : 'This is a starting point, not a permanent skill label.'}</p></div>
        <div className="mt-3 rounded-xl bg-white/[.03] p-3"><div className="text-[10px] text-zinc-500">{id ? 'Fokus adaptif' : 'Adaptive focus'}</div><p className="mt-1 text-sm font-medium text-zinc-200">{adaptive.title}</p><p className="mt-1 text-[10px] leading-4 text-zinc-500">{adaptive.focus}</p></div>
        <div className="mt-3 flex items-center justify-between text-xs"><span className="text-zinc-500">{id ? 'Sesi latihan tersimpan' : 'Saved practice sessions'}</span><span className="font-semibold tabular-nums text-zinc-300">{practiceHistory.length}</span></div>
      </section>
      <section className="panel rounded-2xl p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.14em] text-blue-300"><BookOpen size={14}/>{id ? 'Belajar sambil praktik' : 'Learn by doing'}</div>
        <p className="mt-2 text-xs leading-5 text-zinc-500">{id ? 'Tutor dapat mengarahkanmu ke materi dan latihan FretWise. Untuk saat ini, analisis permainan gitar langsung masih tersedia di Practice Lab.' : 'The tutor can guide you to FretWise lessons and exercises. Live guitar analysis is currently available in Practice Lab.'}</p>
        <button onClick={() => onNavigate('practice')} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/[.08] px-3 py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/[.04]"><Guitar size={14}/>{id ? 'Buka Practice Lab' : 'Open Practice Lab'}</button>
      </section>
      <p className="px-1 text-[10px] leading-5 text-zinc-600">{id ? 'Percakapan dikirim ke backend FretWise untuk diproses AI. Jangan masukkan data pribadi atau rahasia.' : 'Messages are sent to the FretWise backend for AI processing. Do not enter private or sensitive information.'}</p>
    </aside>
  </div>
}
