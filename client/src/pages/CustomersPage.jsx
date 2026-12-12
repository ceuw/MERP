import { Users } from 'lucide-react';
import ModulePlaceholder from '../components/ModulePlaceholder.jsx';

export default function CustomersPage() {
  return (
    <ModulePlaceholder
      title="Customers"
      subtitle="Manage customer details and order history."
      icon={Users}
      nextStep="Next up: customer directory, guest sales support, and spending history."
    />
  );
}
