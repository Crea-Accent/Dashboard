/** @format */

import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { ProgrammationVersionFolder, readVersionedProjectJson, resolveVersionFolder, writeVersionedProjectJson } from '@/lib/duotecnoVersions';

export const dynamic = 'force-dynamic';

function loadProjectsSettings() {
	const DATA_DIR = path.join(process.cwd(), 'data');
	const PROJECTS_PATH = path.join(DATA_DIR, 'projects.json');
	const raw = fs.readFileSync(PROJECTS_PATH, 'utf8');
	return JSON.parse(raw);
}

function readTextIfExists(filePath: string): string | null {
	try {
		if (fs.existsSync(filePath)) {
			return fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
		}
	} catch {
		// Ignore
	}
	return null;
}

function readJsonIfExists(filePath: string): any {
	const txt = readTextIfExists(filePath);
	if (!txt) return null;
	try {
		return JSON.parse(txt);
	} catch {
		return null;
	}
}

function parseNodeDatabaseTxt(txt: string): { nodes: any[] } {
	const nodes: any[] = [];
	const blocks = txt.split(/NODE=\d+;/i);
	for (const block of blocks) {
		const nodeAddrMatch = block.match(/bNodeAddress=(0x[0-9a-fA-F]+);/i);
		if (!nodeAddrMatch) continue;
		const nodeAddress = nodeAddrMatch[1].toLowerCase();
		const headerPart = block.split(/UNIT=\d+;/i)[0] || '';
		const nameMatch = headerPart.match(/szName=([^;\r\n]*);/i);
		const physMatch = headerPart.match(/ulPhysical=(0x[0-9a-fA-F]+);/i);
		const typeMatch = headerPart.match(/szNodeType=([^;\r\n]*);/i);
		const nrUnitsMatch = headerPart.match(/bNrOfUnits=(\d+);/i);
		const swMatch = headerPart.match(/szSoftwareVersion=([^;\r\n]*);/i);

		const unitBlocks = block.split(/UNIT=\d+;/i).slice(1);
		const units = unitBlocks.map((uBlock) => {
			const uName = uBlock.match(/szName=([^;\r\n]*);/i)?.[1] ?? '';
			const uAddrFull = uBlock.match(/bAddress=0x[0-9a-fA-F]+;(0x[0-9a-fA-F]+);/i)?.[1]?.toLowerCase() ?? '0x00';
			const uType = uBlock.match(/szUnitType=([^;\r\n]*);/i)?.[1]?.trim() ?? '';
			return {
				name: uName,
				nodeAddress,
				unitAddress: uAddrFull,
				unitTypeName: uType,
			};
		});

		nodes.push({
			nodeAddress,
			name: nameMatch?.[1] ?? '',
			physicalAddress: physMatch?.[1]?.toLowerCase() ?? '',
			nodeTypeName: typeMatch?.[1]?.trim() ?? 'Std. Node',
			numberOfUnits: nrUnitsMatch ? Number(nrUnitsMatch[1]) : units.length,
			softwareVersion: swMatch?.[1]?.trim() ?? '',
			units,
		});
	}
	return { nodes };
}

function parseScrmapMenuTxt(txt: string | null): number[] {
	if (!txt) return [];
	const funcs: number[] = [];
	for (const line of txt.split(/\r?\n/)) {
		const m = line.trim().match(/^Function=(\d+);?$/i);
		if (m) funcs.push(Number(m[1]));
	}
	return funcs;
}

function parseScrmapNamesTxt(txt: string | null): Record<number, string> {
	const map: Record<number, string> = {};
	if (!txt) return map;
	let curPage: number | null = null;
	for (const raw of txt.split(/\r?\n/)) {
		const line = raw.trim().replace(/;$/, '');
		const [k, v] = line.split('=');
		if (!k || v === undefined) continue;
		if (k.trim().toLowerCase() === 'page') {
			const p = parseInt(v.trim(), 10);
			curPage = Number.isNaN(p) ? null : p;
		} else if (k.trim().toLowerCase() === 'szname' && curPage !== null) {
			map[curPage] = v.trim();
		}
	}
	return map;
}

