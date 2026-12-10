import { Choices } from '@/components/choices';

const OPTIONS = [
  { value: 'all', label: 'all', hint: 'show all campuses' },
  { value: 'olin', label: 'olin', hint: 'show olin only' },
  { value: 'babson', label: 'babson', hint: 'show babson only' },
] as const;

export type CampusChoice = (typeof OPTIONS)[number]['value'];

type CampusFilterProps = {
  value: CampusChoice;
  onChange: (choice: CampusChoice) => void;
};

export function CampusFilter({ value, onChange }: CampusFilterProps) {
  return <Choices options={OPTIONS} value={value} onChange={onChange} />;
}
