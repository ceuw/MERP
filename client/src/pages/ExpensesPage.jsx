import { Receipt } from 'lucide-react';
import ModulePlaceholder from '../components/ModulePlaceholder.jsx';

export default function ExpensesPage() {
  return (
    <ModulePlaceholder
      title="Expenses"
      subtitle="Track operating costs like packaging, shipping, and rent."
      icon={Receipt}
      nextStep="Next up: expense records, categories, filters, and monthly totals."
    />
  );
}
