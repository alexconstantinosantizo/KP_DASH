
import { useState } from 'react';
import {
  Plus,
  Search,
  Save,
  Send,
  Trash2,
  FileSpreadsheet,
  ChevronDown,
} from 'lucide-react';

type Producto = {
  id: number;
  zona: string;
  ubicacion: string;
  concesion: string;
  tipoPdv: string;
  producto: string;
  precio: string;
  comisionRk: string;
  keepCash: string;
  concesionPorcentaje: string;
  factor: string;
  imagen: string;
};

const productoInicial: Producto = {
  id: 1,
  zona: '',
  ubicacion: '',
  concesion: '',
  tipoPdv: '',
  producto: '',
  precio: '',
  comisionRk: '',
  keepCash: '',
  concesionPorcentaje: '',
  factor: '',
  imagen: '',
};

const campos: {
  key: keyof Producto;
  label: string;
  width: string;
}[] = [
  { key: 'zona', label: 'Zona', width: '140px' },
  { key: 'ubicacion', label: 'Ubicación', width: '160px' },
  { key: 'concesion', label: 'Concesión', width: '180px' },
  { key: 'tipoPdv', label: 'Tipo PDV', width: '140px' },
  { key: 'producto', label: 'Nombre del producto', width: '220px' },
  { key: 'precio', label: 'Precio ($)', width: '120px' },
  { key: 'comisionRk', label: 'Comisión RK (%)', width: '140px' },
  { key: 'keepCash', label: 'KeepCash (%)', width: '140px' },
  {
    key: 'concesionPorcentaje',
    label: 'Concesión (%)',
    width: '140px',
  },
  { key: 'factor', label: 'Factor', width: '110px' },
  { key: 'imagen', label: 'Imagen / URL', width: '180px' },
];

