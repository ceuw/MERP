import { ShoppingCart } from 'lucide-react';
import ModulePlaceholder from '../components/ModulePlaceholder.jsx';

export default function OrdersPage() {
  return (
    <ModulePlaceholder
      title="Orders"
      subtitle="Record sales, track payments, and manage order status."
      icon={ShoppingCart}
      nextStep="Next up: order creation, customer selection, payment tracking, and inventory deduction."
    />
  );
}
