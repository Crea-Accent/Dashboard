/** @format */

'use server';

// Smappee MQTT and Huawei Modbus TCP integrations have moved to Crea-Accent Studio (https://app.crea-accent.app).
export async function GET() {
	return Response.json({
		migrated: true,
		targetUrl: 'https://app.crea-accent.app',
		message: 'Smappee MQTT, Huawei Modbus TCP en FusionSolar zijn verplaatst naar Crea-Accent Studio.',
		mqtt: null,
		modbus: null,
	});
}
