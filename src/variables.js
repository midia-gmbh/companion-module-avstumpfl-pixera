/*
  Variables helper for Pixera Companion module
  - Per-timeline variables use the numeric handle as ID (stable across renames)
  - Selected-timeline variables use the fixed prefix 'timeline_selected'
*/
const { InstanceStatus } = require('@companion-module/base')
const { framesToTimeString, stateToString } = require('./util')
const cues = require('./cues')

// Cue related suffixes, shared by definitions and values
const CUE_ROLES = [
  { key: 'cueCurrent', prefix: 'cue_current', label: 'Current Cue' },
  { key: 'cueNext',    prefix: 'cue_next',    label: 'Next Cue' },
  { key: 'cuePrev',    prefix: 'cue_prev',    label: 'Previous Cue' },
]

function countdownReasonToString(flag) {
  switch (parseInt(flag)) {
    case 1:  return 'next_cue'
    case 2:  return 'cue_wait'
    default: return ''
  }
}

// Cue values of one timeline record, as a flat {suffix: value} object
function cueValues(instance, tl) {
  const values = {}
  const fps = tl && tl.fps ? parseInt(tl.fps) : 60
  const position = tl && tl.timelinePositions ? parseInt(tl.timelinePositions) : 0
  const list = tl ? cues.getCuesOfTimeline(instance, tl.handle) : []

  values['cue_count'] = list.length

  for (const role of CUE_ROLES) {
    const cue = tl && tl[role.key] !== undefined && tl[role.key] !== null
      ? cues.getCue(instance, tl[role.key])
      : undefined
    const time = cue && cue.time !== undefined && cue.time !== null ? Math.round(Number(cue.time)) : null

    values[`${role.prefix}_name`]          = cue ? cues.cueLabel(cue) : ''
    values[`${role.prefix}_index`]         = cue && cue.index !== undefined && cue.index !== null ? parseInt(cue.index) : ''
    values[`${role.prefix}_number`]        = cue && cue.numberFormatted ? cue.numberFormatted : ''
    values[`${role.prefix}_time`]          = time !== null ? time : ''
    values[`${role.prefix}_time_timecode`] = time !== null ? framesToTimeString(time, fps) : ''
  }

  const nextCue = tl && tl.cueNext !== undefined && tl.cueNext !== null ? cues.getCue(instance, tl.cueNext) : undefined
  const nextTime = nextCue && nextCue.time !== undefined && nextCue.time !== null ? Math.round(Number(nextCue.time)) : null
  const remaining = nextTime !== null ? Math.max(0, nextTime - position) : null
  values['cue_next_remaining']          = remaining !== null ? remaining : ''
  values['cue_next_remaining_timecode'] = remaining !== null ? framesToTimeString(remaining, fps) : ''

  values['countdown_reason'] = tl ? countdownReasonToString(tl.countdownFlag) : ''

  return values
}

// Cue related definitions for one prefix, e.g. 'timeline_12' or 'timeline_selected'
function cueDefinitions(prefix, displayName) {
  const defs = {}
  defs[`${prefix}_cue_count`] = { name: `${displayName} - Cue Count` }
  for (const role of CUE_ROLES) {
    defs[`${prefix}_${role.prefix}_name`]          = { name: `${displayName} - ${role.label} Name` }
    defs[`${prefix}_${role.prefix}_index`]         = { name: `${displayName} - ${role.label} Index` }
    defs[`${prefix}_${role.prefix}_number`]        = { name: `${displayName} - ${role.label} Number` }
    defs[`${prefix}_${role.prefix}_time`]          = { name: `${displayName} - ${role.label} Time (frames)` }
    defs[`${prefix}_${role.prefix}_time_timecode`] = { name: `${displayName} - ${role.label} Time (HH:MM:SS:FF)` }
  }
  defs[`${prefix}_cue_next_remaining`]          = { name: `${displayName} - Time to Next Cue (frames)` }
  defs[`${prefix}_cue_next_remaining_timecode`] = { name: `${displayName} - Time to Next Cue (HH:MM:SS:FF)` }
  defs[`${prefix}_countdown_reason`]            = { name: `${displayName} - Countdown Reason (next_cue/cue_wait)` }
  return defs
}

