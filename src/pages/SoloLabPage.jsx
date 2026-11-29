import { useEffect, useMemo, useState } from 'react'
import { AudioLines, BookOpen, CircleHelp, Guitar, Music2, Play, RotateCcw, Sparkles, Target, Volume2 } from 'lucide-react'
import Fretboard from '../components/fretboard/Fretboard'
import { useLanguage } from '../i18n/LanguageContext'
import { NOTE_NAMES, PROGRESSION_PRESETS, STYLE_PRESETS, createStarterMelody, getChordTones, getScaleNotes, noteToMidi, transposeProgression } from '../utils/soloTheory'

const TECHNIQUES = [
  { id: 'alternate', name: 'Alternate picking', detail: 'Down-up picking keeps fast lines even. Start with strict eighth notes, then use a metronome and accent different subdivisions.', detailId: 'Petikan down-up menjaga kestabilan nada cepat. Mulai dari not seperdelapan, lalu gunakan metronom dan pindahkan aksen ritmis.' },
  { id: 'legato', name: 'Legato · hammer-on / pull-off', detail: 'Use the fretting hand to connect notes smoothly. Keep every note clear and match the volume of picked notes.', detailId: 'Gunakan tangan fret untuk menyambung nada dengan halus. Pastikan setiap nada terdengar jelas dan volumenya seimbang dengan nada yang dipetik.' },
  { id: 'bend', name: 'Bending & vibrato', detail: 'Bend toward a specific target pitch, check it against a reference, then add controlled vibrato after the note settles.', detailId: 'Bend menuju pitch target yang jelas, bandingkan dengan nada referensi, lalu tambahkan vibrato terkontrol setelah nada stabil.' },
  { id: 'sweep', name: 'Sweep picking & arpeggios', detail: 'Treat the pick as one continuous motion across strings. Mute each note after it sounds so the arpeggio stays clean.', detailId: 'Gerakkan pick secara berkesinambungan melintasi senar. Redam setiap nada setelah berbunyi agar arpeggio tetap bersih.' },
  { id: 'tapping', name: 'Two-hand tapping', detail: 'Tap a fretted note with the picking-hand finger, then coordinate pull-offs and hammer-ons without rushing.', detailId: 'Ketuk fret dengan jari tangan picking, lalu koordinasikan pull-off dan hammer-on tanpa terburu-buru.' },
  { id: 'phrasing', name: 'Rhythmic phrasing', detail: 'Repeat a short motif, leave silence, then change its ending. Strong rhythm often makes a simple note choice sound intentional.', detailId: 'Ulangi motif pendek, sisakan jeda, lalu ubah bagian akhirnya. Ritme yang kuat membuat pilihan nada sederhana terasa musikal.' },
]

function playNotes(notes, duration = 0.34, waveform = 'triangle') {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass || !notes.length) return
  const context = new AudioContextClass()
  const now = context.currentTime
  notes.forEach((entry, index) => {
    const chord = Array.isArray(entry) ? entry : [entry]
    const start = now + index * duration
    chord.forEach(midi => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = waveform
      oscillator.frequency.value = 440 * Math.pow(2, (midi - 69) / 12)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.12 / Math.max(1, chord.length), start + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.9)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(start)
      oscillator.stop(start + duration)
    })
  })
  window.setTimeout(() => context.close().catch(() => {}), (notes.length * duration + 0.2) * 1000)
}

