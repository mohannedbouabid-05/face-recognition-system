import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle, Loader, AlertCircle, UserCheck, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { loadModels, getFaceDescriptor, findBestMatch } from '../lib/faceApi';
import { Session, Student } from '../types';

const MATCH_THRESHOLD = 0.5;

interface MarkedEntry {
  studentName: string;
  studentId: string;
  confidence: number;
  time: string;
}

type ScanStatus = 'idle' | 'loading_models' | 'ready' | 'scanning' | 'matched' | 'no_face' | 'no_match' | 'already_marked' | 'error';

export default function Attendance() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSession, setSelectedSession] = useState<string>('');
  const [students, setStudents] = useState<Student[]>([]);
  const [marked, setMarked] = useState<MarkedEntry[]>([]);
  const [cameraOn, setCameraOn] = useState(false);
  const [scanStatus, setScanStatus] = useState<ScanStatus>('loading_models');
  const [lastMsg, setLastMsg] = useState('');

  useEffect(() => {
    loadModels()
      .then(() => setScanStatus('idle'))
      .catch(() => { setScanStatus('error'); setLastMsg('Failed to load face models.'); });

    supabase.from('sessions').select('*').eq('status', 'active').order('created_at', { ascending: false }).then(({ data }) => setSessions(data ?? []));
    supabase.from('students').select('*').then(({ data }) => setStudents(data ?? []));

    return () => { stopCamera(); };
  }, []);

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOn(true);
      setScanStatus('ready');
      setLastMsg('');
      startAutoScan();
    } catch {
      setScanStatus('error');
      setLastMsg('Camera access denied.');
    }
  }

  function stopCamera() {
    if (intervalRef.current) clearInterval(intervalRef.current);
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    setCameraOn(false);
    setScanStatus('idle');
  }

  function startAutoScan() {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      scanFace();
    }, 2500);
  }

  async function scanFace() {
    if (!videoRef.current || !selectedSession) return;

    setScanStatus('scanning');
    const descriptor = await getFaceDescriptor(videoRef.current);

    if (!descriptor) {
      setScanStatus('no_face');
      setLastMsg('No face detected. Please look at the camera.');
      return;
    }

    const enrolled = students
      .filter(s => s.face_descriptor && s.face_descriptor.length > 0)
      .map(s => ({ id: s.id, descriptor: s.face_descriptor }));

    if (enrolled.length === 0) {
      setScanStatus('no_match');
      setLastMsg('No enrolled students found.');
      return;
    }

    const best = findBestMatch(Array.from(descriptor), enrolled);
    if (!best || best.distance > MATCH_THRESHOLD) {
      setScanStatus('no_match');
      setLastMsg(`Face not recognized (distance: ${best ? best.distance.toFixed(2) : 'N/A'})`);
      return;
    }

    const student = students.find(s => s.id === best.id);
    if (!student) return;

    const confidence = parseFloat((1 - best.distance).toFixed(3));

    const { error } = await supabase.from('attendance_records').insert({
      student_id: best.id,
      session_id: selectedSession,
      confidence,
      method: 'face_recognition',
    });

    if (error?.code === '23505') {
      setScanStatus('already_marked');
      setLastMsg(`${student.name} is already marked present.`);
      return;
    }

    setScanStatus('matched');
    const entry: MarkedEntry = {
      studentName: student.name,
      studentId: student.student_id,
      confidence,
      time: new Date().toLocaleTimeString(),
    };
    setMarked(prev => [entry, ...prev]);
    setLastMsg(`${student.name} marked present! (${(confidence * 100).toFixed(0)}%)`);
  }

  const statusColor: Record<ScanStatus, string> = {
    idle: 'text-slate-400',
    loading_models: 'text-sky-500',
    ready: 'text-slate-400',
    scanning: 'text-sky-500',
    matched: 'text-emerald-600',
    no_face: 'text-amber-500',
    no_match: 'text-rose-500',
    already_marked: 'text-amber-500',
    error: 'text-rose-600',
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Take Attendance</h1>
        <p className="text-slate-500 text-sm mt-1">Automatic face recognition attendance marking</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4">
            <label className="block text-sm font-medium text-slate-700 mb-2">Select Active Session *</label>
            <select
              value={selectedSession}
              onChange={e => setSelectedSession(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">— Choose a session —</option>
              {sessions.map(s => (
                <option key={s.id} value={s.id}>{s.title} {s.subject ? `(${s.subject})` : ''}</option>
              ))}
            </select>
            {sessions.length === 0 && (
              <p className="text-xs text-amber-600 mt-2">No active sessions. Create one in the Sessions page first.</p>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4">
            <div className="relative bg-slate-900 rounded-lg overflow-hidden aspect-video mb-4">
              <video ref={videoRef} autoPlay muted playsInline className={`w-full h-full object-cover ${cameraOn ? 'block' : 'hidden'}`} />
              {!cameraOn && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500">
                  <Camera size={48} className="mb-3 opacity-30" />
                  <p className="text-sm opacity-50">Camera is off</p>
                </div>
              )}
              {cameraOn && (
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${scanStatus === 'scanning' ? 'bg-sky-400 animate-pulse' : scanStatus === 'matched' ? 'bg-emerald-400' : 'bg-slate-400'}`} />
                  <span className="text-xs text-white/80 font-medium uppercase tracking-wide">
                    {scanStatus === 'scanning' ? 'Scanning...' : scanStatus === 'matched' ? 'Matched!' : 'Live'}
                  </span>
                </div>
              )}
            </div>

            {lastMsg && (
              <div className={`flex items-center gap-2 p-3 rounded-lg text-sm mb-4 ${
                scanStatus === 'matched' ? 'bg-emerald-50 text-emerald-700' :
                scanStatus === 'no_match' || scanStatus === 'error' ? 'bg-rose-50 text-rose-700' :
                'bg-amber-50 text-amber-700'
              }`}>
                {scanStatus === 'matched' ? <CheckCircle size={15} /> :
                 scanStatus === 'scanning' ? <Loader size={15} className="animate-spin" /> :
                 <AlertCircle size={15} />}
                {lastMsg}
              </div>
            )}

            <div className="flex gap-2">
              {!cameraOn ? (
                <button
                  onClick={startCamera}
                  disabled={scanStatus === 'loading_models' || !selectedSession}
                  className="w-full py-2.5 text-sm bg-sky-500 text-white rounded-lg font-medium hover:bg-sky-600 transition-colors disabled:opacity-50"
                >
                  {scanStatus === 'loading_models' ? 'Loading Models...' : 'Start Camera & Scan'}
                </button>
              ) : (
                <>
                  <button onClick={stopCamera} className="flex-1 py-2.5 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                    Stop Camera
                  </button>
                  <button onClick={scanFace} className="flex-1 py-2.5 text-sm bg-sky-500 text-white rounded-lg font-medium hover:bg-sky-600 transition-colors flex items-center justify-center gap-2">
                    <RefreshCw size={14} /> Scan Now
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4">
          <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wide mb-3">
            Marked Present ({marked.length})
          </h2>
          {marked.length === 0 ? (
            <p className="text-slate-400 text-xs text-center py-8">No attendance marked yet.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {marked.map((m, i) => (
                <div key={i} className="flex items-start gap-2 p-2.5 bg-emerald-50 rounded-lg border border-emerald-100">
                  <UserCheck size={14} className="text-emerald-600 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{m.studentName}</p>
                    <p className="text-xs text-slate-500">{m.studentId} &bull; {(m.confidence * 100).toFixed(0)}%</p>
                    <p className="text-xs text-slate-400">{m.time}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
