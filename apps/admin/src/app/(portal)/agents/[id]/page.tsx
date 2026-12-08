import { AgentDetailScreen } from '@/features/agents/AgentDetailScreen';

export interface AgentPageProps {
  params: Promise<{ id: string }>;
}

export default async function AgentPage({ params }: Readonly<AgentPageProps>) {
  return <AgentDetailScreen id={(await params).id} />;
}
