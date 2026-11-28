import { Order, Recipe } from '../types/bakery';

export interface AggregatedIngredientItem {
  key: string;
  name: string;
  unit: string;
  totalAmount: number;
  sources: {
    orderId: string;
    cakeName: string;
    customerName: string;
    amount: number;
  }[];
}

export interface ShoppingListResult {
  items: AggregatedIngredientItem[];
  missingRecipeOrders: Order[];
}

export function formatAmount(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(1).replace(/\.0$/, '');
}

export function calculateShoppingList(selectedOrders: Order[], recipes: Recipe[]): ShoppingListResult {
  const map = new Map<string, AggregatedIngredientItem>();
  const missingRecipeOrders: Order[] = [];

  for (const order of selectedOrders) {
    const recipe = order.recipeId
      ? recipes.find((r) => r.id === order.recipeId)
      : recipes.find((r) => r.name.toLowerCase().trim() === order.cakeName.toLowerCase().trim());

    if (!recipe || recipe.ingredients.length === 0) {
      missingRecipeOrders.push(order);
      continue;
    }

    const multiplier = order.quantity / Math.max(1, recipe.yieldPcs);

    for (const ing of recipe.ingredients) {
      const normalizedName = ing.name.trim().toLowerCase();
      const normalizedUnit = ing.unit.trim().toLowerCase();
      const key = `${normalizedName}__${normalizedUnit}`;
      const scaledAmount = ing.amount * multiplier;

      const existing = map.get(key);
      if (existing) {
        existing.totalAmount += scaledAmount;
        existing.sources.push({
          orderId: order.id,
          cakeName: order.cakeName,
          customerName: order.customerName,
          amount: scaledAmount,
        });
      } else {
        map.set(key, {
          key,
          name: ing.name.trim(),
          unit: ing.unit.trim(),
          totalAmount: scaledAmount,
          sources: [
            {
              orderId: order.id,
              cakeName: order.cakeName,
              customerName: order.customerName,
              amount: scaledAmount,
            },
          ],
        });
      }
    }
  }

  const items = Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'id'));

  return { items, missingRecipeOrders };
}
