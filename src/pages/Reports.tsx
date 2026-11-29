import { useEffect, useState } from 'react';
import { Download, Users, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Session, Student, AttendanceWithStudent } from '../types';

interface SessionReport {
  session: Session;
  totalStudents: number;
  present: number;
  absent: number;
  rate: number;
  records: AttendanceWithStudent[];
}

export default function Reports() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [report, setReport] = useState<SessionReport | null>(null);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.from('sessions').select('*').order('created_at', { ascending: false }).then(({ data }) => setSessions(data ?? []));
    supabase.from('students').select('*').then(({ data }) => setAllStudents(data ?? []));
  }, []);

  useEffect(() => {
    if (!selected) { setReport(null); return; }
    loadReport(selected);
  }, [selected]);

  async function loadReport(sessionId: string) {
    setLoading(true);
    const session = sessions.find(s => s.id === sessionId);
    if (!session) return;

    const { data: records } = await supabase
      .from('attendance_records')
      .select('*, students(*)')
      .eq('session_id', sessionId)
      .order('marked_at');

    const present = records?.length ?? 0;
    const total = allStudents.length;
    const absent = Math.max(0, total - present);

    setReport({
      session,
      totalStudents: total,
      present,
      absent,
      rate: total > 0 ? Math.round((present / total) * 100) : 0,
      records: (records ?? []) as AttendanceWithStudent[],
    });
    setLoading(false);
  }

  function exportCSV() {
    if (!report) return;
    const rows = [
      ['Student Name', 'Student ID', 'Email', 'Status', 'Time', 'Confidence', 'Method'],
      ...report.records.map(r => [
        r.students.name,
        r.students.student_id,
        r.students.email,
        'Present',
        new Date(r.marked_at).toLocaleString(),
        `${(r.confidence * 100).toFixed(1)}%`,
        r.method,
      ]),
      ...allStudents
        .filter(s => !report.records.find(r => r.student_id === s.id))
        .map(s => [s.name, s.student_id, s.email, 'Absent', '', '', '']),
    ];

    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_${report.session.title.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Reports</h1>
          <p className="text-slate-500 text-sm mt-1">Attendance analytics and export</p>
        </div>
        {report && (
          <button
            onClick={exportCSV}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors"
          >
            <Download size={15} /> Export CSV
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 mb-6">
        <label className="block text-sm font-medium text-slate-700 mb-2">Select Session</label>
        <select
          value={selected}
          onChange={e => setSelected(e.target.value)}
          className="w-full max-w-md px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          <option value="">— Choose a session —</option>
          {sessions.map(s => (
            <option key={s.id} value={s.id}>
              {s.title} {s.subject ? `(${s.subject})` : ''} — {new Date(s.started_at).toLocaleDateString()}
            </option>
          ))}
        </select>
      </div>

      {loading && <div className="text-center text-slate-400 py-12">Loading report...</div>}

      {report && !loading && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Total Students', value: report.totalStudents, icon: <Users size={18} />, color: 'text-sky-600 bg-sky-50' },
              { label: 'Present', value: report.present, icon: <CheckCircle size={18} />, color: 'text-emerald-600 bg-emerald-50' },
              { label: 'Absent', value: report.absent, icon: <XCircle size={18} />, color: 'text-rose-600 bg-rose-50' },
              { label: 'Attendance Rate', value: `${report.rate}%`, icon: null, color: 'text-slate-700 bg-slate-50' },
            ].map(c => (
              <div key={c.label} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
                <div className={`inline-flex items-center justify-center w-9 h-9 rounded-lg mb-3 ${c.color}`}>
                  {c.icon ?? <span className="text-sm font-bold">{report.rate}%</span>}
                </div>
                <div className="text-2xl font-bold text-slate-800">{c.value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{c.label}</div>
              </div>
            ))}
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Attendance Rate</span>
              <span>{report.rate}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${report.rate >= 75 ? 'bg-emerald-500' : report.rate >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`}
                style={{ width: `${report.rate}%` }}
              />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-700">Student Attendance Detail</h2>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-slate-500">
                  <th className="px-6 py-3 font-medium">Student</th>
                  <th className="px-6 py-3 font-medium">ID</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">Time</th>
                  <th className="px-6 py-3 font-medium">Confidence</th>
                  <th className="px-6 py-3 font-medium">Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {report.records.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-medium text-slate-700">{r.students.name}</td>
                    <td className="px-6 py-3 text-slate-500 font-mono">{r.students.student_id}</td>
                    <td className="px-6 py-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                        <CheckCircle size={10} /> Present
                      </span>
                    </td>
                    <td className="px-6 py-3 text-slate-500">{new Date(r.marked_at).toLocaleTimeString()}</td>
                    <td className="px-6 py-3 text-slate-500">{(r.confidence * 100).toFixed(1)}%</td>
                    <td className="px-6 py-3 text-slate-500 capitalize">{r.method.replace('_', ' ')}</td>
                  </tr>
                ))}
                {allStudents
                  .filter(s => !report.records.find(r => r.student_id === s.id))
                  .map(s => (
                    <tr key={s.id} className="hover:bg-slate-50 opacity-70">
                      <td className="px-6 py-3 font-medium text-slate-700">{s.name}</td>
                      <td className="px-6 py-3 text-slate-500 font-mono">{s.student_id}</td>
                      <td className="px-6 py-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-700">
                          <XCircle size={10} /> Absent
                        </span>
                      </td>
                      <td className="px-6 py-3 text-slate-400">—</td>
                      <td className="px-6 py-3 text-slate-400">—</td>
                      <td className="px-6 py-3 text-slate-400">—</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {!report && !loading && selected === '' && (
        <div className="text-center text-slate-400 py-16">
          <BarChartPlaceholder />
          <p className="mt-4 text-sm">Select a session above to view its attendance report.</p>
        </div>
      )}
    </div>
  );
}

function BarChartPlaceholder() {
  return (
    <div className="flex items-end justify-center gap-2 h-16">
      {[40, 65, 50, 80, 60, 75, 55].map((h, i) => (
        <div key={i} className="w-4 bg-slate-200 rounded-t" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}
