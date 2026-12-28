export const capacitorHealthKeys = {
	all: ['capacitorHealth'] as const,
	steps: () => [...capacitorHealthKeys.all, 'steps'] as const,
	stepsAccess: () => [...capacitorHealthKeys.steps(), 'access'] as const,
	stepsByDate: (date: string) => [...capacitorHealthKeys.steps(), 'date', date] as const
};
