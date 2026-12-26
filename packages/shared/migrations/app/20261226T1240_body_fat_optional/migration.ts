#!/usr/bin/env -S npx tsx
import { Migration, MigrationCLI } from '@prisma-idb/target-idb/migration';

export default class M extends Migration {
	override describe() {
		return {
			from: '5989cbf9fdeafef36e5cb62d7edb69eaf08cf8924db9991ad93bad2242ff7263',
			to: '904af239baca4317d19a1c34fa71d57d14302ae90f7e2039259353bc48fc9a28'
		};
	}

	override get operations() {
		return [
			// No record or schema operations are needed for this migration.
		];
	}
}

MigrationCLI.run(import.meta.url, M);
