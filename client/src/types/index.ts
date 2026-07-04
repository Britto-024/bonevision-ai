export interface User {
  id: number
  email: string
  full_name: string
  role: 'user' | 'admin' | 'doctor'
  avatar_url?: string
  is_active: boolean
  created_at: string
}

export interface Patient {
  id: number
  name: string
  age?: number
  gender?: string
  patient_id?: string
}

export interface Prediction {
  id: number
  result: 'Fracture' | 'No Fracture'
  confidence: number
  bone_type?: string
  location?: string
  bbox?: [number, number, number, number]
  ai_explanation?: string
  severity?: 'mild' | 'moderate' | 'severe'
  recommendations?: string
  created_at: string
}

export interface Scan {
  id: number
  image_path: string
  annotated_image_path?: string
  heatmap_path?: string
  original_filename?: string
  status: 'pending' | 'processing' | 'done' | 'failed'
  created_at: string
  patient?: Patient
  prediction?: Prediction
}

export interface Report {
  id: number
  scan_id: number
  report_path: string
  doctor_notes?: string
  created_at: string
}

export interface DashboardStats {
  total_scans: number
  fractures_detected: number
  no_fracture: number
  accuracy_rate: number
  recent_scans: Scan[]
}

export interface AuthToken {
  access_token: string
  token_type: string
}
