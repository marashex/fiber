import { useSource } from '@/hooks/use-source';
import { loadHorn } from '@/sources/libraries';

/**
 * Horn Library's hours. `result` is null until the first answer arrives, which is either
 * live data or the saved calendar.
 */
export function useHorn(campusDate: string) {
  return useSource(loadHorn, campusDate);
}
