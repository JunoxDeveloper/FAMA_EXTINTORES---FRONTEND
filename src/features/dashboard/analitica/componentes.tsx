import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronsUpDown, CircleHelp, Search, type LucideIcon } from "lucide-react";
import { agrupacion, claveGrupo, etiquetaGrupo } from "./periodo";

/* Componentes con el mismo estilo que el resto del sistema (Resumen, Productos Web). */

export const num = (n: number | null | undefined, dec = 0) =>
  n === null || n === undefined || !Number.isFinite(n) ? "—" : n.toLocaleString("es-PE", { maximumFractionDigits: dec, minimumFractionDigits: dec });
export const pct = (n: number | null | undefined, dec = 1) => (n === null || n === undefined || !Number.isFinite(n) ? "—" : `${(n * 100).toFixed(dec)} %`);
export const dinero = (x: number | null | undefined, moneda = "PEN") => (x === null || x === undefined || !Number.isFinite(x) ? "—" : `${moneda === "PEN" ? "S/" : moneda} ${x.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
export const pos = (n: number | null | undefined) => (n === null || n === undefined ? "—" : n.toFixed(1));

/** Variación entre periodos. `invertido`: bajar es bueno (posición). */
export function cambio(a: number | null | undefined, b: number | null | undefined) {
  if (a === null || a === undefined || b === null || b === undefined || !b) return null;
  return ((a - b) / Math.abs(b)) * 100;
}
export function Delta({ a, b, invertido = false, grande = false }: { a: number | null | undefined; b: number | null | undefined; invertido?: boolean; grande?: boolean }) {
  const d = cambio(a, b);
  if (d === null) return <span className={`${grande ? "text-[11px]" : "text-xs"} font-bold text-zinc-500`}>sin comparación</span>;
  const igual = Math.abs(d) < 0.5;
  const bueno = invertido ? d < 0 : d > 0;
  const cls = igual ? "bg-zinc-800 text-zinc-400" : bueno ? "bg-emerald-950/60 text-emerald-300" : "bg-red-950/60 text-red-300";
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 ${grande ? "text-[11px]" : "text-xs"} font-black tabular-nums ${cls}`}>
      {!igual && (d > 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />)}
      {igual ? "igual" : `${Math.abs(d) >= 1000 ? "+999" : Math.abs(d).toFixed(0)} %`}
    </span>
  );
}

export function Ayuda({ texto }: { texto: string }) {
  return (
    <span className="relative group/ayuda inline-flex">
      <CircleHelp className="w-3.5 h-3.5 text-zinc-500 group-hover/ayuda:text-zinc-300 cursor-help" aria-label={texto} />
      <span role="tooltip" className="pointer-events-none absolute left-1/2 top-full z-30 mt-2 w-60 -translate-x-1/2 rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-[11px] font-medium normal-case tracking-normal leading-relaxed text-zinc-300 opacity-0 shadow-xl transition-opacity group-hover/ayuda:opacity-100">
        {texto}
      </span>
    </span>
  );
}

export type Tono = "neutro" | "rojo" | "ambar" | "verde" | "azul";
const TONOS: Record<Tono, string> = {
  neutro: "bg-zinc-800 text-zinc-300",
  rojo: "bg-red-900/40 text-red-300",
  ambar: "bg-amber-900/40 text-amber-300",
  verde: "bg-emerald-900/40 text-emerald-300",
  azul: "bg-sky-900/40 text-sky-300",
};

/** Tarjeta de indicador (mismo diseño que «Resumen general»). */
export function Indicador({ icono: Icono, titulo, valor, anterior, formato = (x) => num(x), detalle, ayuda, tono = "neutro", invertido }: {
  icono: LucideIcon; titulo: string; valor: number | null | undefined; anterior?: number | null; formato?: (x: number | null | undefined) => string;
  detalle?: ReactNode; ayuda?: string; tono?: Tono; invertido?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3 p-4 rounded-2xl border bg-zinc-950/50 border-zinc-800/60 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${TONOS[tono]}`}><Icono className="w-4 h-4" /></span>
        <Delta a={valor} b={anterior} invertido={invertido} />
      </div>
      <p className="text-3xl font-black leading-none tabular-nums text-white">{formato(valor)}</p>
      <div>
        <p className="flex items-center gap-1.5 text-xs font-black text-zinc-200">{titulo}{ayuda && <Ayuda texto={ayuda} />}</p>
        <p className="text-[11px] text-zinc-500 mt-0.5">{detalle ?? (anterior !== undefined ? `Antes: ${formato(anterior)}` : "")}</p>
      </div>
    </div>
  );
}

/** Bloque con título en mayúsculas pequeñas (mismo estilo que las listas del Resumen). */
export function Bloque({ titulo, icono: Icono, ayuda, accion, children, className = "" }: { titulo: string; icono?: LucideIcon; ayuda?: string; accion?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col gap-3 p-4 rounded-2xl border border-zinc-800/60 bg-zinc-950/40 min-w-0 ${className}`}>
      <div className="flex items-center gap-2">
        <p className="flex flex-1 items-center gap-2 text-xs font-black text-zinc-300 uppercase tracking-wider">{Icono && <Icono className="w-4 h-4 text-zinc-500" />}{titulo}{ayuda && <Ayuda texto={ayuda} />}</p>
        {accion}
      </div>
      {children}
    </section>
  );
}

