const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';
export interface KeepCashUser { id:number; provider_id:number|null; full_name:string; email:string; role:'keepcash_admin'|'provider_user'; provider_name?:string; }
let providerContextId:number|null=null;
export function setProviderContext(id:number|null){providerContextId=id;}
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, { ...options, credentials:'include', headers: { 'Content-Type':'application/json', ...(providerContextId?{'X-KeepCash-Provider-Id':String(providerContextId)}:{}), ...(options.headers||{}) } });
  const data = await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.error || 'No se pudo conectar con KeepCash.');
  return data as T;
}
