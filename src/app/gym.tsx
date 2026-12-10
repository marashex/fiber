import { NotBuilt } from '@/components/not-built';

export default function GymScreen() {
  return (
    <NotBuilt
      title="gym"
      missing="no gym hours yet"
      next="first up: hours for babson's rec center. how packed it is comes after."
    />
  );
}
