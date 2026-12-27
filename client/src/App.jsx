import { useSession } from './hooks/use-session.js';
import QueryState from './components/common/QueryState.jsx';
import Layout from './components/common/Layout.jsx';
import AuthPage from './pages/AuthPage.jsx';
import PatientPage from './pages/PatientPage.jsx';
import DoctorPage from './pages/DoctorPage.jsx';

export default function App() {
  const { session, setSession, signOut } = useSession();

  return (
    <QueryState query={session}>
      {(data) => {
        if (!data) return <AuthPage onLogin={setSession} />;
        const Page = data.user.role === 'doctor' ? DoctorPage : PatientPage;
        return (
          <Layout session={data} onLogout={signOut}>
            <Page key={data.user.id} session={data} />
          </Layout>
        );
      }}
    </QueryState>
  );
}
