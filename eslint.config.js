import path from 'node:path';
import { includeIgnoreFile } from '@eslint/compat';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');
const frontendGitignorePath = path.resolve(import.meta.dirname, 'apps/frontend/.gitignore');
const apiGitignorePath = path.resolve(import.meta.dirname, 'apps/api/.gitignore');

// Type information for components makes ESLint about 25 times slower, because it rebuilds the TypeScript
// program for every `.svelte` file. Only a few Svelte rules use it, so `pnpm lint` and the edit hook
// go without, and CI runs `lint:types` as well.
const LINT_TYPES = !!process.env.LINT_TYPES;

// `no-restricted-imports` set by a later config replaces an earlier one for the same file, so each
// file group below lists every restriction that applies to it.
const FRONTEND = 'apps/frontend/src';
const bitsUi = {
	name: 'bits-ui',
	message:
		'Import the component from `#lib/components/ui/`, which carries our styling and hit areas.'
};
// The barrel loads all of the 2,000 icon components, in every unit test and type check that reaches it.
const lucide = {
	name: '@lucide/svelte',
	message: "Import the icon's own file: `import PlusIcon from '@lucide/svelte/icons/plus'`."
};
// Applies everywhere: a path that climbs four folders breaks when either file moves.
const deepRelative = {
	regex: '^(\\.\\./){4,}',
	message:
		'Use an alias instead of climbing four or more folders (relative is for files of the same feature, resource or route): `#lib/*`, `#routes/*` or `#tests/*` in the frontend, `#lib/*`, `#src/*` or `#prisma/*` in the API.'
};
// Bun, Vite, tsc and Vitest all resolve `x.js` to `x.ts`, and the API's aliases only match `*.js`.
// `$types` is SvelteKit's generated route types, which has no file to name.
const missingExtension = {
	regex:
		'^(?!(\\.{1,2}/)+\\$types$)(\\.{1,2}/|#)(?!.*\\.(js|ts|svelte|json|css|webp|png|jpe?g|svg)(\\?.*)?$)',
	message:
		'Write the extension: `.js` for a TypeScript module (`../keys.js`, `./index.js` for a folder), `.svelte` for a component.'
};
const restrict = (paths, patterns = []) => ({
	'no-restricted-imports': [
		'error',
		{ paths, patterns: [deepRelative, missingExtension, ...patterns] }
	]
});

const importRules = [
	{
		files: ['apps/{frontend,api}/**/*.{ts,tsx,svelte}'],
		rules: restrict([])
	},
	{
		// shadcn-svelte wraps bits-ui with our tokens, 44px hit areas and translated labels.
		files: [`${FRONTEND}/**/*.{ts,svelte}`],
		ignores: [`${FRONTEND}/lib/components/ui/**`],
		rules: restrict([bitsUi, lucide])
	},
	{
		// Domain code is pure, so it can be tested with plain values and reused anywhere.
		files: [`${FRONTEND}/lib/domain/**/*.ts`],
		rules: restrict(
			[bitsUi, lucide],
			[
				{
					regex: '^(#lib/(clients|features|services|data|components)|\\$app/|@sveltejs/kit|svelte)',
					message:
						'`lib/domain` takes plain values and returns plain values. Do the I/O in the caller.'
				}
			]
		)
	},
	{
		// A load reads local data through a reader, so the keys it registers always match what it read.
		files: [`${FRONTEND}/routes/**/+layout.ts`, `${FRONTEND}/routes/**/+page.ts`],
		rules: restrict(
			[bitsUi, lucide],
			[
				{
					regex: '^#lib/clients/idb-client',
					message:
						'Read local data through a reader from `queries/`, so the load reruns when it changes.'
				}
			]
		)
	},
	{
		// Routes and their components read local data through a `load` and write through a
		// mutation hook, so every read reruns after a write or a sync.
		files: [`${FRONTEND}/routes/**/*.{svelte,svelte.ts}`],
		rules: restrict(
			[
				bitsUi,
				lucide,
				{
					name: '@tanstack/svelte-query',
					importNames: ['useQueryClient'],
					message: 'Use a feature hook. Only the account root and logout touch the query client.'
				}
			],
			[
				{
					regex: '^#lib/clients/idb-client(\\.js)?$',
					importNames: ['getDb', 'resetDb'],
					message:
						'Read in the route `load` with a reader, and write with a mutation hook from `lib/features`.'
				}
			]
		)
	}
];

