import { LoginScreen } from '@/features/auth/LoginScreen';

export interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: Readonly<LoginPageProps>) {
  const { next } = await searchParams;
  return <LoginScreen next={next} />;
}