// Definitions and values for the watched cues configured as "<Timeline>.<Cue>"
function watchedCueDefinitions(instance) {
  const defs = {}
  for (const entry of cues.parseCueWatchList(instance)) {
    const p = `watch_${entry.slug}`
    defs[`${p}_countdown`]          = { name: `${entry.raw} - Countdown (frames)` }
    defs[`${p}_countdown_timecode`] = { name: `${entry.raw} - Countdown (HH:MM:SS:FF)` }
    defs[`${p}_time_timecode`]      = { name: `${entry.raw} - Cue Time (HH:MM:SS:FF)` }
  }
  return defs
}

function watchedCueValues(instance) {
  const values = {}
  for (const entry of cues.parseCueWatchList(instance)) {
    const p = `watch_${entry.slug}`
    const hit = cues.resolveWatchedCue(instance, entry)
    const fps = hit && hit.timeline.fps ? parseInt(hit.timeline.fps) : 60
    const cueTime = hit && hit.cue && hit.cue.time !== null && hit.cue.time !== undefined
      ? Math.round(Number(hit.cue.time))
      : null

    if (cueTime === null) {
      //timeline unknown, or no occurrence of that cue ahead of the playhead
      values[`${p}_countdown`]          = ''
      values[`${p}_countdown_timecode`] = ''
      values[`${p}_time_timecode`]      = ''
      continue
    }

    const remaining = Math.max(0, cueTime - hit.position)
    values[`${p}_countdown`]          = remaining
    values[`${p}_countdown_timecode`] = framesToTimeString(remaining, fps)
    values[`${p}_time_timecode`]      = framesToTimeString(cueTime, fps)
  }
  return values
}

/*
  Companion is handed a full set of values on every monitoring refresh, up to ~25 times a
  second and for every timeline. Only what actually changed is sent; the cache is dropped
  whenever the definitions are rebuilt so a fresh set is written after that.
*/
function writeChangedValues(instance, values) {
  if (!instance.setVariableValues) return 0
  const cache = instance._variableCache || (instance._variableCache = {})
  const changed = {}
  let count = 0
  for (const [key, value] of Object.entries(values)) {
    if (cache[key] === value) continue
    cache[key] = value
    changed[key] = value
    count++
  }
  if (count > 0) instance.setVariableValues(changed)
  return count
}

function assignPrefixed(target, prefix, values) {
  for (const [key, value] of Object.entries(values)) {
    target[`${prefix}_${key}`] = value
  }
}

