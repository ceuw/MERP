import { BarChart3 } from 'lucide-react';
import ModulePlaceholder from '../components/ModulePlaceholder.jsx';

export default function ReportsPage() {
  return (
    <ModulePlaceholder
      title="Reports"
      subtitle="See sales, profit, inventory, and expense insights."
      icon={BarChart3}
      nextStep="Next up: profit overview, sales reports, best sellers, and CSV exports."
    />
  );
}
