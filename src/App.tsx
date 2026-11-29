import { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Enroll from './pages/Enroll';
import Sessions from './pages/Sessions';
import Attendance from './pages/Attendance';
import Reports from './pages/Reports';
import { Page } from './types';

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');

  const content: Record<Page, React.ReactNode> = {
    dashboard: <Dashboard />,
    students: <Students />,
    enroll: <Enroll />,
    sessions: <Sessions />,
    attendance: <Attendance />,
    reports: <Reports />,
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar current={page} onChange={setPage} />
      <main className="flex-1 overflow-auto">
        {content[page]}
      </main>
    </div>
  );
}
