import { useEffect, useState } from 'react';
import { Plus, StopCircle, Clock, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Session } from '../types';

export default function Sessions() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', subject: '' });
  const [saving, setSaving] = useState(false);

  async function load() {
    const { data } = await supabase.from('sessions').select('*').order('created_at', { ascending: false });
    setSessions(data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function createSession() {
    if (!form.title.trim()) return;
    setSaving(true);
    await supabase.from('sessions').insert({ title: form.title.trim(), subject: form.subject.trim(), status: 'active' });
    setForm({ title: '', subject: '' });
    setShowForm(false);
    setSaving(false);
    load();
  }

  async function endSession(id: string) {
    await supabase.from('sessions').update({ status: 'ended', ended_at: new Date().toISOString() }).eq('id', id);
    setSessions(prev => prev.map(s => s.id === id ? { ...s, status: 'ended', ended_at: new Date().toISOString() } : s));
  }

  function duration(s: Session): string {
    const end = s.ended_at ? new Date(s.ended_at) : new Date();
    const ms = end.getTime() - new Date(s.started_at).getTime();
    const mins = Math.floor(ms / 60000);
    if (mins < 60) return `${mins}m`;
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Sessions</h1>
          <p className="text-slate-500 text-sm mt-1">Manage class attendance sessions</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-sky-500 text-white text-sm font-medium rounded-lg hover:bg-sky-600 transition-colors"
        >
          <Plus size={16} /> New Session
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-sky-200 p-6 mb-6">
          <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wide mb-4">Create New Session</h2>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Session Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Morning Lecture"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
              <input
                type="text"
                value={form.subject}
                onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                placeholder="e.g. Data Structures"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">Cancel</button>
            <button
              onClick={createSession}
              disabled={saving || !form.title.trim()}
              className="px-4 py-2 text-sm bg-sky-500 text-white rounded-lg font-medium hover:bg-sky-600 transition-colors disabled:opacity-50"
            >
              {saving ? 'Creating...' : 'Start Session'}
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading...</div>
        ) : sessions.length === 0 ? (
          <div className="p-8 text-center text-slate-400">No sessions yet. Create one to start tracking attendance.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr className="text-left text-slate-500">
                <th className="px-6 py-3 font-medium">Session</th>
                <th className="px-6 py-3 font-medium">Subject</th>
                <th className="px-6 py-3 font-medium">Started</th>
                <th className="px-6 py-3 font-medium">Duration</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {sessions.map(s => (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-700">{s.title}</td>
                  <td className="px-6 py-4 text-slate-500">{s.subject || '—'}</td>
                  <td className="px-6 py-4 text-slate-500">{new Date(s.started_at).toLocaleString()}</td>
                  <td className="px-6 py-4 text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={13} /> {duration(s)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      s.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {s.status === 'active' ? <><CheckCircle size={11} /> Active</> : 'Ended'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {s.status === 'active' && (
                      <button
                        onClick={() => endSession(s.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-600 border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors"
                      >
                        <StopCircle size={12} /> End
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