export default function SoloLabPage() {
  const { language } = useLanguage()
  const id = language === 'id'
  const [root, setRoot] = useState('A')
  const [style, setStyle] = useState('melodic-metal')
  const [progressionId, setProgressionId] = useState('harmonic-metal')
  const [scaleName, setScaleName] = useState('Harmonic minor')
  const [melody, setMelody] = useState([])
  const [selectedTechnique, setSelectedTechnique] = useState('alternate')
  const chords = useMemo(() => transposeProgression(root, progressionId), [root, progressionId])
  const scaleNotes = useMemo(() => getScaleNotes(root, scaleName), [root, scaleName])
  const chordTones = useMemo(() => [...new Set(chords.flatMap(getChordTones))], [chords])
  const starter = useMemo(() => createStarterMelody(chords, scaleNotes), [chords, scaleNotes])

  useEffect(() => setMelody(starter), [starter])

  const updateMelody = (index, note) => setMelody(current => current.map((item, i) => i === index ? note : item))
  const playBacking = () => playNotes(chords.map(chord => getChordTones(chord).slice(0, 3).map(note => noteToMidi(note, 3))), 0.9, 'sine')
  const playPhrase = () => playNotes(melody.map(note => noteToMidi(note, 4)), 0.28, 'triangle')
  const playCombined = () => playNotes(melody.map((note, index) => noteToMidi(note, 4)), 0.36, 'triangle')

  const technique = TECHNIQUES.find(item => item.id === selectedTechnique) || TECHNIQUES[0]
  return <div className="mx-auto max-w-6xl space-y-6">
    <section className="relative overflow-hidden rounded-2xl border border-amber-400/15 bg-gradient-to-br from-amber-400/[.10] via-[#17141a] to-[#10131b] p-6 sm:p-8">
      <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full bg-amber-400/[.07] blur-3xl"/>
      <div className="relative flex flex-wrap items-start justify-between gap-5">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] text-amber-300"><Sparkles size={14}/> SOLO & MELODY LAB</div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{id ? 'Bangun solo dari progresi chord.' : 'Build a solo from a chord progression.'}</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-400">{id ? 'Pelajari karakter genre, temukan chord tones dan scale yang cocok, lalu susun frase melodimu sendiri.' : 'Explore genre character, find fitting chord tones and scales, then shape your own melodic phrase.'}</p>
        </div>
        <div className="rounded-xl border border-amber-300/20 bg-black/20 p-3 text-right"><div className="text-[10px] uppercase tracking-wider text-zinc-500">{id ? 'Tujuan' : 'Goal'}</div><div className="mt-1 text-sm font-semibold text-amber-200">{id ? 'Pahami → dengar → ciptakan' : 'Understand → hear → create'}</div></div>
      </div>
    </section>

    <section className="panel space-y-5 rounded-2xl p-5 sm:p-6">
      <div className="flex items-center gap-2"><Music2 className="text-amber-300" size={18}/><div><h2 className="font-semibold">{id ? '1. Pilih karakter musik' : '1. Choose a musical character'}</h2><p className="mt-1 text-xs text-zinc-500">{id ? 'Referensi adalah inspirasi karakter, bukan salinan solo atau tab lagu.' : 'References guide the musical character, not copied solos or song tabs.'}</p></div></div>
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(STYLE_PRESETS).map(([key, item]) => <button key={key} onClick={() => { setStyle(key); setScaleName(item.scale) }} className={`rounded-xl border p-4 text-left transition ${style === key ? 'border-amber-400/40 bg-amber-400/[.07]' : 'border-white/[.08] bg-white/[.02] hover:border-white/20'}`}>
          <div className="text-sm font-semibold text-zinc-200">{item.label}</div><p className="mt-2 text-xs leading-5 text-zinc-500">{id ? ({'melodic-metal':'Melodi panjang, harmoni minor dramatis, target arpeggio, legato, dan vibrato terkontrol.','groove-metal':'Motif ritmis, ruang, sinkopasi, frase pendek, pendekatan kromatik, dan bending kuat.','indonesian-rock':'Motif mudah diingat dan dinyanyikan, target chord tone jelas, pengulangan tema, serta bending ekspresif.','modern-metal':'Ketegangan gelap, gerakan setengah nada, pedal tone, dan aksen ritmis presisi.'}[key]) : item.description}</p>
        </button>)}
      </div>
    </section>

    <section className="panel space-y-5 rounded-2xl p-5 sm:p-6">
      <div className="flex items-center gap-2"><Target className="text-blue-300" size={18}/><div><h2 className="font-semibold">{id ? '2. Analisis progresi chord' : '2. Analyze the chord progression'}</h2><p className="mt-1 text-xs text-zinc-500">{id ? 'FretWise menampilkan nada chord sebagai target pendaratan melodi.' : 'FretWise shows chord tones as melodic landing targets.'}</p></div></div>
      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col gap-2 text-xs text-zinc-500">{id ? 'Nada dasar' : 'Key / root'}<select value={root} onChange={event => setRoot(event.target.value)} className="rounded-lg border border-white/10 bg-[#11141c] px-3 py-2.5 text-sm text-zinc-200">{NOTE_NAMES.map(note => <option key={note}>{note}</option>)}</select></label>
        <label className="flex flex-col gap-2 text-xs text-zinc-500">{id ? 'Progresi' : 'Progression'}<select value={progressionId} onChange={event => setProgressionId(event.target.value)} className="min-w-56 rounded-lg border border-white/10 bg-[#11141c] px-3 py-2.5 text-sm text-zinc-200">{Object.entries(PROGRESSION_PRESETS).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}</select></label>
        <label className="flex flex-col gap-2 text-xs text-zinc-500">Scale<select value={scaleName} onChange={event => setScaleName(event.target.value)} className="rounded-lg border border-white/10 bg-[#11141c] px-3 py-2.5 text-sm text-zinc-200">{Object.keys({'Natural minor':1,'Harmonic minor':1,'Minor pentatonic':1,'Phrygian dominant':1,'Major':1}).map(name => <option key={name}>{name}</option>)}</select></label>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{chords.map((chord, index) => <div key={index} className="rounded-xl border border-white/[.08] bg-white/[.025] p-3"><div className="text-[10px] uppercase tracking-wider text-zinc-500">{id ? 'Bar' : 'Bar'} {index + 1}</div><div className="mt-1 text-2xl font-semibold text-zinc-100">{chord}</div><div className="mt-2 text-[11px] text-blue-200">{getChordTones(chord).join(' · ')}</div></div>)}</div>
      <div className="flex flex-wrap gap-2">
        <button onClick={playBacking} className="flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 text-xs font-semibold text-[#17130a] hover:bg-amber-300"><Volume2 size={14}/>{id ? 'Dengarkan progresi' : 'Hear progression'}</button>
        <span className="self-center text-[11px] text-zinc-500">{id ? 'Audio sintetis untuk referensi harmoni.' : 'Synthesized harmony reference audio.'}</span>
      </div>
      <div className="rounded-xl border border-blue-400/15 bg-blue-400/[.04] p-4"><div className="text-xs font-semibold text-blue-200">{id ? 'Rekomendasi scale' : 'Scale suggestion'}: {scaleName} {root}</div><p className="mt-1 text-xs leading-5 text-zinc-400">{id ? 'Gunakan scale sebagai kumpulan nada. Saat chord berganti, prioritaskan nada chord (terutama terts dan kuint) sebagai titik akhir frase.' : 'Treat the scale as your note pool. When the chord changes, prioritize chord tones (especially thirds and fifths) as phrase landing points.'}</p><div className="mt-2 flex flex-wrap gap-1.5">{scaleNotes.map(note => <span key={note} className="rounded-md bg-white/[.06] px-2 py-1 text-[11px] text-zinc-200">{note}</span>)}</div></div>
    </section>

    <section className="panel space-y-5 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><Guitar className="text-amber-300" size={18}/><div><h2 className="font-semibold">{id ? '3. Susun frase melodimu' : '3. Build your melody phrase'}</h2><p className="mt-1 text-xs text-zinc-500">{id ? 'Mulai dari contoh otomatis, lalu ubah setiap nada sesuai idemu.' : 'Start with a generated idea, then edit every note to make it yours.'}</p></div></div><button onClick={() => setMelody(starter)} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300"><RotateCcw size={13}/>{id ? 'Buat ulang ide' : 'Regenerate idea'}</button></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{melody.map((note, index) => <label key={index} className="rounded-lg border border-white/[.08] bg-white/[.025] p-2 text-xs text-zinc-500"><span className="mb-2 block">{id ? 'Nada' : 'Note'} {index + 1} · {chords[Math.floor(index / 2)]}</span><select value={note} onChange={event => updateMelody(index, event.target.value)} className="w-full rounded-md border border-white/10 bg-[#11141c] px-2 py-2 text-sm font-semibold text-amber-200">{NOTE_NAMES.filter(item => scaleNotes.includes(item)).map(item => <option key={item}>{item}</option>)}</select><span className={`mt-2 block text-[10px] ${getChordTones(chords[Math.floor(index / 2)]).includes(note) ? 'text-emerald-300' : 'text-zinc-600'}`}>{getChordTones(chords[Math.floor(index / 2)]).includes(note) ? (id ? 'Chord tone ✓' : 'Chord tone ✓') : (id ? 'Scale / passing tone' : 'Scale / passing tone')}</span></label>)}</div>
      <div className="flex flex-wrap gap-2"><button onClick={playPhrase} className="flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 text-xs font-semibold text-[#17130a]"><Play size={14}/>{id ? 'Putar melodiku' : 'Play my melody'}</button><button onClick={playCombined} className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2.5 text-xs text-zinc-300"><AudioLines size={14}/>{id ? 'Putar bersama harmoni' : 'Play with harmony'}</button></div>
      <div className="rounded-xl border border-white/[.07] bg-black/20 p-3"><div className="mb-2 text-[10px] uppercase tracking-wider text-zinc-500">{id ? 'Nada yang kamu susun' : 'Your note sequence'}</div><div className="flex flex-wrap gap-2">{melody.map((note, index) => <span key={index} className={`rounded-lg px-3 py-2 text-sm font-semibold ${getChordTones(chords[Math.floor(index / 2)]).includes(note) ? 'bg-emerald-400/10 text-emerald-200' : 'bg-white/[.06] text-zinc-200'}`}>{note}</span>)}</div></div>
    </section>

    <section className="panel space-y-4 rounded-2xl p-5 sm:p-6">
      <div className="flex items-center gap-2"><Guitar size={18} className="text-blue-300"/><div><h2 className="font-semibold">{id ? '4. Lihat melodi pada fretboard' : '4. Map the melody on the fretboard'}</h2><p className="mt-1 text-xs text-zinc-500">{id ? 'Nada scale disorot biru, nada dasar disorot amber. Pilih posisi yang nyaman untuk dimainkan.' : 'Scale notes are highlighted in blue, the root in amber. Choose a comfortable position to play.'}</p></div></div>
      <Fretboard frets={17} highlightedNotes={scaleNotes} rootNote={root} ariaLabel={id ? 'Fretboard untuk Solo Lab' : 'Solo Lab fretboard'}/>
      <div className="flex flex-wrap gap-2 text-[11px] text-zinc-500"><span className="text-amber-300">● {id ? 'Nada dasar' : 'Root'}</span><span className="text-blue-300">● {id ? 'Nada scale' : 'Scale tones'}</span><span className="text-emerald-300">● {id ? 'Target chord tone' : 'Chord-tone targets'}: {chordTones.join(' · ')}</span></div>
    </section>

    <section className="panel rounded-2xl p-5 sm:p-6">
      <div className="flex items-center gap-2"><BookOpen size={18} className="text-amber-300"/><div><h2 className="font-semibold">{id ? '5. Teknik solo dan phrasing' : '5. Solo technique & phrasing'}</h2><p className="mt-1 text-xs text-zinc-500">{id ? 'Pelajari teknik sebagai alat ekspresi, bukan sekadar latihan kecepatan.' : 'Treat technique as a musical tool, not just a speed exercise.'}</p></div></div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{TECHNIQUES.map(item => <button key={item.id} onClick={() => setSelectedTechnique(item.id)} className={`rounded-xl border p-3 text-left ${selectedTechnique === item.id ? 'border-amber-400/35 bg-amber-400/[.06]' : 'border-white/[.08] bg-white/[.02]'}`}><div className="text-sm font-semibold text-zinc-200">{item.name}</div><p className="mt-1 text-[11px] leading-5 text-zinc-500">{id ? item.detailId : item.detail}</p></button>)}</div>
      <div className="mt-4 rounded-xl border border-amber-400/15 bg-amber-400/[.04] p-4"><div className="flex items-center gap-2 text-xs font-semibold text-amber-200"><CircleHelp size={14}/>{id ? 'Tantangan kreatif' : 'Creative challenge'}</div><p className="mt-2 text-sm leading-6 text-zinc-300">{id ? 'Buat motif 3–5 nada. Ulangi pada chord berikutnya, tetapi ubah nada terakhir agar mendarat pada terts chord. Sisakan jeda dan variasikan ritmenya.' : 'Create a 3–5 note motif. Repeat it over the next chord, but change the final note so it lands on that chord’s third. Leave space and vary the rhythm.'}</p></div>
    </section>
    <p className="text-center text-[10px] leading-5 text-zinc-600">{id ? 'Melodi dan audio di halaman ini adalah materi latihan orisinal. Referensi genre tidak menyalin komposisi atau solo artis tertentu.' : 'Melodies and audio on this page are original learning examples. Genre references do not reproduce any artist’s composition or solo.'}</p>
  </div>
}
