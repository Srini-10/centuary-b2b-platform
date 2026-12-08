import { OrderDetailScreen } from '@/features/orders/OrderDetailScreen';

export interface OrderPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}

export default async function OrderPage({
  params,
  searchParams,
}: Readonly<OrderPageProps>) {
  return <OrderDetailScreen id={(await params).id} from={(await searchParams).from} />;
}
