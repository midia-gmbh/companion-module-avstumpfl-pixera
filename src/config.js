const { Regex } = require('@companion-module/base')

module.exports = {
	getConfigFields() {
		return [
			{
				type: 'textinput',
				id: 'host',
				label: 'Target IP',
				tooltip: 'IPv4 address of the system running Pixera.',
				width: 6,
				regex: Regex.IP,
			},
			{
				type: 'number',
				id: 'port',
				label: 'Port',
				tooltip: 'TCP port of the Pixera API. Pixera uses 1400 by default.',
				width: 6,
				default: 1400,
				regex: Regex.PORT,
			},
			{
				type: 'checkbox',
				id: 'backup_enabled',
				label: 'Enable backup system',
				tooltip:
					'Sends every command to a second Pixera system in addition to the one above, and lets the Feedback source (which system drives variables and feedbacks) be switched between them at runtime, e.g. for manual failover during a show.',
				width: 6,
				default: false,
			},
			{
				type: 'textinput',
				id: 'host_backup',
				label: 'Backup IP',
				tooltip: 'IPv4 address of the backup Pixera system.',
				width: 6,
				isVisibleExpression: '$(options:backup_enabled) == true',
				regex: Regex.IP,
			},
			{
				type: 'number',
				id: 'port_backup',
				label: 'Backup Port',
				tooltip: 'TCP port of the backup Pixera API. Usually the same as the primary port.',
				width: 6,
				isVisibleExpression: '$(options:backup_enabled) == true',
				default: 1400,
				regex: Regex.PORT,
			},
			{
				type: 'dropdown',
				id: 'default_feedback_source',
				label: 'Default Feedback source',
				tooltip:
					'Which system drives variables and feedbacks right after (re)connecting. Can be switched live during a show with the "Switch Main/Backup System" action, without touching this setting or reconnecting.',
				width: 6,
				isVisibleExpression: '$(options:backup_enabled) == true',
				default: 'master',
				choices: [
					{ id: 'master', label: 'Master' },
					{ id: 'backup', label: 'Backup' },
				],
			},

			{
				type: 'checkbox',
				id: 'polling',
				label: 'Enable polling',
				tooltip:
					'Required for transport state, timecode, countdown and cue updates. While disabled, the corresponding variables and feedbacks keep the values read at connect. Pixera from API revision 481 on pushes these updates by itself, then this setting is not used.',
				width: 6,
				default: false,
			},
			{
				type: 'dropdown',
				id: 'polling_rate',
				label: 'Polling rate',
				tooltip:
					'Interval between monitoring requests. Shorter intervals update more smoothly and increase network and CPU load.',
				width: 6,
				isVisible: (configValues) => configValues.polling === true,
				default: 50,
				choices: [
					{ id: 50, label: '50ms' },
					{ id: 100, label: '100ms' },
					{ id: 200, label: '200ms' },
					{ id: 500, label: '500ms' },
					{ id: 1000, label: '1000ms' },
				],
			},
			{
				type: 'checkbox',
				id: 'cue_next_follows_countdown',
				label: 'Next cue follows countdown',
				tooltip:
					'Reports the cue the timeline is counting down to as the next cue, so cues set to "Exclude Cue from Countdown" in Pixera are skipped. When disabled, the next cue is always the chronologically next one.',
				width: 6,
				default: true,
			},
			{
			id: 'presets_info',
			type: 'static-text',
			label: 'Presets',
			value: 'Default blendtime for new blend actions and presets, and whether unnamed cues are included in the generated Goto Cue and Blend to Cue presets.',
			width: 12,
			},

			{
				type: 'number',
				id: 'blendtime_default',
				label: 'Default blendtime (frames)',
				tooltip:
					'Pre-fills the blendtime of newly added blend actions and of the generated blend presets. Each action keeps its own editable blendtime.',
				width: 6,
				min: 0,
				max: 100000,
				default: 60,
			},
			{
				type: 'checkbox',
				id: 'presets_named_cues_only',
				label: 'Only named cues in presets',
				tooltip:
					'Leaves cues without a name out of the generated Goto and Blend presets. They stay available in the actions, feedbacks and variables.',
				width: 6,
				default: false,
			},
			{
				id: 'countdown_info',
				type: 'static-text',
				label: 'Seperate countdown variables',
				value: 'Dedicated countdown variables for specific cues. If a cue name exists more than once on the timeline, the next upcoming occurrence is used.',
				width: 12,
			},
			{
				type: 'textinput',
				id: 'cue_watch_list',
				label: 'Cues to watch',
				tooltip: 'Comma separated list of Timeline.Cue entries. Example: Timeline 1.Video End, *.Loop - Use * for Selected Timeline. Each entry gets its own countdown variable.',
				width: 12,
				default: '',
			},

			{
				type: 'static-text',
				id: 'info_advanced_text',
				width: 12,
				label: 'Advanced',
				value:
					'The "API" and "Control Action" actions pass commands to Pixera unvalidated. Use them at your own risk.',
			},
		]
	},
}
