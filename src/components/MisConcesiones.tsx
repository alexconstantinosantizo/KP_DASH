import { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import { Plus, Search, Save, Send, Trash2, FileSpreadsheet, ChevronDown, ChevronUp, Store, Package } from 'lucide-react';

type DatosConcesion = { zona: string; ubicacion: string; concesion: string; tipoPdv: string };
type Producto = { id: number; nombre: string; descripcion: string; precio: string; precioOriginal: string; factor: string; categoria: string; tipoProducto: string; estado: string; codigoEan: string };
type Concesion = { id: number; datos: DatosConcesion; productos: Producto[] };

const BORRADOR_KEY = 'keepcash_rk_borrador';
const BORRADORES_KEY = 'keepcash_rk_borradores';
const ENVIOS_KEY = 'keepcash_rk_envios';
const EVENTS_KEY = 'keepcash_admin_eventos';
const ASSIGNMENTS_KEY = 'keepcash_admin_asignaciones';
type EventoAsignado = { id: number; name: string; venue: string; date: string; status: string };
const leerEventosAsignados = (): EventoAsignado[] => {
  try {
    const eventos = JSON.parse(localStorage.getItem(EVENTS_KEY) || 'null') as EventoAsignado[] | null;
    const asignaciones = JSON.parse(localStorage.getItem(ASSIGNMENTS_KEY) || 'null') as { event: string; provider: string; status: string }[] | null;
    if (!eventos?.length) return [{ id: 1, name: 'Cruz Azul vs León', venue: 'Estadio Banorte', date: '2026-12-05', status: 'En preparación' }];
    if (!asignaciones?.length) return eventos;
    const permitidos = new Set(asignaciones.filter((item) => item.provider.toLowerCase() === 'rk' && item.status === 'Asignado').map((item) => item.event));
    const asignados = eventos.filter((item) => permitidos.has(item.name));
    return asignados.length ? asignados : eventos;
  } catch {
    return [{ id: 1, name: 'Cruz Azul vs León', venue: 'Estadio Banorte', date: '2026-12-05', status: 'En preparación' }];
  }
};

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
      return { ...producto, id: idProducto, categoria: limpiarCategoria(producto.categoria || '') };
    });

    return { ...item, id: idConcesion, datos: { ...item.datos }, productos };
  });
};

const categorias = ['CERVEZA', 'BEBIDAS', 'ALIMENTOS', 'SNACKS', 'VASOS', 'DRINKS', 'DULCES', 'ICEE', 'SOUVENIR', 'DESTILADO', 'EXTRA', 'VENTA OFFLINE', 'VISA DESCUENTO', 'BOTELLA', 'PAQUETES', 'REGALOS', 'PROMOCION'];
const limpiarCategoria = (valor: string) => valor.replace(/^\d+\s*[-–.]\s*/, '').trim();
const tiposProducto = ['ALIMENTOS', 'BEBIDAS', 'DEFAULT'];

const camposProducto: { key: keyof Omit<Producto, 'id'>; label: string; width: string; type?: string }[] = [
  { key: 'nombre', label: 'Nombre', width: '180px' },
  { key: 'descripcion', label: 'Descripción', width: '240px' },
  { key: 'precio', label: 'Precio ($)', width: '110px', type: 'number' },
  { key: 'precioOriginal', label: 'Precio original (auto) ($)', width: '150px', type: 'number' },
  { key: 'factor', label: 'Factor', width: '100px', type: 'number' },
  { key: 'categoria', label: 'Categoría', width: '190px' },
  { key: 'tipoProducto', label: 'Tipo de producto', width: '180px' },
  { key: 'codigoEan', label: 'Código EAN (opcional)', width: '160px' },
];

