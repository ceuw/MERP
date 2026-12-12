import { ShoppingBag } from 'lucide-react';
import ModulePlaceholder from '../components/ModulePlaceholder.jsx';

export default function PurchasesPage() {
  return (
    <ModulePlaceholder
      title="Purchases"
      subtitle="Record supplier purchases and incoming stock."
      icon={ShoppingBag}
      nextStep="Next up: purchase records, supplier selection, line items, and inventory updates."
    />
  );
}
