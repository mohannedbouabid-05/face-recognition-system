export interface Student {
  id: string;
  name: string;
  student_id: string;
  email: string;
  photo_url: string;
  face_descriptor: number[];
  created_at: string;
}

export interface Session {
  id: string;
  title: string;
  subject: string;
  started_at: string;
  ended_at: string | null;
  status: 'active' | 'ended';
  created_at: string;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  session_id: string;
  marked_at: string;
  confidence: number;
  method: 'face_recognition' | 'manual';
}

export interface AttendanceWithStudent extends AttendanceRecord {
  students: Student;
}

export type Page = 'dashboard' | 'students' | 'enroll' | 'sessions' | 'attendance' | 'reports';
