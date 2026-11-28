import { CakeCategory } from '../types/bakery';

export const HERO_BAKERY_IMAGE = '/src/assets/images/hero_dapur_kue_1795834051750.jpg';

const IMAGE_PIE_SUSU = '/src/assets/images/kue_pie_susu_1795834052347.jpg';
const IMAGE_SUS_PASTEL = '/src/assets/images/kue_sus_pastel_1795834052656.jpg';
const IMAGE_LUMPUR_BOLU = '/src/assets/images/kue_lumpur_bolu_1795834053732.jpg';
const IMAGE_NASTAR = '/src/assets/images/kue_nastar_kering_1795834053827.jpg';

export function getCakeImageUrl(cakeName: string, category?: CakeCategory): string {
  const lower = cakeName.toLowerCase();

  if (lower.includes('pie')) return IMAGE_PIE_SUSU;
  if (lower.includes('sus') || lower.includes('pastel') || lower.includes('risoles') || lower.includes('lemper')) {
    return IMAGE_SUS_PASTEL;
  }
  if (lower.includes('lumpur') || lower.includes('bolu') || lower.includes('cake') || lower.includes('tape')) {
    return IMAGE_LUMPUR_BOLU;
  }
  if (lower.includes('nastar') || lower.includes('kastengel') || lower.includes('putri salju') || lower.includes('kering')) {
    return IMAGE_NASTAR;
  }

  if (category === 'Kue Kering') return IMAGE_NASTAR;
  if (category === 'Kue Bolu') return IMAGE_LUMPUR_BOLU;
  return IMAGE_PIE_SUSU;
}
