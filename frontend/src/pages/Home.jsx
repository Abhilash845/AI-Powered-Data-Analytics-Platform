import { AnalyticsHero } from '../components/ui/analytics-hero';
import { useAuth } from '../hooks/useAuth';

export default function Home() {
  const { currentUser, userProfile } = useAuth();

  return (
    <AnalyticsHero
      isAuthenticated={!!currentUser}
      userName={userProfile?.name || currentUser?.email}
    />
  );
}
