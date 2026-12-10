import { NotBuilt } from '@/components/not-built';

export default function TransitScreen() {
  return (
    <NotBuilt
      title="transit"
      missing="no shuttle times yet"
      next="first up: the next BOW shuttle from east hall."
    />
  );
}
