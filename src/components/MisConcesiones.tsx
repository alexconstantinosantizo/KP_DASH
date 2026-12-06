import { useState } from 'react';
import { Plus, Search, Save, Send, Trash2, FileSpreadsheet, ChevronDown, Store, Package } from 'lucide-react';

type DatosConcesion = { zona: string; ubicacion: string; concesion: string; tipoPdv: string };
type Producto = { id: number; nombre: string; descripcion: string; precio: string; precioOriginal: string; factor: string; categoria: string; tipoProducto: string; estado: string; codigoEan: string };
type Concesion = { id: number; datos: DatosConcesion; productos: Producto[] };

const BORRADOR_KEY = 'keepcash_rk_borrador';
const BORRADORES_KEY = 'keepcash_rk_borradores';
const ENVIOS_KEY = 'keepcash_rk_envios';

type Borrador = { id: string; nombre: string; evento: string; concesiones: Concesion[]; actualizado: string };

type RegistroEnvio = {
  id: string;
  evento: string;
  estadio: string;
  concesiones: Concesion[];
  estado: 'Pendiente de revisión';
  fecha: string;
};

const leerBorrador = (): { concesiones: Concesion[]; evento: string } | null => {
  try {
    const guardado = localStorage.getItem(BORRADOR_KEY);
    return guardado ? JSON.parse(guardado) : null;
  } catch {
    return null;
  }
};

const leerBorradores = (): Borrador[] => {
  try {
    const lista = JSON.parse(localStorage.getItem(BORRADORES_KEY) || '[]') as Borrador[];
    if (lista.length) return lista;
    const anterior = leerBorrador();
    if (anterior?.concesiones) return [{
      id: 'borrador-anterior',
      nombre: anterior.concesiones[0]?.datos.concesion || 'Borrador recuperado',
      evento: anterior.evento || 'cruz-azul-leon',
      concesiones: anterior.concesiones,
      actualizado: (anterior as { actualizado?: string }).actualizado || new Date().toISOString(),
    }];
    return [];
  } catch {
    return [];
  }
};

const leerEnvios = (): RegistroEnvio[] => {
  try {
    return JSON.parse(localStorage.getItem(ENVIOS_KEY) || '[]');
  } catch {
    return [];
  }
};

const datosVacios: DatosConcesion = { zona: '', ubicacion: '', concesion: '', tipoPdv: '' };
const productoVacio = (id: number): Producto => ({ id, nombre: '', descripcion: '', precio: '', precioOriginal: '', factor: '', categoria: '', tipoProducto: '', estado: 'Activo', codigoEan: '' });

const normalizarConcesiones = (concesiones: Concesion[]): Concesion[] => {
  const idsConcesion = new Set<number>();
  const idsProducto = new Set<number>();
  let siguienteIdConcesion = Math.max(0, ...concesiones.map((item) => Number(item.id) || 0)) + 1;
  let siguienteIdProducto = Math.max(0, ...concesiones.flatMap((item) => item.productos.map((producto) => Number(producto.id) || 0))) + 1;

  return concesiones.map((item) => {
    let idConcesion = Number(item.id) || siguienteIdConcesion++;
    if (idsConcesion.has(idConcesion)) idConcesion = siguienteIdConcesion++;
    idsConcesion.add(idConcesion);

    const productos = item.productos.map((producto) => {
      let idProducto = Number(producto.id) || siguienteIdProducto++;
      if (idsProducto.has(idProducto)) idProducto = siguienteIdProducto++;
      idsProducto.add(idProducto);
      return { ...producto, id: idProducto };
    });

    return { ...item, id: idConcesion, datos: { ...item.datos }, productos };
  });
};

const categorias = ['18 - CERVEZA', '19 - BEBIDAS', '20 - ALIMENTOS', '21 - SNACKS', '22 - VASOS', '23 - DRINKS', '24 - DULCES', '25 - ICEE', '28 - SOUVENIR', '29 - DESTILADO', '30 - EXTRA', '61 - VENTA OFFLINE', '85 - VISA DESCUENTO', '115 - BOTELLA', '140 - PAQUETES', '141 - REGALOS', '142 - PROMOCION'];
const tiposProducto = ['1 - ALIMENTOS', '2 - BEBIDAS', '3 - DEFAULT'];
const estadosProducto = ['Activo', 'Inactivo'];

