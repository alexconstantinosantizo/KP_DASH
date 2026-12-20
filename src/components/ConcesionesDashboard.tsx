
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { apiRequest } from '../lib/api';
import {
  Activity, ArrowLeft, Bell, Building2, CalendarDays, Check,
  ChevronRight, ClipboardCheck, LayoutDashboard, LogOut,
  Plus, Search, ShieldCheck, Store, Users,
  X, Clock3, CircleAlert, Menu, FileSpreadsheet, Trash2
} from 'lucide-react';

interface Props {
  onChangePlatform: () => void;
  onLogout: () => void;
}

type Section =
  | 'resumen'
  | 'estadios'
  | 'eventos'
  | 'proveedores'
  | 'asignaciones'
  | 'revisiones';

type Venue = { id: number; name: string; city: string; status: string };
type EventItem = {
  id: number;
  name: string;
  venue: string;
  date: string;
  status: string;
};
type Provider = {
  id: number;
  name: string;
  contact: string;
  email: string;
  status: string;
};
type ProviderAccount = { id:number; name:string; email:string; status:string; provider_id:number; provider:string };
type Assignment = {
  id: number;
  event: string;
  provider: string;
  status: string;
};

type ReviewProduct = { id: number; nombre: string; descripcion?: string; precio: string; precioOriginal?: string; factor: string; categoria?: string; tipoProducto?: string; estado?: string; codigoEan?: string; comisionRk?: string; keepCash?: string; concesionPorcentaje?: string; imagen?: string };
type ReviewConcession = { id: number; datos: { zona: string; ubicacion: string; concesion: string; tipoPdv: string }; productos: ReviewProduct[] };
type ReviewSubmission = { id: string; evento: string; estadio: string; concesiones: ReviewConcession[]; estado: string; fecha: string; observaciones?: string; fechaRevision?: string };

const limpiarCategoria = (valor?: string) => (valor || '').replace(/^\d+\s*[-–.]\s*/, '').trim();
const normalizarClave = (valor?: string) => (valor || '').trim().toLocaleLowerCase('es-MX').replace(/\s+/g, ' ');
const claveProducto = (producto: ReviewProduct) => normalizarClave(producto.codigoEan) || normalizarClave(producto.nombre);
const compararEnvio = (submission: ReviewSubmission, previous?: ReviewSubmission) => {
  const nuevaConcesion = new Set<number>(); const nuevosProductos = new Set<string>(); const preciosCambiados = new Set<string>();
  if (!previous) return { nuevaConcesion, nuevosProductos, preciosCambiados, primeraEntrega: true };
  submission.concesiones.forEach((concesion) => {
    const anterior = previous.concesiones.find((item) => normalizarClave(item.datos.concesion) === normalizarClave(concesion.datos.concesion));
    if (!anterior) { nuevaConcesion.add(concesion.id); concesion.productos.forEach((p) => nuevosProductos.add(concesion.id + ':' + p.id)); return; }
    concesion.productos.forEach((producto) => {
      const previo = anterior.productos.find((p) => claveProducto(p) === claveProducto(producto));
      const id = concesion.id + ':' + producto.id;
      if (!previo) nuevosProductos.add(id); else if (Number(previo.precio) !== Number(producto.precio)) preciosCambiados.add(id);
    });
  });
  return { nuevaConcesion, nuevosProductos, preciosCambiados, primeraEntrega: false };
};

const SUBMISSIONS_KEY = 'keepcash_rk_envios';
const VENUES_KEY = 'keepcash_admin_estadios';
const EVENTS_KEY = 'keepcash_admin_eventos';
const PROVIDERS_KEY = 'keepcash_admin_proveedores';
const ASSIGNMENTS_KEY = 'keepcash_admin_asignaciones';
const readList = <T,>(key: string, fallback: T[]): T[] => {
  try { const value = JSON.parse(localStorage.getItem(key) || 'null'); return Array.isArray(value) ? value : fallback; }
  catch { return fallback; }
};
const readSubmissions = (): ReviewSubmission[] => {
  try { return JSON.parse(localStorage.getItem(SUBMISSIONS_KEY) || '[]'); } catch { return []; }
};