module.exports = {
  initVariables: function (instance) {
    this.initDefinitions(instance)
  },

  // create variable definitions (called once when timeline list is known)
  initDefinitions: function (instance) {
    try {
      if (!instance) return

      const defs = {}
      const values = {}

      for (const tl of (instance.CHOICES_TIMELINEFEEDBACK || [])) {
        const handle = tl.handle !== undefined && tl.handle !== null ? tl.handle : 0
        if (handle === -1) continue  // selected timeline is defined statically below

        const name = tl.name && tl.name !== '0' ? tl.name : `Timeline_${handle}`
        const p = `timeline_${handle}`

        defs[`${p}_name`]               = { name: `${name} - Name` }
        defs[`${p}_state`]              = { name: `${name} - State (numeric)` }
        defs[`${p}_state_text`]         = { name: `${name} - State (text)` }
        defs[`${p}_position`]           = { name: `${name} - Position (frames)` }
        defs[`${p}_position_timecode`]  = { name: `${name} - Position (HH:MM:SS:FF)` }
        defs[`${p}_countdown`]          = { name: `${name} - Countdown (frames)` }
        defs[`${p}_countdown_timecode`] = { name: `${name} - Countdown (HH:MM:SS:FF)` }
        defs[`${p}_fps`]                = { name: `${name} - FPS` }
        Object.assign(defs, cueDefinitions(p, name))

        values[`${p}_name`]               = name
        values[`${p}_state`]              = 0
        values[`${p}_state_text`]         = stateToString(0)
        values[`${p}_position`]           = 0
        values[`${p}_position_timecode`]  = framesToTimeString(0, 60)
        values[`${p}_countdown`]          = 0
        values[`${p}_countdown_timecode`] = framesToTimeString(0, 60)
        values[`${p}_fps`]                = tl.fps ? parseInt(tl.fps) : 0
        assignPrefixed(values, p, cueValues(instance, tl))
      }

      // Static definitions for the selected timeline (always present)
      const sel = 'timeline_selected'
      defs[`${sel}_handle`]             = { name: 'Selected Timeline - Handle' }
      defs[`${sel}_name`]               = { name: 'Selected Timeline - Name' }
      defs[`${sel}_state`]              = { name: 'Selected Timeline - State (numeric)' }
      defs[`${sel}_state_text`]         = { name: 'Selected Timeline - State (text)' }
      defs[`${sel}_position`]           = { name: 'Selected Timeline - Position (frames)' }
      defs[`${sel}_position_timecode`]  = { name: 'Selected Timeline - Position (HH:MM:SS:FF)' }
      defs[`${sel}_countdown`]          = { name: 'Selected Timeline - Countdown (frames)' }
      defs[`${sel}_countdown_timecode`] = { name: 'Selected Timeline - Countdown (HH:MM:SS:FF)' }
      defs[`${sel}_fps`]                = { name: 'Selected Timeline - FPS' }
      Object.assign(defs, cueDefinitions(sel, 'Selected Timeline'))
      Object.assign(defs, watchedCueDefinitions(instance))
      Object.assign(values, watchedCueValues(instance))
      cues.logCueWatchStatus(instance)

      // Master/Backup connection and Feedback-source state (always present)
      defs['feedback_source']          = { name: 'Feedback Source (Master/Backup)' }
      defs['master_connection_status'] = { name: 'Master - Connection Status' }
      defs['backup_connection_status'] = { name: 'Backup - Connection Status' }
      defs['master_commands_enabled']  = { name: 'Master - Commands Enabled' }
      defs['backup_commands_enabled']  = { name: 'Backup - Commands Enabled' }

      if (instance.setVariableDefinitions) instance.setVariableDefinitions(defs)
      instance._variableCache = {}
      writeChangedValues(instance, values)
      this.updateConnectionVariables(instance)
    } catch (e) {
      if (instance && instance.log) instance.log('error', `variables.initDefinitions error: ${e.message}`)
    }
  },

  // Master/Backup connection status, Feedback source and decouple state (called on every change)
  updateConnectionVariables: function (instance) {
    try {
      if (!instance) return
      const text = (status) => ({
        [InstanceStatus.Ok]:           'Connected',
        [InstanceStatus.Connecting]:   'Connecting',
        [InstanceStatus.Disconnected]: 'Disconnected',
        [InstanceStatus.UnknownError]: 'Error',
      }[status] || 'Unknown')

      writeChangedValues(instance, {
        feedback_source: instance.feedbackSource === 'backup' ? 'Backup' : 'Master',
        master_connection_status: instance.pixeraMaster ? text(instance.pixeraMaster.connectionStatus) : 'Not Configured',
        backup_connection_status: instance.config && instance.config.backup_enabled
          ? (instance.pixeraBackup ? text(instance.pixeraBackup.connectionStatus) : 'Not Configured')
          : 'Disabled',
        master_commands_enabled: instance.pixeraMaster ? (instance.pixeraMaster.commandsEnabled !== false ? 'Yes' : 'No') : 'Disabled',
        backup_commands_enabled: instance.config && instance.config.backup_enabled
          ? (instance.pixeraBackup ? (instance.pixeraBackup.commandsEnabled !== false ? 'Yes' : 'No') : 'Not Configured')
          : 'Disabled',
      })
    } catch (e) {
      if (instance && instance.log) instance.log('error', `variables.updateConnectionVariables error: ${e.message}`)
    }
  },

  // update only variable values (called on monitoring updates - case 10000)
  updateVariables: function (instance) {
    try {
      if (!instance) return

      const values = {}

      for (const tl of (instance.CHOICES_TIMELINEFEEDBACK || [])) {
        const handle = tl.handle !== undefined && tl.handle !== null ? tl.handle : 0
        if (handle === -1) continue

        const p = `timeline_${handle}`
        const fps = tl.fps ? parseInt(tl.fps) : 60
        const posFrames       = tl.timelinePositions  ? parseInt(tl.timelinePositions)  : 0
        const countdownFrames = tl.timelineCountdowns ? parseInt(tl.timelineCountdowns) : 0
        const stateNum        = tl.timelineTransport !== undefined && tl.timelineTransport !== null
                                  ? parseInt(tl.timelineTransport) : 0
        const name = tl.name && tl.name !== '0' ? tl.name : `Timeline_${handle}`

        values[`${p}_name`]               = name
        values[`${p}_state`]              = stateNum
        values[`${p}_state_text`]         = stateToString(stateNum)
        values[`${p}_position`]           = posFrames
        values[`${p}_position_timecode`]  = framesToTimeString(posFrames, fps)
        values[`${p}_countdown`]          = countdownFrames
        values[`${p}_countdown_timecode`] = framesToTimeString(countdownFrames, fps)
        values[`${p}_fps`]                = fps
        assignPrefixed(values, p, cueValues(instance, tl))
      }

      // Selected timeline: read directly from SELECTEDTIMELINEFEEDBACK
      const s = instance.SELECTEDTIMELINEFEEDBACK
      const sFps      = s && s.fps               ? parseInt(s.fps)               : 60
      const sPos      = s && s.timelinePositions  ? parseInt(s.timelinePositions)  : 0
      const sCountdown= s && s.timelineCountdowns ? parseInt(s.timelineCountdowns) : 0
      const sState    = s && s.timelineTransport !== undefined ? parseInt(s.timelineTransport) : 0
      values['timeline_selected_handle']             = s ? s.handle : ''
      values['timeline_selected_name']               = s ? s.name : ''
      values['timeline_selected_state']              = sState
      values['timeline_selected_state_text']         = stateToString(sState)
      values['timeline_selected_position']           = sPos
      values['timeline_selected_position_timecode']  = framesToTimeString(sPos, sFps)
      values['timeline_selected_countdown']          = sCountdown
      values['timeline_selected_countdown_timecode'] = framesToTimeString(sCountdown, sFps)
      values['timeline_selected_fps']                = sFps
      assignPrefixed(values, 'timeline_selected', cueValues(instance, s))
      Object.assign(values, watchedCueValues(instance))

      writeChangedValues(instance, values)
    } catch (e) {
      if (instance && instance.log) instance.log('error', `variables.updateVariables error: ${e.message}`)
    }
  },

  // update only the selected-timeline variables (called from case 10001 every ~100ms)
  updateSelectedVariables: function (instance) {
    try {
      if (!instance) return
      const s = instance.SELECTEDTIMELINEFEEDBACK
      const sFps      = s && s.fps               ? parseInt(s.fps)               : 60
      const sPos      = s && s.timelinePositions  ? parseInt(s.timelinePositions)  : 0
      const sCountdown= s && s.timelineCountdowns ? parseInt(s.timelineCountdowns) : 0
      const sState    = s && s.timelineTransport !== undefined ? parseInt(s.timelineTransport) : 0
      const values = {
        'timeline_selected_handle':             s ? s.handle : '',
        'timeline_selected_name':               s ? s.name : '',
        'timeline_selected_state':              sState,
        'timeline_selected_state_text':         stateToString(sState),
        'timeline_selected_position':           sPos,
        'timeline_selected_position_timecode':  framesToTimeString(sPos, sFps),
        'timeline_selected_countdown':          sCountdown,
        'timeline_selected_countdown_timecode': framesToTimeString(sCountdown, sFps),
        'timeline_selected_fps':                sFps,
      }
      assignPrefixed(values, 'timeline_selected', cueValues(instance, s))
      writeChangedValues(instance, values)
    } catch (e) {
      if (instance && instance.log) instance.log('error', `variables.updateSelectedVariables error: ${e.message}`)
    }
  },
}