export function Vacio({ texto }: { texto: string }) {
  return <p className="text-xs text-zinc-500 py-6 text-center rounded-xl border border-dashed border-zinc-800/60">{texto}</p>;
}

export type Col<T> = { t: string; v: (f: T) => ReactNode; orden?: (f: T) => number | string; der?: boolean; ancho?: boolean; ayuda?: string };

/** Tabla con orden por columna, buscador y «ver más». */
export function Tabla<T>({ filas, cols, max = 10, buscar, vacio = "Sin datos en este periodo." }: { filas: T[]; cols: Col<T>[]; max?: number; buscar?: (f: T) => string; vacio?: string }) {
  const [q, setQ] = useState("");
  const [todo, setTodo] = useState(false);
  const [orden, setOrden] = useState<{ i: number; asc: boolean } | null>(null);
  const vis = useMemo(() => {
    let r = buscar && q ? filas.filter((f) => buscar(f).toLowerCase().includes(q.toLowerCase())) : filas;
    if (orden && cols[orden.i].orden) {
      const g = cols[orden.i].orden!;
      r = [...r].sort((a, b) => { const x = g(a), y = g(b); return (x < y ? -1 : x > y ? 1 : 0) * (orden.asc ? 1 : -1); });
    }
    return r;
  }, [filas, q, orden, cols, buscar]);
  if (!filas.length) return <Vacio texto={vacio} />;
  return (
    <div className="flex flex-col gap-2">
      {buscar && filas.length > max && (
        <div className="relative sm:w-64">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-red-600" />
        </div>
      )}
      <div className="overflow-x-auto -mx-1">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[11px] uppercase tracking-wider text-zinc-500">
              {cols.map((c, i) => (
                <th key={c.t} className={`px-2 py-2 font-black ${c.der ? "text-right" : "text-left"}`}>
                  {c.orden ? (
                    <button onClick={() => setOrden((o) => (o?.i === i ? { i, asc: !o.asc } : { i, asc: false }))} className={`inline-flex items-center gap-1 hover:text-zinc-200 ${orden?.i === i ? "text-zinc-200" : ""}`}>
                      {c.t}{orden?.i === i ? (orden.asc ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ChevronsUpDown className="w-3 h-3 opacity-50" />}
                    </button>
                  ) : c.t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {vis.slice(0, todo ? 2000 : max).map((f, i) => (
              <tr key={i} className="border-t border-zinc-800/60 hover:bg-zinc-900/50">
                {cols.map((c) => (
                  <td key={c.t} className={`px-2 py-2 ${c.der ? "text-right tabular-nums text-zinc-300" : "text-zinc-200"} ${c.ancho ? "max-w-[22rem] truncate" : ""}`}>{c.v(f)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!vis.length && <p className="text-xs text-zinc-500 py-4 text-center">Nada coincide con «{q}».</p>}
      </div>
      {vis.length > max && (
        <button onClick={() => setTodo((v) => !v)} className="self-start inline-flex items-center gap-1 text-xs font-bold text-zinc-400 hover:text-white">
          <ChevronDown className={`w-4 h-4 transition-transform ${todo ? "rotate-180" : ""}`} />{todo ? "Ver menos" : `Ver las ${vis.length}`}
        </button>
      )}
    </div>
  );
}

/** Ruta de una URL, sin dominio. */
export const ruta = (u: string) => u.replace(/^https?:\/\/[^/]+/, "") || "/";

export type SerieFila = { fecha: string; clics: number; impresiones: number; sinMarca: number; sesiones: number; organicas: number; contactos: number; bing: number; gastoGoogle?: number; gastoMeta?: number; clicsGoogle?: number; convGoogle?: number; mensajesMeta?: number; clicsMeta?: number; whatsapp?: number; llamadas?: number; formularios?: number };
export type MetricaSerie = { id: keyof Omit<SerieFila, "fecha">; label: string; color: string; formato?: (x: number) => string };
export const METRICAS_SERIE: MetricaSerie[] = [
  { id: "sinMarca", label: "Clics sin marca", color: "bg-red-500" },
  { id: "clics", label: "Clics de Google", color: "bg-red-400" },
  { id: "impresiones", label: "Impresiones", color: "bg-sky-500" },
  { id: "organicas", label: "Visitas orgánicas", color: "bg-emerald-500" },
  { id: "sesiones", label: "Visitas totales", color: "bg-emerald-400" },
  { id: "contactos", label: "Contactos", color: "bg-amber-400" },
];

/** Gráfico de barras: agrupa por día, semana o mes según el largo del periodo. */
export function Grafico({ serie, dias, metricas = METRICAS_SERIE }: { serie: SerieFila[]; dias: number; metricas?: MetricaSerie[] }) {
  const [m, setM] = useState<MetricaSerie["id"]>(metricas[0].id);
  const [sel, setSel] = useState<number | null>(null);
  const g = agrupacion(dias);
  const datos = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const r of serie) { const k = claveGrupo(r.fecha, g); mapa.set(k, (mapa.get(k) ?? 0) + ((r[m] as number | undefined) ?? 0)); }
    return [...mapa.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => ({ k, v }));
  }, [serie, m, g]);
  const max = Math.max(1, ...datos.map((d) => d.v));
  const total = datos.reduce((s, d) => s + d.v, 0);
  const met = metricas.find((x) => x.id === m) ?? metricas[0];
  const f = met.formato ?? ((x: number) => num(x));
  const paso = Math.max(1, Math.ceil(datos.length / 8));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {metricas.map((x) => (
          <button key={x.id} onClick={() => setM(x.id)} className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${m === x.id ? "bg-red-700 text-white" : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"}`}>{x.label}</button>
        ))}
      </div>
      {datos.length < 2 ? <Vacio texto="Aún no hay datos diarios para este periodo." /> : (
        <>
          <div className="flex items-baseline gap-3">
            <p className="text-2xl font-black text-white tabular-nums">{f(sel !== null ? datos[sel].v : total)}</p>
            <p className="text-xs text-zinc-500">{sel !== null ? etiquetaGrupo(datos[sel].k, g) : `${met.label.toLowerCase()} en el periodo · por ${g === "dia" ? "día" : g}`}</p>
          </div>
          <div className="relative">
            <div className="absolute inset-x-0 top-0 border-t border-dashed border-zinc-800" />
            <span className="absolute -top-2 right-0 bg-zinc-950 pl-1 text-xs text-zinc-500 tabular-nums">{f(max)}</span>
            <div className="flex items-end gap-[3px] h-40 pt-2" onMouseLeave={() => setSel(null)}>
              {datos.map((d, i) => (
                <button key={d.k} type="button" onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} aria-label={`${etiquetaGrupo(d.k, g)}: ${f(d.v)}`}
                  className={`flex-1 rounded-t transition-opacity ${met.color} ${sel !== null && sel !== i ? "opacity-40" : ""}`} style={{ height: `${Math.max(1.5, (d.v / max) * 100)}%` }} />
              ))}
            </div>
            <div className="flex gap-[3px] mt-1.5">
              {datos.map((d, i) => <span key={d.k} className="flex-1 text-center text-xs text-zinc-500 whitespace-nowrap overflow-visible">{i % paso === 0 ? etiquetaGrupo(d.k, g) : ""}</span>)}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** Embudo con barras horizontales y comparación. */
export function Embudo({ e, prev }: { e: { nombre: string; descripcion?: string; pasos?: { paso: string; usuarios: number }[] }; prev?: { pasos?: { usuarios: number }[] } }) {
  const pasos = e.pasos ?? [];
  const ini = pasos[0]?.usuarios || 0;
  const fin = pasos.at(-1)?.usuarios ?? 0;
  const finPrev = prev?.pasos?.at(-1)?.usuarios;
  const iniPrev = prev?.pasos?.[0]?.usuarios;
  return (
    <div className="flex flex-col gap-2 p-4 rounded-2xl border border-zinc-800/60 bg-zinc-950/50">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-black text-white">{e.nombre}</p>
          {e.descripcion && <p className="text-[11px] text-zinc-500 mt-0.5">{e.descripcion}</p>}
        </div>
        <div className="text-right shrink-0">
          <p className="text-xl font-black text-white tabular-nums">{ini ? pct(fin / ini, 1) : "—"}</p>
          <p className="text-xs text-zinc-500">completan · antes {iniPrev ? pct((finPrev ?? 0) / iniPrev, 1) : "—"}</p>
        </div>
      </div>
      {pasos.map((p, i) => (
        <div key={i} className="flex items-center gap-3 text-xs">
          <span className="w-40 shrink-0 truncate text-zinc-400" title={p.paso}>{p.paso.replace(/^\d+\.\s*/, "")}</span>
          <div className="flex-1 h-5 rounded-md bg-zinc-900 overflow-hidden"><div className="h-5 rounded-md bg-red-700/80" style={{ width: `${ini ? Math.max(1.5, (p.usuarios / ini) * 100) : 0}%` }} /></div>
          <span className="w-12 text-right font-bold text-zinc-200 tabular-nums">{num(p.usuarios)}</span>
        </div>
      ))}
    </div>
  );
}
