const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers: { 'Content-Type':'application/json', ...(options.headers||{}) } });
  const data = await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.error || 'No se pudo conectar con KeepCash.');
  return data as T;
}
