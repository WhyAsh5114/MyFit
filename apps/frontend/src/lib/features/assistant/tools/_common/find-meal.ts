/** The user's meal that the model named, since names are all it knows of them. */
export function findMealByName<Meal extends { name: string }>(
	meals: Meal[],
	name: string | null | undefined
): Meal | undefined {
	const wanted = name?.trim().toLowerCase();
	return wanted ? meals.find((meal) => meal.name.toLowerCase() === wanted) : undefined;
}
