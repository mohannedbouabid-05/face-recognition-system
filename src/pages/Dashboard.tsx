import { useEffect, useState } from 'react';
import { Users, CalendarDays, CheckCircle, TrendingUp } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Session, AttendanceRecord, Student } from '../types';

interface Stats {
  totalStudents: number;
  totalSessions: number;
  totalAttendance: number;
  activeSessions: number;
}

interface RecentSession extends Session {
  attendanceCount: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({ totalStudents: 0, totalSessions: 0, totalAttendance: 0, activeSessions: 0 });
  const [recentSessions, setRecentSessions] = useState<RecentSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [studentsRes, sessionsRes, attendanceRes] = await Promise.all([
        supabase.from('students').select('id', { count: 'exact', head: true }),
        supabase.from('sessions').select('*').order('created_at', { ascending: false }).limit(5),
        supabase.from('attendance_records').select('id', { count: 'exact', head: true }),
      ]);

      const activeRes = await supabase.from('sessions').select('id', { count: 'exact', head: true }).eq('status', 'active');

      setStats({
        totalStudents: studentsRes.count ?? 0,
        totalSessions: sessionsRes.data?.length ? (await supabase.from('sessions').select('id', { count: 'exact', head: true })).count ?? 0 : 0,
        totalAttendance: attendanceRes.count ?? 0,
        activeSessions: activeRes.count ?? 0,
      });

      if (sessionsRes.data) {
        const withCounts: RecentSession[] = await Promise.all(
          sessionsRes.data.map(async (s: Session) => {
            const r = await supabase.from('attendance_records').select('id', { count: 'exact', head: true }).eq('session_id', s.id);
            return { ...s, attendanceCount: r.count ?? 0 };
          })
        );
        setRecentSessions(withCounts);
      }
      setLoading(false);
    }
    load();
  }, []);

  const statCards = [
    { label: 'Total Students', value: stats.totalStudents, icon: <Users size={22} />, color: 'bg-sky-500' },
    { label: 'Total Sessions', value: stats.totalSessions, icon: <CalendarDays size={22} />, color: 'bg-emerald-500' },
    { label: 'Attendance Records', value: stats.totalAttendance, icon: <CheckCircle size={22} />, color: 'bg-amber-500' },
    { label: 'Active Sessions', value: stats.activeSessions, icon: <TrendingUp size={22} />, color: 'bg-rose-500' },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Overview of the attendance system</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-4 gap-6 mb-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((c) => (
            <div key={c.label} className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-slate-500 mb-1">{c.label}</p>
                  <p className="text-3xl font-bold text-slate-800">{c.value}</p>
                </div>
                <div className={`${c.color} text-white w-10 h-10 rounded-lg flex items-center justify-center`}>
                  {c.icon}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
        <h2 className="text-base font-semibold text-slate-700 mb-4">Recent Sessions</h2>
        {recentSessions.length === 0 ? (
          <p className="text-slate-400 text-sm">No sessions yet. Create one to get started.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="pb-3 font-medium">Title</th>
                <th className="pb-3 font-medium">Subject</th>
                <th className="pb-3 font-medium">Started</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Present</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {recentSessions.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 font-medium text-slate-700">{s.title}</td>
                  <td className="py-3 text-slate-500">{s.subject || '—'}</td>
                  <td className="py-3 text-slate-500">{new Date(s.started_at).toLocaleString()}</td>
                  <td className="py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      s.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {s.status === 'active' ? 'Active' : 'Ended'}
                    </span>
                  </td>
                  <td className="py-3 text-right font-semibold text-slate-700">{s.attendanceCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
