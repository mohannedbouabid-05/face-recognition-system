/*
  # Smart Attendance System - Initial Schema

  ## Tables Created

  1. `students`
     - `id` (uuid, primary key)
     - `name` (text) - full name
     - `student_id` (text, unique) - institutional ID
     - `email` (text)
     - `photo_url` (text) - enrolled face photo
     - `face_descriptor` (float8[]) - 128-dimension face embedding
     - `created_at` (timestamptz)

  2. `sessions`
     - `id` (uuid, primary key)
     - `title` (text) - session/class name
     - `subject` (text)
     - `started_at` (timestamptz)
     - `ended_at` (timestamptz, nullable)
     - `status` (text) - 'active' | 'ended'
     - `created_at` (timestamptz)

  3. `attendance_records`
     - `id` (uuid, primary key)
     - `student_id` (uuid FK -> students.id)
     - `session_id` (uuid FK -> sessions.id)
     - `marked_at` (timestamptz)
     - `confidence` (float8) - face match confidence score
     - `method` (text) - 'face_recognition' | 'manual'

  ## Security
  - RLS enabled on all tables
  - Public read/write policies for demo (no auth required for desktop app scenario)
*/

CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  student_id text UNIQUE NOT NULL,
  email text DEFAULT '',
  photo_url text DEFAULT '',
  face_descriptor float8[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subject text DEFAULT '',
  started_at timestamptz DEFAULT now(),
  ended_at timestamptz,
  status text DEFAULT 'active',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES students(id) ON DELETE CASCADE,
  session_id uuid REFERENCES sessions(id) ON DELETE CASCADE,
  marked_at timestamptz DEFAULT now(),
  confidence float8 DEFAULT 1.0,
  method text DEFAULT 'face_recognition',
  UNIQUE(student_id, session_id)
);

CREATE INDEX IF NOT EXISTS idx_attendance_session ON attendance_records(session_id);
CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance_records(student_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);

ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read students"
  ON students FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow public insert students"
  ON students FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow public update students"
  ON students FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete students"
  ON students FOR DELETE
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow public read sessions"
  ON sessions FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow public insert sessions"
  ON sessions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow public update sessions"
  ON sessions FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete sessions"
  ON sessions FOR DELETE
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow public read attendance"
  ON attendance_records FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow public insert attendance"
  ON attendance_records FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow public update attendance"
  ON attendance_records FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete attendance"
  ON attendance_records FOR DELETE
  TO anon, authenticated
  USING (true);
