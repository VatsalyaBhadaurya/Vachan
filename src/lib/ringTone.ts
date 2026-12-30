/** A soft double ring, generated in the browser while the call connects. */
export function playRingTone(): () => void {
  try {
    const ctx = new AudioContext()
    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.connect(ctx.destination)
    for (const hz of [400, 425]) {
      const tone = ctx.createOscillator()
      tone.frequency.value = hz
      tone.connect(gain)
      tone.start()
    }
    for (let i = 0; i < 6; i++) {
      for (const offset of [0, 0.6]) {
        const at = ctx.currentTime + i * 3 + offset
        gain.gain.setTargetAtTime(0.05, at, 0.02)
        gain.gain.setTargetAtTime(0, at + 0.4, 0.02)
      }
    }
    return () => void ctx.close().catch(() => {})
  } catch {
    return () => {}
  }
}