export function MisConcesiones({ borradorAEditar }: { borradorAEditar?: string | null }) {
  const borradorInicial = leerBorrador();
  const [concesiones, setConcesiones] = useState<Concesion[]>(() => borradorInicial?.concesiones ? normalizarConcesiones(borradorInicial.concesiones) : [{ id: 1, datos: { ...datosVacios }, productos: [productoVacio(1)] }]);
  const [busqueda, setBusqueda] = useState('');
  const [concesionesExpandidas, setConcesionesExpandidas] = useState<number[]>([]);
  const [productosExpandidos, setProductosExpandidos] = useState<string[]>([]);
  const [eventosAsignados] = useState<EventoAsignado[]>(leerEventosAsignados);
  const [evento, setEvento] = useState(() => {
    const guardado = leerBorrador()?.evento;
    const disponibles = leerEventosAsignados();
    return disponibles.some((item) => item.name === guardado) ? guardado! : disponibles[0]?.name ?? '';
  });
  const [borradores, setBorradores] = useState<Borrador[]>(() => leerBorradores());
  const [borradorActivoId, setBorradorActivoId] = useState<string | null>(null);
  const [nombreBorrador, setNombreBorrador] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    if (!mensaje) return;
    const temporizador = window.setTimeout(() => setMensaje(''), 5000);
    return () => window.clearTimeout(temporizador);
  }, [mensaje]);

  useEffect(() => {
    if (!borradorAEditar) return;
    const borrador = leerBorradores().find((item) => item.id === borradorAEditar);
    if (!borrador) return;
    setConcesiones(normalizarConcesiones(borrador.concesiones));
    setEvento(borrador.evento);
    setBorradorActivoId(borrador.id);
    setNombreBorrador(borrador.nombre || '');
    setBusqueda('');
    setMensaje(`Borrador "${borrador.nombre}" abierto para editar. Guarda los cambios cuando termines.`);
  }, [borradorAEditar]);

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


  const descargarPlantillaExcel = async () => {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'KeepCash';
    workbook.subject = 'Plantilla oficial de concesiones y productos RK';
    const ws = workbook.addWorksheet('Concesiones y productos');
    ws.columns = [
      { header: 'Zona', key: 'zona', width: 18 },
      { header: 'Ubicación', key: 'ubicacion', width: 26 },
      { header: 'Concesión', key: 'concesion', width: 28 },
      { header: 'Nombre', key: 'nombre', width: 28 },
      { header: 'Precio ($)', key: 'precio', width: 16 },
      { header: 'Factor', key: 'factor', width: 14 },
      { header: 'Categoría', key: 'categoria', width: 22 },
      { header: 'Tipo de producto', key: 'tipoProducto', width: 22 },
      { header: 'Código EAN (opcional)', key: 'codigoEan', width: 24 },
    ];
    ws.addRow(['Norte', 'Nivel 1, pasillo A', 'Concesión ejemplo', 'Agua natural 600 ml', 35, 1, 'BEBIDAS', 'BEBIDAS', '7500000000000']);
    ws.views = [{ state: 'frozen', ySplit: 1 }];
    ws.autoFilter = 'A1:I2';
    ws.getRow(1).height = 30;
    ws.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF087F75' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    });
    ws.getColumn(5).numFmt = '$#,##0.00';
    ws.getColumn(6).numFmt = '0.00';
    for (let row = 2; row <= 501; row++) {
      ws.getCell(row, 5).dataValidation = { type: 'decimal', operator: 'greaterThanOrEqual', formulae: [0], allowBlank: false, showErrorMessage: true, errorTitle: 'Precio no válido', error: 'Captura un precio numérico igual o mayor a cero.' };
      ws.getCell(row, 6).dataValidation = { type: 'decimal', operator: 'greaterThan', formulae: [0], allowBlank: false, showErrorMessage: true, errorTitle: 'Factor no válido', error: 'El factor debe ser mayor a cero.' };
      ws.getCell(row, 7).dataValidation = { type: 'list', formulae: ['"' + categorias.join(',') + '"'], allowBlank: false, showErrorMessage: true, errorTitle: 'Categoría no válida', error: 'Selecciona una categoría de la lista.' };
      ws.getCell(row, 8).dataValidation = { type: 'list', formulae: ['"' + tiposProducto.join(',') + '"'], allowBlank: false, showErrorMessage: true, errorTitle: 'Tipo no válido', error: 'Selecciona un tipo de producto de la lista.' };
    }
    const guia = workbook.addWorksheet('Instrucciones');
    guia.columns = [{ width: 115 }];
    [
      ['INSTRUCCIONES PARA RK'],
      ['Cada fila representa un producto. Repite Zona, Ubicación y Concesión en todas las filas que pertenezcan a la misma concesión.'],
      ['Campos obligatorios: Zona, Ubicación, Concesión, Nombre, Precio, Factor, Categoría y Tipo de producto.'],
      ['Categoría y Tipo de producto tienen menús desplegables; selecciona una opción de la lista.'],
      ['Precio original se establece automáticamente igual al Precio capturado. No es necesario capturarlo.'],
      ['Descripción se genera automáticamente con el Nombre del producto + nombre de la Concesión. No es necesario capturarla.'],
      ['Código EAN es opcional. Mantén el formato de texto para conservar ceros iniciales.'],
      ['La primera fila contiene un ejemplo: reemplázalo o elimínalo antes de importar. No cambies los encabezados.'],
      ['Guarda el archivo en formato .xlsx e impórtalo desde Mis concesiones.'],
    ].forEach((row) => guia.addRow(row));
    guia.getRow(1).font = { bold: true, size: 16, color: { argb: 'FF087F75' } };
    guia.eachRow((row, index) => { if (index > 1) row.height = 24; row.alignment = { vertical: 'middle', wrapText: true }; });
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = 'Plantilla_KeepCash_RK.xlsx';
    enlace.click();
    URL.revokeObjectURL(url);
  };

  const importarPlantillaExcel = async (archivo: File) => {
    try {
      const buffer = await archivo.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const ws = wb.Sheets['Concesiones y productos'] || wb.Sheets[wb.SheetNames[0]];
      if (!ws) throw new Error('No se encontró una hoja con datos.');
      const filas = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
      const requeridas = ['Zona', 'Ubicación', 'Concesión', 'Nombre', 'Precio ($)', 'Factor', 'Categoría', 'Tipo de producto'];
      if (!filas.length) throw new Error('El archivo no contiene filas de productos.');
      const faltantes = requeridas.filter((campo) => !Object.prototype.hasOwnProperty.call(filas[0], campo));
      if (faltantes.length) throw new Error('Faltan columnas: ' + faltantes.join(', '));
      const grupos = new Map<string, Concesion>();
      let idProducto = 1;
      filas.forEach((fila, indice) => {
        const texto = (campo: string) => String(fila[campo] ?? '').trim();
        const obligatorios = ['Zona', 'Ubicación', 'Concesión', 'Nombre', 'Precio ($)', 'Factor', 'Categoría', 'Tipo de producto'];
        const vacios = obligatorios.filter((campo) => !texto(campo));
        if (vacios.length) throw new Error('Fila ' + (indice + 2) + ': completa ' + vacios.join(', ') + '.');
        const precio = Number(fila['Precio ($)']);
        const factor = Number(fila['Factor']);
        if (!Number.isFinite(precio) || precio < 0) throw new Error('Fila ' + (indice + 2) + ': el Precio debe ser un número válido mayor o igual a cero.');
        if (!Number.isFinite(factor) || factor <= 0) throw new Error('Fila ' + (indice + 2) + ': el Factor debe ser mayor a cero.');
        const categoria = limpiarCategoria(texto('Categoría')).toUpperCase();
        if (!categorias.includes(categoria)) throw new Error('Fila ' + (indice + 2) + ': categoría no válida (' + categoria + ').');
        const tipo = texto('Tipo de producto').toUpperCase();
        if (!tiposProducto.includes(tipo)) throw new Error('Fila ' + (indice + 2) + ': Tipo de producto debe ser ALIMENTOS, BEBIDAS o DEFAULT.');
        const zona = texto('Zona'), ubicacion = texto('Ubicación'), nombreConcesion = texto('Concesión');
        const clave = [zona, ubicacion, nombreConcesion].map((v) => v.toLocaleLowerCase('es-MX')).join('|');
        let grupo = grupos.get(clave);
        if (!grupo) {
          grupo = { id: grupos.size + 1, datos: { zona, ubicacion, concesion: nombreConcesion, tipoPdv: '' }, productos: [] };
          grupos.set(clave, grupo);
        }
        const precioOriginal = String(precio);
        grupo.productos.push({
          id: idProducto++, nombre: texto('Nombre'),
          descripcion: generarDescripcion(texto('Nombre'), nombreConcesion),
          precio: String(precio), precioOriginal, factor: String(factor), categoria, tipoProducto: tipo,
          estado: 'Activo', codigoEan: texto('Código EAN (opcional)')
        });
      });
      if (!grupos.size) throw new Error('No se encontraron concesiones válidas.');
      const resultado = Array.from(grupos.values());
      setConcesiones(normalizarConcesiones(resultado));
      setConcesionesExpandidas([]);
      setProductosExpandidos([]);
      setMensaje('Importación completada: ' + resultado.length + ' concesión(es) y ' + resultado.reduce((total, item) => total + item.productos.length, 0) + ' producto(s). Revisa los datos antes de guardar o enviar.');
    } catch (error) {
      setMensaje(error instanceof Error ? 'No se pudo importar el Excel: ' + error.message : 'No se pudo leer el archivo Excel.');
    }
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

  const concesionesFiltradas = concesiones.filter((item) => [item.datos.zona, item.datos.ubicacion, item.datos.concesion, ...item.productos.map((producto) => producto.nombre)].join(' ').toLowerCase().includes(busqueda.toLowerCase()));

  const guardarBorrador = () => {
    try {
      const fecha = new Date().toISOString();
      const existente = borradores.find((borrador) => borrador.id === borradorActivoId);
      const registro: Borrador = {
        id: borradorActivoId || `BOR-${Date.now()}`,
        nombre: nombreBorrador.trim() || concesiones.find((item) => item.datos.concesion.trim())?.datos.concesion.trim() || existente?.nombre || `Borrador ${borradores.length + 1}`,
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

  const enviarRevision = () => {
    const errores: string[] = [];
    concesiones.forEach((item, index) => {
      const nombre = item.datos.concesion.trim() || `Concesión ${index + 1}`;
      if (!item.datos.zona.trim()) errores.push(`${nombre}: falta la zona`);
      if (!item.datos.ubicacion.trim()) errores.push(`${nombre}: falta la ubicación`);
      if (!item.datos.concesion.trim()) errores.push(`Concesión ${index + 1}: falta el nombre`);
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
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-[220px] flex-1 text-left text-xs font-semibold text-[#64748B]">Nombre del borrador<input value={nombreBorrador} onChange={(e) => setNombreBorrador(e.target.value)} placeholder="Ej. Productos para partido de junio" className="mt-1 w-full rounded-xl border border-[#D7E0E7] bg-white px-3 py-2.5 text-sm font-normal text-[#173B55] outline-none focus:border-[#16B8A6]" /></label>
          <button type="button" onClick={guardarBorrador} className="inline-flex items-center gap-2 rounded-xl border border-[#D7E0E7] bg-white px-4 py-2.5 text-sm font-semibold text-[#173B55] transition hover:bg-[#F3F5F7]"><Save size={16} /> Guardar borrador</button>
          <button type="button" onClick={enviarRevision} className="inline-flex items-center gap-2 rounded-xl bg-[#087F75] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#066A62]"><Send size={16} /> Enviar a revisión</button>
        </div>
      </div>

      <div className="kc-rk-event-panel rounded-2xl border border-[#DCE7E8] bg-gradient-to-r from-[#E8F8F5] via-white to-[#F3F5F7] p-5">
        <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <div><label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#64748B]">Empresa proveedora</label><div className="text-lg font-bold text-[#101C2C]">RK</div></div>
          <div>
            <label htmlFor="evento-rk" className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#64748B]">Evento asignado</label>
            <div className="relative">
              <select id="evento-rk" value={evento} onChange={(e) => setEvento(e.target.value)} className="w-full appearance-none rounded-xl border border-[#D7E0E7] bg-white px-4 py-3 pr-10 text-sm font-semibold text-[#173B55] outline-none focus:border-[#16B8A6]">
                {eventosAsignados.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
              </select>
              <ChevronDown size={17} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            </div>
          </div>
          <div className="text-sm text-[#64748B] md:text-right"><div className="font-semibold text-[#173B55]">{eventosAsignados.find((item) => item.name === evento)?.venue || "Estadio Banorte"}</div><div>{eventosAsignados.find((item) => item.name === evento)?.date || "Evento asignado"}</div></div>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
          <input type="text" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar concesión o producto..." className="w-full rounded-xl border border-[#DCE3E8] bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#16B8A6]" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={descargarPlantillaExcel} className="kc-excel-action inline-flex items-center justify-center gap-2 rounded-xl border border-[#D7E0E7] bg-white px-4 py-3 text-sm font-bold text-[#173B55] transition hover:bg-[#F3F5F7]"><FileSpreadsheet size={17} /> Descargar plantilla Excel</button>
          <label className="kc-excel-action inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#16B8A6] bg-[#E8F8F5] px-4 py-3 text-sm font-bold text-[#087F75] transition hover:bg-[#DDF7EF]"><FileSpreadsheet size={17} /> Importar Excel<input type="file" accept=".xlsx,.xls" className="hidden" onChange={(e) => { const archivo = e.target.files?.[0]; if (archivo) void importarPlantillaExcel(archivo); e.currentTarget.value = ''; }} /></label>
          <button type="button" onClick={agregarConcesion} className="kc-add-concession inline-flex items-center justify-center gap-2 rounded-xl border border-[#16B8A6] bg-[#E8F8F5] px-4 py-3 text-sm font-bold text-[#087F75] transition hover:bg-[#DDF7EF]"><Plus size={17} /> Agregar concesión</button>
        </div>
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
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                <button type="button" onClick={() => setConcesionesExpandidas((actuales) => actuales.includes(item.id) ? actuales.filter((id) => id !== item.id) : [...actuales, item.id])} aria-expanded={concesionesExpandidas.includes(item.id)} className="inline-flex items-center gap-2 rounded-xl border border-[#DCE3E8] bg-white px-3 py-2 text-xs font-bold text-[#087F75] transition hover:bg-[#E8F8F5]">
                  {concesionesExpandidas.includes(item.id) ? <><ChevronUp size={16} /> Ocultar productos</> : <><ChevronDown size={16} /> Ver productos</>}
                </button>
                <button type="button" onClick={() => eliminarConcesion(item.id)} title="Eliminar concesión completa" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-[#94A3B8] transition hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /> Eliminar concesión</button>
              </div>
            </div>

            {concesionesExpandidas.includes(item.id) && <>
            <div className="grid gap-3 border-b border-[#E7EDF0] p-5 sm:grid-cols-2 xl:grid-cols-3">
              {([
                ['zona', 'Zona', 'Ej. Norte'],
                ['ubicacion', 'Ubicación', 'Ej. Nivel 1, pasillo A'],
                ['concesion', 'Nombre de concesión', 'Ej. La Tribuna'],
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

            <div className="grid gap-4 p-5 pt-0 sm:grid-cols-2 2xl:grid-cols-3">
              {item.productos.map((producto, productoIndex) => (
                <article key={producto.id} className="rounded-xl border border-[#DCE3E8] bg-[#FCFDFD] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <button type="button" onClick={() => setProductosExpandidos((actuales) => actuales.includes(String(producto.id)) ? actuales.filter((id) => id !== String(producto.id)) : [...actuales, String(producto.id)])} aria-expanded={productosExpandidos.includes(String(producto.id))} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#E8F8F5] text-[#087F75]"><Package size={17} /></span>
                      <span className="min-w-0"><span className="block text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">Producto {productoIndex + 1}</span><span className="mt-1 block truncate font-bold text-[#173B55]">{producto.nombre || 'Nuevo producto'}</span></span>
                      {productosExpandidos.includes(String(producto.id)) ? <ChevronUp size={17} className="ml-auto shrink-0 text-[#087F75]" /> : <ChevronDown size={17} className="ml-auto shrink-0 text-[#087F75]" />}
                    </button>
                    <button type="button" onClick={() => eliminarProducto(item.id, producto.id)} title="Eliminar producto" className="rounded-lg p-2 text-[#94A3B8] transition hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
                  </div>
                  {productosExpandidos.includes(String(producto.id)) && <div className="mt-4 grid gap-3">
                    {camposProducto.map((campo) => (
                      <label key={campo.key} className="block min-w-0">
                        <span className="mb-1.5 block text-[11px] font-bold text-[#64748B]">{campo.key === 'factor' ? 'Factor (unidades por producto)' : campo.label}</span>
                        {campo.key === 'categoria' ? (
                          <select value={producto.categoria || ''} onChange={(e) => actualizarProducto(item.id, producto.id, 'categoria', e.target.value)} className="w-full rounded-lg border border-[#DCE3E8] bg-white px-3 py-2.5 text-sm text-[#173B55] outline-none focus:border-[#16B8A6]">
                            <option value="">Seleccionar categoría...</option>{categorias.map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
                          </select>
                        ) : campo.key === 'tipoProducto' ? (
                          <select value={producto.tipoProducto || ''} onChange={(e) => actualizarProducto(item.id, producto.id, 'tipoProducto', e.target.value)} className="w-full rounded-lg border border-[#DCE3E8] bg-white px-3 py-2.5 text-sm text-[#173B55] outline-none focus:border-[#16B8A6]">
                            <option value="">Seleccionar tipo...</option>{tiposProducto.map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
                          </select>
                        ) : campo.key === 'descripcion' ? (
                          <input value={producto.descripcion} readOnly placeholder="Se genera automáticamente" className="w-full cursor-not-allowed rounded-lg border border-[#E5E9ED] bg-[#F3F5F7] px-3 py-2.5 text-sm text-[#64748B]" />
                        ) : campo.key === 'precioOriginal' ? (
                          <input type="number" value={producto.precioOriginal} readOnly placeholder="Se llena con el precio" className="w-full cursor-not-allowed rounded-lg border border-[#E5E9ED] bg-[#F3F5F7] px-3 py-2.5 text-sm text-[#64748B]" />
                        ) : (
                          <input type={campo.type ?? 'text'} min={campo.key === 'factor' ? '0.01' : campo.type === 'number' ? '0' : undefined} step={campo.type === 'number' ? '0.01' : undefined} value={producto[campo.key] ?? ''} onChange={(e) => actualizarProducto(item.id, producto.id, campo.key, e.target.value)} placeholder={campo.key === 'codigoEan' ? 'Opcional' : campo.key === 'nombre' ? 'Nombre del producto' : '—'} className="w-full rounded-lg border border-[#DCE3E8] bg-white px-3 py-2.5 text-sm text-[#173B55] outline-none focus:border-[#16B8A6]" />
                        )}
                      </label>
                    ))}
                  </div>}
                </article>
              ))}
            </div>
            <div className="border-t border-[#E7EDF0] bg-[#FAFCFC] px-5 py-3 text-xs text-[#64748B]">Los campos siguen la plantilla Venue 6. Todos son obligatorios excepto Código EAN; el factor debe ser mayor a cero. Los datos de zona, ubicación y concesión aplican a todos los productos de este bloque.</div>
            </>}
          </section>
        ))}
      </div>

      {mensaje && (() => {
        const esError = mensaje.startsWith('No se pudo') || mensaje.startsWith('No se puede');
        return (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 px-4 py-6 backdrop-blur-sm" role="presentation">
            <div
              role={esError ? 'alertdialog' : 'dialog'}
              aria-modal="true"
              aria-live="polite"
              aria-labelledby="rk-notificacion-titulo"
              className={`relative w-full max-w-md rounded-3xl border bg-white p-8 text-center shadow-2xl dark:bg-[#172536] ${
                esError ? 'border-red-200 dark:border-red-900' : 'border-emerald-200 dark:border-emerald-900'
              }`}
            >
              <button type="button" onClick={() => setMensaje('')} aria-label="Cerrar notificación" className="absolute right-4 top-4 rounded-full px-3 py-1 text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white">×</button>
              <div className={`mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full text-4xl font-bold ${
                esError ? 'bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300' : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300'
              }`} aria-hidden="true">{esError ? '!' : '✓'}</div>
              <h2 id="rk-notificacion-titulo" className="text-2xl font-bold text-slate-900 dark:text-white">{esError ? 'No se pudo completar' : '¡Operación realizada!'}</h2>
              <p className="mt-3 text-base leading-7 text-slate-600 dark:text-slate-300">{mensaje}</p>
              <button type="button" onClick={() => setMensaje('')} className={`mt-7 w-full rounded-xl px-5 py-3 text-sm font-bold text-white shadow-sm transition ${
                esError ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}>Entendido</button>
            </div>
          </div>
        );
      })()}
      <p className="text-xs leading-5 text-[#94A3B8]">Los borradores y envíos se conservan en el almacenamiento de este navegador. No se sincronizan entre dispositivos ni llegan al equipo KeepCash hasta conectar el backend. Las fórmulas se definirán después de validar sus reglas.</p>
    </div>
  );
}
