/*
  Shared formatting helpers for the Pixera Companion module.
*/
function pad(n) {
  return n.toString().padStart(2, '0')
}

function framesToTimeString(frames, fps) {
  fps = fps || 60
  const hours = Math.floor(frames / (fps * 60 * 60))
  const minutes = Math.floor(frames / (fps * 60)) - hours * 60
  const seconds = Math.floor(frames / fps) - hours * 3600 - minutes * 60
  const f = Math.floor(frames - ((hours * 3600 + minutes * 60 + seconds) * fps))
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}:${pad(f)}`
}

/*
  Parse "HH:MM:SS:FF" back into frames. Pixera hands out cue times in this form, e.g. in
  getCueInfosAsJsonString. Plain numbers are passed through as frames.
*/
function timeStringToFrames(text, fps) {
  fps = fps || 60
  if (text === undefined || text === null) return null
  if (typeof text === 'number') return isNaN(text) ? null : Math.round(text)

  const trimmed = String(text).trim()
  if (trimmed === '') return null
  if (!trimmed.includes(':')) {
    const plain = Number(trimmed)
    return isNaN(plain) ? null : Math.round(plain)
  }

  const parts = trimmed.split(/[:;]/)
  if (parts.length !== 4) return null
  const [h, m, sec, f] = parts.map((x) => Number(x))
  if ([h, m, sec, f].some((x) => isNaN(x))) return null
  return Math.round(((h * 60 + m) * 60 + sec) * fps + f)
}

function stateToString(state) {
  switch (parseInt(state)) {
    case 1:  return 'play'
    case 2:  return 'pause'
    case 3:  return 'stop'
    default: return 'unknown'
  }
}

module.exports = { pad, framesToTimeString, timeStringToFrames, stateToString }
