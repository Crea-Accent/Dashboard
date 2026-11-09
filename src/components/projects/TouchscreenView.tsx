'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
	ChevronLeft,
	ChevronRight,
	Home,
	Lightbulb,
	Plug,
	Volume2,
	Thermometer,
	Blinds,
	Sparkles,
	LayoutGrid,
	Zap,
	Video,
	ArrowUp,
	ArrowDown,
	Square,
	Pencil,
	Check,
	Loader2,
	FileText,
} from 'lucide-react';
import Card from '../ui/Card';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

export type ScreenUnitRef = {
	nodeaddress: number;
	unitaddress: number;
	name: string;
	friendlyName?: string;
	type: number;
};

export type ScreenHomeMood = {
	id: number;
	name: string;
	friendlyName?: string;
	unitshort?: ScreenUnitRef;
	unitlong?: ScreenUnitRef;
	unitfeedback?: ScreenUnitRef;
};

export type ScreenRoom = {
	roomnr: number;
	roomname: string;
	startpage?: boolean;
	sensorunit?: ScreenUnitRef;
	units?: ScreenUnitRef[];
};

export type ScreenData = {
	nodeAddress: string;
	hexCode: string;
	name: string;
	rawName?: string;
	physicalAddress?: string;
	ipAddress?: string;
	port?: number;
	imageFolder: string | null;
	availableImages: string[];
	menuFunctions: number[];
	startPage: number;
	roomPageNames: Record<number, string>;
	measures: Array<{ id: number; name: string; unit: string; registerAddress: number; decimals: number; icon: number }>;
	homeMoods: ScreenHomeMood[];
	lights: ScreenUnitRef[];
	outlets: ScreenUnitRef[];
	virtuals: ScreenUnitRef[];
	climate: ScreenUnitRef[];
	motors: ScreenUnitRef[];
	audioUnits: ScreenUnitRef[];
	audioZones: any[];
	energy: ScreenUnitRef[];
	rooms: ScreenRoom[];
	cameras: any;
};

type EditingMoodTarget = {
	key: string;
	secondaryKey?: string;
	slotId?: number;
	title: string;
	defaultName?: string;
	imageName?: string | null;
	onImageName?: string | null;
	unitshort?: ScreenUnitRef;
	unitlong?: ScreenUnitRef;
	unitfeedback?: ScreenUnitRef;
};

export function toHexAddr(nodeNum?: number, unitNum?: number): string {
	if (nodeNum === undefined || unitNum === undefined) return '';
	const n = `0x${Number(nodeNum).toString(16).toLowerCase().padStart(2, '0')}`;
	const u = `0x${Number(unitNum).toString(16).toLowerCase().padStart(2, '0')}`;
	return `${n};${u}`;
}

function decodeDuotecnoMoodMsg(msg: string): { label: string; badgeClass: string } {
	const upper = (msg || '').trim().toUpperCase();
	if (upper.startsWith('A20203') && upper.length >= 8) {
		const hexVal = upper.slice(6, 8);
		const rawVal = parseInt(hexVal, 16);
		const pct = Number.isNaN(rawVal) ? 100 : rawVal >= 99 ? 100 : rawVal;
		return {
			label: `Dimmer ON (${pct}%)`,
			badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
		};
	}
	if (upper === 'A2020400' || upper === 'A20105') {
		return {
			label: 'Dimmer OFF (0%)',
			badgeClass: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30',
		};
	}
	if (upper === 'A2020401' || upper === 'A20106') {
		return {
			label: 'Dimmer ON',
			badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
		};
	}
	if (upper === 'A3020101') {
		return {
			label: 'Switch ON',
			badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
		};
	}
	if (upper === 'A3020100') {
		return {
			label: 'Switch OFF',
			badgeClass: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30',
		};
	}
	if (upper.startsWith('A60203')) {
		return {
			label: 'Trigger Sub-Mood / Virtual',
			badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30',
		};
	}
	if (upper === 'A6020401') {
		return {
			label: 'Virtual State TRUE',
			badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30',
		};
	}
	if (upper === 'A6020400') {
		return {
			label: 'Virtual State FALSE',
			badgeClass: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30',
		};
	}
	if (upper === 'B60104') {
		return {
			label: 'Screen / Motor UP (/\\)',
			badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30',
		};
	}
	if (upper === 'B60105') {
		return {
			label: 'Screen / Motor DOWN (\\/)',
			badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30',
		};
	}
	if (upper === 'B60103') {
		return {
			label: 'Screen / Motor STOP ([x])',
			badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
		};
	}
	if (upper === '9F020501') {
		return {
			label: 'Audio ON',
			badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
		};
	}
	if (upper === '9F020500') {
		return {
			label: 'Audio OFF',
			badgeClass: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30',
		};
	}
	if (upper.startsWith('9F030C') && upper.length >= 10) {
		const dest = parseInt(upper.slice(6, 8), 16);
		const vol = parseInt(upper.slice(8, 10), 16);
		return {
			label: `Audio Dest #${dest + 1} Vol ${vol}%`,
			badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
		};
	}
	if (upper.startsWith('9F0301') && upper.length >= 10) {
		const dest = parseInt(upper.slice(6, 8), 16);
		const src = parseInt(upper.slice(8, 10), 16);
		return {
			label: `Audio Dest #${dest + 1} Source #${src + 1}`,
			badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
		};
	}
	if (upper.startsWith('AD030300')) {
		const code = parseInt(upper.slice(8), 16);
		return {
			label: `IR Command #${Number.isNaN(code) ? upper.slice(8) : code}`,
			badgeClass: 'bg-pink-500/15 text-pink-600 dark:text-pink-400 border-pink-500/30',
		};
	}
	if (upper.startsWith('CA04')) {
		return {
			label: `Climate / HVAC (${upper})`,
			badgeClass: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30',
		};
	}
	return {
		label: `Command ${upper}`,
		badgeClass: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30',
	};
}

const MENU_FUNCTION_META: Record<
	number,
	{
		label: string;
		shortLabel: string;
	}
> = {
	8: { label: 'Home', shortLabel: 'Home' },
	20: { label: 'Energy & Measurements', shortLabel: 'Energy' },
	0: { label: 'Lighting', shortLabel: 'Lights' },
	1: { label: 'Switched Outlets', shortLabel: 'Outlets' },
	4: { label: 'Audio', shortLabel: 'Audio' },
	12: { label: 'Climate & Sensors', shortLabel: 'Climate' },
	3: { label: 'Motors & Screens', shortLabel: 'Screens' },
	2: { label: 'Moods & Virtuals', shortLabel: 'Moods' },
	18: { label: 'Rooms', shortLabel: 'Rooms' },
	14: { label: 'Cameras', shortLabel: 'Cameras' },
};

