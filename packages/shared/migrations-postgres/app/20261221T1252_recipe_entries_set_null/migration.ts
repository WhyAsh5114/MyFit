#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/4844acffaaca9081956fb7e71acfc61ec7f59811b94ec8c26695b0d848f9a69c/contract';
import endContract from '../../snapshots/4844acffaaca9081956fb7e71acfc61ec7f59811b94ec8c26695b0d848f9a69c/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/4d7f38ec72f894e2aab2b36df9fb958e5ea3f3c97eadbd2e047cfe38d2d9ffc0/contract';
import startContract from '../../snapshots/4d7f38ec72f894e2aab2b36df9fb958e5ea3f3c97eadbd2e047cfe38d2d9ffc0/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

/** Keep the diary entries logged from a recipe when the recipe is deleted. */
export default class M extends Migration<Start, End> {
	override readonly startContractJson = startContract;
	override readonly endContractJson = endContract;

	override get operations() {
		return [
			this.dropConstraint({
				schema: 'public',
				table: 'FoodEntry',
				constraint: 'FoodEntry_recipeId_fkey',
				kind: 'foreignKey'
			}),
			this.addForeignKey({
				schema: 'public',
				table: 'FoodEntry',
				foreignKey: {
					name: 'FoodEntry_recipeId_fkey',
					columns: ['recipeId'],
					references: { schema: 'public', table: 'Recipe', columns: ['id'] },
					onDelete: 'setNull'
				}
			})
		];
	}
}

MigrationCLI.run(import.meta.url, M);
