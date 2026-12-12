import { Restaurant } from '../types';

export interface AtlasDataset {
  restaurants: Restaurant[];
}

/**
 * The nationwide dataset (2,800+ spots across 45 regional files) is ~600 KB
 * gzipped. Loading it as a separate chunk keeps the first paint of the map shell
 * quick on a phone; the map shows a small "불러오는 중" pill meanwhile.
 */
export async function loadAtlasDataset(): Promise<AtlasDataset> {
  const mod = await import('./restaurants');
  return { restaurants: mod.INITIAL_RESTAURANTS };
}
