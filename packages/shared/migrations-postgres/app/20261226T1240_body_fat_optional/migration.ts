#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/33152a575f38a966470561698b216306a19227acd0cdd03679a80d085a9ed103/contract';
import endContract from '../../snapshots/33152a575f38a966470561698b216306a19227acd0cdd03679a80d085a9ed103/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/4844acffaaca9081956fb7e71acfc61ec7f59811b94ec8c26695b0d848f9a69c/contract';
import startContract from '../../snapshots/4844acffaaca9081956fb7e71acfc61ec7f59811b94ec8c26695b0d848f9a69c/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
	override readonly startContractJson = startContract;
	override readonly endContractJson = endContract;

	override get operations() {
		return [
			this.dropNotNull({ schema: 'public', table: 'MacroMetrics', column: 'bodyFatPercentage' })
		];
	}
}

MigrationCLI.run(import.meta.url, M);
