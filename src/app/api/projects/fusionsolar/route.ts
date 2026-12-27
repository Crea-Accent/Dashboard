/** @format */

import { NextResponse } from 'next/server';

const STUDIO_URL = 'https://app.crea-accent.app';

// Disabled: Huawei FusionSolar Northbound API monitoring has moved to Crea-Accent Studio.
export async function POST() {
	return NextResponse.json({
		success: false,
		migrated: true,
		targetUrl: STUDIO_URL,
		error: 'De FusionSolar-koppeling is gestopt in het oude dashboard en verplaatst naar Crea-Accent Studio.',
	});
}
