import { useState } from 'react';
import { useAuth } from './auth/AuthContext';
import { AppPage, Navbar } from './components/Navbar';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { EventsPage } from './pages/EventsPage';
import { MyBookingsPage } from './pages/MyBookingsPage';

export function App() {
  const { user, logout } = useAuth();
  const [activePage, setActivePage] = useState<AppPage>('events');

  if (!user) {
    return <AuthPage />;
  }

  const currentPage: AppPage =
    activePage === 'admin' && user.role !== 'admin' ? 'events' : activePage;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Navbar
        user={user}
        activePage={currentPage}
        onNavigate={setActivePage}
        onLogout={() => {
          setActivePage('events');
          logout();
        }}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {currentPage === 'events' && (
          <EventsPage onGoToBookings={() => setActivePage('bookings')} />
        )}
        {currentPage === 'bookings' && <MyBookingsPage />}
        {currentPage === 'admin' && user.role === 'admin' && <AdminPage />}
      </main>
    </div>
  );
}

export default App;
