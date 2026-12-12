import { Truck } from 'lucide-react';
import ModulePlaceholder from '../components/ModulePlaceholder.jsx';

export default function SuppliersPage() {
  return (
    <ModulePlaceholder
      title="Suppliers"
      subtitle="Keep track of wholesalers and vendor details."
      icon={Truck}
      nextStep="Next up: supplier directory, contact details, and purchase history."
    />
  );
}