function parseScrmapAvroomTxt(txt: string | null) {
	const measures: Array<{ id: number; name: string; unit: string; registerAddress: number; decimals: number; icon: number }> = [];
	if (!txt) return measures;
	let cur: { id: number; name: string; unit: string; registerAddress: number; decimals: number; icon: number } | null = null;
	for (const raw of txt.split(/\r?\n/)) {
		const line = raw.trim().replace(/;$/, '');
		if (!line) continue;
		const idx = line.indexOf('=');
		if (idx < 0) continue;
		const k = line.slice(0, idx).trim();
		const v = line.slice(idx + 1).trim();
		if (k === 'SMAPUNITMEASUREROOM') {
			if (cur) measures.push(cur);
			cur = { id: parseInt(v, 10) || 0, name: '', unit: '', registerAddress: 0, decimals: 0, icon: 0 };
		} else if (k === 'SMAPAUDIOROOM') {
			if (cur) {
				measures.push(cur);
				cur = null;
			}
		} else if (cur) {
			if (k === 'szName') cur.name = v;
			else if (k === 'szMeasureUnit') cur.unit = v;
			else if (k === 'usRegisterAddress') cur.registerAddress = parseInt(v, 10) || 0;
			else if (k === 'bNrDecimals') cur.decimals = parseInt(v, 10) || 0;
			else if (k === 'bRefIcon') cur.icon = parseInt(v, 10) || 0;
		}
	}
	if (cur) measures.push(cur);
	return measures;
}