function renderDockSvgIcon(funcId: number) {
	switch (funcId) {
		case 8: // Home (House)
			return (
				<svg viewBox="0 0 48 48" className="w-8 h-8 sm:w-9 sm:h-9 fill-white">
					<path d="M24 8L6 24h6v16h9V29h6v11h9V24h6L24 8z" />
				</svg>
			);
		case 20: // Energy (Chart + Lightning)
			return (
				<svg viewBox="0 0 48 48" className="w-8 h-8 sm:w-9 sm:h-9 stroke-white fill-none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
					<path d="M8 8v32h32" />
					<rect x="13" y="28" width="4" height="12" fill="white" stroke="none" />
					<rect x="20" y="24" width="4" height="16" fill="white" stroke="none" />
					<rect x="27" y="20" width="4" height="20" fill="white" stroke="none" />
					<rect x="34" y="25" width="4" height="15" fill="white" stroke="none" />
					<path d="M12 23l7-5 7 3 10-8" />
					<path d="M24 6l-4 7h5l-2 6 7-8h-5l3-5z" fill="white" stroke="none" />
				</svg>
			);
		case 0: // Lights (Lightbulb)
			return (
				<svg viewBox="0 0 48 48" className="w-8 h-8 sm:w-9 sm:h-9 stroke-white fill-none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
					<path d="M18 33c-3.5-2.5-6-6.5-6-11a12 12 0 1124 0c0 4.5-2.5 8.5-6 11l-1 4H19l-1-4z" />
					<line x1="19" y1="40" x2="29" y2="40" />
					<line x1="21" y1="43" x2="27" y2="43" />
				</svg>
			);
		case 1: // Switched Outlets (EU Wall Socket)
			return (
				<svg viewBox="0 0 48 48" className="w-8 h-8 sm:w-9 sm:h-9 stroke-white fill-none" strokeWidth="2.5">
					<rect x="8" y="8" width="32" height="32" rx="3" />
					<circle cx="24" cy="24" r="11" />
					<circle cx="19" cy="24" r="2" fill="white" stroke="none" />
					<circle cx="29" cy="24" r="2" fill="white" stroke="none" />
					<line x1="24" y1="13" x2="24" y2="16" />
					<line x1="24" y1="32" x2="24" y2="35" />
				</svg>
			);
		case 4: // Audio (Speaker)
			return (
				<svg viewBox="0 0 48 48" className="w-8 h-8 sm:w-9 sm:h-9 fill-white">
					<path d="M12 6h24a2 2 0 012 2v32a2 2 0 01-2 2H12a2 2 0 01-2-2V8a2 2 0 012-2zm12 6a4 4 0 100 8 4 4 0 000-8zm0 12a8 8 0 100 16 8 8 0 000-16zm0 4a4 4 0 110 8 4 4 0 010-8z" />
				</svg>
			);
		case 12: // Climate (Thermometer)
			return (
				<svg viewBox="0 0 48 48" className="w-8 h-8 sm:w-9 sm:h-9 stroke-white fill-none" strokeWidth="2.5" strokeLinecap="round">
					<path d="M20 11a4 4 0 118 0v17.5a7 7 0 11-8 0V11z" />
					<circle cx="24" cy="34" r="3.5" fill="white" stroke="none" />
					<line x1="24" y1="18" x2="24" y2="32" strokeWidth="3" />
					<line x1="31" y1="14" x2="34" y2="14" />
					<line x1="31" y1="19" x2="35" y2="19" />
					<line x1="31" y1="24" x2="34" y2="24" />
				</svg>
			);
		case 3: // Motors / Screens
			return <Blinds className="w-8 h-8 sm:w-9 sm:h-9 text-white" />;
		case 2: // Moods / Virtuals
			return <Sparkles className="w-8 h-8 sm:w-9 sm:h-9 text-white" />;
		case 18: // Rooms
			return <LayoutGrid className="w-8 h-8 sm:w-9 sm:h-9 text-white" />;
		case 14: // Cameras
			return <Video className="w-8 h-8 sm:w-9 sm:h-9 text-white" />;
		default:
			return <Home className="w-8 h-8 sm:w-9 sm:h-9 text-white" />;
	}
}

