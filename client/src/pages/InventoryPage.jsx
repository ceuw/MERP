import { Package } from 'lucide-react';
import ModulePlaceholder from '../components/ModulePlaceholder.jsx';

export default function InventoryPage() {
  return (
    <ModulePlaceholder
      title="Inventory"
      subtitle="Manage products, stock levels, and pricing."
      icon={Package}
      nextStep="Next up: product list, add/edit product, stock tracking, and low-stock alerts."
    />
  );
}
