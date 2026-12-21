export const recipeKeys = {
	all: ['recipe'] as const,
	byUser: (userId: string) => [...recipeKeys.all, userId] as const,
	/** Every recipe of the user, apart from one recipe's own key, so a delete can reload lists alone. */
	list: (userId: string) => [...recipeKeys.byUser(userId), 'list'] as const,
	byId: (userId: string, id: string) => [...recipeKeys.byUser(userId), 'id', id] as const
};
