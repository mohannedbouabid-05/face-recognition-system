import {
  LayoutDashboard,
  Users,
  UserPlus,
  CalendarDays,
  ScanFace,
  BarChart3,
  GraduationCap,
} from 'lucide-react';
import { Page } from '../types';

interface SidebarProps {
  current: Page;
  onChange: (page: Page) => void;
}

const nav: { label: string; page: Page; icon: React.ReactNode }[] = [
  { label: 'Dashboard', page: 'dashboard', icon: <LayoutDashboard size={18} /> },
  { label: 'Students', page: 'students', icon: <Users size={18} /> },
  { label: 'Enroll Face', page: 'enroll', icon: <UserPlus size={18} /> },
  { label: 'Sessions', page: 'sessions', icon: <CalendarDays size={18} /> },
  { label: 'Take Attendance', page: 'attendance', icon: <ScanFace size={18} /> },
  { label: 'Reports', page: 'reports', icon: <BarChart3 size={18} /> },
];

export default function Sidebar({ current, onChange }: SidebarProps) {
  return (
    <aside className="w-60 min-h-screen bg-slate-900 text-white flex flex-col">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-700">
        <div className="w-9 h-9 bg-sky-500 rounded-lg flex items-center justify-center">
          <GraduationCap size={20} />
        </div>
        <div>
          <div className="font-bold text-sm leading-tight">SmartAttend</div>
          <div className="text-xs text-slate-400">Face Recognition</div>
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {nav.map((item) => (
          <button
            key={item.page}
            onClick={() => onChange(item.page)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              current === item.page
                ? 'bg-sky-500 text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>
      <div className="px-6 py-4 border-t border-slate-700 text-xs text-slate-500">
        v1.0.0 &mdash; Smart Attendance
      </div>
    </aside>
  );
}