const camposProducto: { key: keyof Omit<Producto, 'id'>; label: string; width: string; type?: string }[] = [
  { key: 'nombre', label: 'Nombre', width: '180px' },
  { key: 'descripcion', label: 'Descripción', width: '240px' },
  { key: 'precio', label: 'Precio ($)', width: '110px', type: 'number' },
  { key: 'precioOriginal', label: 'Precio original (auto) ($)', width: '150px', type: 'number' },
  { key: 'factor', label: 'Factor', width: '100px', type: 'number' },
  { key: 'categoria', label: 'Categoría', width: '190px' },
  { key: 'tipoProducto', label: 'Tipo de producto', width: '180px' },
  { key: 'estado', label: 'Estado', width: '120px' },
  { key: 'codigoEan', label: 'Código EAN (opcional)', width: '160px' },
];

export function MisConcesiones() {
  const borradorInicial = leerBorrador();
  const [concesiones, setConcesiones] = useState<Concesion[]>(() => borradorInicial?.concesiones ? normalizarConcesiones(borradorInicial.concesiones) : [{ id: 1, datos: { ...datosVacios }, productos: [productoVacio(1)] }]);
  const [busqueda, setBusqueda] = useState('');
  const [evento, setEvento] = useState(() => leerBorrador()?.evento ?? 'cruz-azul-leon');
  const [borradores, setBorradores] = useState<Borrador[]>(() => leerBorradores());
  const [borradorActivoId, setBorradorActivoId] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState('');

  const generarDescripcion = (nombreProducto: string, nombreConcesion: string) =>
    nombreProducto.trim() && nombreConcesion.trim()
      ? `${nombreProducto.trim()} - ${nombreConcesion.trim()}`
      : '';

  const actualizarDatosConcesion = (id: number, campo: keyof DatosConcesion, valor: string) => {
    setConcesiones((actuales) => actuales.map((item) => {
      if (item.id !== id) return item;
      const datos = { ...item.datos, [campo]: valor };
      if (campo === 'concesion') {
        return {
          ...item,
          datos,
          productos: item.productos.map((producto) => ({
            ...producto,
            descripcion: generarDescripcion(producto.nombre, valor),
          })),
        };
      }
      return { ...item, datos };
    }));
    setMensaje('');
  };

  const actualizarProducto = (concesionId: number, productoId: number, campo: keyof Omit<Producto, 'id'>, valor: string) => {
    setConcesiones((actuales) => actuales.map((item) => item.id === concesionId ? {
      ...item,
      productos: item.productos.map((producto) => producto.id === productoId ? {
        ...producto,
        [campo]: valor,
        ...(campo === 'precio' ? { precioOriginal: valor } : {}),
        ...(campo === 'nombre' ? { descripcion: generarDescripcion(valor, item.datos.concesion) } : {}),
      } : producto),
    } : item));
    setMensaje('');
  };

  const agregarConcesion = () => {
    const nuevoIdConcesion = Math.max(0, ...concesiones.map((item) => item.id)) + 1;
    const nuevoIdProducto = Math.max(0, ...concesiones.flatMap((item) => item.productos.map((producto) => producto.id))) + 1;
    setConcesiones((actuales) => [...actuales, { id: nuevoIdConcesion, datos: { ...datosVacios }, productos: [productoVacio(nuevoIdProducto)] }]);
    setMensaje('');
  };

  const eliminarConcesion = (id: number) => setConcesiones((actuales) => actuales.filter((item) => item.id !== id));

  const agregarProducto = (concesionId: number) => {
    const nuevoId = Math.max(0, ...concesiones.flatMap((item) => item.productos.map((producto) => producto.id))) + 1;
    setConcesiones((actuales) => actuales.map((item) => item.id === concesionId ? { ...item, productos: [...item.productos, productoVacio(nuevoId)] } : item));
    setMensaje('');
  };

  const eliminarProducto = (concesionId: number, productoId: number) => {
    setConcesiones((actuales) => actuales.map((item) => item.id === concesionId ? { ...item, productos: item.productos.filter((producto) => producto.id !== productoId) } : item));
  };

  const concesionesFiltradas = concesiones.filter((item) => [item.datos.zona, item.datos.ubicacion, item.datos.concesion, item.datos.tipoPdv, ...item.productos.map((producto) => producto.nombre)].join(' ').toLowerCase().includes(busqueda.toLowerCase()));

  const guardarBorrador = () => {
    try {
      const fecha = new Date().toISOString();
      const existente = borradores.find((borrador) => borrador.id === borradorActivoId);
      const registro: Borrador = {
        id: borradorActivoId || `BOR-${Date.now()}`,
        nombre: concesiones.find((item) => item.datos.concesion.trim())?.datos.concesion.trim() || existente?.nombre || `Borrador ${borradores.length + 1}`,
        evento,
        concesiones: normalizarConcesiones(concesiones),
        actualizado: fecha,
      };
      const actualizados = existente
        ? borradores.map((borrador) => borrador.id === registro.id ? registro : borrador)
        : [registro, ...borradores];
      localStorage.setItem(BORRADORES_KEY, JSON.stringify(actualizados));
      localStorage.setItem(BORRADOR_KEY, JSON.stringify({ evento, concesiones: registro.concesiones, actualizado: fecha }));
      setBorradores(actualizados);
      setBorradorActivoId(registro.id);
      setMensaje(existente ? 'Cambios guardados en el borrador.' : 'Borrador guardado. Puedes abrirlo y modificarlo más adelante.');
    } catch {
      setMensaje('No se pudo guardar el borrador. Revisa el almacenamiento disponible en tu navegador.');
    }
  };

  const abrirBorrador = (borrador: Borrador) => {
    setConcesiones(normalizarConcesiones(borrador.concesiones));
    setEvento(borrador.evento);
    setBorradorActivoId(borrador.id);
    setBusqueda('');
    setMensaje(`Borrador "${borrador.nombre}" cargado. Puedes modificarlo y guardar los cambios.`);
  };

  const eliminarBorrador = (id: string) => {
    const actualizados = borradores.filter((borrador) => borrador.id !== id);
    setBorradores(actualizados);
    localStorage.setItem(BORRADORES_KEY, JSON.stringify(actualizados));
    if (borradorActivoId === id) setBorradorActivoId(null);
    setMensaje('Borrador eliminado.');
  };

  const enviarRevision = () => {
    const errores: string[] = [];
    concesiones.forEach((item, index) => {
      const nombre = item.datos.concesion.trim() || `Concesión ${index + 1}`;
      if (!item.datos.zona.trim()) errores.push(`${nombre}: falta la zona`);
      if (!item.datos.ubicacion.trim()) errores.push(`${nombre}: falta la ubicación`);
      if (!item.datos.concesion.trim()) errores.push(`Concesión ${index + 1}: falta el nombre`);
      if (!item.datos.tipoPdv.trim()) errores.push(`${nombre}: falta el tipo de PDV`);
      if (item.productos.length === 0) errores.push(`${nombre}: agrega al menos un producto`);
      item.productos.forEach((producto, productoIndex) => {
        const fila = `${nombre}, producto ${productoIndex + 1}`;
        if (!producto.nombre.trim()) errores.push(`${fila}: falta el nombre`);
        if (!producto.descripcion.trim()) errores.push(`${fila}: falta la descripción`);
        if (producto.precio.trim() === '' || !Number.isFinite(Number(producto.precio)) || Number(producto.precio) < 0) errores.push(`${fila}: captura un precio válido`);
        if (producto.precioOriginal.trim() === '' || !Number.isFinite(Number(producto.precioOriginal)) || Number(producto.precioOriginal) < 0) errores.push(`${fila}: captura un precio original válido`);
        if (producto.factor.trim() === '' || !Number.isFinite(Number(producto.factor)) || Number(producto.factor) <= 0) errores.push(`${fila}: el factor debe ser mayor a cero`);
        if (!producto.categoria) errores.push(`${fila}: selecciona una categoría`);
        if (!producto.tipoProducto) errores.push(`${fila}: selecciona el tipo de producto`);
        if (!producto.estado) errores.push(`${fila}: selecciona el estado`);
      });
    });
    if (concesiones.length === 0) errores.push('Agrega al menos una concesión');

    if (errores.length) {
      setMensaje(`No se puede enviar todavía: ${errores.slice(0, 4).join('; ')}${errores.length > 4 ? ` y ${errores.length - 4} más` : ''}.`);
      return;
    }

    try {
      const registro: RegistroEnvio = {
        id: `RK-${Date.now()}`,
        evento: 'Cruz Azul vs León',
        estadio: 'Estadio Banorte',
        concesiones: concesiones.map((item) => ({
          ...item,
          productos: item.productos.map((producto) => ({
            ...producto,
            nombre: producto.nombre.trim() && item.datos.concesion.trim()
              ? `${producto.nombre.trim()} (${item.datos.concesion.trim()})`
              : producto.nombre,
          })),
        })),
        estado: 'Pendiente de revisión',
        fecha: new Date().toISOString(),
      };
      const envios = leerEnvios();
      localStorage.setItem(ENVIOS_KEY, JSON.stringify([registro, ...envios]));
      localStorage.removeItem(BORRADOR_KEY);
      if (borradorActivoId) {
        const borradoresRestantes = borradores.filter((borrador) => borrador.id !== borradorActivoId);
        localStorage.setItem(BORRADORES_KEY, JSON.stringify(borradoresRestantes));
        setBorradores(borradoresRestantes);
        setBorradorActivoId(null);
      }
      setMensaje('Envío registrado como Pendiente de revisión. KeepCash podrá revisarlo desde el módulo administrativo.');
    } catch {
      setMensaje('No se pudo registrar el envío en este navegador. Intenta guardar un borrador o revisa el almacenamiento disponible');
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#087F75]"><FileSpreadsheet size={17} /> CAPTURA DE CONCESIONES Y PRODUCTOS</div>
          <h1 className="text-3xl font-bold tracking-tight text-[#101C2C]">Mis concesiones</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#64748B]">Registra los datos de cada concesión una sola vez y agrega todos sus productos en la tabla correspondiente.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={guardarBorrador} className="inline-flex items-center gap-2 rounded-xl border border-[#D7E0E7] bg-white px-4 py-2.5 text-sm font-semibold text-[#173B55] transition hover:bg-[#F3F5F7]"><Save size={16} /> Guardar borrador</button>
          <button type="button" onClick={enviarRevision} className="inline-flex items-center gap-2 rounded-xl bg-[#087F75] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#066A62]"><Send size={16} /> Enviar a revisión</button>
        </div>
      </div>

      <section className="rounded-2xl border border-[#DCE3E8] bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-[#173B55]">Mis borradores</h2>
            <p className="mt-1 text-xs text-[#64748B]">Guarda tu captura y vuelve a abrirla para continuar o editarla después.</p>
          </div>
          <span className="rounded-full bg-[#E8F8F5] px-3 py-1 text-xs font-bold text-[#087F75]">{borradores.length} guardado(s)</span>
        </div>
        {borradores.length === 0 ? (
          <p className="rounded-xl bg-[#F8FBFB] px-4 py-3 text-sm text-[#64748B]">Aún no tienes borradores guardados. Usa “Guardar borrador” para guardar la captura actual.</p>
        ) : (
          <div className="space-y-2">
            {borradores.slice().sort((a, b) => b.actualizado.localeCompare(a.actualizado)).map((borrador) => (
              <div key={borrador.id} className="flex flex-col justify-between gap-3 rounded-xl border border-[#E1E8EC] bg-[#FAFCFC] p-3 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#173B55]">{borrador.nombre}</div>
                  <div className="mt-1 text-xs text-[#64748B]">{borrador.concesiones.length} concesión(es) · {borrador.concesiones.reduce((total, item) => total + item.productos.length, 0)} producto(s) · {new Date(borrador.actualizado).toLocaleString()}</div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => abrirBorrador(borrador)} className="rounded-lg bg-[#087F75] px-3 py-2 text-xs font-bold text-white hover:bg-[#066A62]">{borradorActivoId === borrador.id ? 'Continuar editando' : 'Abrir / editar'}</button>
                  <button type="button" onClick={() => eliminarBorrador(borrador.id)} title="Eliminar borrador" className="rounded-lg border border-[#E1E8EC] px-3 py-2 text-xs font-semibold text-[#64748B] hover:bg-red-50 hover:text-red-600">Eliminar</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="rounded-2xl border border-[#DCE7E8] bg-gradient-to-r from-[#E8F8F5] via-white to-[#F3F5F7] p-5">
        <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <div><label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#64748B]">Empresa proveedora</label><div className="text-lg font-bold text-[#101C2C]">RK</div></div>
          <div>
            <label htmlFor="evento-rk" className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#64748B]">Evento asignado</label>
            <div className="relative">
              <select id="evento-rk" value={evento} onChange={(e) => setEvento(e.target.value)} className="w-full appearance-none rounded-xl border border-[#D7E0E7] bg-white px-4 py-3 pr-10 text-sm font-semibold text-[#173B55] outline-none focus:border-[#16B8A6]">
                <option value="cruz-azul-leon">Cruz Azul vs León</option>
              </select>
              <ChevronDown size={17} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            </div>
          </div>
          <div className="text-sm text-[#64748B] md:text-right"><div className="font-semibold text-[#173B55]">Estadio Banorte</div><div>Evento de demostración</div></div>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
          <input type="text" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar concesión o producto..." className="w-full rounded-xl border border-[#DCE3E8] bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#16B8A6]" />
        </div>
        <button type="button" onClick={agregarConcesion} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#16B8A6] bg-[#E8F8F5] px-4 py-3 text-sm font-bold text-[#087F75] transition hover:bg-[#DDF7EF]"><Plus size={17} /> Agregar concesión</button>
      </div>

      <div className="space-y-5">
        {concesionesFiltradas.map((item, index) => (
          <section key={item.id} className="overflow-hidden rounded-2xl border border-[#DCE3E8] bg-white shadow-[0_8px_28px_rgba(16,28,44,.04)]">
            <div className="flex flex-col justify-between gap-3 border-b border-[#E7EDF0] bg-[#F8FBFB] px-5 py-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#E8F8F5] text-[#087F75]"><Store size={19} /></span>
                <div>
                  <h2 className="font-bold text-[#173B55]">{'Concesión ' + (index + 1) + (item.datos.concesion ? ' · ' + item.datos.concesion : '')}</h2>
                  <p className="mt-1 text-xs text-[#64748B]">{item.productos.length} producto(s) · Datos generales de la concesión</p>
                </div>
              </div>
              <button type="button" onClick={() => eliminarConcesion(item.id)} title="Eliminar concesión completa" className="inline-flex items-center gap-2 self-start rounded-lg px-3 py-2 text-xs font-semibold text-[#94A3B8] transition hover:bg-red-50 hover:text-red-600 sm:self-auto"><Trash2 size={15} /> Eliminar concesión</button>
            </div>

            <div className="grid gap-3 border-b border-[#E7EDF0] p-5 sm:grid-cols-2 xl:grid-cols-4">
              {([
                ['zona', 'Zona', 'Ej. Norte'],
                ['ubicacion', 'Ubicación', 'Ej. Nivel 1, pasillo A'],
                ['concesion', 'Nombre de concesión', 'Ej. La Tribuna'],
                ['tipoPdv', 'Tipo de PDV', 'Ej. Fijo / móvil'],
              ] as const).map(([key, label, placeholder]) => (
                <label key={key} className="block">
                  <span className="mb-1.5 block text-xs font-bold text-[#64748B]">{label}</span>
                  <input type="text" value={item.datos[key]} onChange={(e) => actualizarDatosConcesion(item.id, key, e.target.value)} placeholder={placeholder} className="w-full rounded-xl border border-[#DCE3E8] bg-white px-3 py-2.5 text-sm text-[#173B55] outline-none focus:border-[#16B8A6] focus:ring-2 focus:ring-[#16B8A6]/15" />
                </label>
              ))}
            </div>

            <div className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2"><Package size={17} className="text-[#16B8A6]" /><h3 className="font-bold text-[#173B55]">Productos de esta concesión</h3></div>
              <button type="button" onClick={() => agregarProducto(item.id)} className="inline-flex items-center gap-2 self-start rounded-xl bg-[#087F75] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#066A62] sm:self-auto"><Plus size={16} /> Agregar producto</button>
            </div>

            <div className="max-w-full overflow-x-auto">
              <table className="w-full min-w-[1700px] border-collapse text-left">
                <thead><tr className="bg-[#F3F7F8]">
                  <th className="border-y border-r border-[#E1E8EC] px-3 py-3 text-xs font-bold text-[#64748B]">#</th>
                  {camposProducto.map((campo) => <th key={campo.key} style={{ minWidth: campo.width }} className="border-y border-r border-[#E1E8EC] px-3 py-3 text-xs font-bold text-[#64748B]">{campo.key === 'factor' ? <span className="inline-flex items-center gap-1.5">Factor <span title="El factor indica cuántas unidades individuales se necesitan para formar o entregar un producto. Ejemplo: si un refresco de 710 ml se prepara con dos envases de 355 ml, captura factor 2." aria-label="Ayuda sobre factor" className="inline-grid h-4 w-4 cursor-help place-items-center rounded-full border border-[#94A3B8] text-[10px] font-bold text-[#64748B]">?</span></span> : campo.label}</th>)}
                  <th className="border-y border-[#E1E8EC] px-3 py-3 text-xs font-bold text-[#64748B]">Acción</th>
                </tr></thead>
                <tbody>
                  {item.productos.map((producto, productoIndex) => (
                    <tr key={producto.id} className="group transition hover:bg-[#F8FCFB]">
                      <td className="border-b border-r border-[#E8EDF0] px-3 py-2 text-xs font-semibold text-[#94A3B8]">{productoIndex + 1}</td>
                      {camposProducto.map((campo) => (
                        <td key={campo.key} className="border-b border-r border-[#E8EDF0] p-1.5">
                          {campo.key === 'categoria' ? (
                            <select value={producto.categoria || ''} onChange={(e) => actualizarProducto(item.id, producto.id, 'categoria', e.target.value)} className="w-full rounded-md bg-transparent px-2 py-2 text-xs text-[#173B55] outline-none focus:bg-white focus:ring-2 focus:ring-[#16B8A6]/40">
                              <option value="">Seleccionar...</option>
                              {categorias.map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
                            </select>
                          ) : campo.key === 'tipoProducto' || campo.key === 'estado' ? (
                            <select value={producto[campo.key] || ''} onChange={(e) => actualizarProducto(item.id, producto.id, campo.key, e.target.value)} className="w-full rounded-md bg-transparent px-2 py-2 text-xs text-[#173B55] outline-none focus:bg-white focus:ring-2 focus:ring-[#16B8A6]/40">
                              <option value="">Seleccionar...</option>
                              {(campo.key === 'tipoProducto' ? tiposProducto : estadosProducto).map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
                            </select>
                          ) : campo.key === 'descripcion' ? (
                            <input type="text" value={producto.descripcion} readOnly placeholder="Se genera automáticamente" className="w-full cursor-not-allowed rounded-md bg-[#F3F5F7] px-2 py-2 text-sm text-[#64748B] outline-none" />
                          ) : campo.key === 'precioOriginal' ? (
                            <input type="number" value={producto.precioOriginal} readOnly placeholder="Se llena con el precio" className="w-full cursor-not-allowed rounded-md bg-[#F3F5F7] px-2 py-2 text-sm text-[#64748B] outline-none" />
                          ) : campo.key === 'nombre' ? (
                            <div className="flex min-w-0 items-center gap-1">
                              <input type="text" value={producto.nombre} onChange={(e) => actualizarProducto(item.id, producto.id, 'nombre', e.target.value)} placeholder="Nombre del producto" className="min-w-0 flex-1 rounded-md bg-transparent px-2 py-2 text-sm text-[#173B55] outline-none transition focus:bg-white focus:ring-2 focus:ring-[#16B8A6]/40" />
                              {item.datos.concesion.trim() && producto.nombre.trim() && <span className="shrink-0 whitespace-nowrap text-xs text-[#64748B]">({item.datos.concesion.trim()})</span>}
                            </div>
                          ) : (
                            <input type={campo.type ?? 'text'} min={campo.key === 'factor' ? '0.01' : campo.type === 'number' ? '0' : undefined} step={campo.type === 'number' ? '0.01' : undefined} value={producto[campo.key] ?? ''} onChange={(e) => actualizarProducto(item.id, producto.id, campo.key, e.target.value)} placeholder={campo.key === 'codigoEan' ? 'Opcional' : '—'} className="w-full rounded-md bg-transparent px-2 py-2 text-sm text-[#173B55] outline-none transition focus:bg-white focus:ring-2 focus:ring-[#16B8A6]/40" />
                          )}
                        </td>
                      ))}
                      <td className="border-b border-[#E8EDF0] px-3 py-2"><button type="button" onClick={() => eliminarProducto(item.id, producto.id)} title="Eliminar producto" className="rounded-lg p-2 text-[#94A3B8] transition hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-[#E7EDF0] bg-[#FAFCFC] px-5 py-3 text-xs text-[#64748B]">Los campos siguen la plantilla Venue 6. Todos son obligatorios excepto Código EAN; el factor debe ser mayor a cero. Los datos de zona, ubicación, concesión y tipo de PDV aplican a todos los productos de este bloque.</div>
          </section>
        ))}
      </div>

      {mensaje && <div className="rounded-xl border border-[#BDE9DF] bg-[#E8F8F5] px-4 py-3 text-sm font-medium text-[#087F75]">{mensaje}</div>}
      <p className="text-xs leading-5 text-[#94A3B8]">Los borradores y envíos se conservan en el almacenamiento de este navegador. No se sincronizan entre dispositivos ni llegan al equipo KeepCash hasta conectar el backend. Las fórmulas se definirán después de validar sus reglas.</p>
    </div>
  );
}
