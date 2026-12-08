## AV Stumpfl Pixera JSON Api Rev367

Nativ implementation using Pixera JSON/TCP Api

### Actions
* Timeline Transport Mode
* Timeline NextCue
* Timeline PerviusCue
* Timeline IgnoreNextCueW
* Timeline Store
* Visible Screen On/Off
* Screen is Projectable On/Off
* Screen Trigger Mapping		
* Goto Timecode
* Goto Cue by Name (timeline dropdown + cue dropdown, free text still possible)
* Goto Cue by Index
* Blend to Timecode
* Blend to Cue by Name (timeline dropdown + cue dropdown, free text still possible)
* Blend to Next Cue
* Blend to Prev Cue
* Timeline Opacity				
* Timeline SMPTE Mode				
* Timeline Fade Opacity			(StartOpacityAnimation)
* Layer Reset
* Layer Mute/VolumeMute
* Layer Paramter
* Control Action
* API (e.g. {"jsonrpc":"2.0", "id":9, "method":"Pixera.Compound.startFirstTimeline"})

### Feedback
* Button Color Timeline State
* Button Text Timeline Timecode
* Button Text Timeline Remain
* Button Color Selected Timeline State
* Button Text Selected Timeline Timecode
* Button Text Selected Timeline Remain
* Button Color when Cue is the current Cue
* Button Color when Cue is the next Cue

### Variables

Per-timeline variables:

| Variable | Description |
|---|---|
| `$(pixera:timeline_HANDLE_name)` | Timeline name |
| `$(pixera:timeline_HANDLE_state)` | Transport state (1=play, 2=pause, 3=stop) |
| `$(pixera:timeline_HANDLE_state_text)` | Transport state as text |
| `$(pixera:timeline_HANDLE_position)` | Position in frames |
| `$(pixera:timeline_HANDLE_position_timecode)` | Position as HH:MM:SS:FF |
| `$(pixera:timeline_HANDLE_countdown)` | Remaining time in frames |
| `$(pixera:timeline_HANDLE_countdown_timecode)` | Remaining time as HH:MM:SS:FF |
| `$(pixera:timeline_HANDLE_fps)` | Frames per second |
| `$(pixera:timeline_HANDLE_countdown_reason)` | `next_cue` or `cue_wait` |

Cue variables – available per timeline (`timeline_HANDLE_…`) and for the selected timeline
(`timeline_selected_…`). `ROLE` is one of `cue_current`, `cue_next` or `cue_prev`:

| Variable | Description |
|---|---|
| `$(pixera:timeline_HANDLE_cue_count)` | Number of cues on the timeline |
| `$(pixera:timeline_HANDLE_ROLE_name)` | Cue name – unnamed cues show their cue number |
| `$(pixera:timeline_HANDLE_ROLE_index)` | Chronological index of the cue |
| `$(pixera:timeline_HANDLE_ROLE_number)` | Cue number as shown in Pixera (e.g. `1.2`) |
| `$(pixera:timeline_HANDLE_ROLE_time)` | Cue time in frames |
| `$(pixera:timeline_HANDLE_ROLE_time_timecode)` | Cue time as HH:MM:SS:FF |
| `$(pixera:timeline_HANDLE_cue_next_remaining)` | Frames until the next cue |
| `$(pixera:timeline_HANDLE_cue_next_remaining_timecode)` | Time until the next cue as HH:MM:SS:FF |

The *next cue* follows the timeline countdown rather than the cue order: while the timeline
counts down towards a cue, the cue at that time is reported. Cues set to **Exclude Cue from
Countdown** in Pixera are therefore skipped, matching what the countdown shows. When no cue
countdown is running, the chronologically next cue is reported. This behaviour can be turned
off with **Next cue follows countdown** in the instance configuration.

**Cue countdowns** – the instance configuration takes a comma separated list of
`<Timeline>.<Cue>` entries, written exactly as the names appear in Pixera and without
quotes:

```
Timeline 1.MAZ ENDE, *.Loop
```

`*` as the timeline follows whatever is selected in Pixera, so the countdown always refers to
that cue on the selected timeline. A real timeline named `*` takes precedence. Upper/lower
case does not matter, surrounding quotes are accepted and stripped. Each entry
gets its own variables, named after the entry:

| Variable | Description |
|---|---|
| `$(pixera:watch_SLUG_countdown)` | Frames until that cue |
| `$(pixera:watch_SLUG_countdown_timecode)` | Time until that cue as HH:MM:SS:FF |
| `$(pixera:watch_SLUG_time_timecode)` | Position of that cue on its timeline |

`SLUG` is the entry in lower case with every other character replaced by `_`, so
`Timeline 1.MAZ ENDE` becomes `watch_timeline_1_maz_ende_countdown`. Entries using `*` are named
`watch_selected_<cue>_…`, for example `*.Loop` becomes `watch_selected_loop_countdown`. The variable list in
Companion shows the readable entry name next to it. If the cue name exists more than once on
the timeline, the next occurrence ahead of the playhead is used; once no occurrence is left
ahead, the variables are empty. The Companion log reports what each entry resolved to, and
warns about an unknown timeline, an unknown cue or an entry without a dot.

Cues are read once per connect and then kept in sync through the `cueAdded`, `cueChanged`,
`cueRemoved` and `cueApplied` monitoring subjects.

From **API revision 481** on, the module switches Pixera to event oriented monitoring
(`Pixera.Utility.setMonitoringEventMode` with mode `all`). Pixera then pushes every update on
its own, polling is switched off and the **Enable polling** setting no longer matters. On
older Pixera versions the method is not sent and the module keeps polling, so live values
still depend on that setting.

Selected timeline variables:

| Variable | Description |
|---|---|
| `$(pixera:timeline_selected_handle)` | Handle of the selected timeline |
| `$(pixera:timeline_selected_name)` | Name of the selected timeline |
| `$(pixera:timeline_selected_state)` | Transport state (numeric) |
| `$(pixera:timeline_selected_state_text)` | Transport state as text |
| `$(pixera:timeline_selected_position_timecode)` | Position as HH:MM:SS:FF |
| `$(pixera:timeline_selected_countdown_timecode)` | Remaining time as HH:MM:SS:FF |



### Presets

Ready-to-use button presets are automatically generated for every timeline loaded from Pixera:

**Selected Timeline** – Transport (Play/Pause/Stop/Toggle), Cue Navigation (jump and blend), Cue Info, Fade, Timecode/Countdown display
**Timeline: \<Name\>** – Same set per timeline, plus a Select button, one *Goto* and one *Blend* button per cue
(**Only named cues** in the instance configuration leaves cues without a name out of these)

**Cue Countdowns** – one *Countdown* and one *Cue Time* button per entry of the cue countdown
list in the instance configuration. The section only appears once entries are configured.

Blend presets use the **Default Blendtime** from the instance configuration. It only pre-fills
the field, every action keeps its own editable blendtime.


### Response
* API Commands returns Handles if available
* some commands are only workig in version 2.0