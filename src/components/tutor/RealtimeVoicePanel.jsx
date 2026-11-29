import { useEffect, useRef, useState } from 'react'
import { AudioLines, LoaderCircle, Mic, MicOff, Phone, PhoneOff, RefreshCw, Volume2 } from 'lucide-react'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export default function RealtimeVoicePanel({ language, learnerContext, latestPitchAnalysis = null }) {
  const id = language === 'id'
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [devices, setDevices] = useState([])
  const [selectedDevice, setSelectedDevice] = useState('')
  const [transcript, setTranscript] = useState([])
  const [muted, setMuted] = useState(false)
  const [channelReady, setChannelReady] = useState(false)
  const peerRef = useRef(null)
  const streamRef = useRef(null)
  const channelRef = useRef(null)
  const audioRef = useRef(null)
  const transcriptRef = useRef(null)

  const copy = {
    title: id ? 'Percakapan suara langsung' : 'Realtime voice conversation',
    intro: id ? 'Bicara langsung dengan mentor gitar. Gunakan headset untuk mengurangi gema. Pilih mikrofon untuk berbicara; input USB yang hanya membawa suara gitar tidak cocok untuk percakapan.' : 'Talk naturally with your guitar mentor. Use headphones to reduce echo. Choose a microphone for speaking; a guitar-only USB input will not provide speech for a conversation.',
    find: id ? 'Cari input audio' : 'Find audio inputs',
    input: id ? 'Input mikrofon / USB' : 'Microphone / USB input',
    defaultInput: id ? 'Input default sistem' : 'System default input',
    start: id ? 'Mulai percakapan' : 'Start conversation',
    connecting: id ? 'Menghubungkan…' : 'Connecting…',
    connected: id ? 'Terhubung · Silakan bicara' : 'Connected · You can speak',
    disconnect: id ? 'Akhiri sesi' : 'End session',
    mute: id ? 'Bisukan mikrofon' : 'Mute microphone',
    unmute: id ? 'Aktifkan mikrofon' : 'Unmute microphone',
    waiting: id ? 'Transkrip percakapan akan muncul di sini.' : 'Conversation transcript will appear here.',
    permission: id ? 'Izinkan akses mikrofon untuk mencari perangkat input.' : 'Allow microphone access to discover input devices.',
    noDevices: id ? 'Tidak ada input audio yang ditemukan.' : 'No audio inputs found.',
    unsupported: id ? 'Browser ini belum mendukung WebRTC atau input audio.' : 'This browser does not support WebRTC or audio input.',
    genericError: id ? 'Tidak dapat memulai sesi suara. Periksa koneksi dan konfigurasi server.' : 'Could not start the voice session. Check the connection and server configuration.',
    audioNote: id ? 'Audio mikrofon dikirim ke model untuk percakapan. Hasil pitch dari Practice Lab dapat dibagikan terpisah; suara gitar mentah tidak dinilai oleh sesi ini.' : 'Microphone audio is sent to the model for conversation. You can share a separate Practice Lab pitch result; raw guitar audio is not graded in this session.',
    sharePitch: id ? 'Bagikan hasil nada terakhir' : 'Share latest pitch reading',
    noPitch: id ? 'Belum ada hasil nada. Jalankan analisis di Practice Lab terlebih dahulu.' : 'No pitch reading yet. Run the detector in Practice Lab first.',
    pitchShared: id ? 'Hasil pitch dikirim ke tutor.' : 'Pitch reading sent to the tutor.',
  }

  const stopSession = () => {
    channelRef.current?.close()
    channelRef.current = null
    peerRef.current?.close()
    peerRef.current = null
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    if (audioRef.current) audioRef.current.srcObject = null
    setMuted(false)
    setChannelReady(false)
    setStatus('idle')
  }

  useEffect(() => () => {
    channelRef.current?.close()
    peerRef.current?.close()
    streamRef.current?.getTracks().forEach(track => track.stop())
  }, [])

  useEffect(() => {
    transcriptRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [transcript])

  const discoverDevices = async () => {
    setError('')
    if (!navigator.mediaDevices?.getUserMedia || !navigator.mediaDevices?.enumerateDevices) {
      setError(copy.unsupported)
      return
    }
    try {
      const temporary = await navigator.mediaDevices.getUserMedia({ audio: true })
      temporary.getTracks().forEach(track => track.stop())
      const inputs = (await navigator.mediaDevices.enumerateDevices()).filter(device => device.kind === 'audioinput')
      setDevices(inputs)
      if (!selectedDevice && inputs[0]?.deviceId) setSelectedDevice(inputs[0].deviceId)
      if (!inputs.length) setError(copy.noDevices)
    } catch {
      setError(copy.permission)
    }
  }

  const startSession = async () => {
    if (status === 'connecting' || status === 'connected') return
    setError('')
    setTranscript([])
    if (!window.RTCPeerConnection || !navigator.mediaDevices?.getUserMedia) {
      setError(copy.unsupported)
      return
    }
    setStatus('connecting')
    let localStream
    let peer
    try {
      const tokenResponse = await fetch(`${API_BASE}/api/tutor/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, learnerContext }),
      })
      const tokenData = await tokenResponse.json().catch(() => ({}))
      if (!tokenResponse.ok || !tokenData.clientSecret) throw new Error(tokenData.error || copy.genericError)

      localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(selectedDevice ? { deviceId: { exact: selectedDevice } } : {}),
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      })
      streamRef.current = localStream
      peer = new RTCPeerConnection()
      peerRef.current = peer
      peer.ontrack = event => {
        if (audioRef.current) {
          audioRef.current.srcObject = event.streams[0]
          audioRef.current.play().catch(() => {})
        }
      }
      peer.onconnectionstatechange = () => {
        if (peer.connectionState === 'connected') setStatus('connected')
        if (['failed', 'disconnected', 'closed'].includes(peer.connectionState)) {
          if (peer.connectionState !== 'disconnected') stopSession()
        }
      }
      localStream.getTracks().forEach(track => peer.addTrack(track, localStream))
      const channel = peer.createDataChannel('oai-events')
      channelRef.current = channel
      channel.onopen = () => setChannelReady(true)
      channel.onclose = () => setChannelReady(false)
      channel.onmessage = event => {
        try {
          const payload = JSON.parse(event.data)
          if (payload.type === 'conversation.item.input_audio_transcription.completed' && payload.transcript) {
            setTranscript(items => [...items, { role: 'user', text: payload.transcript }])
          }
          if (payload.type === 'response.output_audio_transcript.done' && payload.transcript) {
            setTranscript(items => [...items, { role: 'assistant', text: payload.transcript }])
          }
          if (payload.type === 'error') setError(payload.error?.message || copy.genericError)
        } catch {
          // Ignore non-JSON data-channel events.
        }
      }
      const offer = await peer.createOffer()
      await peer.setLocalDescription(offer)
      const answerResponse = await fetch('https://api.openai.com/v1/realtime/calls', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenData.clientSecret}`,
          'Content-Type': 'application/sdp',
        },
        body: offer.sdp,
      })
      const answerSdp = await answerResponse.text()
      if (!answerResponse.ok) throw new Error(copy.genericError)
      await peer.setRemoteDescription({ type: 'answer', sdp: answerSdp })
    } catch (err) {
      localStream?.getTracks().forEach(track => track.stop())
      if (peer && peerRef.current !== peer) peer.close()
      stopSession()
      setError(err.message || copy.genericError)
    }
  }

  const sharePitchReading = () => {
    if (!latestPitchAnalysis || channelRef.current?.readyState !== 'open') return
    const cents = Number(latestPitchAnalysis.cents) || 0
    const reading = `Practice Lab pitch detector result (monophonic estimate, not a verified note judgment): ${latestPitchAnalysis.note}${latestPitchAnalysis.octave}, ${latestPitchAnalysis.frequency} Hz, ${cents > 0 ? '+' : ''}${cents} cents from the nearest equal-tempered note, signal level ${latestPitchAnalysis.level}/100. Captured at ${latestPitchAnalysis.capturedAt}. Please explain what this estimate means and suggest one practical intonation exercise. Do not claim to hear the guitar audio.`
    channelRef.current.send(JSON.stringify({
      type: 'conversation.item.create',
      item: { type: 'message', role: 'user', content: [{ type: 'input_text', text: reading }] },
    }))
    channelRef.current.send(JSON.stringify({ type: 'response.create' }))
    setTranscript(items => [...items, { role: 'user', text: `${latestPitchAnalysis.note}${latestPitchAnalysis.octave} · ${latestPitchAnalysis.frequency} Hz · ${cents > 0 ? '+' : ''}${cents} cents (Practice Lab estimate)` }])
    setError('')
  }

  const toggleMute = () => {
    const next = !muted
    streamRef.current?.getAudioTracks().forEach(track => { track.enabled = !next })
    setMuted(next)
  }

  return <section className="panel flex min-h-[70vh] flex-col rounded-2xl p-4 sm:p-6">
    <div className="flex items-start gap-3">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-400/10 text-amber-300"><AudioLines size={21}/></div>
      <div className="min-w-0 flex-1"><h2 className="font-semibold">{copy.title}</h2><p className="mt-1 text-xs leading-5 text-zinc-500">{copy.intro}</p></div>
      <span className={`rounded-full px-2.5 py-1 text-[10px] ${status === 'connected' ? 'bg-emerald-400/10 text-emerald-300' : status === 'connecting' ? 'bg-amber-400/10 text-amber-300' : 'bg-white/[.06] text-zinc-500'}`}>{status === 'connected' ? copy.connected : status === 'connecting' ? copy.connecting : id ? 'Belum terhubung' : 'Not connected'}</span>
    </div>

    <div className="mt-5 rounded-xl border border-white/[.07] bg-white/[.025] p-3">
      <label className="text-xs font-medium text-zinc-300">{copy.input}</label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <select value={selectedDevice} onChange={event => setSelectedDevice(event.target.value)} disabled={status !== 'idle'} className="min-h-10 min-w-0 flex-1 rounded-lg border border-white/[.08] bg-[#0b0d13] px-3 text-xs text-zinc-300 disabled:opacity-50">
          <option value="">{copy.defaultInput}</option>
          {devices.map((device, index) => <option key={device.deviceId || index} value={device.deviceId}>{device.label || `${id ? 'Perangkat input' : 'Input device'} ${index + 1}`}</option>)}
        </select>
        <button onClick={discoverDevices} disabled={status !== 'idle'} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/[.09] px-3 text-xs text-zinc-300 hover:bg-white/[.05] disabled:opacity-40"><RefreshCw size={14}/>{copy.find}</button>
      </div>
    </div>

    <div className="my-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-white/[.06] bg-[#0b0d13] px-4 py-8 text-center">
      <div className={`grid h-20 w-20 place-items-center rounded-full border ${status === 'connected' ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-amber-400/20 bg-amber-400/[.06] text-amber-300'}`}>
        {status === 'connecting' ? <LoaderCircle size={30} className="animate-spin"/> : status === 'connected' ? <AudioLines size={30} className="animate-pulse"/> : <Mic size={30}/>}
      </div>
      <p className="mt-4 max-w-md text-xs leading-5 text-zinc-400">{status === 'connected' ? copy.connected : status === 'connecting' ? copy.connecting : copy.intro}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {status === 'idle' && <button onClick={startSession} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-400 px-5 text-sm font-semibold text-[#17130a] hover:bg-amber-300"><Phone size={16}/>{copy.start}</button>}
        {status === 'connected' && <><button onClick={toggleMute} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/[.1] px-4 text-sm text-zinc-200 hover:bg-white/[.05]">{muted ? <MicOff size={16}/> : <Mic size={16} />}{muted ? copy.unmute : copy.mute}</button><button onClick={stopSession} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-red-400/10 px-4 text-sm text-red-300 hover:bg-red-400/15"><PhoneOff size={16}/>{copy.disconnect}</button></>}
        {status === 'connecting' && <button onClick={stopSession} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/[.1] px-4 text-sm text-zinc-300"><PhoneOff size={16}/>{copy.disconnect}</button>}
      </div>
    </div>

    {latestPitchAnalysis && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-400/20 bg-blue-400/[.05] p-3"><div><div className="text-[10px] font-semibold uppercase tracking-wider text-blue-300">{id ? "Hasil pitch dari Practice Lab" : "Practice Lab pitch result"}</div><div className="mt-1 text-sm font-semibold text-zinc-100">{latestPitchAnalysis.note}{latestPitchAnalysis.octave} · {latestPitchAnalysis.frequency} Hz · {latestPitchAnalysis.cents > 0 ? "+" : ""}{latestPitchAnalysis.cents} cents</div></div><button onClick={sharePitchReading} disabled={status !== "connected" || !channelReady} className="rounded-lg bg-blue-400/10 px-3 py-2 text-xs text-blue-200 hover:bg-blue-400/15 disabled:opacity-40">{copy.sharePitch}</button></div>}
    {!latestPitchAnalysis && <p className="mb-4 text-[10px] text-zinc-600">{copy.noPitch}</p>}
    <div className="rounded-xl border border-white/[.07] p-3">
      <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500"><Volume2 size={13}/>{id ? 'Transkrip percakapan' : 'Conversation transcript'}</div>
      <div className="mt-2 max-h-44 space-y-2 overflow-y-auto">
        {!transcript.length && <p className="text-xs text-zinc-600">{copy.waiting}</p>}
        {transcript.map((item, index) => <p key={index} className="text-xs leading-5"><span className={item.role === 'user' ? 'text-amber-300' : 'text-blue-300'}>{item.role === 'user' ? (id ? 'Kamu: ' : 'You: ') : 'FretWise: '}</span><span className="text-zinc-300">{item.text}</span></p>)}
        <div ref={transcriptRef}/>
      </div>
    </div>
    {error && <p role="alert" className="mt-3 rounded-lg border border-red-400/20 bg-red-400/[.05] px-3 py-2 text-xs leading-5 text-red-300">{error}</p>}
    <p className="mt-3 text-[10px] leading-5 text-zinc-600">{copy.audioNote}</p>
    <audio ref={audioRef} autoPlay playsInline className="hidden"/>
  </section>
}