function readVersionPayload(clientDir: string, versions: ProgrammationVersionFolder[], selectedIndex: number, targetFolder: string | null) {
	// 1. Load versioned canbus setup (falls back to most recent body we already had)
	let canbusSetup: any = null;
	const canbusJson = readVersionedProjectJson(clientDir, versions, selectedIndex, 'canbus.json');
	if (canbusJson?.setup) {
		canbusSetup = canbusJson.setup;
	} else {
		const metaJson = readJsonIfExists(path.join(clientDir, 'metadata.json'));
		if (metaJson?.setup) canbusSetup = metaJson.setup;
	}

	const manualIps = readVersionedProjectJson(clientDir, versions, selectedIndex, 'ips.json') ?? [];
	const moodDescriptions: Record<string, string> = readVersionedProjectJson(clientDir, versions, selectedIndex, 'mood-descriptions.json') ?? {};

	if (!targetFolder) {
		return {
			latestFolder: null,
			canbusSetup,
			manualIps,
			moodDescriptions,
			moodConfigsByHex: {},
			nodeDatabase: null,
			nodeDbTxt: null,
			bindingTxt: null,
			nodeServices: null,
			triggersByHex: {},
			moodsByHex: {},
			ledTemplateTxt: null,
			ledsCfgByNode: {},
			cameras: null,
			screens: [],
		};
	}

	const configDir = path.join(targetFolder, 'Config');
	const configEntries = fs.existsSync(configDir) ? fs.readdirSync(configDir) : [];
	const findConfigFile = (predicate: (lowerName: string) => boolean): string | null => {
		const found = configEntries.find((name) => predicate(name.toLowerCase()));
		return found ? path.join(configDir, found) : null;
	};

	const nodeDbPath = findConfigFile((n) => n === 'nodedatabase.cache.json');
	const nodeDbTxtPath = findConfigFile((n) => n === 'nodedatabase.txt');
	const bindingPath = findConfigFile((n) => n === 'bindingconfiginfo.txt');
	const nodeServicesPath = findConfigFile((n) => n === 'projectnodeservices.json');
	const camerasPath = findConfigFile((n) => n === 'cameras.json');

	let nodeDatabase = nodeDbPath ? readJsonIfExists(nodeDbPath) : null;
	const nodeDbTxt = nodeDbTxtPath ? readTextIfExists(nodeDbTxtPath) : null;
	if (!nodeDatabase && nodeDbTxt) {
		nodeDatabase = parseNodeDatabaseTxt(nodeDbTxt);
	}
	const bindingTxt = bindingPath ? readTextIfExists(bindingPath) : null;
	const nodeServices = nodeServicesPath ? readJsonIfExists(nodeServicesPath) : null;
	let cameras = camerasPath ? readJsonIfExists(camerasPath) : null;
	const jsonDir = path.join(targetFolder, 'JSON');
	if (!cameras && fs.existsSync(jsonDir)) {
		try {
			for (const sub of fs.readdirSync(jsonDir, { withFileTypes: true })) {
				if (sub.isDirectory()) {
					const candidate = path.join(jsonDir, sub.name, 'cameras.json');
					const parsed = readJsonIfExists(candidate);
					if (parsed) {
						cameras = parsed;
						break;
					}
				}
			}
		} catch {
			// Ignore
		}
	}

	// Discover Touchscreen configurations from JSON/<hex>, Screenmaps/Scrmap_<hex>_*, Config/Images_<hex>, Data/TouchscreenIPAddress_<hex>.json
	const screens: any[] = [];
	if (fs.existsSync(jsonDir)) {
		const screenmapsDir = path.join(targetFolder, 'Screenmaps');
		const screenmapFiles = fs.existsSync(screenmapsDir) ? fs.readdirSync(screenmapsDir) : [];
		const dataDir = path.join(targetFolder, 'Data');
		const dataFiles = fs.existsSync(dataDir) ? fs.readdirSync(dataDir) : [];

		const findScreenmapFile = (lowerTarget: string) => {
			const match = screenmapFiles.find((f) => f.toLowerCase() === lowerTarget.toLowerCase());
			return match ? path.join(screenmapsDir, match) : null;
		};

		const findDataFile = (lowerTarget: string) => {
			const match = dataFiles.find((f) => f.toLowerCase() === lowerTarget.toLowerCase());
			return match ? path.join(dataDir, match) : null;
		};

		try {
			const subs = fs.readdirSync(jsonDir, { withFileTypes: true }).filter((d) => d.isDirectory() && /^[0-9a-f]{2}$/i.test(d.name));
			for (const sub of subs) {
				const hexLower = sub.name.toLowerCase();
				const nodeAddress = `0x${hexLower}`;
				const matchedNode = Array.isArray(nodeDatabase?.nodes) ? nodeDatabase.nodes.find((n: any) => String(n.nodeAddress || '').toLowerCase() === nodeAddress) : null;

				// Exclude Gateway nodes (like SB Ultra Kelder 0x11) so only actual LCD/Touchscreen nodes are included
				if (matchedNode && matchedNode.nodeTypeName && matchedNode.nodeTypeName !== 'LCD Node') {
					continue;
				}

				const subDir = path.join(jsonDir, sub.name);
				const homeMoods = readJsonIfExists(path.join(subDir, 'scrmap_home.json')) ?? [];
				const lights = readJsonIfExists(path.join(subDir, 'scrmap_0.json')) ?? [];
				const outlets = readJsonIfExists(path.join(subDir, 'scrmap_1.json')) ?? [];
				const virtuals = readJsonIfExists(path.join(subDir, 'scrmap_2.json')) ?? [];
				const climate = readJsonIfExists(path.join(subDir, 'scrmap_3.json')) ?? [];
				const motors = readJsonIfExists(path.join(subDir, 'scrmap_4.json')) ?? [];
				const audioUnits = readJsonIfExists(path.join(subDir, 'scrmap_5.json')) ?? [];
				const energy = readJsonIfExists(path.join(subDir, 'scrmap_11.json')) ?? [];
				const rooms = readJsonIfExists(path.join(subDir, 'rooms.json')) ?? [];
				const audioZones = readJsonIfExists(path.join(subDir, 'audio.json')) ?? [];
				const screenCameras = readJsonIfExists(path.join(subDir, 'cameras.json')) ?? cameras ?? [];

				const menuTxt = findScreenmapFile(`scrmap_${hexLower}_menu.txt`);
				const infoTxt = findScreenmapFile(`scrmap_${hexLower}_info.txt`);
				const namesTxt = findScreenmapFile(`scrmap_${hexLower}_names.txt`);
				const avroomTxt = findScreenmapFile(`scrmap_${hexLower}_avroom.txt`);

				const menuFunctions = parseScrmapMenuTxt(menuTxt ? readTextIfExists(menuTxt) : null);
				const roomPageNames = parseScrmapNamesTxt(namesTxt ? readTextIfExists(namesTxt) : null);
				const measures = parseScrmapAvroomTxt(avroomTxt ? readTextIfExists(avroomTxt) : null);
				const infoRaw = infoTxt ? readTextIfExists(infoTxt) : null;
				const startPageMatch = infoRaw?.match(/StartPage=(\d+);?/i);
				const startPage = startPageMatch ? Number(startPageMatch[1]) : 0;

				// Resolve IP address from Data/TouchscreenIPAddress_<HEX>.json or JSON/<hex>/touchscreens.json
				let ipAddress = '';
				let port = 8080;
				const tsIpFile = findDataFile(`touchscreenipaddress_${hexLower}.json`);
				if (tsIpFile) {
					const tsIpJson = readJsonIfExists(tsIpFile);
					if (tsIpJson?.LocalAddress?.Address) {
						ipAddress = String(tsIpJson.LocalAddress.Address);
						port = Number(tsIpJson.LocalAddress.Port) || 8080;
					}
				}
				if (!ipAddress) {
					const tsListJson = readJsonIfExists(path.join(subDir, 'touchscreens.json'));
					const nodeNum = parseInt(hexLower, 16);
					const entry = Array.isArray(tsListJson?.touchscreens) ? tsListJson.touchscreens.find((t: any) => Number(t.nodeAddress) === nodeNum) : null;
					if (entry?.ipAddress) {
						ipAddress = String(entry.ipAddress);
						port = Number(entry.port) || 8080;
					}
				}

				// Resolve available images in Config/Images_<hex>
				const imgFolderEntry = configEntries.find((e) => e.toLowerCase() === `images_${hexLower}`);
				let availableImages: string[] = [];
				if (imgFolderEntry) {
					try {
						const folderFullPath = path.join(configDir, imgFolderEntry);
						availableImages = fs.readdirSync(folderFullPath).filter((f) => {
							if (!/\.(png|jpg|jpeg|bmp|gif|webp)$/i.test(f)) return false;
							// Ignore 438/439-byte solid black placeholder mood*.png / mood*_on.png files
							if (/^mood\d+(_on)?\.png$/i.test(f)) {
								try {
									const st = fs.statSync(path.join(folderFullPath, f));
									if (st.size <= 442) return false;
								} catch {
									return false;
								}
							}
							return true;
						});
					} catch {
						// Ignore
					}
				}

				const rawNodeName = (matchedNode?.name || '').trim();
				const isDateLikeName = /^\d{6,8}$/.test(rawNodeName);
				const displayName =
					!rawNodeName || isDateLikeName ? (hexLower === 'fc' ? `Master Touchscreen${rawNodeName ? ` (${rawNodeName})` : ''}` : `Touchscreen ${nodeAddress.toUpperCase()}`) : rawNodeName;

				screens.push({
					nodeAddress,
					hexCode: hexLower,
					name: displayName,
					rawName: rawNodeName,
					physicalAddress: matchedNode?.physicalAddress || '',
					ipAddress,
					port,
					imageFolder: imgFolderEntry || null,
					availableImages,
					menuFunctions: menuFunctions.length > 0 ? menuFunctions : [8, 0, 1, 2, 3, 12, 4, 18],
					startPage,
					roomPageNames,
					measures,
					homeMoods,
					lights,
					outlets,
					virtuals,
					climate,
					motors,
					audioUnits,
					audioZones,
					energy,
					rooms,
					cameras: screenCameras,
				});
			}
		} catch {
			// Ignore screen discovery errors
		}
	}

	// Put 0xfc (Master Touchscreen) first
	screens.sort((a, b) => (a.hexCode === 'fc' ? -1 : b.hexCode === 'fc' ? 1 : a.hexCode.localeCompare(b.hexCode)));

	// Read TriggersActionsconfig_<hex>.json and MoodConfig_<hex>.txt for serverNodes
	const triggersByHex: Record<string, any> = {};
	const moodsByHex: Record<string, string> = {};
	if (Array.isArray(nodeServices?.serverNodes)) {
		for (const srvNode of nodeServices.serverNodes) {
			const hexCode = String(srvNode.logicalAddress || '')
				.trim()
				.toLowerCase()
				.replace(/^0x/, '')
				.padStart(2, '0');
			if (!hexCode) continue;

			const trigPath = findConfigFile((n) => n === `triggersactionsconfig_${hexCode}.json`);
			if (trigPath) {
				const trigJson = readJsonIfExists(trigPath);
				if (trigJson) triggersByHex[hexCode] = trigJson;
			}

			const moodPath = findConfigFile((n) => n === `moodconfig_${hexCode}.txt`);
			if (moodPath) {
				const moodTxt = readTextIfExists(moodPath);
				if (moodTxt) moodsByHex[hexCode] = moodTxt;
			}
		}
	}

	// Read LEDConfig template + ledscfg_<hex>.txt
	let ledTemplateTxt: string | null = null;
	const ledConfigDir = path.join(configDir, 'LEDConfig');
	if (fs.existsSync(ledConfigDir)) {
		try {
			const ledEntries = fs.readdirSync(ledConfigDir);
			const selFile = ledEntries.find((n) => n.toLowerCase() === 'ledconfigselectedtemplate.txt');
			let tplFile: string | undefined;
			if (selFile) {
				const selName = (readTextIfExists(path.join(ledConfigDir, selFile)) || '').trim().toLowerCase();
				if (selName) {
					tplFile = ledEntries.find((n) => n.toLowerCase() === `ledconfigtemplate,${selName}.txt`);
				}
			}
			if (!tplFile) {
				tplFile = ledEntries.find((n) => n.toLowerCase().startsWith('ledconfigtemplate,'));
			}
			if (tplFile) {
				ledTemplateTxt = readTextIfExists(path.join(ledConfigDir, tplFile));
			}
		} catch {
			// Ignore
		}
	}

	// Read MoodConfig_<hex>.json for all nodes in Config/
	const moodConfigsByHex: Record<string, any[]> = {};
	for (const name of configEntries) {
		const m = name.match(/^moodconfig_([0-9a-f]{2})\.json$/i);
		if (m) {
			const hex = m[1].toLowerCase();
			const parsed = readJsonIfExists(path.join(configDir, name));
			if (Array.isArray(parsed)) {
				moodConfigsByHex[hex] = parsed;
			}
		}
	}

	const ledsCfgByNode: Record<string, string> = {};
	for (const name of configEntries) {
		const match = name.match(/^ledscfg_([0-9a-f]{2})\.txt$/i);
		if (match) {
			const nodeKey = `0x${match[1].toLowerCase()}`;
			const txt = readTextIfExists(path.join(configDir, name));
			if (txt) ledsCfgByNode[nodeKey] = txt;
		}
	}

	return {
		latestFolder: targetFolder,
		canbusSetup,
		manualIps,
		moodDescriptions,
		moodConfigsByHex,
		nodeDatabase,
		nodeDbTxt,
		bindingTxt,
		nodeServices,
		triggersByHex,
		moodsByHex,
		ledTemplateTxt,
		ledsCfgByNode,
		cameras,
		screens,
	};
}

