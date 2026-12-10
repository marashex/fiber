import { useSource } from '@/hooks/use-source';
import { loadBabson } from '@/sources/babson';

/**
 * Babson's dining hours. `result` is null until the first answer arrives, which is either
 * live data or the bundled usual hours.
 */
export function useBabson(campusDate: string) {
  return useSource(loadBabson, campusDate);
}
