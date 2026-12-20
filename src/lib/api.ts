const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';
export interface KeepCashUser { id:number; provider_id:number|null; full_name:string; email:string; role:'keepcash_admin'|'provider_user'; }
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, { ...options, credentials:'include', headers: { 'Content-Type':'application/json', ...(options.headers||{}) } });
  const data = await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.error || 'No se pudo conectar con KeepCash.');
  return data as T;
}
