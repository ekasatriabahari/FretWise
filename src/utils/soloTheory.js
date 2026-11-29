export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export const SCALE_INTERVALS = {
  'Natural minor': [0, 2, 3, 5, 7, 8, 10],
  'Harmonic minor': [0, 2, 3, 5, 7, 8, 11],
  'Minor pentatonic': [0, 3, 5, 7, 10],
  'Phrygian dominant': [0, 1, 4, 5, 7, 8, 10],
  'Major': [0, 2, 4, 5, 7, 9, 11],
}

export const PROGRESSION_PRESETS = {
  'minor-rock': { label: 'Minor rock · i–VII–VI–III', chords: [[0, 'm'], [10, ''], [8, ''], [3, '']] },
  'harmonic-metal': { label: 'Harmonic metal · i–VI–V7–i', chords: [[0, 'm'], [8, ''], [7, '7'], [0, 'm']] },
  'groove-metal': { label: 'Groove metal · i–III–iv–i', chords: [[0, 'm'], [3, ''], [5, 'm'], [0, 'm']] },
  'anthem-rock': { label: 'Anthem rock · i–VI–III–VII', chords: [[0, 'm'], [8, ''], [3, ''], [10, '']] },
}

export const STYLE_PRESETS = {
  'melodic-metal': { label: 'Melodic metal · A7X-inspired', scale: 'Harmonic minor', description: 'Long melodic arcs, dramatic minor harmony, arpeggio targets, legato and controlled vibrato.' },
  'groove-metal': { label: 'Groove metal · Lamb of God-inspired', scale: 'Minor pentatonic', description: 'Rhythmic motifs, space, syncopation, short phrases, chromatic approaches and strong bends.' },
  'indonesian-rock': { label: 'Indonesian melodic rock', scale: 'Natural minor', description: 'Memorable singable motifs, clear chord-tone landings, repeated themes and expressive bends.' },
  'modern-metal': { label: 'Modern metal', scale: 'Phrygian dominant', description: 'Dark tension, half-step movement, pedal tones and precise rhythmic accents.' },
}

export function transposeProgression(root, presetId) {
  const rootIndex = NOTE_NAMES.indexOf(root)
  const preset = PROGRESSION_PRESETS[presetId] || PROGRESSION_PRESETS['minor-rock']
  return preset.chords.map(([offset, suffix]) => NOTE_NAMES[(rootIndex + offset) % 12] + suffix)
}

export function getScaleNotes(root, scaleName) {
  const rootIndex = NOTE_NAMES.indexOf(root)
  return (SCALE_INTERVALS[scaleName] || SCALE_INTERVALS['Natural minor']).map(interval => NOTE_NAMES[(rootIndex + interval) % 12])
}

export function getChordTones(chord) {
  const match = String(chord).match(/^([A-G](?:#|b)?)(.*)$/)
  if (!match) return []
  const root = match[1].replace('b', '#')
  const rootIndex = NOTE_NAMES.indexOf(root)
  if (rootIndex < 0) return []
  const suffix = match[2]
  let intervals = [0, 4, 7]
  if (/dim|°/.test(suffix)) intervals = [0, 3, 6]
  else if (/m(?!aj)/.test(suffix)) intervals = [0, 3, 7]
  if (/7/.test(suffix)) intervals = [...intervals, /maj7/.test(suffix) ? 11 : 10]
  return intervals.map(interval => NOTE_NAMES[(rootIndex + interval) % 12])
}

export function createStarterMelody(chords, scaleNotes) {
  const melody = []
  chords.forEach((chord, index) => {
    const tones = getChordTones(chord)
    const landing = tones.find(note => scaleNotes.includes(note)) || scaleNotes[0]
    const color = tones.find(note => note !== landing && scaleNotes.includes(note)) || scaleNotes[(index + 2) % scaleNotes.length]
    const passing = scaleNotes[(scaleNotes.indexOf(landing) + 1) % scaleNotes.length]
    melody.push(landing, passing)
    melody.push(color, landing)
  })
  return melody.slice(0, 8)
}

export function noteToMidi(note, octave = 4) {
  const index = NOTE_NAMES.indexOf(note)
  return index < 0 ? 60 : (octave + 1) * 12 + index
}
