const { InstanceBase, InstanceStatus, Regex } = require('@companion-module/base')

const Pixera = require('./src/Pixera')
const PixeraDispatcher = require('./src/PixeraDispatcher')
const config = require('./src/config')
const actions = require('./src/actions')
const feedbacks = require('./src/feedbacks')
const variables = require('./src/variables')
const presets = require('./src/presets')

class PixeraInstance extends InstanceBase {
		constructor(internal) {
			super(internal)
			let self = this

			Object.assign(self,{
				...config,
				...actions,
				...feedbacks,
				...variables,
				...presets,
			})
		}

	async init(config) {
		let self = this;
		//action variables
		self.CHOICES_LIVESYSTEMNAME = [{label: '',id:0}]
		self.CHOICES_LIVESYSTEMHANDLE = '';
		self.CHOICES_OUTPUTNAME = [{label: '',id:0}]
		self.CHOICES_OUTPUTHANDLE = [];
		self.CHOICES_STUDIOCAMERANAME = [{label: '',id:0}];
		self.CHOICES_STUDIOCAMERAHANDLE = [];
		self.CHOICES_PROJECTORNAME = [{label: '',id:0}];
		self.CHOICES_PROJECTORHANDLE = [];
		self.CHOICES_RESOURCENAME = [{label: '',id:0}]
		self.CHOICES_RESOURCEHANDLE = [];
		self.CHOICES_RESOURCEFOLDERNAME = [{label: '',id:0}]
		self.CHOICES_RESOURCEFOLDERHANDLE = [];
		/*
		self.CHOICES_TRANSCODEFOLDERNAME = [{label: '',id:0}]
		*/
		self.CHOICES_TIMELINENAME = [{label: '',id:0}];
		self.CHOICES_TIMELINEHANDLE = [];
		self.CHOICES_TIMELINEFEEDBACK = [];
		self.CHOICES_SCREENNAME = [{label: '',id:0}];
		self.CHOICES_SCREENHANDLE = [];
		self.CHOICES_CUENAME = [];
		self.CUES = {};
		self.CUESBYTIMELINE = {};
		self.CHOICES_FADELIST = [];

		//input validation patterns used by the action option fields
		self.REGEX_FLOAT = Regex.SIGNED_FLOAT;
		self.REGEX_NUMBER = Regex.NUMBER;
		self.REGEX_INT = Regex.SIGNED_NUMBER;

		self.INDEX_LIVESYSTEM = 0;
		self.INDEX_STUDIOCAMERA = 0;
		self.INDEX_OUTPUT = 0;
		self.INDEX_RESOURCE = 0;
		self.INDEX_RESOURCEFOLDER = 0;

		self.feedbackSource = 'master';
		self.pixera = new PixeraDispatcher(self);

		await self.configUpdated(config);
	}

	async configUpdated(config) {
		let self = this;
		//self.log('debug', 'update config');
		if (self.pixeraMaster) {
			self.pixeraMaster.destroy();
			self.pixeraMaster = null;
		}
		if (self.pixeraBackup) {
			self.pixeraBackup.destroy();
			self.pixeraBackup = null;
		}

		if(config){
			self.config = config;
		}
		if(this.config.host && self.config.port){
			const backupEnabled = !!(self.config.backup_enabled && self.config.host_backup && self.config.port_backup);
			self.feedbackSource = backupEnabled ? (self.config.default_feedback_source || 'master') : 'master';

			self.pixeraMaster = new Pixera(self, self.config, {
				role: 'master',
				label: 'Master',
				host: self.config.host,
				port: self.config.port,
			});
			self.pixeraMaster.isFeedbackSource = self.feedbackSource === 'master';

			if (backupEnabled) {
				self.pixeraBackup = new Pixera(self, self.config, {
					role: 'backup',
					label: 'Backup',
					host: self.config.host_backup,
					port: self.config.port_backup,
				});
				self.pixeraBackup.isFeedbackSource = self.feedbackSource === 'backup';
			}
			// Update the actions
			self.updateActions();
			self.refreshConnectionState();
		}
		else{
			self.updateStatus(InstanceStatus.BadConfig,'Missing required values.');
		}
	}

	//merges the two connections' state into the instance-level status, variables and feedbacks
	refreshConnectionState() {
		let self = this;
		const active = (self.feedbackSource === 'backup' && self.pixeraBackup) ? self.pixeraBackup : self.pixeraMaster;
		if (active) {
			self.updateStatus(active.connectionStatus || InstanceStatus.Connecting, active.connectionMessage);
		} else {
			self.updateStatus(InstanceStatus.BadConfig, 'Missing required values.');
		}
		if (self.updateConnectionVariables) {
			self.updateConnectionVariables(self);
		}
		self.checkFeedbacks(
			'master_connected',
			'backup_connected',
			'feedback_source_is',
			'master_commands_enabled',
			'backup_commands_enabled'
		);
	}

	//feature point 2: switch which system drives Feedbacks/variables, at runtime, no reconnect
	setFeedbackSource(requested) {
		let self = this;
		const target = requested === 'toggle' ? (self.feedbackSource === 'master' ? 'backup' : 'master') : requested;
		if (target === 'backup' && !self.config.backup_enabled) {
			self.log('warn', 'Backup is not enabled.');
			return;
		}
		const targetConn = target === 'backup' ? self.pixeraBackup : self.pixeraMaster;
		if (!targetConn || !(targetConn.socket && targetConn.socket.isConnected)) {
			self.log('warn', `Cannot switch Feedback source to ${target}: not connected. Staying on ${self.feedbackSource}.`);
			return;
		}
		if (target === self.feedbackSource) return;
		const previousConn = self.feedbackSource === 'backup' ? self.pixeraBackup : self.pixeraMaster;
		if (previousConn) previousConn.deactivateAsFeedbackSource();
		self.feedbackSource = target;
		targetConn.activateAsFeedbackSource();
		self.refreshConnectionState();
		self.log('info', `Feedback source switched to ${target}.`);
	}

	//feature point 5: decouple/recouple a system from command delivery, independent of Feedback source
	setCommandsEnabled(target, enabled) {
		let self = this;
		const conn = target === 'backup' ? self.pixeraBackup : self.pixeraMaster;
		if (!conn) {
			self.log('warn', `${target} is not configured.`);
			return;
		}
		conn.commandsEnabled = enabled;
		self.refreshConnectionState();
		self.log('info', `${conn.label} commands ${enabled ? 'enabled' : 'disabled (decoupled)'}.`);
	}

	async destroy() {
		let self = this;
		if (self.pixeraMaster) {
			self.pixeraMaster.destroy();
			self.pixeraMaster = null;
		}
		if (self.pixeraBackup) {
			self.pixeraBackup.destroy();
			self.pixeraBackup = null;
		}
	}
}
module.exports = PixeraInstance