export function MisConcesiones() {
  const [productos, setProductos] = useState<Producto[]>([
    { ...productoInicial },
  ]);

  const [busqueda, setBusqueda] = useState('');
  const [evento, setEvento] = useState('cruz-azul-leon');
  const [mensaje, setMensaje] = useState('');

  const productosFiltrados = productos.filter((producto) =>
    `${producto.producto} ${producto.concesion} ${producto.ubicacion}`
      .toLowerCase()
      .includes(busqueda.toLowerCase())
  );

  const actualizarProducto = (
    id: number,
    campo: keyof Producto,
    valor: string
  ) => {
    setProductos((actuales) =>
      actuales.map((producto) =>
        producto.id === id
          ? { ...producto, [campo]: valor }
          : producto
      )
    );
    setMensaje('');
  };

  const agregarProducto = () => {
    const nuevoId =
      productos.length > 0
        ? Math.max(...productos.map((producto) => producto.id)) + 1
        : 1;

    setProductos((actuales) => [
      ...actuales,
      { ...productoInicial, id: nuevoId },
    ]);
  };

  const eliminarProducto = (id: number) => {
    setProductos((actuales) =>
      actuales.filter((producto) => producto.id !== id)
    );
  };

  const guardarBorrador = () => {
    setMensaje('Borrador preparado. La conexión para guardar se habilitará después.');
  };

  const enviarRevision = () => {
    setMensaje('Envío de revisión preparado. La aprobación se conectará después.');
  };

  return (
    <div className="min-w-0 space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#087F75]">
            <FileSpreadsheet size={17} />
            CAPTURA DE PRODUCTOS
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#101C2C]">
            Mis concesiones
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#64748B]">
            Registra las concesiones y productos de tus eventos.
            Puedes editar la información directamente en la tabla.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={guardarBorrador}
            className="inline-flex items-center gap-2 rounded-xl border border-[#D7E0E7] bg-white px-4 py-2.5 text-sm font-semibold text-[#173B55] transition hover:bg-[#F3F5F7]"
          >
            <Save size={16} />
            Guardar borrador
          </button>

          <button
            type="button"
            onClick={enviarRevision}
            className="inline-flex items-center gap-2 rounded-xl bg-[#087F75] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#066A62]"
          >
            <Send size={16} />
            Enviar a revisión
          </button>
        </div>
      </div>

      {/* Evento */}
      <div className="rounded-2xl border border-[#DCE7E8] bg-gradient-to-r from-[#E8F8F5] via-white to-[#F3F5F7] p-5">
        <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Empresa proveedora
            </label>
            <div className="text-lg font-bold text-[#101C2C]">
              RK
            </div>
          </div>

          <div>
            <label
              htmlFor="evento-rk"
              className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#64748B]"
            >
              Evento asignado
            </label>

            <div className="relative">
              <select
                id="evento-rk"
                value={evento}
                onChange={(e) => setEvento(e.target.value)}
                className="w-full appearance-none rounded-xl border border-[#D7E0E7] bg-white px-4 py-3 pr-10 text-sm font-semibold text-[#173B55] outline-none focus:border-[#16B8A6]"
              >
                <option value="cruz-azul-leon">
                  Cruz Azul vs León
                </option>
              </select>

              <ChevronDown
                size={17}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]"
              />
            </div>
          </div>

          <div className="text-sm text-[#64748B] md:text-right">
            <div className="font-semibold text-[#173B55]">
              Estadio Banorte
            </div>
            <div>Evento de demostración</div>
          </div>
        </div>
      </div>

      {/* Barra de herramientas */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]"
          />

          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar producto, concesión o ubicación..."
            className="w-full rounded-xl border border-[#DCE3E8] bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#16B8A6]"
          />
        </div>

        <button
          type="button"
          onClick={agregarProducto}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#16B8A6] bg-[#E8F8F5] px-4 py-3 text-sm font-bold text-[#087F75] transition hover:bg-[#DDF7EF]"
        >
          <Plus size={17} />
          Agregar producto
        </button>
      </div>

      {/* Tabla */}
      <div className="overflow-hidden rounded-2xl border border-[#DCE3E8] bg-white shadow-[0_8px_28px_rgba(16,28,44,.04)]">
        <div className="flex flex-col justify-between gap-2 border-b border-[#E7EDF0] px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-[#173B55]">
              Productos de la concesión
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              {productos.length} filas · Captura editable
            </p>
          </div>

          <span className="w-fit rounded-full bg-[#FFF5D9] px-3 py-1.5 text-xs font-bold text-[#946B14]">
            Borrador
          </span>
        </div>

        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[1700px] border-collapse text-left">
            <thead>
              <tr className="bg-[#F3F7F8]">
                <th className="sticky left-0 z-10 border-b border-r border-[#E1E8EC] bg-[#F3F7F8] px-3 py-3 text-xs font-bold text-[#64748B]">
                  #
                </th>

                {campos.map((campo) => (
                  <th
                    key={campo.key}
                    style={{ minWidth: campo.width }}
                    className="border-b border-r border-[#E1E8EC] px-3 py-3 text-xs font-bold text-[#64748B]"
                  >
                    {campo.label}
                  </th>
                ))}

                <th className="border-b border-[#E1E8EC] px-3 py-3 text-xs font-bold text-[#64748B]">
                  Acción
                </th>
              </tr>
            </thead>

            <tbody>
              {productosFiltrados.map((producto, index) => (
                <tr
                  key={producto.id}
                  className="group transition hover:bg-[#F8FCFB]"
                >
                  <td className="sticky left-0 z-10 border-b border-r border-[#E8EDF0] bg-white px-3 py-2 text-xs font-semibold text-[#94A3B8] group-hover:bg-[#F8FCFB]">
                    {index + 1}
                  </td>

                  {campos.map((campo) => (
                    <td
                      key={campo.key}
                      className="border-b border-r border-[#E8EDF0] p-1.5"
                    >
                      <input
                        type={
                          campo.key === 'precio'
                            ? 'number'
                            : 'text'
                        }
                        min={campo.key === 'precio' ? '0' : undefined}
                        step={campo.key === 'precio' ? '0.01' : undefined}
                        value={producto[campo.key]}
                        onChange={(e) =>
                          actualizarProducto(
                            producto.id,
                            campo.key,
                            e.target.value
                          )
                        }
                        placeholder="—"
                        className="w-full rounded-md bg-transparent px-2 py-2 text-sm text-[#173B55] outline-none transition focus:bg-white focus:ring-2 focus:ring-[#16B8A6]/40"
                      />
                    </td>
                  ))}

                  <td className="border-b border-[#E8EDF0] px-3 py-2">
                    <button
                      type="button"
                      onClick={() => eliminarProducto(producto.id)}
                      title="Eliminar fila"
                      className="rounded-lg p-2 text-[#94A3B8] transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}

              {productosFiltrados.length === 0 && (
                <tr>
                  <td
                    colSpan={campos.length + 2}
                    className="px-6 py-12 text-center text-sm text-[#64748B]"
                  >
                    No se encontraron productos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-[#E7EDF0] bg-[#FAFCFC] px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-[#64748B]">
            Desplázate horizontalmente para ver todas las columnas.
          </p>

          <button
            type="button"
            onClick={agregarProducto}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#087F75] hover:text-[#065F58]"
          >
            <Plus size={16} />
            Agregar otra fila
          </button>
        </div>
      </div>

      {/* Mensaje de acción */}
      {mensaje && (
        <div className="rounded-xl border border-[#BDE9DF] bg-[#E8F8F5] px-4 py-3 text-sm font-medium text-[#087F75]">
          {mensaje}
        </div>
      )}

      <p className="text-xs leading-5 text-[#94A3B8]">
        Esta pantalla es una maqueta funcional de captura. Los datos aún
        no se guardan permanentemente y los importes en pesos se
        incorporarán cuando definamos las fórmulas.
      </p>
    </div>
  );
}
