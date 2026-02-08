export const MealCard = ({meal, onEdit})=>{
    return (
        <div className="meal-card">
            <p>
                <strong>Meal Type:</strong> {meal.mealType}
            </p>
{/* condition ? valueIfTrue : valueIfFalse */}
            <p>
                <strong>Recipe:</strong>{" "}
                {meal.recipeId ? meal.recipeId.title : "No recipe"}
            </p>

            <button onClick={() => onEdit(meal)}>Edit</button>
        </div>
    )
}