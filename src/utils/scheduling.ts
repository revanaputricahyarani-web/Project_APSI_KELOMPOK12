import { Order, ProductionSchedule, Recipe, RecipeStep } from '../types/bakery';

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} mnt`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} jam` : `${h} jam ${m} mnt`;
}

export function getRecipeTotalMinutes(recipe?: Recipe): number {
  if (!recipe || recipe.steps.length === 0) return 60;
  return recipe.steps.reduce((sum, step) => sum + step.durationMinutes, 0);
}

export function formatDateIndo(dateStr: string): string {
  if (!dateStr) return '-';
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const dateObj = new Date(year, month - 1, day);
  const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  return `${days[dateObj.getDay()]}, ${day} ${months[month - 1]} ${year}`;
}

export interface StepInterval {
  step: RecipeStep;
  startMin: number;
  endMin: number;
  startTime: string;
  endTime: string;
}

export function computeStepIntervals(
  startTime: string,
  recipe?: Recipe,
  fallbackDurationMinutes = 60
): StepInterval[] {
  let cursor = timeToMinutes(startTime);
  if (!recipe || recipe.steps.length === 0) {
    return [
      {
        step: {
          id: 'default-step',
          order: 1,
          title: 'Produksi kue',
          instruction: 'Resep belum memiliki rincian tahap.',
          durationMinutes: fallbackDurationMinutes,
          cannotMultitask: false,
        },
        startMin: cursor,
        endMin: cursor + fallbackDurationMinutes,
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(cursor + fallbackDurationMinutes),
      },
    ];
  }

  const sorted = [...recipe.steps].sort((a, b) => a.order - b.order);
  return sorted.map((step) => {
    const startMin = cursor;
    const endMin = cursor + step.durationMinutes;
    cursor = endMin;
    return {
      step,
      startMin,
      endMin,
      startTime: minutesToTime(startMin),
      endTime: minutesToTime(endMin),
    };
  });
}

export interface ScheduleConflict {
  otherSchedule: ProductionSchedule;
  otherOrder: Order;
  proposedStep: StepInterval;
  otherStep: StepInterval;
  overlapStart: string;
  overlapEnd: string;
}

export function detectScheduleConflicts(params: {
  orderId: string;
  date: string;
  startTime: string;
  editingScheduleId?: string;
  orders: Order[];
  recipes: Recipe[];
  schedules: ProductionSchedule[];
}): ScheduleConflict[] {
  const { orderId, date, startTime, editingScheduleId, orders, recipes, schedules } = params;
  const targetOrder = orders.find((o) => o.id === orderId);
  if (!targetOrder) return [];

  const targetRecipe = recipes.find((r) => r.id === targetOrder.recipeId);
  const proposedSteps = computeStepIntervals(startTime, targetRecipe);

  const sameDaySchedules = schedules.filter(
    (s) => s.date === date && s.id !== editingScheduleId && s.orderId !== orderId
  );

  const conflicts: ScheduleConflict[] = [];

  for (const otherSch of sameDaySchedules) {
    const otherOrder = orders.find((o) => o.id === otherSch.orderId);
    if (!otherOrder || otherOrder.status === 'Selesai') continue;
    const otherRecipe = recipes.find((r) => r.id === otherOrder.recipeId);
    const otherDuration = Math.max(15, timeToMinutes(otherSch.endTime) - timeToMinutes(otherSch.startTime));
    const otherSteps = computeStepIntervals(otherSch.startTime, otherRecipe, otherDuration);

    for (const pStep of proposedSteps) {
      if (!pStep.step.cannotMultitask) continue;
      for (const oStep of otherSteps) {
        if (!oStep.step.cannotMultitask) continue;
        const overlapStartMin = Math.max(pStep.startMin, oStep.startMin);
        const overlapEndMin = Math.min(pStep.endMin, oStep.endMin);
        if (overlapStartMin < overlapEndMin) {
          conflicts.push({
            otherSchedule: otherSch,
            otherOrder,
            proposedStep: pStep,
            otherStep: oStep,
            overlapStart: minutesToTime(overlapStartMin),
            overlapEnd: minutesToTime(overlapEndMin),
          });
        }
      }
    }
  }

  return conflicts;
}

export function suggestNextAvailableSlot(params: {
  orderId: string;
  date: string;
  preferredStartTime: string;
  editingScheduleId?: string;
  orders: Order[];
  recipes: Recipe[];
  schedules: ProductionSchedule[];
}): string | null {
  const startMin = timeToMinutes(params.preferredStartTime);
  for (let offset = 15; offset <= 720; offset += 15) {
    const candidateMin = startMin + offset;
    if (candidateMin > 21 * 60) break;
    const candidateTime = minutesToTime(candidateMin);
    const conflicts = detectScheduleConflicts({
      ...params,
      startTime: candidateTime,
    });
    if (conflicts.length === 0) {
      return candidateTime;
    }
  }
  return null;
}
