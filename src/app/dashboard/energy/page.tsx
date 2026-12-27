/** @format */

'use client';

import { ArrowUpRight, Zap } from 'lucide-react';

import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import PageHeader from '@/components/ui/PageHeader';

const STUDIO_ENERGY_URL = 'https://app.crea-accent.app';

export default function Page() {
	return (
		<div className="space-y-8">
			<PageHeader icon={<Zap size={20} />} title="Energy Dashboard" description="Smappee, Huawei Modbus TCP en FusionSolar zijn verplaatst naar Crea-Accent Studio." />

			<Card className="p-8 space-y-5 max-w-2xl">
				<div className="flex items-start gap-4">
					<div className="w-12 h-12 rounded-2xl bg-(--active-accent) dark:bg-(--accent)/20 text-(--accent) flex items-center justify-center shrink-0">
						<Zap size={22} />
					</div>
					<div className="space-y-2">
						<h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Energie-monitoring is verplaatst</h2>
						<p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
							De koppelingen met <strong>Smappee MQTT</strong>, <strong>Huawei Modbus TCP (poort 502)</strong> en <strong>Huawei FusionSolar</strong> zijn in dit oude dashboard stopgezet
							zodat ze niet langer conflicteren met de nieuwe centrale koppeling. Je vindt alle live data, daggrafieken, maandoverzichten en installatiestatussen nu in{' '}
							<strong>Crea-Accent Studio</strong> via het energie-icoon in de bovenste menubalk.
						</p>
					</div>
				</div>

				<div className="flex flex-wrap gap-3 pt-2">
					<a href={STUDIO_ENERGY_URL} target="_blank" rel="noopener noreferrer">
						<Button variant="primary">
							<span className="inline-flex items-center gap-2">
								<span>Open Crea-Accent Studio</span>
								<ArrowUpRight size={16} />
							</span>
						</Button>
					</a>
				</div>
			</Card>
		</div>
	);
}
