import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle, Loader, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { loadModels, getFaceDescriptor } from '../lib/faceApi';

type Status = 'idle' | 'loading_models' | 'ready' | 'capturing' | 'success' | 'error';

export default function Enroll() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [status, setStatus] = useState<Status>('loading_models');
  const [message, setMessage] = useState('Loading face recognition models...');
  const [form, setForm] = useState({ name: '', student_id: '', email: '' });
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [cameraOn, setCameraOn] = useState(false);

  useEffect(() => {
    loadModels()
      .then(() => { setStatus('idle'); setMessage(''); })
      .catch(() => { setStatus('error'); setMessage('Failed to load face models. Ensure model files are in /public/models.'); });
    return () => { stopCamera(); };
  }, []);

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOn(true);
      setStatus('ready');
      setMessage('');
    } catch {
      setStatus('error');
      setMessage('Cannot access camera. Please allow camera permission.');
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  }

  async function captureAndEnroll() {
    if (!videoRef.current || !canvasRef.current) return;
    if (!form.name.trim() || !form.student_id.trim()) {
      setMessage('Please fill in name and student ID before capturing.');
      return;
    }

    setStatus('capturing');
    setMessage('Detecting face...');

    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')!.drawImage(video, 0, 0);

    const descriptor = await getFaceDescriptor(video);
    if (!descriptor) {
      setStatus('ready');
      setMessage('No face detected. Position your face clearly in front of the camera.');
      return;
    }

    const imageData = canvas.toDataURL('image/jpeg', 0.8);
    setCapturedImage(imageData);

    const { error } = await supabase.from('students').insert({
      name: form.name.trim(),
      student_id: form.student_id.trim(),
      email: form.email.trim(),
      photo_url: imageData,
      face_descriptor: Array.from(descriptor),
    });

    if (error) {
      if (error.code === '23505') {
        setStatus('error');
        setMessage('A student with this ID already exists.');
      } else {
        setStatus('error');
        setMessage('Failed to save student: ' + error.message);
      }
      return;
    }

    stopCamera();
    setStatus('success');
    setMessage(`${form.name} enrolled successfully!`);
    setForm({ name: '', student_id: '', email: '' });
  }

  function reset() {
    setCapturedImage(null);
    setStatus('idle');
    setMessage('');
  }

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Enroll Student Face</h1>
        <p className="text-slate-500 text-sm mt-1">Register a new student with face recognition</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wide mb-4">Student Info</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Ahmed Benali"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Student ID *</label>
              <input
                type="text"
                value={form.student_id}
                onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))}
                placeholder="e.g. STU-2024-001"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="e.g. ahmed@university.edu"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wide mb-4">Face Capture</h2>

          <div className="relative bg-slate-100 rounded-lg overflow-hidden aspect-video mb-4">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={`w-full h-full object-cover ${cameraOn ? 'block' : 'hidden'}`}
            />
            <canvas ref={canvasRef} className="hidden" />
            {!cameraOn && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                {capturedImage ? (
                  <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
                ) : (
                  <>
                    <Camera size={40} className="mb-2" />
                    <p className="text-xs">Camera off</p>
                  </>
                )}
              </div>
            )}
            {status === 'capturing' && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <Loader size={32} className="text-white animate-spin" />
              </div>
            )}
          </div>

          {message && (
            <div className={`flex items-start gap-2 p-3 rounded-lg text-sm mb-4 ${
              status === 'success' ? 'bg-emerald-50 text-emerald-700' :
              status === 'error' ? 'bg-rose-50 text-rose-700' :
              'bg-sky-50 text-sky-700'
            }`}>
              {status === 'success' ? <CheckCircle size={16} className="mt-0.5 shrink-0" /> :
               status === 'error' ? <AlertCircle size={16} className="mt-0.5 shrink-0" /> :
               <Loader size={16} className="mt-0.5 shrink-0 animate-spin" />}
              {message}
            </div>
          )}

          <div className="flex gap-2">
            {status === 'success' ? (
              <button onClick={reset} className="w-full py-2 text-sm bg-sky-500 text-white rounded-lg font-medium hover:bg-sky-600 transition-colors">
                Enroll Another
              </button>
            ) : !cameraOn ? (
              <button
                onClick={startCamera}
                disabled={status === 'loading_models'}
                className="w-full py-2 text-sm bg-sky-500 text-white rounded-lg font-medium hover:bg-sky-600 transition-colors disabled:opacity-50"
              >
                {status === 'loading_models' ? 'Loading Models...' : 'Start Camera'}
              </button>
            ) : (
              <>
                <button onClick={stopCamera} className="flex-1 py-2 text-sm border border-slate-200 text-slate-600 rounded-lg font-medium hover:bg-slate-50 transition-colors">
                  Stop
                </button>
                <button
                  onClick={captureAndEnroll}
                  disabled={status === 'capturing'}
                  className="flex-1 py-2 text-sm bg-sky-500 text-white rounded-lg font-medium hover:bg-sky-600 transition-colors disabled:opacity-50"
                >
                  Capture & Enroll
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