const exportSubmission = (submission: ReviewSubmission) => {
  const headers = ['Folio', 'Evento', 'Estadio', 'Fecha de envío', 'Estado de revisión', 'Zona', 'Ubicación', 'Concesión', 'Nombre del producto', 'Descripción', 'Precio', 'Precio original', 'Factor', 'Categoría', 'Tipo de producto', 'Código EAN', 'Observaciones KeepCash'];
  const rows = submission.concesiones.flatMap((concesion) => concesion.productos.map((producto) => [
    submission.id,
    submission.evento,
    submission.estadio,
    new Date(submission.fecha).toLocaleString('es-MX'),
    submission.estado,
    concesion.datos.zona,
    concesion.datos.ubicacion,
    concesion.datos.concesion,
    producto.nombre,
    producto.descripcion || '',
    producto.precio,
    producto.precioOriginal ?? '',
    producto.factor,
    limpiarCategoria(producto.categoria),
    limpiarCategoria(producto.tipoProducto),
    producto.codigoEan || '',
    submission.observaciones || '',
  ]));
  const csvCell = (value: unknown) => {
    const text = String(value ?? '');
    return `"${text.replace(/"/g, '""')}"`;
  };
  const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `RK_${submission.id}_${submission.evento.replace(/[^a-z0-9-_]+/gi, '_')}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};


const initialVenues: Venue[] = [];
const initialEvents: EventItem[] = [];
const initialProviders: Provider[] = [];
const initialAssignments: Assignment[] = [];

const navigation = [
  { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
  { id: 'estadios', label: 'Estadios', icon: Building2 },
  { id: 'eventos', label: 'Eventos', icon: CalendarDays },
  { id: 'proveedores', label: 'Proveedores', icon: Store },
  { id: 'asignaciones', label: 'Asignaciones', icon: Users },
  { id: 'revisiones', label: 'Revisiones', icon: ClipboardCheck },
] as const;

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-[#142235] outline-none transition focus:border-[#16B8A6] focus:ring-4 focus:ring-[#16B8A6]/10';

export function ConcesionesDashboard({ onChangePlatform, onLogout }: Props) {
  const [section, setSection] = useState<Section>('resumen');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [venues, setVenues] = useState<Venue[]>(initialVenues);
  const [events, setEvents] = useState<EventItem[]>(initialEvents);
  const [providers, setProviders] = useState<Provider[]>(initialProviders);
  const [providerAccounts,setProviderAccounts]=useState<ProviderAccount[]>([]);
  const [accountForm,setAccountForm]=useState({providerId:'',name:'',email:'',password:''});
  const [accountSaving,setAccountSaving]=useState(false);
  const [passwordForm,setPasswordForm]=useState({id:0,password:''});
  const [visiblePassword,setVisiblePassword]=useState('');
  const [assignments, setAssignments] = useState<Assignment[]>(initialAssignments);
  const [submissions, setSubmissions] = useState<ReviewSubmission[]>([]);
  const [observations, setObservations] = useState<Record<string, string>>({});
  const [expandedConcessions, setExpandedConcessions] = useState<Record<string, boolean>>({});
  const [concessionSearch, setConcessionSearch] = useState('');
  const [eventToDelete, setEventToDelete] = useState<EventItem | null>(null);
  const [venueToEdit, setVenueToEdit] = useState<Venue | null>(null);
  const [submissionToReturn, setSubmissionToReturn] = useState<string | null>(null);

  useEffect(() => {
    let active=true;
    const syncCatalogs=async()=>{
      try {
        const data=await apiRequest<{venues:Venue[];events:EventItem[];providers:Provider[];assignments:Assignment[]}>('/api/admin/catalogs');
        if(active){setVenues(data.venues);setEvents(data.events);setProviders(data.providers);setAssignments(data.assignments);}
      } catch(error) { console.error('No se pudieron cargar los catálogos',error); }
    };
    void syncCatalogs();
    return ()=>{active=false;};
  }, []);

  useEffect(() => {
    let active=true;
    const syncSubmissions=async()=>{try{const data=await apiRequest<ReviewSubmission[]>('/api/submissions');if(active)setSubmissions(data);}catch(error){console.error('No se pudieron sincronizar los envíos',error);}};
    void syncSubmissions();
    const refresh=()=>{void syncSubmissions();};
    window.addEventListener('focus',refresh);
    return ()=>{active=false;window.removeEventListener('focus',refresh);};
  }, []);

  const editVenue = (venue: Venue) => {
    setVenueToEdit(venue);
    setForm({name:venue.name,city:venue.city,venue:'',date:'',contact:'',email:'',event:'',provider:''});
    setModal(true);
  };
  const deleteVenue = async (venue: Venue) => {
    if (!window.confirm(`¿Desactivar el estadio ${venue.name}? Se conservarán sus eventos e historial.`)) return;
    try {
      await apiRequest(`/api/admin/venues/${venue.id}`,{method:'DELETE'});
      setVenues(old=>old.map(item=>item.id===venue.id?{...item,status:'Inactivo'}:item));
    } catch(error) { window.alert(error instanceof Error?error.message:'No se pudo desactivar el estadio.'); }
  };

  const deleteEvent = (event: EventItem) => setEventToDelete(event);

  const confirmDeleteEvent = () => {
    if (!eventToDelete) return;
    const eventName = eventToDelete.name;
    setEvents((current) => current.filter((item) => item.id !== eventToDelete.id));
    setAssignments((current) => current.filter((item) => item.event !== eventName));
    setEventToDelete(null);
  };

  const updateSubmissionStatus = async (id: string, estado: string) => {
    const comentario=(observations[id]||'').trim();
    try {
      const updated=await apiRequest<ReviewSubmission>(`/api/submissions/${encodeURIComponent(id)}/review`,{method:'PATCH',body:JSON.stringify({estado,observaciones:comentario})});
      setSubmissions(current=>current.map(item=>item.id===id?updated:item));
    } catch(error) { window.alert(error instanceof Error?error.message:'No se pudo guardar la revisión.'); }
  };

  const [form, setForm] = useState({
    name: '',
    city: '',
    venue: '',
    date: '',
    contact: '',
    email: '',
    event: '',
    provider: '',
  });

  const currentSection = navigation.find(item => item.id === section);
  const title = currentSection?.label ?? 'Resumen';

  const filteredEvents = useMemo(
    () => events.filter(item =>
      `${item.name} ${item.venue} ${item.status}`
        .toLowerCase().includes(search.toLowerCase())
    ),
    [events, search]
  );

  const filteredProviders = useMemo(
    () => providers.filter(item =>
      `${item.name} ${item.contact} ${item.email}`
        .toLowerCase().includes(search.toLowerCase())
    ),
    [providers, search]
  );

  const openModal = () => {
    setVenueToEdit(null);
    setForm({
      name: '',
      city: '',
      venue: venues[0]?.name ?? '',
      date: '',
      contact: '',
      email: '',
      event: events[0]?.name ?? '',
      provider: providers[0]?.name ?? '',
    });
    setModal(true);
  };

  useEffect(()=>{let active=true;apiRequest<ProviderAccount[]>('/api/admin/provider-accounts').then(data=>{if(active)setProviderAccounts(data);}).catch(error=>console.error('No se pudieron cargar cuentas',error));return()=>{active=false;};},[]);

  const createProviderAccount=async()=>{if(!accountForm.providerId||!accountForm.name.trim()||!accountForm.email.trim()||accountForm.password.length<12){window.alert('Completa los campos. La contraseña debe tener al menos 12 caracteres.');return;}setAccountSaving(true);try{const item=await apiRequest<ProviderAccount>('/api/admin/provider-accounts',{method:'POST',body:JSON.stringify({...accountForm,providerId:Number(accountForm.providerId)})});setProviderAccounts(old=>[...old,item]);setVisiblePassword(accountForm.password);setAccountForm({providerId:'',name:'',email:'',password:''});}catch(error){window.alert(error instanceof Error?error.message:'No se pudo crear la cuenta.');}finally{setAccountSaving(false);}};
  const resetProviderPassword=async()=>{if(passwordForm.password.length<12){window.alert('La contraseña debe tener al menos 12 caracteres.');return;}try{await apiRequest('/api/admin/provider-accounts/'+passwordForm.id+'/password',{method:'PATCH',body:JSON.stringify({password:passwordForm.password})});setVisiblePassword(passwordForm.password);setPasswordForm({id:0,password:''});window.alert('Contraseña restablecida. La sesión anterior del proveedor se cerró.');}catch(error){window.alert(error instanceof Error?error.message:'No se pudo restablecer la contraseña.');}};

  const saveRecord = async () => {
    try {
      if (section === 'estadios') {
        if (venueToEdit) {
          const item=await apiRequest<Venue>(`/api/admin/venues/${venueToEdit.id}`,{method:'PATCH',body:JSON.stringify({name:form.name,city:form.city})});
          setVenues(old=>old.map(v=>v.id===item.id?item:v));
        } else {
          const item=await apiRequest<Venue>('/api/admin/venues',{method:'POST',body:JSON.stringify({name:form.name,city:form.city})});
          setVenues(old=>[...old,item]);
        }
      } else if (section === 'eventos') {
        const venue=venues.find(item=>item.name===form.venue);
        if(!venue) throw new Error('Selecciona un estadio válido.');
        const item=await apiRequest<EventItem>('/api/admin/events',{method:'POST',body:JSON.stringify({name:form.name,date:form.date,venueId:venue.id})});
        setEvents(old=>[...old,item]);
      } else if (section === 'proveedores') {
        const item=await apiRequest<Provider>('/api/admin/providers',{method:'POST',body:JSON.stringify({name:form.name,contact:form.contact,email:form.email})});
        setProviders(old=>[...old,item]);
      } else if (section === 'asignaciones') {
        const event=events.find(item=>item.name===form.event),provider=providers.find(item=>item.name===form.provider);
        if(!event||!provider) throw new Error('Selecciona un evento y proveedor válidos.');
        const item=await apiRequest<Assignment>('/api/admin/assignments',{method:'POST',body:JSON.stringify({eventId:event.id,providerId:provider.id})});
        setAssignments(old=>[item,...old]);
      }
      setModal(false);
    } catch(error) {
      window.alert(error instanceof Error?error.message:'No se pudo guardar el registro.');
    }
  };

  const pageTitle = {
    resumen: 'Centro de operaciones',
    estadios: 'Administración de estadios',
    eventos: 'Gestión de eventos',
    proveedores: 'Directorio de proveedores',
    asignaciones: 'Asignación de proveedores',
    revisiones: 'Centro de revisiones',
  }[section];

  const descriptions = {
    resumen: 'Supervisa la operación de concesiones desde un solo lugar.',
    estadios: 'Registra y administra los recintos donde se realizan los eventos.',
    eventos: 'Crea eventos y define el estadio donde se llevarán a cabo.',
    proveedores: 'Administra las empresas que capturarán concesiones y productos.',
    asignaciones: 'Vincula empresas proveedoras con los eventos correspondientes.',
    revisiones: 'Consulta la información enviada por los proveedores.',
  }[section];

  const actionLabel = {
    resumen: '',
    estadios: 'Nuevo estadio',
    eventos: 'Nuevo evento',
    proveedores: 'Nuevo proveedor',
    asignaciones: 'Nueva asignación',
    revisiones: '',
  }[section];

  const stats = [
    { label: 'Estadios registrados', value: venues.length, icon: Building2, color: '#16B8A6' },
    { label: 'Eventos registrados', value: events.length, icon: CalendarDays, color: '#6479D8' },
    { label: 'Proveedores activos', value: providers.length, icon: Store, color: '#A1B94D' },
    { label: 'Asignaciones', value: assignments.length, icon: Users, color: '#D38A51' },
  ];

  const badge = (value: string) => (
    <span className="inline-flex items-center rounded-full border border-[#16B8A6]/20 bg-[#16B8A6]/10 px-2.5 py-1 text-[10px] font-bold text-[#13877C]">
      {value}
    </span>
  );

  const tableHead = (columns: string[]) => (
    <thead>
      <tr className="border-b border-slate-100 bg-slate-50/80">
        {columns.map(column => (
          <th key={column} className="px-5 py-4 text-left text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            {column}
          </th>
        ))}
      </tr>
    </thead>
  );

  const emptyState = (message: string) => (
    <div className="px-5 py-12 text-center text-sm text-slate-400">{message}</div>
  );

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_90%_5%,rgba(22,184,166,.13),transparent_30%),linear-gradient(135deg,#EAF2F0,#F3F2EC_55%,#EAF0F7)] text-[#142235]">
      {mobileMenu && (
        <button
          aria-label="Cerrar menú"
          onClick={() => setMobileMenu(false)}
          className="fixed inset-0 z-30 bg-[#101C2C]/50 lg:hidden"
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[255px] flex-col bg-[#101C2C] text-white transition-transform duration-300 ${mobileMenu ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="flex h-[78px] items-center gap-3 border-b border-white/10 px-6">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#16B8A6] text-[#101C2C]">
            <Store size={21} />
          </div>
          <div>
            <p className="text-[18px] font-extrabold tracking-tight">keepcash<span className="text-[#16B8A6]">.</span></p>
            <p className="text-[9px] font-bold tracking-[.18em] text-slate-400">CONCESIONES</p>
          </div>
          <button onClick={() => setMobileMenu(false)} className="ml-auto lg:hidden"><X size={19} /></button>
        </div>

        <div className="px-5 pt-7">
          <p className="px-3 text-[9px] font-extrabold tracking-[.18em] text-slate-500">ADMINISTRACIÓN</p>
          <nav className="mt-3 space-y-1">
            {navigation.map(item => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setSection(item.id);
                    setSearch('');
                    setMobileMenu(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-semibold transition ${active ? 'bg-[#16B8A6]/15 text-white' : 'text-slate-400 hover:bg-white/[.06] hover:text-white'}`}
                >
                  <Icon size={17} className={active ? 'text-[#5DE0D1]' : ''} />
                  {item.label}
                  {active && <ChevronRight size={15} className="ml-auto text-[#5DE0D1]" />}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto border-t border-white/10 p-5">
          <button
            onClick={onChangePlatform}
            className="mb-4 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-400 transition hover:bg-white/[.06] hover:text-white"
          >
            <ArrowLeft size={15} /> Centro de plataformas
          </button>
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/[.06] p-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-[#C8F169] text-xs font-extrabold text-[#101C2C]">KC</div>
            <div>
              <p className="text-xs font-bold">Administración</p>
              <p className="text-[10px] text-slate-400">Equipo KeepCash</p>
            </div>
          </div>
          <button onClick={onLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-400 hover:bg-white/[.06] hover:text-white">
            <LogOut size={15} /> Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="lg:pl-[255px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-[#E1E8E7] bg-white/85 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileMenu(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 lg:hidden">
              <Menu size={18} />
            </button>
            <div>
              <p className="text-[9px] font-extrabold tracking-[.16em] text-slate-400">KEEP CASH BUSINESS SUITE / CONCESIONES</p>
              <p className="mt-1 text-sm font-bold">{title}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-[#E8F8F5] px-3 py-1.5 text-[10px] font-bold text-[#13877C] sm:inline-flex">Datos conectados a MySQL</span>
            <button aria-label="Notificaciones" className="relative grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-500">
              <Bell size={17} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#16B8A6]" />
            </button>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-[#DDF5EF] text-xs font-extrabold text-[#167D73]">KC</div>
          </div>
        </header>

        <main className="mx-auto max-w-[1450px] px-5 py-7 sm:px-8 sm:py-9 lg:px-10">
          <motion.div
            key={section}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: .25 }}
          >
            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="mb-2 text-[10px] font-extrabold tracking-[.17em] text-[#159B8E]">PANEL ADMINISTRATIVO</p>
                <h1 className="text-[28px] font-semibold tracking-[-.045em] text-[#101C2C] sm:text-[34px]">{pageTitle}</h1>
                <p className="mt-2 text-sm text-slate-500">{descriptions}</p>
              </div>
              {actionLabel && (
                <button onClick={openModal} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#101C2C] px-5 py-3 text-xs font-bold text-white shadow-lg shadow-[#101C2C]/10 transition hover:bg-[#173B55]">
                  <Plus size={16} /> {actionLabel}
                </button>
              )}
            </div>

            {section === 'resumen' && (
              <>
                <div className="relative mb-6 overflow-hidden rounded-[24px] bg-[linear-gradient(115deg,#101C2C,#173B55_58%,#147F79)] p-7 text-white shadow-[0_18px_45px_rgba(16,28,44,.15)] sm:p-9">
                  <div className="absolute -right-10 -top-24 h-64 w-64 rounded-full border-[30px] border-[#C8F169]/10" />
                  <div className="relative max-w-2xl">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[9px] font-extrabold tracking-widest text-[#C8F169]">
                      <Activity size={12} /> OPERACIÓN DE CONCESIONES
                    </span>
                    <h2 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">Todo listo para coordinar tus eventos.</h2>
                    <p className="mt-3 max-w-xl text-sm leading-6 text-slate-200/80">
                      Administra recintos, eventos y empresas proveedoras. Revisa la información antes de autorizarla para configuración POS.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {stats.map((stat, index) => {
                    const Icon = stat.icon;
                    return (
                      <motion.div
                        key={stat.label}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * .06 }}
                        className="rounded-[19px] border border-white/80 bg-white/85 p-5 shadow-[0_8px_25px_rgba(16,28,44,.045)]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500">{stat.label}</span>
                          <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: `${stat.color}18`, color: stat.color }}>
                            <Icon size={19} />
                          </span>
                        </div>
                        <p className="mt-5 text-3xl font-semibold tracking-tight text-[#101C2C]">{stat.value}</p>
                        <p className="mt-1 text-[10px] text-slate-400">Registros de demostración</p>
                      </motion.div>
                    );
                  })}
                </div>

                <div className="mt-6 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
                  <section className="rounded-[20px] border border-white bg-white/90 p-6 shadow-sm">
                    <div className="mb-5 flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-[#142235]">Eventos recientes</h3>
                        <p className="mt-1 text-xs text-slate-400">Actividad registrada en la plataforma</p>
                      </div>
                      <button onClick={() => setSection('eventos')} className="text-xs font-bold text-[#159B8E]">Ver todos</button>
                    </div>
                    <div className="space-y-3">
                      {events.slice(0, 4).map(event => (
                        <div key={event.id} className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#E8F8F5] text-[#159B8E]"><CalendarDays size={18} /></div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold">{event.name}</p>
                            <p className="mt-1 text-[11px] text-slate-400">{event.venue} · {event.date}</p>
                          </div>
                          {badge(event.status)}
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="rounded-[20px] border border-white bg-white/90 p-6 shadow-sm">
                    <div className="mb-5">
                      <h3 className="font-semibold">Actividad de revisión</h3>
                      <p className="mt-1 text-xs text-slate-400">Estado del flujo de aprobación</p>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-600"><Clock3 size={17} /></span>
                        <div><p className="text-sm font-semibold">Pendiente de revisión</p><p className="mt-1 text-xs text-slate-400">Los envíos de RK aparecerán aquí para su revisión.</p></div>
                      </div>
                      <div className="flex items-start gap-3">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E8F8F5] text-[#159B8E]"><ShieldCheck size={17} /></span>
                        <div><p className="text-sm font-semibold">Flujo de aprobación definido</p><p className="mt-1 text-xs text-slate-400">Revisión antes de habilitar datos para POS.</p></div>
                      </div>
                      <button onClick={() => setSection('revisiones')} className="mt-2 flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-600 hover:bg-slate-50">
                        Ir a revisiones <ChevronRight size={15} />
                      </button>
                    </div>
                  </section>
                </div>
              </>
            )}

            {section === 'estadios' && (
              <section className="overflow-hidden rounded-[20px] border border-white bg-white/90 shadow-sm">
                {tableHead(['Estadio', 'Ciudad', 'Estado', 'Acciones'])}
                <tbody>
                  {venues.map(item => (
                    <tr key={item.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-5 py-4 text-sm font-bold">{item.name}</td>
                      <td className="px-5 py-4 text-sm text-slate-500">{item.city}</td>
                      <td className="px-5 py-4">{badge(item.status)}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button onClick={()=>editVenue(item)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-[#16B8A6] hover:text-[#13877C]">Editar</button>
                          <button onClick={()=>deleteVenue(item)} disabled={item.status==='Inactivo'} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40">Desactivar</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {venues.length === 0 && emptyState('Todavía no hay estadios registrados.')}
              </section>
            )}

            {section === 'eventos' && (
              <section className="space-y-4">
                <div className="rounded-[20px] border border-white bg-white/90 p-4 shadow-sm">
                  <div className="relative max-w-sm">
                    <Search size={16} className="absolute left-3 top-3 text-slate-400" />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar eventos..." className={`${inputClass} pl-9`} />
                  </div>
                </div>
                {filteredEvents.length === 0 ? emptyState('No se encontraron eventos.') : (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filteredEvents.map(item => (
                      <article key={item.id} className="rounded-[20px] border border-white bg-white/95 p-5 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#EEF2FF] text-[#6479D8]"><CalendarDays size={20} /></span>
                          {badge(item.status)}
                        </div>
                        <h3 className="mt-4 text-base font-bold text-[#142235]">{item.name}</h3>
                        <p className="mt-2 flex items-center gap-2 text-sm text-slate-500"><Building2 size={15} /> {item.venue}</p>
                        <p className="mt-1 flex items-center gap-2 text-sm text-slate-500"><Clock3 size={15} /> {item.date}</p>
                        <button type="button" onClick={() => deleteEvent(item)} className="mt-5 inline-flex items-center gap-2 rounded-xl border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50"><Trash2 size={15} /> Eliminar evento</button>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {section === 'proveedores' && (
              <div className="space-y-5">
                <section className="rounded-[20px] border border-white bg-white/90 p-5 shadow-sm">
                  <h3 className="font-semibold">Crear cuenta de acceso</h3><p className="mt-1 text-xs text-slate-500">Crea usuarios para empresas proveedoras registradas.</p>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <label className="text-xs font-bold text-slate-600">Empresa<select className="${inputClass} mt-2" value={accountForm.providerId} onChange={e=>setAccountForm(o=>({...o,providerId:e.target.value}))}><option value="">Selecciona empresa</option>{providers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
                    <label className="text-xs font-bold text-slate-600">Nombre de usuario<input className="${inputClass} mt-2" value={accountForm.name} onChange={e=>setAccountForm(o=>({...o,name:e.target.value}))}/></label>
                    <label className="text-xs font-bold text-slate-600">Correo de acceso<input type="email" className="${inputClass} mt-2" value={accountForm.email} onChange={e=>setAccountForm(o=>({...o,email:e.target.value}))}/></label>
                    <label className="text-xs font-bold text-slate-600">Contraseña inicial<input type="password" autoComplete="new-password" className="${inputClass} mt-2" value={accountForm.password} onChange={e=>setAccountForm(o=>({...o,password:e.target.value}))} placeholder="Mínimo 12 caracteres"/></label>
                  </div><button type="button" disabled={accountSaving} onClick={()=>void createProviderAccount()} className="mt-4 rounded-xl bg-[#101C2C] px-5 py-3 text-xs font-bold text-white">{accountSaving?'Creando…':'Crear cuenta'}</button>
                </section>
                {visiblePassword&&<section className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-sm font-bold text-emerald-800">Contraseña temporal (se muestra solo ahora)</p><p className="mt-2 break-all font-mono text-sm">{visiblePassword}</p><button type="button" onClick={()=>{navigator.clipboard?.writeText(visiblePassword);}} className="mt-2 text-xs font-bold text-emerald-800">Copiar contraseña</button><button type="button" onClick={()=>setVisiblePassword('')} className="ml-4 text-xs text-emerald-800">Ocultar</button></section>}
                <section className="overflow-hidden rounded-[20px] border border-white bg-white/90 shadow-sm"><div className="border-b border-slate-100 p-4"><h3 className="mb-3 font-semibold">Cuentas de proveedores (incluye RK)</h3><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar empresa, usuario o correo…" className="${inputClass} max-w-sm"/></div><div className="overflow-x-auto"><table className="w-full min-w-[750px] text-left">{tableHead(['Empresa','Usuario','Correo de acceso','Estado','Contraseña'])}<tbody>{providerAccounts.filter(a=>(a.provider+' '+a.name+' '+a.email).toLowerCase().includes(search.toLowerCase())).map(a=><tr key={a.id} className="border-b border-slate-100"><td className="px-5 py-4 text-sm font-bold">{a.provider}</td><td className="px-5 py-4 text-sm">{a.name}</td><td className="px-5 py-4 text-sm">{a.email}</td><td className="px-5 py-4">{badge(a.status)}</td><td className="px-5 py-4"><button type="button" onClick={()=>setPasswordForm({id:a.id,password:''})} className="text-xs font-bold text-[#087F75]">Restablecer contraseña</button></td></tr>)}</tbody></table>{providerAccounts.length===0&&emptyState('No hay cuentas de proveedores registradas.')}</div></section>
                {passwordForm.id!==0&&<div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6"><h3 className="font-bold">Restablecer contraseña</h3><p className="mt-2 text-xs text-slate-500">La contraseña nueva se mostrará una sola vez y se cerrarán las sesiones anteriores.</p><input type="password" autoComplete="new-password" className="${inputClass} mt-4" placeholder="Nueva contraseña (mín. 12)" value={passwordForm.password} onChange={e=>setPasswordForm(o=>({...o,password:e.target.value}))}/><div className="mt-4 flex justify-end gap-2"><button onClick={()=>setPasswordForm({id:0,password:''})} className="rounded-lg border px-4 py-2 text-xs">Cancelar</button><button onClick={()=>void resetProviderPassword()} className="rounded-lg bg-[#101C2C] px-4 py-2 text-xs font-bold text-white">Guardar contraseña</button></div></div></div>}
              </div>
            )}

            {section === 'asignaciones' && (
              <section className="overflow-hidden rounded-[20px] border border-white bg-white/90 shadow-sm">
                <div className="border-b border-slate-100 p-5">
                  <h3 className="font-semibold">Empresas asignadas por evento</h3>
                  <p className="mt-1 text-xs text-slate-400">Un evento puede tener varios proveedores responsables.</p>
                </div>
                <table className="w-full min-w-[600px] text-left">
                  {tableHead(['Evento', 'Proveedor', 'Estado'])}
                  <tbody>
                    {assignments.map(item => (
                      <tr key={item.id} className="border-b border-slate-100 last:border-0">
                        <td className="px-5 py-4 text-sm font-bold">{item.event}</td>
                        <td className="px-5 py-4 text-sm text-slate-500">{item.provider}</td>
                        <td className="px-5 py-4">{badge(item.status)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {assignments.length === 0 && emptyState('Todavía no hay asignaciones.')}
              </section>
            )}

            {section === 'revisiones' && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white bg-white/90 p-5 shadow-sm">
                  <div>
                    <h2 className="font-semibold text-[#142235]">Envíos de proveedores</h2>
                    <p className="mt-1 text-xs text-slate-400">Los registros de RK guardados en este navegador aparecen aquí.</p>
                  </div>
                  <button type="button" onClick={async () => { try { setSubmissions(await apiRequest<ReviewSubmission[]>('/api/submissions')); } catch (error) { window.alert(error instanceof Error ? error.message : 'No se pudo actualizar.'); } }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50">Actualizar bandeja</button>
                </div>
                {submissions.length === 0 ? (
                  <div className="rounded-[20px] border border-white bg-white/90 p-10 text-center shadow-sm">
                    <ClipboardCheck size={30} className="mx-auto text-[#159B8E]" />
                    <h3 className="mt-4 font-semibold">Todavía no hay envíos</h3>
                    <p className="mt-2 text-sm text-slate-500">Cuando RK envíe una captura desde este mismo navegador, aparecerá aquí.</p>
                  </div>
                ) : submissions.map((submission) => {
                  const anteriores = submissions.filter((item) => item.evento === submission.evento && new Date(item.fecha).getTime() < new Date(submission.fecha).getTime()).sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
                  const cambios = compararEnvio(submission, anteriores[0]);
                  const pending = submission.estado === 'Pendiente de revisión';
                  const totalProducts = submission.concesiones.reduce((sum, item) => sum + item.productos.length, 0);
                  return (
                    <article key={submission.id} className="overflow-hidden rounded-[20px] border border-white bg-white/95 shadow-sm">
                      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-start">
                        <div>
                          <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold ${pending ? 'bg-amber-50 text-amber-700' : submission.estado === 'Aprobado' ? 'bg-[#E8F8F5] text-[#13877C]' : 'bg-rose-50 text-rose-700'}`}>{submission.estado}</span>
                          <h3 className="mt-3 text-lg font-semibold text-[#142235]">{submission.evento}</h3>
                          <p className="mt-1 text-xs text-slate-500">{submission.estadio} · RK · Folio {submission.id}</p>
                          <p className="mt-1 text-[10px] text-slate-400">Enviado: {new Date(submission.fecha).toLocaleString('es-MX')}</p>
                          <div className="mt-3 flex flex-wrap gap-2">{cambios.primeraEntrega ? <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">Primera entrega · sin histórico</span> : <><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">Verde · nuevo producto / concesión</span><span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">Ámbar · cambio de precio</span></>}</div>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <button type="button" onClick={() => exportSubmission(submission)} className="inline-flex items-center gap-2 rounded-xl border border-[#16B8A6]/30 bg-[#E8F8F5] px-4 py-3 text-xs font-bold text-[#13877C] transition hover:bg-[#D8F3ED]"><FileSpreadsheet size={15} /> Descargar Excel (CSV)</button>
                          <div className="rounded-xl bg-slate-50 px-4 py-3"><p className="text-[10px] text-slate-400">Concesiones</p><p className="mt-1 text-xl font-bold">{submission.concesiones.length}</p></div>
                          <div className="rounded-xl bg-slate-50 px-4 py-3"><p className="text-[10px] text-slate-400">Productos</p><p className="mt-1 text-xl font-bold">{totalProducts}</p></div>
                        </div>
                      </div>
                      <div className="space-y-4 p-5">
                        <div className="space-y-2">
                          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Concesiones del envío</p>
                              <span className="mt-1 block text-[10px] text-slate-400">Selecciona una para consultar sus productos</span>
                            </div>
                            <div className="relative w-full sm:max-w-xs">
                              <Search size={15} className="absolute left-3 top-3 text-slate-400" />
                              <input
                                value={concessionSearch}
                                onChange={(e) => setConcessionSearch(e.target.value)}
                                placeholder="Buscar concesión, zona o ubicación..."
                                aria-label="Buscar concesiones"
                                className={`${inputClass} py-2.5 pl-9`}
                              />
                            </div>
                          </div>
                          {submission.concesiones.filter((item) => `${item.datos.concesion} ${item.datos.zona} ${item.datos.ubicacion} ${item.datos.tipoPdv}`.toLocaleLowerCase('es-MX').includes(concessionSearch.trim().toLocaleLowerCase('es-MX'))).length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-400">No se encontraron concesiones con esa búsqueda.</div>
                          ) : submission.concesiones.filter((item) => `${item.datos.concesion} ${item.datos.zona} ${item.datos.ubicacion} ${item.datos.tipoPdv}`.toLocaleLowerCase('es-MX').includes(concessionSearch.trim().toLocaleLowerCase('es-MX'))).map((concession, ci) => {
                            const concessionKey = submission.id + ':' + concession.id;
                            const expanded = !!expandedConcessions[concessionKey];
                            return (
                              <div key={concession.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                                <button type="button" aria-expanded={expanded} onClick={() => setExpandedConcessions(old => ({ ...old, [concessionKey]: !old[concessionKey] }))} className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${cambios.nuevaConcesion.has(concession.id) ? 'border-l-4 border-emerald-500 bg-emerald-50/70' : 'bg-slate-50/80'}`}>
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h4 className="text-sm font-bold text-[#142235]">{concession.datos.concesion || `Concesión ${ci + 1}`}</h4>
                                      {cambios.nuevaConcesion.has(concession.id) && <span className="rounded-full bg-emerald-600 px-2 py-1 text-[9px] font-extrabold text-white">NUEVA</span>}
                                    </div>
                                    <p className="mt-1 text-xs text-slate-500">Zona: {concession.datos.zona || '—'} · Ubicación: {concession.datos.ubicacion || '—'}</p>
                                    <p className="mt-1 text-[10px] font-semibold text-slate-400">{concession.productos.length} producto(s)</p>
                                  </div>
                                  <ChevronRight size={18} className={`shrink-0 text-slate-400 transition-transform ${expanded ? 'rotate-90' : ''}`} />
                                </button>
                                {expanded && (
                                  <div className="grid gap-3 border-t border-slate-100 p-3 sm:grid-cols-2 xl:grid-cols-3">
                                    {concession.productos.map((product) => (
                                      <div key={product.id} className={`kc-review-product rounded-xl border p-4 ${cambios.nuevosProductos.has(concession.id + ":" + product.id) ? "is-new border-emerald-400 bg-emerald-50/70" : cambios.preciosCambiados.has(concession.id + ":" + product.id) ? "is-price-changed border-amber-400 bg-amber-50/70" : "border-slate-200 bg-white"}`}>
                                        {cambios.nuevosProductos.has(concession.id + ":" + product.id) && <span className="mb-2 inline-flex rounded-full bg-emerald-600 px-2 py-1 text-[9px] font-extrabold text-white">NUEVO PRODUCTO</span>}
                                        {cambios.preciosCambiados.has(concession.id + ":" + product.id) && <span className="mb-2 inline-flex rounded-full bg-amber-500 px-2 py-1 text-[9px] font-extrabold text-white">PRECIO MODIFICADO</span>}
                                        <div className="flex items-start justify-between gap-2">
                                          <h5 className="text-sm font-bold text-[#142235]">{product.nombre || 'Producto sin nombre'}</h5>
                                          <span className="rounded-lg bg-[#E8F8F5] px-2 py-1 text-xs font-bold text-[#087F75]">${product.precio}</span>
                                        </div>
                                        <p className="mt-2 text-xs leading-5 text-slate-500">{product.descripcion || 'Sin descripción'}</p>
                                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                                          <div className="rounded-lg bg-slate-50 p-2"><span className="block text-[10px] text-slate-400">Precio original</span><strong>${product.precioOriginal ?? '—'}</strong></div>
                                          <div className="rounded-lg bg-slate-50 p-2"><span className="block text-[10px] text-slate-400">Factor</span><strong>{product.factor || '—'}</strong></div>
                                          <div className="rounded-lg bg-slate-50 p-2"><span className="block text-[10px] text-slate-400">Categoría</span><strong>{limpiarCategoria(product.categoria) || '—'}</strong></div>
                                          <div className="rounded-lg bg-slate-50 p-2"><span className="block text-[10px] text-slate-400">Tipo</span><strong>{limpiarCategoria(product.tipoProducto) || '—'}</strong></div>
                                        </div>
                                        <p className="mt-3 text-[10px] text-slate-400">EAN: {product.codigoEan || 'No capturado'} · Estado: {product.estado || '—'}</p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        {submission.observaciones && <div className="rounded-xl bg-rose-50 p-4 text-xs leading-5 text-rose-700"><strong>Observaciones de KeepCash:</strong> {submission.observaciones}</div>}
                        {pending && (
                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <label className="block text-xs font-bold text-slate-600">Observaciones para RK (opcional)</label>
                            <textarea value={observations[submission.id] || ''} onChange={(e) => setObservations((old) => ({ ...old, [submission.id]: e.target.value }))} rows={3} placeholder="Si lo deseas, indica qué dato debe corregir el proveedor..." className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#16B8A6]" />
                            <div className="mt-3 flex flex-wrap justify-end gap-2">
                              <button type="button" onClick={() => setSubmissionToReturn(submission.id)} className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-50">Devolver a RK</button>
                              <button type="button" onClick={() => updateSubmissionStatus(submission.id, 'Aprobado')} className="inline-flex items-center gap-2 rounded-xl bg-[#087F75] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#066A62]"><Check size={15} /> Aprobar envío</button>
                            </div>
                          </div>
                        )}
                        <p className="text-[10px] text-slate-400">La decisión se guarda en este navegador. Para comunicarla a RK en otro equipo se requiere el backend.</p>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </motion.div>

          <footer className="mt-9 border-t border-[#CBD8D6] pt-5 text-[10px] text-slate-400">
            KeepCash Concesiones · Panel administrativo · Prototipo funcional
          </footer>
        </main>
      </div>

      {submissionToReturn && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#101C2C]/65 p-4 backdrop-blur-md" onClick={() => setSubmissionToReturn(null)}>
          <motion.div initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-md overflow-hidden rounded-[26px] border border-white/70 bg-white shadow-[0_24px_80px_rgba(10,25,40,0.28)]">
            <div className="bg-gradient-to-br from-[#FFF5F3] via-white to-[#F8FAFC] px-6 pb-5 pt-6">
              <div className="flex items-start justify-between">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-100 text-rose-600"><ArrowLeft size={22} /></div>
                <button type="button" onClick={() => setSubmissionToReturn(null)} className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
              </div>
              <p className="mt-5 text-[10px] font-extrabold tracking-[.18em] text-rose-500">CONFIRMAR DEVOLUCIÓN</p>
              <h2 className="mt-2 text-xl font-bold text-[#142235]">¿Devolver este envío a RK?</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">El envío volverá al portal RK para que puedan revisarlo. Las observaciones que hayas escrito se conservarán; son opcionales.</p>
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-white p-5 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setSubmissionToReturn(null)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50">Cancelar</button>
              <button type="button" onClick={() => { updateSubmissionStatus(submissionToReturn, 'Corrección solicitada'); setSubmissionToReturn(null); }} className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-700"><ArrowLeft size={16} /> Sí, devolver a RK</button>
            </div>
          </motion.div>
        </div>
      )}

      {eventToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#101C2C]/65 p-4 backdrop-blur-md" onClick={() => setEventToDelete(null)}>
          <motion.div initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-md overflow-hidden rounded-[26px] border border-white/70 bg-white shadow-[0_24px_80px_rgba(10,25,40,0.28)]">
            <div className="bg-gradient-to-br from-[#FFF5F3] via-white to-[#F8FAFC] px-6 pb-5 pt-6">
              <div className="flex items-start justify-between">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-100 text-rose-600"><Trash2 size={22} /></div>
                <button type="button" onClick={() => setEventToDelete(null)} className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
              </div>
              <p className="mt-5 text-[10px] font-extrabold tracking-[.18em] text-rose-500">CONFIRMAR ACCIÓN</p>
              <h2 className="mt-2 text-xl font-bold text-[#142235]">¿Eliminar este evento?</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Estás por eliminar <strong className="text-[#142235]">{eventToDelete.name}</strong>. Esta acción no se puede deshacer.</p>
              {assignments.filter((item) => item.event === eventToDelete.name).length > 0 && (
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                  <CircleAlert size={17} className="mt-0.5 shrink-0" />
                  <span>También se eliminarán {assignments.filter((item) => item.event === eventToDelete.name).length} asignación(es) vinculada(s) a este evento.</span>
                </div>
              )}
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-white p-5 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setEventToDelete(null)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50">Cancelar</button>
              <button type="button" onClick={confirmDeleteEvent} className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-700"><Trash2 size={16} /> Sí, eliminar evento</button>
            </div>
          </motion.div>
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#101C2C]/55 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg rounded-[24px] bg-[#F8FAFB] p-6 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-[9px] font-extrabold tracking-[.16em] text-[#159B8E]">{venueToEdit ? 'EDITAR REGISTRO' : 'NUEVO REGISTRO'}</p>
                <h2 className="mt-2 text-xl font-semibold">{venueToEdit ? 'Editar estadio' : actionLabel}</h2>
              </div>
              <button onClick={() => setModal(false)} className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 text-slate-500"><X size={17} /></button>
            </div>

            <div className="space-y-4">
              {section === 'estadios' && (
                <>
                  <label className="block text-xs font-bold text-slate-600">Nombre del estadio<input className={`${inputClass} mt-2`} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ej. Estadio Banorte" /></label>
                  <label className="block text-xs font-bold text-slate-600">Ciudad<input className={`${inputClass} mt-2`} value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} placeholder="Ciudad de México" /></label>
                </>
              )}

              {section === 'eventos' && (
                <>
                  <label className="block text-xs font-bold text-slate-600">Nombre del evento<input className={`${inputClass} mt-2`} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ej. Cruz Azul vs León" /></label>
                  <label className="block text-xs font-bold text-slate-600">Estadio<select className={`${inputClass} mt-2`} value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })}>{venues.map(item => <option key={item.id}>{item.name}</option>)}</select></label>
                  <label className="block text-xs font-bold text-slate-600">Fecha<input type="date" className={`${inputClass} mt-2`} value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
                </>
              )}

              {section === 'proveedores' && (
                <>
                  <label className="block text-xs font-bold text-slate-600">Nombre de la empresa<input className={`${inputClass} mt-2`} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ej. RK" /></label>
                  <label className="block text-xs font-bold text-slate-600">Nombre de contacto<input className={`${inputClass} mt-2`} value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} placeholder="Responsable de la empresa" /></label>
                  <label className="block text-xs font-bold text-slate-600">Correo de contacto<input type="email" className={`${inputClass} mt-2`} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="contacto@empresa.com" /></label>
                </>
              )}

              {section === 'asignaciones' && (
                <>
                  <label className="block text-xs font-bold text-slate-600">Evento<select className={`${inputClass} mt-2`} value={form.event} onChange={e => setForm({ ...form, event: e.target.value })}>{events.map(item => <option key={item.id}>{item.name}</option>)}</select></label>
                  <label className="block text-xs font-bold text-slate-600">Proveedor<select className={`${inputClass} mt-2`} value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })}>{providers.map(item => <option key={item.id}>{item.name}</option>)}</select></label>
                  <p className="rounded-xl bg-[#E8F8F5] p-3 text-xs leading-5 text-[#287D74]">Puedes agregar más de un proveedor al mismo evento. Cada empresa tendrá acceso únicamente a sus propias asignaciones.</p>
                </>
              )}
            </div>

            <div className="mt-7 flex justify-end gap-3">
              <button onClick={() => setModal(false)} className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-500">Cancelar</button>
              <button onClick={saveRecord} className="inline-flex items-center gap-2 rounded-xl bg-[#101C2C] px-5 py-3 text-xs font-bold text-white hover:bg-[#173B55]">
                <Check size={15} /> Guardar registro
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