// A word in markup that isn't a unit. Units read the same in every language we ship.
const WORD = '/(?!(kcal|kg|cm|ml|mg|mcg|lb|lbs|oz|ft|in)\\b)\\b[A-Za-z]{2,}/';
const copyRules = {
	// User-visible text goes through Paraglide, in every language we ship.
	files: [`${FRONTEND}/**/*.svelte`],
	ignores: [`${FRONTEND}/lib/components/ui/**`, `${FRONTEND}/lib/icons/**`],
	rules: {
		'no-restricted-syntax': [
			'error',
			{
				selector: `SvelteElement[name.name!='title'][name.name!='style'] > SvelteText[value=${WORD}]`,
				message: "Put user-visible text in `messages/*.json` and render it with `m['key']()`."
			},
			{
				// Text directly inside {#if}, {:else}, {#each}, {#snippet}, {#await} and {#key}.
				selector: `:matches(SvelteIfBlock, SvelteElseBlock, SvelteEachBlock, SvelteSnippetBlock, SvelteAwaitPendingBlock, SvelteAwaitThenBlock, SvelteAwaitCatchBlock, SvelteKeyBlock) > SvelteText[value=${WORD}]`,
				message: "Put user-visible text in `messages/*.json` and render it with `m['key']()`."
			},
			{
				selector: `SvelteAttribute[key.name=/^(aria-label|placeholder|title|alt)$/] > SvelteLiteral[value=${WORD}]`,
				message: "Put user-visible text in `messages/*.json` and render it with `m['key']()`."
			},
			{
				selector: "SvelteAttribute[key.name='data-sveltekit-replacestate']",
				message:
					'Do not use `data-sveltekit-replacestate` on a link inside a `HistoryOverlay`: replacing a shallow entry keeps the underlying `navigationIndex`, so Back updates the URL without rendering the previous page. Use `overlay.followLink` or `overlay.closeThen(...)` instead (docs/reference/frontend.md).'
			}
		]
	}
};

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	{
		basePath: 'apps/frontend',
		ignores: [
			...includeIgnoreFile(frontendGitignorePath).ignores,
			'android',
			'ios',
			'src/lib/components/ui'
		]
	},
	{
		basePath: 'apps/api',
		ignores: [...includeIgnoreFile(apiGitignorePath).ignores]
	},
	{
		// Emitted by `prisma contract emit` and the migration planner
		basePath: 'packages/shared',
		ignores: ['migrations/**', 'migrations-postgres/**', 'src/generated/**']
	},
	// A directive for a rule that only runs with types looks unused without them.
	{ linterOptions: { reportUnusedDisableDirectives: LINT_TYPES ? 'error' : 'off' } },
	js.configs.recommended,
	...ts.configs.recommended,
	...svelte.configs.recommended,
	{
		languageOptions: { globals: { ...globals.browser, ...globals.node } },
		rules: {
			// typescript-eslint strongly recommend that you do not use the no-undef lint rule on TypeScript projects.
			// see: https://typescript-eslint.io/troubleshooting/faqs/eslint/#i-get-errors-from-the-no-undef-rule-about-global-variables-not-being-defined-even-though-there-are-no-typescript-errors
			'no-undef': 'off'
		}
	},
	{
		// A `!` hides a value that can be missing; narrow it with a check instead. Tests may use one
		// right after asserting the value is there.
		files: ['apps/*/src/**/*.{ts,tsx,svelte}', 'apps/api/lib/**/*.ts', 'packages/*/src/**/*.ts'],
		rules: { '@typescript-eslint/no-non-null-assertion': 'error' }
	},
	{
		// A query file exports a local reader (`get…`, made with `defineReader`, which registers the
		// keys it reads) or a remote/device TanStack hook (`use…`). Covers every feature, so a new
		// domain is checked without editing this list.
		files: ['apps/frontend/src/lib/features/**/queries/*.ts'],
		rules: {
			'no-restricted-syntax': [
				'error',
				{
					selector: 'ExportNamedDeclaration > FunctionDeclaration, ExportDefaultDeclaration',
					message:
						'Export `const getX = defineReader(...)` for local data, or `const useX = () => createQuery(...)` for remote or device data.'
				},
				{
					selector:
						"ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[id.name=/^get[A-Z]/]:not([init.callee.name='defineReader'])",
					message: 'Define a local reader with `defineReader`, so it registers the keys it reads.'
				},
				{
					selector:
						'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator:not([id.name=/^(get|use)[A-Z]/])',
					message:
						'Name a local reader `get{Resource}…` and a remote or device query `use{Resource}…` (docs/reference/data-layer.md → Naming).'
				}
			]
		}
	},
	...importRules,
	copyRules,
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				...(LINT_TYPES && { projectService: true }),
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		},
		rules: LINT_TYPES
			? {}
			: {
					// Without types it reports nothing.
					'svelte/no-unused-props': 'off',
					// Without types it reports links built by a function that calls `resolve()`.
					'svelte/no-navigation-without-resolve': 'off'
				}
	}
);
