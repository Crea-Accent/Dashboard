/** @format */

'use client';

import { ArrowUpRight, Zap } from 'lucide-react';

import Card from './ui/Card';

const STUDIO_ENERGY_URL = 'https://app.crea-accent.app';

export default function EnergyCard() {
	return (
		<a href={STUDIO_ENERGY_URL} target="_blank" rel="noopener noreferrer">
			<Card
				className="
					cursor-pointer
					p-6
					transition-all
					hover:border-(--accent)/40
					hover:shadow-md
				"
			>
				<div className="mb-4 flex items-center justify-between gap-3">
					<div className="flex items-center gap-3">
						<div
							className="
								flex size-12 items-center justify-center
								rounded-2xl
								bg-(--accent)/15
								text-(--accent)
							"
						>
							<Zap size={20} />
						</div>

						<span
							className="
								text-xs
								font-semibold
								uppercase
								tracking-wider
								text-(--text-muted)
							"
						>
							Energy
						</span>
					</div>

					<ArrowUpRight size={16} className="text-(--text-muted)" />
				</div>

				<p className="text-sm font-medium text-(--text-muted)">Verplaatst naar Crea-Accent Studio</p>
			</Card>
		</a>
	);
}