export async function GET(request: NextRequest) {
	try {
		const client = request.nextUrl.searchParams.get('client');
		const requestedVersion = request.nextUrl.searchParams.get('version');
		const imageParam = request.nextUrl.searchParams.get('image');

		if (!client) {
			return NextResponse.json({ error: 'Missing client' }, { status: 400 });
		}

		const settings = loadProjectsSettings();
		const clientDir = path.resolve(process.cwd(), settings.path, client);
		const progDir = path.join(clientDir, 'Programmation');

		const { versions, selected, latest, selectedIndex } = resolveVersionFolder(progDir, requestedVersion);

		let targetConfigRoot = selected?.configRoot ?? null;
		if (!targetConfigRoot && fs.existsSync(path.join(progDir, 'Config'))) {
			targetConfigRoot = progDir;
		}

		// Serve touchscreen images from Config/Images_<HEX>/<filename>
		if (imageParam) {
			if (!targetConfigRoot || imageParam.includes('..')) {
				return new NextResponse('Not found', { status: 404 });
			}
			const parts = imageParam.replace(/\\/g, '/').split('/').filter(Boolean);
			if (parts.length !== 2) {
				return new NextResponse('Invalid image path', { status: 400 });
			}
			const [reqFolder, reqFile] = parts;
			const configDir = path.join(targetConfigRoot, 'Config');
			if (!fs.existsSync(configDir)) {
				return new NextResponse('Not found', { status: 404 });
			}
			const folderMatch = fs.readdirSync(configDir).find((f) => f.toLowerCase() === reqFolder.toLowerCase());
			if (!folderMatch) {
				return new NextResponse('Not found', { status: 404 });
			}
			const folderPath = path.join(configDir, folderMatch);
			const fileMatch = fs.readdirSync(folderPath).find((f) => f.toLowerCase() === reqFile.toLowerCase());
			if (!fileMatch) {
				return new NextResponse('Not found', { status: 404 });
			}
			const fullImagePath = path.join(folderPath, fileMatch);
			const buf = fs.readFileSync(fullImagePath);
			return new NextResponse(buf, {
				headers: {
					'Content-Type': 'image/png',
					'Cache-Control': 'public, max-age=3600',
				},
			});
		}

		const payload = readVersionPayload(clientDir, versions, selectedIndex, targetConfigRoot);

		return NextResponse.json(
			{
				...payload,
				versions,
				selectedVersion: selected?.id ?? null,
				latestVersion: latest?.id ?? null,
			},
			{
				headers: {
					'Cache-Control': 'no-store, no-cache, must-revalidate',
				},
			}
		);
	} catch (error) {
		console.error('Error loading duotecno data:', error);
		return NextResponse.json({ error: 'Failed to load duotecno data' }, { status: 500 });
	}
}

