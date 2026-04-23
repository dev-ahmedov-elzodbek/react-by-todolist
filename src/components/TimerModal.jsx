import { useState, useRef, useEffect, useCallback } from 'react'

// =================== AUDIO HELPERS ===================
let audioCtx = null
function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)()
  return audioCtx
}
function playBeep(freq = 880, duration = 0.3, type = 'sine', volume = 0.6) {
  try {
    const ctx = getAudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = type
    osc.frequency.setValueAtTime(freq, ctx.currentTime)
    gain.gain.setValueAtTime(volume, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + duration)
  } catch (_) {}
}
function playAlarmSound() {
  const pattern = [
    { freq: 1047, delay: 0,    dur: 0.2 },
    { freq: 1319, delay: 0.22, dur: 0.2 },
    { freq: 1047, delay: 0.44, dur: 0.2 },
    { freq: 1319, delay: 0.66, dur: 0.2 },
  ]
  pattern.forEach(({ freq, delay, dur }) =>
    setTimeout(() => playBeep(freq, dur, 'square', 0.4), delay * 1000)
  )
}
function playStartSound() {
  playBeep(440, 0.1, 'sine', 0.3)
  setTimeout(() => playBeep(880, 0.15, 'sine', 0.3), 120)
}

// =================== FORMAT HELPERS ===================
function formatCountdown(secs) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = secs % 60
  if (h > 0)
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`
}
function formatStopwatch(elapsed) {
  const ms = elapsed % 100
  const s  = Math.floor(elapsed / 100) % 60
  const m  = Math.floor(elapsed / 6000) % 60
  const h  = Math.floor(elapsed / 360000)
  if (h > 0)
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(ms).padStart(2,'0')}`
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(ms).padStart(2,'0')}`
}

const PRESETS = [
  { label: '1 daq',  seconds: 60 },
  { label: '5 daq',  seconds: 300 },
  { label: '10 daq', seconds: 600 },
  { label: '25 daq', seconds: 1500 },
  { label: '30 daq', seconds: 1800 },
  { label: '1 soat', seconds: 3600 },
]

const TABS = [
  { key: 'countdown', label: '⏱ Taymer' },
  { key: 'stopwatch', label: '🏃 Sekunder' },
  { key: 'alarm',     label: '🔔 Budilnik' },
]

export default function TimerModal() {
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('countdown')

  // --- COUNTDOWN ---
  const [inputHours, setInputHours]     = useState(0)
  const [inputMinutes, setInputMinutes] = useState(5)
  const [inputSeconds, setInputSeconds] = useState(0)
  const [countdown, setCountdown]       = useState(0)
  const [timerRunning, setTimerRunning] = useState(false)
  const [alarmRinging, setAlarmRinging] = useState(false)
  const timerRef    = useRef(null)
  const alarmIntRef = useRef(null)

  // --- STOPWATCH ---
  const [swElapsed, setSwElapsed] = useState(0)
  const [swRunning, setSwRunning] = useState(false)
  const [laps, setLaps]           = useState([])
  const swRef = useRef(null)

  // --- ALARM CLOCK ---
  const [alarmTime, setAlarmTime]   = useState('')
  const [alarmLabel, setAlarmLabel] = useState('')
  const [alarms, setAlarms]         = useState(() => {
    try { return JSON.parse(localStorage.getItem('vt_alarms') || '[]') } catch { return [] }
  })
  const clockRef = useRef(null)

  const saveAlarms = useCallback((updated) => {
    localStorage.setItem('vt_alarms', JSON.stringify(updated))
    setAlarms(updated)
  }, [])

  const stopAlarm = useCallback(() => {
    setAlarmRinging(false)
    clearInterval(alarmIntRef.current)
  }, [])

  const triggerAlarmRinging = useCallback(() => {
    setAlarmRinging(true)
    playAlarmSound()
    alarmIntRef.current = setInterval(playAlarmSound, 1200)
    setTimeout(stopAlarm, 30000)
  }, [stopAlarm])

  // Clock check for alarm
  useEffect(() => {
    clockRef.current = setInterval(() => {
      const now = new Date()
      const hh = String(now.getHours()).padStart(2,'0')
      const mm = String(now.getMinutes()).padStart(2,'0')
      const current = `${hh}:${mm}`
      setAlarms(prev => {
        prev.forEach(alarm => {
          if (alarm.active && alarm.time === current && now.getSeconds() < 10) {
            setAlarmRinging(true)
            setOpen(true)
            setActiveTab('alarm')
            playAlarmSound()
            alarmIntRef.current = setInterval(playAlarmSound, 1200)
            setTimeout(stopAlarm, 30000)
          }
        })
        return prev
      })
    }, 10000)
    return () => {
      clearInterval(clockRef.current)
      clearInterval(timerRef.current)
      clearInterval(swRef.current)
      clearInterval(alarmIntRef.current)
    }
  }, [stopAlarm])

  // --- COUNTDOWN ACTIONS ---
  function startTimer() {
    const total = inputHours * 3600 + inputMinutes * 60 + inputSeconds
    if (total <= 0) return
    setCountdown(total)
    setTimerRunning(true)
    playStartSound()
    let remaining = total
    timerRef.current = setInterval(() => {
      remaining--
      if (remaining <= 0) {
        clearInterval(timerRef.current)
        setTimerRunning(false)
        setCountdown(0)
        triggerAlarmRinging()
        return
      }
      if (remaining <= 5) playBeep(600, 0.05, 'sine', 0.15)
      setCountdown(remaining)
    }, 1000)
  }

  function pauseTimer() {
    clearInterval(timerRef.current)
    setTimerRunning(false)
  }

  function resumeTimer() {
    setTimerRunning(true)
    let remaining = countdown
    timerRef.current = setInterval(() => {
      remaining--
      if (remaining <= 0) {
        clearInterval(timerRef.current)
        setTimerRunning(false)
        setCountdown(0)
        triggerAlarmRinging()
        return
      }
      if (remaining <= 5) playBeep(600, 0.05, 'sine', 0.15)
      setCountdown(remaining)
    }, 1000)
  }

  function resetTimer() {
    clearInterval(timerRef.current)
    setTimerRunning(false)
    setCountdown(0)
    stopAlarm()
  }

  function applyPreset(secs) {
    setInputHours(Math.floor(secs / 3600))
    setInputMinutes(Math.floor((secs % 3600) / 60))
    setInputSeconds(secs % 60)
  }

  // --- STOPWATCH ACTIONS ---
  function startStopwatch() {
    setSwRunning(true)
    playStartSound()
    swRef.current = setInterval(() => setSwElapsed(p => p + 1), 10)
  }

  function pauseStopwatch() {
    clearInterval(swRef.current)
    setSwRunning(false)
  }

  function lapStopwatch() {
    setLaps(p => [...p, formatStopwatch(swElapsed)])
    playBeep(660, 0.1, 'sine', 0.2)
  }

  function resetStopwatch() {
    clearInterval(swRef.current)
    setSwRunning(false)
    setSwElapsed(0)
    setLaps([])
  }

  // --- ALARM ACTIONS ---
  function setAlarmFn() {
    if (!alarmTime) return
    const updated = [...alarms, {
      id: Date.now(),
      time: alarmTime,
      label: alarmLabel.trim(),
      active: true,
    }]
    saveAlarms(updated)
    setAlarmTime('')
    setAlarmLabel('')
    playBeep(660, 0.2, 'sine', 0.3)
  }

  function toggleAlarm(id) {
    const updated = alarms.map(a => a.id === id ? { ...a, active: !a.active } : a)
    saveAlarms(updated)
  }

  function deleteAlarm(id) {
    saveAlarms(alarms.filter(a => a.id !== id))
  }

  const fabClass = timerRunning
    ? 'bg-brand text-black timer-active-pulse'
    : 'bg-s800 border border-s600 text-zinc-300 hover:border-brand hover:text-brand'

  return (
    <>
      {/* FAB Button */}
      <button
        onClick={() => setOpen(true)}
        className={`fixed bottom-8 right-8 w-14 h-14 rounded-full flex items-center justify-center text-2xl shadow-lg transition-all z-40 ${fabClass}`}
        title="Taymer"
      >
        <span className={alarmRinging ? 'alarm-ringing' : ''}>⏰</span>
      </button>

      {/* Modal */}
      {open && (
        <div
          className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center px-4"
          onClick={e => e.target === e.currentTarget && setOpen(false)}
        >
          <div className="bg-s800 border border-s600 rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-slide-up">

            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display font-bold text-2xl gradient-text">⏱️ Taymer</h2>
              <button
                onClick={() => setOpen(false)}
                className="w-8 h-8 bg-s700 border border-s500 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:border-zinc-400 transition-all text-sm"
              >✕</button>
            </div>

            {/* Alarm Ringing Banner */}
            {alarmRinging && (
              <div className="mb-4 bg-brand/20 border border-brand rounded-2xl p-4 text-center animate-slide-up">
                <div className="text-3xl alarm-ringing mb-2">🔔</div>
                <p className="text-brand font-semibold text-sm">Vaqt tugadi! Taymer yakunlandi</p>
                <button
                  onClick={stopAlarm}
                  className="mt-3 bg-brand text-black font-semibold text-sm px-5 py-2 rounded-xl hover:bg-brand-light transition-all"
                >To'xtatish</button>
              </div>
            )}

            {/* Tabs */}
            <div className="flex gap-2 mb-5 bg-s700 p-1 rounded-xl">
              {TABS.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex-1 text-sm py-2 rounded-lg transition-all ${
                    activeTab === tab.key
                      ? 'bg-brand text-black font-semibold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >{tab.label}</button>
              ))}
            </div>

            {/* ===== COUNTDOWN ===== */}
            {activeTab === 'countdown' && (
              <div>
                <div className="text-center mb-6">
                  <div className={`font-display font-bold text-6xl tracking-tight transition-colors ${
                    timerRunning ? 'text-brand' : 'text-zinc-100'
                  } ${countdown <= 10 && timerRunning && countdown > 0 ? 'text-red-400' : ''}`}>
                    {formatCountdown(countdown)}
                  </div>
                  <p className="text-zinc-600 text-xs mt-1">{timerRunning ? 'Ishlayapti...' : 'Tayyor'}</p>
                </div>

                {!timerRunning && countdown === 0 && (
                  <>
                    <div className="flex gap-2 mb-5">
                      {[
                        { label: 'Soat', val: inputHours, set: setInputHours, max: 23 },
                        { label: 'Daqiqa', val: inputMinutes, set: setInputMinutes, max: 59 },
                        { label: 'Soniya', val: inputSeconds, set: setInputSeconds, max: 59 },
                      ].map(({ label, val, set, max }) => (
                        <div key={label} className="flex-1 text-center">
                          <label className="text-zinc-500 text-xs block mb-1">{label}</label>
                          <input
                            type="number" value={val} min="0" max={max}
                            onChange={e => set(Math.min(max, Math.max(0, Number(e.target.value))))}
                            className="w-full bg-s700 border border-s500 rounded-xl text-zinc-100 text-center text-lg font-semibold px-3 py-2 outline-none focus:border-brand transition-colors"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2 mb-5 flex-wrap">
                      {PRESETS.map(p => (
                        <button key={p.seconds} onClick={() => applyPreset(p.seconds)}
                          className="bg-s700 border border-s500 text-zinc-400 text-xs px-3 py-1.5 rounded-lg hover:border-brand hover:text-brand transition-all">
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <div className="flex gap-3">
                  {!timerRunning && countdown === 0 && (
                    <button onClick={startTimer}
                      className="flex-1 bg-brand hover:bg-brand-light text-black font-semibold text-sm py-3 rounded-xl hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(245,158,11,0.35)] transition-all active:scale-95">
                      ▶ Boshlash
                    </button>
                  )}
                  {timerRunning && (
                    <button onClick={pauseTimer}
                      className="flex-1 bg-s700 border border-brand text-brand font-semibold text-sm py-3 rounded-xl hover:bg-brand/10 transition-all">
                      ⏸ Pauza
                    </button>
                  )}
                  {!timerRunning && countdown > 0 && (
                    <button onClick={resumeTimer}
                      className="flex-1 bg-brand hover:bg-brand-light text-black font-semibold text-sm py-3 rounded-xl transition-all active:scale-95">
                      ▶ Davom
                    </button>
                  )}
                  {countdown > 0 && (
                    <button onClick={resetTimer}
                      className="bg-s700 border border-s500 text-zinc-400 text-sm font-semibold px-5 py-3 rounded-xl hover:border-red-400 hover:text-red-400 transition-all">
                      ↺
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ===== STOPWATCH ===== */}
            {activeTab === 'stopwatch' && (
              <div>
                <div className="text-center mb-6">
                  <div className={`font-display font-bold text-6xl tracking-tight ${swRunning ? 'text-teal-400' : 'text-zinc-100'}`}>
                    {formatStopwatch(swElapsed)}
                  </div>
                  <p className="text-zinc-600 text-xs mt-1">{swRunning ? 'Ishlayapti...' : 'Tayyor'}</p>
                </div>

                {laps.length > 0 && (
                  <div className="mb-4 max-h-32 overflow-y-auto space-y-1">
                    {[...laps].reverse().map((lap, i) => (
                      <div key={i} className="flex justify-between text-xs text-zinc-400 bg-s700 rounded-lg px-3 py-1.5">
                        <span>Tur {laps.length - i}</span>
                        <span className="font-mono">{lap}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-3">
                  {!swRunning && (
                    <button onClick={startStopwatch}
                      className="flex-1 bg-teal-500 hover:bg-teal-400 text-black font-semibold text-sm py-3 rounded-xl transition-all active:scale-95">
                      ▶ Boshlash
                    </button>
                  )}
                  {swRunning && (
                    <button onClick={pauseStopwatch}
                      className="flex-1 bg-s700 border border-teal-400 text-teal-400 font-semibold text-sm py-3 rounded-xl hover:bg-teal-400/10 transition-all">
                      ⏸ Pauza
                    </button>
                  )}
                  {swRunning && (
                    <button onClick={lapStopwatch}
                      className="bg-s700 border border-s500 text-zinc-300 text-sm font-semibold px-4 py-3 rounded-xl hover:border-teal-400 hover:text-teal-400 transition-all">
                      🏁 Tur
                    </button>
                  )}
                  {swElapsed > 0 && !swRunning && (
                    <button onClick={resetStopwatch}
                      className="flex-1 bg-s700 border border-s500 text-zinc-400 text-sm font-semibold py-3 rounded-xl hover:border-red-400 hover:text-red-400 transition-all">
                      ↺ Reset
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ===== ALARM ===== */}
            {activeTab === 'alarm' && (
              <div>
                <div className="mb-4">
                  <label className="text-zinc-400 text-xs mb-2 block">Budilnik vaqtini belgilang</label>
                  <input type="time" value={alarmTime} onChange={e => setAlarmTime(e.target.value)}
                    className="w-full bg-s700 border border-s500 rounded-xl text-zinc-100 text-center text-2xl font-display font-bold px-4 py-3 outline-none focus:border-brand transition-colors cursor-pointer"/>
                </div>
                <div className="mb-4">
                  <label className="text-zinc-400 text-xs mb-2 block">Eslatma (ixtiyoriy)</label>
                  <input type="text" value={alarmLabel} onChange={e => setAlarmLabel(e.target.value)}
                    placeholder="Dori ichish, uchrashuv..." maxLength={50}
                    className="w-full bg-s700 border border-s500 rounded-xl text-zinc-100 text-sm px-4 py-3 outline-none focus:border-brand transition-colors"/>
                </div>
                <button onClick={setAlarmFn} disabled={!alarmTime}
                  className={`w-full font-semibold text-sm py-3 rounded-xl transition-all mb-4 ${
                    alarmTime
                      ? 'bg-violet-500 hover:bg-violet-400 text-white cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(139,92,246,0.4)]'
                      : 'bg-s700 text-zinc-600 cursor-not-allowed border border-s500'
                  }`}>
                  🔔 Budilnikni o'rnatish
                </button>

                {alarms.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-zinc-500 text-xs mb-2">O'rnatilgan budilniklar</p>
                    {alarms.map(alarm => (
                      <div key={alarm.id}
                        className={`flex items-center justify-between bg-s700 border rounded-xl px-3 py-2.5 ${
                          alarm.active ? 'border-violet-500/50' : 'border-s500 opacity-50'
                        }`}>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`text-lg font-display font-bold ${alarm.active ? 'text-violet-400' : 'text-zinc-500'}`}>
                              {alarm.time}
                            </span>
                            {alarm.active && <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-pulse"></span>}
                          </div>
                          {alarm.label && <p className="text-zinc-500 text-xs mt-0.5">{alarm.label}</p>}
                        </div>
                        <div className="flex gap-2 items-center">
                          <button onClick={() => toggleAlarm(alarm.id)}
                            className={`w-7 h-7 border rounded-lg flex items-center justify-center text-xs hover:scale-110 transition-all ${
                              alarm.active ? 'text-violet-400 border-violet-500/50' : 'text-zinc-500 border-s500'
                            }`}>
                            {alarm.active ? '🔔' : '🔕'}
                          </button>
                          <button onClick={() => deleteAlarm(alarm.id)}
                            className="w-7 h-7 bg-s800 border border-s500 rounded-lg flex items-center justify-center text-xs hover:border-red-400 hover:text-red-400 transition-all text-zinc-500">
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-zinc-600 text-sm py-4">Hali budilnik o'rnatilmagan</p>
                )}
              </div>
            )}

          </div>
        </div>
      )}
    </>
  )
}
