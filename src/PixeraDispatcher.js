/*
  Fans every command out to all connected, non-decoupled Pixera connections (Master and, if
  configured, Backup). Reads instance.pixeraMaster/pixeraBackup fresh on every call, so it
  survives reconnects and runtime decouple/recouple toggles without being recreated.
*/
class PixeraDispatcher {
	constructor(instance) {
		this.instance = instance;
	}
	_connections() {
		const self = this.instance;
		return [self.pixeraMaster, self.pixeraBackup].filter(
			(c) => c && c.socket && c.commandsEnabled !== false
		);
	}
	send(id, method) {
		const connections = this._connections();
		if (connections.length === 0) {
			this.instance.log('debug', 'No active Pixera connections to send command to.');
		}
		for (const c of connections) {
			c.send(id, method);
		}
	}
	sendParams(id, method, params) {
		const connections = this._connections();
		if (connections.length === 0) {
			this.instance.log('debug', 'No active Pixera connections to send command to.');
		}
		for (const c of connections) {
			c.sendParams(id, method, params);
		}
	}
}
module.exports = PixeraDispatcher;
