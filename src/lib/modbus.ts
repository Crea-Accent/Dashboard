/** @format */

// Disabled: Huawei SDongle Modbus TCP (port 502) and FusionSolar monitoring have moved to Crea-Accent Studio (https://app.crea-accent.app).
declare global {
	// eslint-disable-next-line no-var
	var latestModbusData: null;
	var modbusStarted: boolean | undefined;
}

global.latestModbusData = null;
global.modbusStarted = false;

export {};
