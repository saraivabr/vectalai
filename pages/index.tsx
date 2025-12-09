import { useEffect } from 'react';
import { useRouter } from 'next/router';

const Home: React.FC = () => {
  const router = useRouter();

  useEffect(() => {
    // Redireciona para a página principal (Conversas/Agent)
    router.replace('/agent');
  }, [router]);

  return null;
};

export default Home; 