export async function PATCH(request: NextRequest) {
	try {
		const body = await request.json();
		const client = String(body.client || '').trim();
		const requestedVersion = body.version ? String(body.version) : null;
		const key = String(body.key || '').trim();
		const description = typeof body.description === 'string' ? body.description.trim() : '';
		const batchUpdates = body.updates && typeof body.updates === 'object' ? (body.updates as Record<string, string>) : null;

		if (!client || (!key && !batchUpdates)) {
			return NextResponse.json({ error: 'Missing client or key/updates' }, { status: 400 });
		}

		const settings = loadProjectsSettings();
		const clientDir = path.resolve(process.cwd(), settings.path, client);
		const progDir = path.join(clientDir, 'Programmation');
		const { versions, selectedIndex } = resolveVersionFolder(progDir, requestedVersion);

		const existing: Record<string, string> = readVersionedProjectJson(clientDir, versions, selectedIndex, 'mood-descriptions.json') ?? {};
		const updated: Record<string, string> = { ...existing };

		if (batchUpdates) {
			for (const [k, v] of Object.entries(batchUpdates)) {
				const cleanKey = String(k || '').trim();
				if (!cleanKey) continue;
				const cleanVal = typeof v === 'string' ? v.trim() : '';
				if (cleanVal) {
					updated[cleanKey] = cleanVal;
				} else {
					delete updated[cleanKey];
				}
			}
		} else if (key) {
			if (description) {
				updated[key] = description;
			} else {
				delete updated[key];
			}
		}

		writeVersionedProjectJson(clientDir, versions, selectedIndex, 'mood-descriptions.json', updated, false);

		return NextResponse.json({ ok: true, moodDescriptions: updated });
	} catch (error) {
		console.error('Error saving mood description:', error);
		return NextResponse.json({ error: 'Failed to save mood description' }, { status: 500 });
	}
}