export default function TouchscreenView({
	client,
	version,
	screens,
	dimVirtualStates,
	onToggleVirtual,
	onTriggerAddress,
	getBindingsForAddress,
	moodDescriptions = {},
	onMoodDescriptionsChange,
	moodConfigsByHex = {},
	unitByAddress,
}: {
	client: string;
	version?: string;
	screens: ScreenData[];
	dimVirtualStates: Record<string, boolean>;
	onToggleVirtual: (addr: string, e?: React.MouseEvent) => void;
	onTriggerAddress: (addr: string, label: string, e?: React.MouseEvent) => { triggered: boolean; message?: string };
	getBindingsForAddress: (addr: string) => any[];
	moodDescriptions?: Record<string, string>;
	onMoodDescriptionsChange?: (updated: Record<string, string>) => void;
	moodConfigsByHex?: Record<string, any[]>;
	unitByAddress?: Map<string, { name: string; nodeName: string; unitTypeName: string }>;
}) {
	const [selectedScreenIdx, setSelectedScreenIdx] = useState(0);
	const screen = screens[selectedScreenIdx] || screens[0];

	const [activeFunc, setActiveFunc] = useState<number>(8);
	const [dockPage, setDockPage] = useState(0);
	const [homePage, setHomePage] = useState(0);
	const [selectedRoomIdx, setSelectedRoomIdx] = useState(0);
	const [activeTiles, setActiveTiles] = useState<Record<string, boolean>>({});
	const [lastActionBanner, setLastActionBanner] = useState<string | null>(null);
	const [now, setNow] = useState<Date>(() => new Date());

	// Mood Description Modal state
	const [editingMood, setEditingMood] = useState<EditingMoodTarget | null>(null);
	const [draftDescription, setDraftDescription] = useState('');
	const [draftOnDescription, setDraftOnDescription] = useState('');
	const [savingDescription, setSavingDescription] = useState(false);

	useEffect(() => {
		const timer = setInterval(() => setNow(new Date()), 15000);
		return () => clearInterval(timer);
	}, []);

	useEffect(() => {
		setActiveFunc(8);
		setDockPage(0);
		setHomePage(0);
		setSelectedRoomIdx(0);
	}, [selectedScreenIdx]);

	const imageUrl = (fileName: string) => {
		if (!screen?.imageFolder) return '';
		const vParam = version ? `&version=${encodeURIComponent(version)}` : '';
		return `/api/projects/duotecno?client=${encodeURIComponent(client)}${vParam}&image=${encodeURIComponent(`${screen.imageFolder}/${fileName}`)}`;
	};

	const imageSet = useMemo(() => {
		const s = new Set<string>();
		for (const f of screen?.availableImages || []) {
			s.add(f.toLowerCase());
		}
		return s;
	}, [screen]);

	const hasImage = (fileName: string) => imageSet.has(fileName.toLowerCase());

	// Map slotId (0..59) -> ScreenHomeMood
	const homeMoodBySlot = useMemo(() => {
		const map = new Map<number, ScreenHomeMood>();
		for (const m of screen?.homeMoods || []) {
			if (typeof m.id === 'number') {
				map.set(m.id, m);
			}
		}
		return map;
	}, [screen]);

	// On the physical Duotecno touchscreen, the main page (Home Moods) always has 3 pages, each with 20 slots (0..19, 20..39, 40..59)
	const activeHomePages = [0, 1, 2];
	const currentHomePageNum = activeHomePages[homePage] ?? 0;
	const currentHomePageSlotBase = currentHomePageNum * 20;
	const currentHomePageSlotCount = 20;

	const dockPagesCount = Math.max(1, Math.ceil((screen?.menuFunctions?.length || 1) / 6));
	const visibleDockFunctions = (screen?.menuFunctions || [8]).slice(dockPage * 6, dockPage * 6 + 6);

	if (!screen) return null;

	const getMoodDescription = (slotKey: string, unitAddr?: string): string => {
		if (moodDescriptions[slotKey]) return moodDescriptions[slotKey];
		if (unitAddr && moodDescriptions[unitAddr]) return moodDescriptions[unitAddr];
		return '';
	};

	const getMoodOnDescription = (slotKey: string, unitAddr?: string): string => {
		const onSlotKey = `${slotKey}:on`;
		if (moodDescriptions[onSlotKey]) return moodDescriptions[onSlotKey];
		if (unitAddr && moodDescriptions[`${unitAddr}:on`]) return moodDescriptions[`${unitAddr}:on`];
		return '';
	};

	const resolveMoodName = (mood?: ScreenHomeMood, slotId?: number): string => {
		const primaryUnit = mood?.unitshort || mood?.unitfeedback || mood?.unitlong;
		const shortAddr = toHexAddr(mood?.unitshort?.nodeaddress, mood?.unitshort?.unitaddress);
		const fdbkAddr = toHexAddr(mood?.unitfeedback?.nodeaddress, mood?.unitfeedback?.unitaddress);
		const unitMeta = (shortAddr ? unitByAddress?.get(shortAddr) : undefined) || (fdbkAddr ? unitByAddress?.get(fdbkAddr) : undefined);
		const raw = mood?.friendlyName || primaryUnit?.friendlyName || (unitMeta as any)?.friendlyName || primaryUnit?.name || unitMeta?.name || mood?.name || '';
		const clean = raw.replace(/^,+/, '').trim();
		return clean || (slotId !== undefined ? `Mood #${slotId}` : '');
	};

	const openMoodEditor = (target: EditingMoodTarget, e?: React.MouseEvent) => {
		e?.stopPropagation();
		const currentDesc = getMoodDescription(target.key, target.secondaryKey);
		const currentOnDesc = getMoodOnDescription(target.key, target.secondaryKey);
		setEditingMood(target);
		setDraftDescription(currentDesc);
		setDraftOnDescription(currentOnDesc);
	};

	const handleSaveDescription = async (clearAll = false) => {
		if (!editingMood) return;
		const descToSave = clearAll ? '' : draftDescription.trim();
		const onDescToSave = clearAll ? '' : draftOnDescription.trim();
		setSavingDescription(true);
		try {
			const updates: Record<string, string> = {
				[editingMood.key]: descToSave,
			};
			if (editingMood.onImageName) {
				updates[`${editingMood.key}:on`] = onDescToSave;
			}
			if (editingMood.secondaryKey && !editingMood.title.includes('---')) {
				updates[editingMood.secondaryKey] = descToSave;
				if (editingMood.onImageName) {
					updates[`${editingMood.secondaryKey}:on`] = onDescToSave;
				}
			}

			const res = await fetch('/api/projects/duotecno', {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					client,
					version,
					updates,
				}),
			});
			if (res.ok) {
				const data = await res.json();
				const nextMap = data.moodDescriptions ?? { ...moodDescriptions };
				onMoodDescriptionsChange?.(nextMap);
				setEditingMood(null);
			}
		} catch (err) {
			console.error('Failed to save mood description:', err);
		} finally {
			setSavingDescription(false);
		}
	};

	// Resolve programmed MoodConfig steps for a given ScreenUnitRef (with 1-level sub-mood expansion)
	const getMoodConfigSteps = (
		unitRef?: ScreenUnitRef
	): Array<{
		delay: number;
		msg: string;
		targetAddr: string;
		targetName: string;
		targetNodeName: string;
		label: string;
		badgeClass: string;
		subCount: number;
	}> => {
		if (!unitRef) return [];
		const nodeHex = Number(unitRef.nodeaddress).toString(16).toLowerCase().padStart(2, '0');
		const list = moodConfigsByHex[nodeHex];
		if (!Array.isArray(list)) return [];
		const entry = list.find((m: any) => Number(m.id) === Number(unitRef.unitaddress));
		if (!entry || !Array.isArray(entry.data)) return [];

		return entry.data.map((step: any) => {
			const targetAddr = toHexAddr(step.nodeAddress, step.unitAddress);
			const unitMeta = unitByAddress?.get(targetAddr);
			const decoded = decodeDuotecnoMoodMsg(step.msg);

			// If this step triggers a sub-mood (A6020300), find the sub-mood's name and step count
			const subNodeHex = Number(step.nodeAddress).toString(16).toLowerCase().padStart(2, '0');
			const subMoodEntry = moodConfigsByHex[subNodeHex]?.find((m: any) => Number(m.id) === Number(step.unitAddress));
			const subCount = Array.isArray(subMoodEntry?.data) ? subMoodEntry.data.length : 0;

			return {
				delay: Number(step.delay) || 0,
				msg: String(step.msg || ''),
				targetAddr,
				targetName: unitMeta?.name || subMoodEntry?.name || targetAddr,
				targetNodeName: unitMeta?.nodeName || '',
				label: decoded.label,
				badgeClass: decoded.badgeClass,
				subCount,
			};
		});
	};

	const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
	const dateStr = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

	const handleUnitPress = (unitRef: ScreenUnitRef | undefined, mode: 'short' | 'long', slotKey?: string, e?: React.MouseEvent) => {
		e?.stopPropagation();
		if (!unitRef) return;
		const addr = toHexAddr(unitRef.nodeaddress, unitRef.unitaddress);
		if (!addr || addr === '0xff;0xff') return;

		if (slotKey) {
			setActiveTiles((prev) => ({ ...prev, [slotKey]: mode === 'short' ? !prev[slotKey] : false }));
		}

		// Also toggle dim virtual if this address controls switch dimming
		onToggleVirtual(addr, e);

		const res = onTriggerAddress(addr, unitRef.name || addr, e);
		const bindings = getBindingsForAddress(addr);
		const outSummary = bindings
			.flatMap((b: any) => (b.outputs || []).map((o: any) => (o.unitInfo || '').split('Unit: ').pop()?.replace(/^,/, '').trim()))
			.filter(Boolean)
			.join(', ');

		setLastActionBanner(`${mode === 'long' ? 'Long press' : 'Pressed'} "${unitRef.name}" (${addr})${res.triggered ? ` — ${res.message}` : ''}${outSummary ? ` → [${outSummary}]` : ''}`);
	};

	const renderUnitListPanel = (title: string, items: ScreenUnitRef[], icon: React.ReactNode, allowExplain = false) => {
		return (
			<div className="flex flex-col h-full bg-white/95 text-zinc-900 rounded-sm overflow-hidden border border-zinc-300">
				<div className="flex items-center justify-between px-3 py-2 bg-[#9fa4a8] text-white font-semibold text-xs uppercase tracking-wider shrink-0">
					<span className="flex items-center gap-1.5">
						{icon}
						{title} ({items.length})
					</span>
					<button type="button" onClick={() => setActiveFunc(8)} className="px-2 py-0.5 rounded bg-black/20 hover:bg-black/30 text-[10px] font-medium cursor-pointer">
						Back to Home
					</button>
				</div>
				<div className="flex-1 overflow-y-auto divide-y divide-zinc-200 p-1.5">
					{items.length === 0 ? (
						<div className="py-12 text-center text-xs text-zinc-500">No units configured in this screenmap.</div>
					) : (
						items.map((u, idx) => {
							const addr = toHexAddr(u.nodeaddress, u.unitaddress);
							const tileKey = `unit-${addr}-${idx}`;
							const isOn = Boolean(activeTiles[tileKey] || dimVirtualStates[addr]);
							const isMotor = u.type === 8;
							const isSensor = u.type === 4;
							const desc = allowExplain ? getMoodDescription(addr) : '';

							return (
								<div
									key={tileKey}
									onClick={(e) => !isSensor && handleUnitPress(u, 'short', tileKey, e)}
									className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded transition-colors ${
										isSensor ? 'cursor-default' : 'cursor-pointer hover:bg-zinc-100 active:bg-zinc-200'
									} ${isOn ? 'bg-amber-500/10' : ''}`}
								>
									<div className="min-w-0 flex-1">
										<div className="text-xs font-semibold text-zinc-800 truncate">{u.name || addr}</div>
										<div className="text-[10px] font-mono text-zinc-500">{addr}</div>
										{desc && <div className="text-[11px] text-zinc-600 italic mt-0.5 line-clamp-2">{desc}</div>}
									</div>
									<div className="flex items-center gap-1.5 shrink-0">
										{allowExplain && (
											<button
												type="button"
												onClick={(e) =>
													openMoodEditor(
														{
															key: addr,
															title: u.name || addr,
															unitshort: u,
														},
														e
													)
												}
												title={desc ? `Edit description: ${desc}` : 'Add mood description'}
												className={`p-1.5 rounded transition-colors cursor-pointer ${
													desc ? 'bg-amber-500/20 text-amber-700 hover:bg-amber-500/30' : 'bg-zinc-200 text-zinc-600 hover:bg-zinc-300'
												}`}
											>
												<Pencil size={11} />
											</button>
										)}
										{isMotor ? (
											<div className="flex items-center gap-1 shrink-0">
												<button
													type="button"
													onClick={(e) => handleUnitPress(u, 'short', `${tileKey}-up`, e)}
													className="p-1 rounded bg-zinc-200 hover:bg-zinc-300 text-zinc-700"
													title="Up / Open"
												>
													<ArrowUp size={12} />
												</button>
												<button
													type="button"
													onClick={(e) => handleUnitPress(u, 'long', `${tileKey}-stop`, e)}
													className="p-1 rounded bg-zinc-200 hover:bg-zinc-300 text-zinc-700"
													title="Stop"
												>
													<Square size={10} />
												</button>
												<button
													type="button"
													onClick={(e) => handleUnitPress(u, 'short', `${tileKey}-dn`, e)}
													className="p-1 rounded bg-zinc-200 hover:bg-zinc-300 text-zinc-700"
													title="Down / Close"
												>
													<ArrowDown size={12} />
												</button>
											</div>
										) : isSensor ? (
											<span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-700 font-mono text-[11px] font-semibold">Sensor</span>
										) : (
											<span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${isOn ? 'bg-emerald-500 text-white' : 'bg-zinc-200 text-zinc-600'}`}>
												{isOn ? 'ON' : 'OFF'}
											</span>
										)}
									</div>
								</div>
							);
						})
					)}
				</div>
			</div>
		);
	};

	const renderRightPanelContent = () => {
		if (activeFunc === 0) return renderUnitListPanel('Lighting', screen.lights || [], <Lightbulb size={14} />);
		if (activeFunc === 1) return renderUnitListPanel('Switched Outlets', screen.outlets || [], <Plug size={14} />);
		if (activeFunc === 2) return renderUnitListPanel('Moods & Virtuals', screen.virtuals || [], <Sparkles size={14} />, true);
		if (activeFunc === 3) return renderUnitListPanel('Screens & Motors', screen.motors || [], <Blinds size={14} />);
		if (activeFunc === 12) return renderUnitListPanel('Climate & Sensors', screen.climate || [], <Thermometer size={14} />);
		if (activeFunc === 20) {
			const measureItems =
				screen.measures && screen.measures.length > 0
					? screen.measures
					: (screen.energy || []).map((e, i) => ({
							id: i,
							name: e.name,
							unit: 'kWh',
							registerAddress: e.unitaddress,
							decimals: 0,
							icon: 0,
						}));
			return (
				<div className="flex flex-col h-full bg-white/95 text-zinc-900 rounded-sm overflow-hidden border border-zinc-300">
					<div className="flex items-center justify-between px-3 py-2 bg-[#9fa4a8] text-white font-semibold text-xs uppercase tracking-wider shrink-0">
						<span className="flex items-center gap-1.5">
							<Zap size={14} />
							Energy & Meters ({measureItems.length})
						</span>
						<button type="button" onClick={() => setActiveFunc(8)} className="px-2 py-0.5 rounded bg-black/20 hover:bg-black/30 text-[10px] font-medium cursor-pointer">
							Back to Home
						</button>
					</div>
					<div className="flex-1 overflow-y-auto divide-y divide-zinc-200 p-2">
						{measureItems.map((m, idx) => (
							<div key={idx} className="flex items-center justify-between py-2 px-2">
								<div>
									<div className="text-xs font-semibold text-zinc-800">{m.name}</div>
									<div className="text-[10px] text-zinc-500 font-mono">Register #{m.registerAddress}</div>
								</div>
								<span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 font-mono text-xs font-bold">{m.unit || 'kWh'}</span>
							</div>
						))}
					</div>
				</div>
			);
		}
		if (activeFunc === 4) {
			const zones = screen.audioZones || [];
			return (
				<div className="flex flex-col h-full bg-white/95 text-zinc-900 rounded-sm overflow-hidden border border-zinc-300">
					<div className="flex items-center justify-between px-3 py-2 bg-[#9fa4a8] text-white font-semibold text-xs uppercase tracking-wider shrink-0">
						<span className="flex items-center gap-1.5">
							<Volume2 size={14} />
							Audio Zones ({zones.length})
						</span>
						<button type="button" onClick={() => setActiveFunc(8)} className="px-2 py-0.5 rounded bg-black/20 hover:bg-black/30 text-[10px] font-medium cursor-pointer">
							Back to Home
						</button>
					</div>
					<div className="flex-1 overflow-y-auto divide-y divide-zinc-200 p-2 space-y-2">
						{zones.map((z: any, idx: number) => (
							<div key={idx} className="p-2 rounded bg-zinc-50 border border-zinc-200 space-y-1.5">
								<div className="flex items-center justify-between">
									<span className="text-xs font-bold text-zinc-800">{z.name}</span>
									<span className="text-[10px] font-mono text-zinc-500">{toHexAddr(z.nodeaddress, z.unitaddress)}</span>
								</div>
								{Array.isArray(z.destinations) &&
									z.destinations.map((d: any, dIdx: number) => (
										<div key={dIdx} className="text-[11px] text-zinc-700 pl-2 border-l-2 border-zinc-300 space-y-1">
											<div className="font-medium">
												{d.name} <span className="text-zinc-400">(Max {d.maxvolume}%)</span>
											</div>
											{Array.isArray(d.sources) && d.sources.length > 0 && (
												<div className="flex flex-wrap gap-1">
													{d.sources.map((s: any, sIdx: number) => (
														<span key={sIdx} className="px-1.5 py-0.5 rounded bg-zinc-200 text-zinc-700 text-[10px]">
															{s.name}
														</span>
													))}
												</div>
											)}
										</div>
									))}
							</div>
						))}
					</div>
				</div>
			);
		}
		if (activeFunc === 18) {
			const rooms = screen.rooms || [];
			const currentRoom = rooms[selectedRoomIdx] || rooms[0];
			return (
				<div className="flex flex-col h-full bg-white/95 text-zinc-900 rounded-sm overflow-hidden border border-zinc-300">
					<div className="flex items-center justify-between px-3 py-2 bg-[#9fa4a8] text-white font-semibold text-xs uppercase tracking-wider shrink-0">
						<span className="flex items-center gap-1.5">
							<LayoutGrid size={14} />
							Rooms ({rooms.length})
						</span>
						<button type="button" onClick={() => setActiveFunc(8)} className="px-2 py-0.5 rounded bg-black/20 hover:bg-black/30 text-[10px] font-medium cursor-pointer">
							Back to Home
						</button>
					</div>
					<div className="flex flex-wrap gap-1 p-1.5 bg-zinc-100 border-b border-zinc-200 shrink-0 max-h-24 overflow-y-auto">
						{rooms.map((r, rIdx) => (
							<button
								key={r.roomnr ?? rIdx}
								type="button"
								onClick={() => setSelectedRoomIdx(rIdx)}
								className={`px-2 py-1 rounded text-[10px] font-semibold transition-colors cursor-pointer ${
									rIdx === selectedRoomIdx ? 'bg-zinc-800 text-white' : 'bg-white text-zinc-700 hover:bg-zinc-200 border border-zinc-300'
								}`}
							>
								{r.roomname}
							</button>
						))}
					</div>
					<div className="flex-1 overflow-y-auto divide-y divide-zinc-200 p-1.5">
						{(currentRoom?.units || []).map((u, uIdx) => {
							const addr = toHexAddr(u.nodeaddress, u.unitaddress);
							const tileKey = `room-${currentRoom.roomnr}-${addr}-${uIdx}`;
							const isOn = Boolean(activeTiles[tileKey] || dimVirtualStates[addr]);
							return (
								<div
									key={tileKey}
									onClick={(e) => handleUnitPress(u, 'short', tileKey, e)}
									className="flex items-center justify-between gap-2 px-2.5 py-1.5 hover:bg-zinc-100 cursor-pointer rounded"
								>
									<div className="min-w-0">
										<div className="text-xs font-medium text-zinc-800 truncate">{u.name}</div>
										<div className="text-[10px] font-mono text-zinc-500">{addr}</div>
									</div>
									<span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${isOn ? 'bg-emerald-500 text-white' : 'bg-zinc-200 text-zinc-600'}`}>
										{isOn ? 'ON' : 'ACT'}
									</span>
								</div>
							);
						})}
					</div>
				</div>
			);
		}
		if (activeFunc === 14) {
			const cams = Array.isArray(screen.cameras) ? screen.cameras : screen.cameras?.cameras || [];
			return (
				<div className="flex flex-col h-full bg-white/95 text-zinc-900 rounded-sm overflow-hidden border border-zinc-300">
					<div className="flex items-center justify-between px-3 py-2 bg-[#9fa4a8] text-white font-semibold text-xs uppercase tracking-wider shrink-0">
						<span className="flex items-center gap-1.5">
							<Video size={14} />
							Cameras ({cams.length})
						</span>
						<button type="button" onClick={() => setActiveFunc(8)} className="px-2 py-0.5 rounded bg-black/20 hover:bg-black/30 text-[10px] font-medium cursor-pointer">
							Back to Home
						</button>
					</div>
					<div className="flex-1 overflow-y-auto divide-y divide-zinc-200 p-2">
						{cams.length === 0 ? (
							<div className="py-12 text-center text-xs text-zinc-500">No cameras configured.</div>
						) : (
							cams.map((c: any, idx: number) => (
								<div key={idx} className="py-2 px-2 space-y-0.5">
									<div className="text-xs font-semibold text-zinc-800">{c.name || `Camera #${idx + 1}`}</div>
									<div className="text-[10px] font-mono text-zinc-500 break-all">{c.url || c.ip || JSON.stringify(c)}</div>
								</div>
							))
						)}
					</div>
				</div>
			);
		}

		// Default: Home (Function = 8) -> 3 pages, each with 20 slots (2 columns x 10 rows, 5 rows visible at a time, vertically scrollable)
		return (
			<div className="flex flex-col h-full justify-between min-h-0">
				<div key={`home-page-${screen.hexCode}-${currentHomePageNum}`} className="flex-1 min-h-0 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-transparent">
					<div className="grid grid-cols-2 gap-2">
						{Array.from({ length: currentHomePageSlotCount }, (_, idx) => {
							const slotId = currentHomePageSlotBase + idx;
							const mood = homeMoodBySlot.get(slotId);
							const shortAddr = toHexAddr(mood?.unitshort?.nodeaddress, mood?.unitshort?.unitaddress);
							const longAddr = toHexAddr(mood?.unitlong?.nodeaddress, mood?.unitlong?.unitaddress);
							const fdbkAddr = toHexAddr(mood?.unitfeedback?.nodeaddress, mood?.unitfeedback?.unitaddress);
							const tileKey = `home-${screen.hexCode}-${slotId}`;
							const descKey = `${screen.hexCode}:slot:${slotId}`;

							const isFeedbackOn = Boolean((fdbkAddr && (dimVirtualStates[fdbkAddr] || activeTiles[fdbkAddr])) || activeTiles[tileKey]);

							const baseImgName = `mood${slotId}.png`;
							const onImgName = `mood${slotId}_on.png`;
							const hasBaseImg = hasImage(baseImgName);
							const hasOnImg = hasImage(onImgName);
							const showOnVariant = isFeedbackOn && hasOnImg;
							const chosenImg = showOnVariant ? onImgName : hasBaseImg ? baseImgName : null;

							const isConfigured = Boolean((mood && (mood.unitshort || mood.unitlong || mood.unitfeedback)) || chosenImg);
							const label = resolveMoodName(mood, slotId);
							const savedDesc = getMoodDescription(descKey, shortAddr || fdbkAddr);
							const savedOnDesc = hasOnImg ? getMoodOnDescription(descKey, shortAddr || fdbkAddr) : '';
							const activeHoverDesc = showOnVariant && savedOnDesc ? savedOnDesc : savedDesc || savedOnDesc;
							const hasAnyDesc = Boolean(savedDesc || savedOnDesc);

							return (
								<div
									key={slotId}
									onClick={(e) => {
										if (mood?.unitshort) {
											handleUnitPress(mood.unitshort, 'short', tileKey, e);
										} else if (mood?.unitfeedback) {
											handleUnitPress(mood.unitfeedback, 'short', fdbkAddr || tileKey, e);
										} else if (hasOnImg) {
											setActiveTiles((prev) => ({ ...prev, [tileKey]: !prev[tileKey] }));
										}
									}}
									onContextMenu={(e) => {
										if (mood?.unitlong) {
											e.preventDefault();
											handleUnitPress(mood.unitlong, 'long', tileKey, e);
										}
									}}
									title={
										isConfigured
											? [
													hasOnImg
														? [savedDesc ? `Inactive (OFF): ${savedDesc}` : null, savedOnDesc ? `Active (ON): ${savedOnDesc}` : null].filter(Boolean).join(' | ') || null
														: savedDesc
															? `Description: ${savedDesc}`
															: null,
													mood?.unitshort ? `Short Press: ${mood.unitshort.name} (${shortAddr})` : null,
													mood?.unitlong ? `Long Press (Right-Click): ${mood.unitlong.name} (${longAddr})` : null,
													mood?.unitfeedback ? `Feedback: ${mood.unitfeedback.name} (${fdbkAddr})` : null,
												]
													.filter(Boolean)
													.join(' • ')
											: `Slot #${slotId} (Empty)`
									}
									className={`group relative w-full aspect-[5/3] rounded-[2px] overflow-hidden select-none transition-transform ${
										isConfigured ? 'cursor-pointer hover:brightness-105 active:scale-[0.98] shadow-sm bg-zinc-900' : 'bg-black/25 border border-white/10'
									} ${activeTiles[tileKey] ? 'ring-2 ring-sky-400' : ''}`}
								>
									{chosenImg && isConfigured ? (
										<img src={imageUrl(chosenImg)} alt={label || `Mood ${slotId}`} className="w-full h-full object-cover" loading="lazy" />
									) : isConfigured ? (
										<div className="w-full h-full flex flex-col items-center justify-center p-1.5 text-center bg-zinc-800 text-white">
											<span className="text-[11px] font-bold leading-tight line-clamp-2">{label}</span>
											<span className="text-[9px] font-mono opacity-60 mt-0.5">{shortAddr || fdbkAddr}</span>
										</div>
									) : null}

									{/* Pencil button to explain / edit mood description */}
									{isConfigured && (
										<button
											type="button"
											onClick={(e) =>
												openMoodEditor(
													{
														key: descKey,
														secondaryKey: shortAddr || fdbkAddr || undefined,
														slotId,
														title: label || `Mood #${slotId}`,
														imageName: hasBaseImg ? baseImgName : null,
														onImageName: hasOnImg ? onImgName : null,
														unitshort: mood?.unitshort,
														unitlong: mood?.unitlong,
														unitfeedback: mood?.unitfeedback,
													},
													e
												)
											}
											title={hasAnyDesc ? `Edit explanation${hasOnImg ? ' (OFF & ON states)' : ''}` : `Explain this mood${hasOnImg ? ' (OFF & ON states)' : ''}`}
											className={`absolute top-1 left-1 p-1 rounded transition-all cursor-pointer z-10 ${
												hasAnyDesc
													? 'bg-amber-500 text-white opacity-95 hover:opacity-100 shadow-sm'
													: 'bg-black/65 hover:bg-black/85 text-white opacity-0 group-hover:opacity-100'
											}`}
										>
											<Pencil size={10} />
										</button>
									)}

									{/* Long press quick action badge */}
									{mood?.unitlong && (
										<button
											type="button"
											onClick={(e) => handleUnitPress(mood.unitlong, 'long', tileKey, e)}
											title={`Long Press Action: ${mood.unitlong.name} (${longAddr})`}
											className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-black/65 hover:bg-black/85 text-white text-[9px] font-mono opacity-0 group-hover:opacity-100 transition-opacity z-10 cursor-pointer"
										>
											OFF
										</button>
									)}

									{/* Hover overlay showing saved description */}
									{activeHoverDesc && (
										<div className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/80 text-white px-1.5 py-1 text-[9px] leading-tight line-clamp-2 opacity-0 group-hover:opacity-100 transition-opacity">
											{activeHoverDesc}
										</div>
									)}
								</div>
							);
						})}
					</div>
				</div>

				{/* Right panel pagination dots (3 pages of 20 slots: 0..19, 20..39, 40..59) */}
				<div className="flex items-center justify-center gap-2 pt-2 shrink-0">
					{activeHomePages.length > 1 && (
						<button
							type="button"
							onClick={() => setHomePage((p) => (p - 1 + activeHomePages.length) % activeHomePages.length)}
							className="text-zinc-700 hover:text-black p-0.5 cursor-pointer"
							title="Previous page"
						>
							<ChevronLeft size={13} />
						</button>
					)}
					<div className="flex items-center gap-1.5">
						{activeHomePages.map((pageNum, idx) => (
							<button
								key={pageNum}
								type="button"
								onClick={() => setHomePage(idx)}
								title={`Home Page ${idx + 1} (Slots ${pageNum * 20}–${pageNum * 20 + 19})`}
								className={`w-2 h-2 rounded-full transition-all cursor-pointer ${idx === homePage ? 'bg-zinc-900 scale-110' : 'bg-zinc-600/50 hover:bg-zinc-800'}`}
							/>
						))}
					</div>
					{activeHomePages.length > 1 && (
						<button type="button" onClick={() => setHomePage((p) => (p + 1) % activeHomePages.length)} className="text-zinc-700 hover:text-black p-0.5 cursor-pointer" title="Next page">
							<ChevronRight size={13} />
						</button>
					)}
				</div>
			</div>
		);
	};

	const hasBgHome = hasImage('background_home.png');

	// Collect configured moods on the current Home page for the Explanations overview bar
	const currentPageConfiguredMoods = Array.from({ length: currentHomePageSlotCount }, (_, idx) => {
		const slotId = currentHomePageSlotBase + idx;
		const mood = homeMoodBySlot.get(slotId);
		const baseImgName = `mood${slotId}.png`;
		const onImgName = `mood${slotId}_on.png`;
		const chosenImg = hasImage(baseImgName) ? baseImgName : null;
		const chosenOnImg = hasImage(onImgName) ? onImgName : null;
		const isConfigured = Boolean((mood && (mood.unitshort || mood.unitlong || mood.unitfeedback)) || chosenImg || chosenOnImg);
		if (!isConfigured) return null;
		const shortAddr = toHexAddr(mood?.unitshort?.nodeaddress, mood?.unitshort?.unitaddress);
		const longAddr = toHexAddr(mood?.unitlong?.nodeaddress, mood?.unitlong?.unitaddress);
		const fdbkAddr = toHexAddr(mood?.unitfeedback?.nodeaddress, mood?.unitfeedback?.unitaddress);
		const label = resolveMoodName(mood, slotId);
		const descKey = `${screen.hexCode}:slot:${slotId}`;
		const savedDesc = getMoodDescription(descKey, shortAddr || fdbkAddr);
		const savedOnDesc = chosenOnImg ? getMoodOnDescription(descKey, shortAddr || fdbkAddr) : '';
		return {
			slotId,
			mood,
			chosenImg,
			chosenOnImg,
			shortAddr,
			longAddr,
			fdbkAddr,
			label,
			descKey,
			savedDesc,
			savedOnDesc,
		};
	}).filter((x): x is NonNullable<typeof x> => x !== null && !x.label.includes('---'));

	const shortSteps = editingMood ? getMoodConfigSteps(editingMood.unitshort) : [];
	const longSteps = editingMood ? getMoodConfigSteps(editingMood.unitlong) : [];

	return (
		<>
			<Card className="p-4 space-y-4 print:hidden">
				{/* Top selector & metadata bar */}
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div className="flex flex-wrap items-center gap-2">
						<span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Touchscreens ({screens.length})</span>
						{screens.map((s, idx) => {
							const active = idx === selectedScreenIdx;
							return (
								<button
									key={s.nodeAddress}
									type="button"
									onClick={() => setSelectedScreenIdx(idx)}
									className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
										active ? 'bg-[var(--accent)] text-white shadow-sm' : 'bg-[var(--background)] text-[var(--text-muted)] hover:text-[var(--text)] border border-[var(--border)]/15'
									}`}
								>
									<span>{s.name}</span>
									<span className="font-mono opacity-75">({s.nodeAddress})</span>
									{s.ipAddress && <span className="font-mono text-[10px] opacity-75">• {s.ipAddress}</span>}
								</button>
							);
						})}
					</div>

					<div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
						{screen.physicalAddress && <span className="font-mono">Physical: {screen.physicalAddress}</span>}
						{activeFunc === 8 && activeHomePages.length > 1 && (
							<span className="px-2 py-0.5 rounded-md bg-[var(--background)] border border-[var(--border)]/15 font-mono">
								Page {homePage + 1}/{activeHomePages.length} (Slots {currentHomePageSlotBase}–{currentHomePageSlotBase + currentHomePageSlotCount - 1})
							</span>
						)}
					</div>
				</div>

				{lastActionBanner && (
					<div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/25 text-xs text-[var(--text)] font-mono">
						<span className="truncate">{lastActionBanner}</span>
						<button type="button" onClick={() => setLastActionBanner(null)} className="text-[var(--text-muted)] hover:text-[var(--text)] text-[10px]">
							Dismiss
						</button>
					</div>
				)}

				{/* Rebuilt Duotecno 10" Touchscreen Frame (1280x800 / 16:10 aspect ratio) */}
				<div className="mx-auto w-full max-w-5xl rounded-[22px] bg-[#141416] p-3.5 sm:p-5 shadow-2xl border border-zinc-800">
					<div
						className="relative w-full aspect-[16/10] bg-white rounded-[4px] overflow-hidden select-none shadow-inner"
						style={
							hasBgHome
								? {
										backgroundImage: `url("${imageUrl('background_home.png')}")`,
										backgroundSize: 'cover',
										backgroundPosition: 'center',
									}
								: undefined
						}
					>
						{/* Main 2-column Touchscreen Layout matching the physical Duotecno screen */}
						<div className="relative z-10 w-full h-full grid grid-cols-12 gap-3 p-3.5 sm:p-5">
							{/* LEFT COLUMN (7 cols): Top Clock/Logo Bar + Center Logo Area + Bottom Category Dock */}
							<div className="col-span-7 flex flex-col justify-between h-full">
								{/* Top-left Duotecno Clock & Date Box */}
								<div className="w-[74%] bg-[#b5b9bc]/95 text-white px-4 py-2.5 sm:py-3 flex items-center justify-between shadow-sm">
									{/* duo tecno stacked logo */}
									<div className="flex items-stretch gap-1.5 shrink-0">
										<div className="w-[2px] bg-white/90 rounded-full my-0.5" />
										<div className="flex flex-col justify-center leading-[0.92] tracking-tight font-light text-lg sm:text-2xl">
											<span className="pl-2">duo</span>
											<span>tecno</span>
										</div>
									</div>

									{/* Clock & Date */}
									<div className="flex flex-col items-end justify-center leading-tight">
										<span className="text-2xl sm:text-4xl font-light tracking-wide">{timeStr}</span>
										<span className="text-[10px] sm:text-xs font-normal opacity-95 mt-0.5">{dateStr}</span>
									</div>
								</div>

								{/* Center Area (shows background_home.png or fallback project title) */}
								{!hasBgHome && (
									<div className="flex-1 flex flex-col items-center justify-center text-zinc-800">
										<div className="text-3xl sm:text-5xl font-light tracking-widest uppercase">{client}</div>
										<div className="text-xs text-zinc-500 mt-1">{screen.name}</div>
									</div>
								)}

								{/* Bottom-left Category Dock */}
								<div className="w-full bg-[#b5b9bc]/95 px-3 pt-2.5 pb-1.5 flex flex-col items-center justify-between shadow-sm">
									<div className="w-full grid grid-cols-6 gap-1 items-center justify-items-center">
										{visibleDockFunctions.map((fnId, idx) => {
											const isSelected = activeFunc === fnId;
											const meta = MENU_FUNCTION_META[fnId] || { label: `Function ${fnId}`, shortLabel: `Fn ${fnId}` };
											return (
												<button
													key={`${fnId}-${idx}`}
													type="button"
													onClick={() => setActiveFunc(fnId)}
													title={meta.label}
													className={`p-1.5 rounded transition-all cursor-pointer flex flex-col items-center justify-center ${
														isSelected ? 'bg-white/25 scale-105 shadow-inner' : 'hover:bg-white/15 opacity-90 hover:opacity-100'
													}`}
												>
													{renderDockSvgIcon(fnId)}
												</button>
											);
										})}
									</div>

									{/* Dock pagination dots */}
									<div className="flex items-center justify-center gap-1.5 mt-1.5">
										{Array.from({ length: dockPagesCount }, (_, pIdx) => (
											<button
												key={pIdx}
												type="button"
												onClick={() => setDockPage(pIdx)}
												title={`Dock Page ${pIdx + 1}`}
												className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${pIdx === dockPage ? 'bg-zinc-900 scale-110' : 'bg-zinc-600/50 hover:bg-zinc-800'}`}
											/>
										))}
									</div>
								</div>
							</div>

							{/* RIGHT COLUMN (5 cols): 2x5 Home Mood Grid or Selected Category View */}
							<div className="col-span-5 h-full bg-[#b5b9bc]/95 p-2.5 sm:p-3 flex flex-col shadow-sm overflow-hidden">{renderRightPanelContent()}</div>
						</div>
					</div>
				</div>

				{/* Mood Explanations Overview & Quick Edit Grid */}
				{activeFunc === 8 && currentPageConfiguredMoods.length > 0 && (
					<div className="pt-2 border-t border-[var(--border)]/15 space-y-2.5">
						<div className="flex items-center justify-between">
							<div className="flex items-center gap-2">
								<FileText size={14} className="text-[var(--accent)]" />
								<span className="text-xs font-semibold uppercase tracking-wider text-[var(--text)]">
									Mood Explanations — Page {homePage + 1} ({currentPageConfiguredMoods.length} moods)
								</span>
							</div>
							<span className="text-[11px] text-[var(--text-muted)]">Click the pencil on any mood to add or edit its description</span>
						</div>

						<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
							{currentPageConfiguredMoods.map((item) => {
								const hasAnyDesc = Boolean(item.savedDesc || item.savedOnDesc);
								return (
									<div
										key={item.slotId}
										onClick={() =>
											openMoodEditor({
												key: item.descKey,
												secondaryKey: item.shortAddr || item.fdbkAddr || undefined,
												slotId: item.slotId,
												title: item.label,
												imageName: item.chosenImg,
												onImageName: item.chosenOnImg,
												unitshort: item.mood?.unitshort,
												unitlong: item.mood?.unitlong,
												unitfeedback: item.mood?.unitfeedback,
											})
										}
										className="group flex items-start gap-2.5 p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]/15 hover:border-[var(--accent)]/40 transition-all cursor-pointer"
									>
										<div className="flex flex-col gap-1 shrink-0">
											{item.chosenImg ? (
												<div className="relative">
													<img
														src={imageUrl(item.chosenImg)}
														alt={item.label}
														className="w-14 h-9 object-cover rounded border border-zinc-700/30 bg-zinc-900"
														loading="lazy"
													/>
													{item.chosenOnImg && <span className="absolute bottom-0.5 right-0.5 px-1 py-0 rounded bg-black/75 text-white font-mono text-[8px]">OFF</span>}
												</div>
											) : (
												<div className="w-14 h-9 rounded bg-zinc-800 text-white text-[10px] font-bold flex items-center justify-center">#{item.slotId}</div>
											)}
											{item.chosenOnImg && (
												<div className="relative">
													<img
														src={imageUrl(item.chosenOnImg)}
														alt={`${item.label} (Active)`}
														className="w-14 h-9 object-cover rounded border border-emerald-500/40 bg-zinc-900"
														loading="lazy"
													/>
													<span className="absolute bottom-0.5 right-0.5 px-1 py-0 rounded bg-emerald-600/90 text-white font-mono text-[8px]">ON</span>
												</div>
											)}
										</div>

										<div className="min-w-0 flex-1">
											<div className="flex items-center justify-between gap-1.5">
												<span className="text-xs font-semibold text-[var(--text)] truncate">{item.label}</span>
												<span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">{item.shortAddr || item.fdbkAddr}</span>
											</div>
											{item.chosenOnImg ? (
												<div className="mt-1 space-y-1 text-[11px] leading-snug">
													<p className={item.savedDesc ? 'text-[var(--text)]/90 line-clamp-2' : 'text-[var(--text-muted)] italic'}>
														<strong className="font-mono text-[10px] uppercase text-[var(--text-muted)] mr-1">OFF:</strong>
														{item.savedDesc || 'No inactive description'}
													</p>
													<p className={item.savedOnDesc ? 'text-[var(--text)]/90 line-clamp-2' : 'text-[var(--text-muted)] italic'}>
														<strong className="font-mono text-[10px] uppercase text-emerald-500 mr-1">ON:</strong>
														{item.savedOnDesc || 'No active description'}
													</p>
												</div>
											) : item.savedDesc ? (
												<p className="text-[11px] text-[var(--text)]/90 mt-0.5 line-clamp-2 leading-snug">{item.savedDesc}</p>
											) : (
												<p className="text-[11px] text-[var(--text-muted)] italic mt-0.5">No description yet — click pencil to explain</p>
											)}
										</div>

										<button
											type="button"
											onClick={(e) =>
												openMoodEditor(
													{
														key: item.descKey,
														secondaryKey: item.shortAddr || item.fdbkAddr || undefined,
														slotId: item.slotId,
														title: item.label,
														imageName: item.chosenImg,
														onImageName: item.chosenOnImg,
														unitshort: item.mood?.unitshort,
														unitlong: item.mood?.unitlong,
														unitfeedback: item.mood?.unitfeedback,
													},
													e
												)
											}
											className={`p-1.5 rounded-lg shrink-0 transition-colors cursor-pointer ${
												hasAnyDesc
													? 'bg-[var(--accent)]/15 text-[var(--accent)] hover:bg-[var(--accent)]/25'
													: 'bg-[var(--foreground)] text-[var(--text-muted)] group-hover:text-[var(--text)]'
											}`}
											title="Edit mood description"
										>
											<Pencil size={13} />
										</button>
									</div>
								);
							})}
						</div>
					</div>
				)}
			</Card>

			{/* Mood Explanation Modal */}
			<Modal
				open={Boolean(editingMood)}
				onClose={() => setEditingMood(null)}
				title={editingMood ? `Explain Mood — ${editingMood.title}` : 'Explain Mood'}
				size="xl"
				footer={
					<div className="flex items-center justify-between w-full gap-3">
						{editingMood && (getMoodDescription(editingMood.key, editingMood.secondaryKey) || getMoodOnDescription(editingMood.key, editingMood.secondaryKey)) ? (
							<Button variant="ghost" size="sm" onClick={() => handleSaveDescription(true)} disabled={savingDescription}>
								Clear Description{editingMood.onImageName ? 's' : ''}
							</Button>
						) : (
							<div />
						)}
						<div className="flex items-center gap-2">
							<Button variant="secondary" size="sm" onClick={() => setEditingMood(null)} disabled={savingDescription}>
								Cancel
							</Button>
							<Button
								variant="primary"
								size="sm"
								icon={savingDescription ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
								onClick={() => handleSaveDescription(false)}
								disabled={savingDescription}
							>
								Save Description{editingMood?.onImageName ? 's' : ''}
							</Button>
						</div>
					</div>
				}
			>
				{editingMood && (
					<div className="space-y-5">
						{/* Mood header summary */}
						<div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)]/15">
							<div className="flex items-center gap-2 shrink-0">
								{editingMood.imageName && (
									<div className="relative">
										<img
											src={imageUrl(editingMood.imageName)}
											alt={editingMood.title}
											className="w-28 h-16 object-cover rounded-lg border border-zinc-700/40 bg-zinc-900 shadow-sm"
										/>
										{editingMood.onImageName && (
											<span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-white font-mono text-[9px] font-bold">OFF / Inactive</span>
										)}
									</div>
								)}
								{editingMood.onImageName && (
									<div className="relative">
										<img
											src={imageUrl(editingMood.onImageName)}
											alt={`${editingMood.title} (Active)`}
											className="w-28 h-16 object-cover rounded-lg border border-emerald-500/50 bg-zinc-900 shadow-sm"
										/>
										<span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-emerald-600/90 text-white font-mono text-[9px] font-bold">ON / Active</span>
									</div>
								)}
							</div>
							<div className="min-w-0 flex-1 space-y-1">
								<div className="flex items-center gap-2 flex-wrap">
									<span className="text-sm font-bold text-[var(--text)]">{editingMood.title}</span>
									{editingMood.slotId !== undefined && (
										<span className="px-2 py-0.5 rounded-full bg-[var(--foreground)] border border-[var(--border)]/15 text-[11px] font-mono text-[var(--text-muted)]">
											Slot #{editingMood.slotId}
										</span>
									)}
									<span className="text-xs text-[var(--text-muted)]">• {screen.name}</span>
								</div>
								<div className="flex flex-wrap gap-2 text-[11px] font-mono">
									{editingMood.unitshort && (
										<span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
											Short Press: {editingMood.unitshort.name} ({toHexAddr(editingMood.unitshort.nodeaddress, editingMood.unitshort.unitaddress)})
										</span>
									)}
									{editingMood.unitlong && (
										<span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400">
											Long Press: {editingMood.unitlong.name} ({toHexAddr(editingMood.unitlong.nodeaddress, editingMood.unitlong.unitaddress)})
										</span>
									)}
									{editingMood.unitfeedback && (
										<span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-400">
											Feedback: {editingMood.unitfeedback.name} ({toHexAddr(editingMood.unitfeedback.nodeaddress, editingMood.unitfeedback.unitaddress)})
										</span>
									)}
								</div>
							</div>
						</div>

						{/* Description input(s): 2 inputs if mood has separate OFF and ON images, otherwise 1 input */}
						{editingMood.onImageName ? (
							<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
								<div className="space-y-1.5">
									<label className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
										<span>1. Description when Inactive (OFF)</span>
										<span className="font-mono text-[10px] opacity-75">{editingMood.imageName}</span>
									</label>
									<textarea
										rows={4}
										value={draftDescription}
										onChange={(e) => setDraftDescription(e.target.value)}
										placeholder="Explain what this tile means or does when INACTIVE / OFF..."
										className="w-full rounded-2xl border border-[var(--border)]/20 bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-[var(--accent)]"
										autoFocus
									/>
								</div>

								<div className="space-y-1.5">
									<label className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-emerald-500">
										<span>2. Description when Active (ON)</span>
										<span className="font-mono text-[10px] opacity-75">{editingMood.onImageName}</span>
									</label>
									<textarea
										rows={4}
										value={draftOnDescription}
										onChange={(e) => setDraftOnDescription(e.target.value)}
										placeholder="Explain what this tile means or does when ACTIVE / ON..."
										className="w-full rounded-2xl border border-emerald-500/30 bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-emerald-500"
									/>
								</div>
							</div>
						) : (
							<div className="space-y-1.5">
								<label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Mood Explanation / Description</label>
								<textarea
									rows={4}
									value={draftDescription}
									onChange={(e) => setDraftDescription(e.target.value)}
									placeholder="Explain what this mood does in plain language (e.g., Dims the meeting room lights to 30%, turns on the bar LED strip, and starts background music)..."
									className="w-full rounded-2xl border border-[var(--border)]/20 bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-[var(--accent)]"
									autoFocus
								/>
							</div>
						)}

						{/* Programmed Actions Reference from MoodConfig */}
						{(shortSteps.length > 0 || longSteps.length > 0) && (
							<div className="space-y-3 pt-2 border-t border-[var(--border)]/15">
								<div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Programmed Actions in Duotecno (MoodConfig Reference)</div>

								{shortSteps.length > 0 && (
									<div className="space-y-1.5">
										<div className="text-xs font-semibold text-[var(--text)]">
											Short Press — {editingMood.unitshort?.name} ({shortSteps.length} actions)
										</div>
										<div className="max-h-48 overflow-y-auto rounded-xl border border-[var(--border)]/15 bg-[var(--background)] divide-y divide-[var(--border)]/10">
											{shortSteps.map((step, sIdx) => (
												<div key={sIdx} className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs">
													<div className="min-w-0 flex items-center gap-2">
														<span className="font-semibold text-[var(--text)] truncate">{step.targetName}</span>
														{step.targetNodeName && <span className="text-[10px] text-[var(--text-muted)] truncate">({step.targetNodeName})</span>}
														<span className="text-[10px] font-mono text-[var(--text-muted)]">{step.targetAddr}</span>
													</div>
													<div className="flex items-center gap-1.5 shrink-0">
														{step.delay > 0 && <span className="px-1.5 py-0.5 rounded bg-zinc-500/15 text-[10px] font-mono text-[var(--text-muted)]">+{step.delay}s</span>}
														<span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold ${step.badgeClass}`}>
															{step.label}
															{step.subCount > 0 ? ` (${step.subCount} outputs)` : ''}
														</span>
													</div>
												</div>
											))}
										</div>
									</div>
								)}

								{longSteps.length > 0 && (
									<div className="space-y-1.5">
										<div className="text-xs font-semibold text-[var(--text)]">
											Long Press — {editingMood.unitlong?.name} ({longSteps.length} actions)
										</div>
										<div className="max-h-40 overflow-y-auto rounded-xl border border-[var(--border)]/15 bg-[var(--background)] divide-y divide-[var(--border)]/10">
											{longSteps.map((step, sIdx) => (
												<div key={sIdx} className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs">
													<div className="min-w-0 flex items-center gap-2">
														<span className="font-semibold text-[var(--text)] truncate">{step.targetName}</span>
														{step.targetNodeName && <span className="text-[10px] text-[var(--text-muted)] truncate">({step.targetNodeName})</span>}
														<span className="text-[10px] font-mono text-[var(--text-muted)]">{step.targetAddr}</span>
													</div>
													<div className="flex items-center gap-1.5 shrink-0">
														{step.delay > 0 && <span className="px-1.5 py-0.5 rounded bg-zinc-500/15 text-[10px] font-mono text-[var(--text-muted)]">+{step.delay}s</span>}
														<span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold ${step.badgeClass}`}>
															{step.label}
															{step.subCount > 0 ? ` (${step.subCount} outputs)` : ''}
														</span>
													</div>
												</div>
											))}
										</div>
									</div>
								)}
							</div>
						)}
					</div>
				)}
			</Modal>

			{/* Printable Touchscreens & Moods Section (cloned by Controls handlePrint) */}
			<div id="controls-screens-print" className="hidden print:block w-full space-y-6 text-black">
				{screens.map((scr) => {
					const scrImgSet = new Set((scr.availableImages || []).map((f) => f.toLowerCase()));
					const scrHasImg = (fileName: string) => scrImgSet.has(fileName.toLowerCase());
					const scrImgUrl = (fileName: string) => {
						if (!scr.imageFolder) return '';
						const vParam = version ? `&version=${encodeURIComponent(version)}` : '';
						return `/api/projects/duotecno?client=${encodeURIComponent(client)}${vParam}&image=${encodeURIComponent(`${scr.imageFolder}/${fileName}`)}`;
					};

					const scrMoodBySlot = new Map<number, ScreenHomeMood>();
					for (const m of scr.homeMoods || []) {
						if (typeof m.id === 'number') scrMoodBySlot.set(m.id, m);
					}

					const pagesData = [0, 1, 2]
						.map((pageIdx) => {
							const base = pageIdx * 20;
							const items = Array.from({ length: 20 }, (_, i) => {
								const slotId = base + i;
								const mood = scrMoodBySlot.get(slotId);
								const baseImgName = `mood${slotId}.png`;
								const onImgName = `mood${slotId}_on.png`;
								const chosenImg = scrHasImg(baseImgName) ? baseImgName : null;
								const chosenOnImg = scrHasImg(onImgName) ? onImgName : null;
								const isConfigured = Boolean((mood && (mood.unitshort || mood.unitlong || mood.unitfeedback)) || chosenImg || chosenOnImg);
								if (!isConfigured) return null;

								const shortAddr = toHexAddr(mood?.unitshort?.nodeaddress, mood?.unitshort?.unitaddress);
								const fdbkAddr = toHexAddr(mood?.unitfeedback?.nodeaddress, mood?.unitfeedback?.unitaddress);
								const label = resolveMoodName(mood, slotId);
								if (label.includes('---')) return null;

								const descKey = `${scr.hexCode}:slot:${slotId}`;
								const savedDesc = getMoodDescription(descKey, shortAddr || fdbkAddr);
								const savedOnDesc = chosenOnImg ? getMoodOnDescription(descKey, shortAddr || fdbkAddr) : '';

								return {
									slotId,
									label,
									chosenImg,
									chosenOnImg,
									savedDesc,
									savedOnDesc,
								};
							}).filter((x): x is NonNullable<typeof x> => x !== null);

							return {
								pageNum: pageIdx + 1,
								items,
							};
						})
						.filter((p) => p.items.length > 0);

					return (
						<div key={scr.nodeAddress} className="space-y-6">
							{pagesData.map((page) => (
								<div
									key={`${scr.nodeAddress}-page-${page.pageNum}`}
									style={{ pageBreakAfter: 'always', breakAfter: 'page' }}
									className="border border-gray-300 rounded-xl p-4 bg-white space-y-4"
								>
									{/* Page Header */}
									<div className="flex items-center justify-between border-b border-gray-300 pb-2">
										<div>
											<h2 className="text-base font-bold text-black">
												{scr.name} — Moods Page {page.pageNum}
											</h2>
											<p className="text-xs text-gray-600">
												{page.items.length} configured mood{page.items.length === 1 ? '' : 's'}
											</p>
										</div>
										<span className="text-xs text-gray-600 font-mono">
											{scr.nodeAddress}
											{scr.physicalAddress ? ` • ${scr.physicalAddress}` : ''}
										</span>
									</div>

									{/* 2-Column Mood Cards Grid (matching the 2x10 touchscreen page layout) */}
									<div className="grid grid-cols-2 gap-3.5 items-start">
										{page.items.map((slot) => (
											<div key={slot.slotId} className="border border-gray-300 rounded-lg p-3 bg-white space-y-2 break-inside-avoid">
												{/* Mood friendlyName || name */}
												<div className="text-sm font-bold text-black border-b border-gray-200 pb-1">{slot.label}</div>

												{/* ON and/or OFF State(s) & Description(s) listed next to each other */}
												{slot.chosenOnImg ? (
													<div className="grid grid-cols-2 gap-3 items-start">
														{/* OFF State */}
														<div className="flex items-start gap-2.5 min-w-0">
															{slot.chosenImg && (
																<img
																	src={scrImgUrl(slot.chosenImg)}
																	alt={`${slot.label} (OFF)`}
																	className="w-24 h-14 object-cover rounded border border-gray-300 bg-zinc-900 shrink-0"
																	loading="eager"
																/>
															)}
															<div className="min-w-0 flex-1 text-xs leading-snug text-black">
																<span className="inline-block px-1.5 py-0.5 mr-1.5 rounded bg-gray-200 text-gray-800 font-mono font-bold text-[10px] uppercase">
																	OFF
																</span>
																{slot.savedDesc ? <span>{slot.savedDesc}</span> : <span className="text-gray-400 italic">No description</span>}
															</div>
														</div>

														{/* ON State */}
														<div className="flex items-start gap-2.5 min-w-0 border-l border-gray-200 pl-3">
															<img
																src={scrImgUrl(slot.chosenOnImg)}
																alt={`${slot.label} (ON)`}
																className="w-24 h-14 object-cover rounded border border-emerald-600 bg-zinc-900 shrink-0"
																loading="eager"
															/>
															<div className="min-w-0 flex-1 text-xs leading-snug text-black">
																<span className="inline-block px-1.5 py-0.5 mr-1.5 rounded bg-emerald-100 text-emerald-900 font-mono font-bold text-[10px] uppercase">
																	ON
																</span>
																{slot.savedOnDesc ? <span>{slot.savedOnDesc}</span> : <span className="text-gray-400 italic">No description</span>}
															</div>
														</div>
													</div>
												) : (
													<div className="flex items-start gap-3">
														{slot.chosenImg && (
															<img
																src={scrImgUrl(slot.chosenImg)}
																alt={slot.label}
																className="w-24 h-14 object-cover rounded border border-gray-300 bg-zinc-900 shrink-0"
																loading="eager"
															/>
														)}
														<div className="min-w-0 flex-1 text-xs leading-snug text-black">
															{slot.savedDesc ? <span>{slot.savedDesc}</span> : <span className="text-gray-400 italic">No description</span>}
														</div>
													</div>
												)}
											</div>
										))}
									</div>
								</div>
							))}
						</div>
					);
				})}
			</div>
		</>
	);
}
