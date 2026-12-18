import { useCallback, useEffect, useMemo, useState } from "react";
import CampoMes from "../../../components/ui/CampoMes";
import type { Socket } from "socket.io-client";
import toast from "react-hot-toast";
import {
  Activity, BarChart3, Bot, CalendarRange, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Download, Eye, FileSearch, Filter, Gauge,
  Globe, Lightbulb, LoaderCircle, MapPin, MessageCircle, MousePointerClick, Phone, PlugZap, RefreshCw, Save, Search, Settings2, ShieldCheck,
  Megaphone, Smartphone, Target, TrendingDown, TrendingUp, Trophy, Users,
} from "lucide-react";
import { emitir } from "../web/productos/useProductosWeb";
import { usePreferenciaLocal } from "../../../hooks/usePreferenciaLocal";
import { MODOS, ayer, calcular, mover, puedeAvanzar, type Seleccion } from "./periodo";
import { Bloque, Delta, Embudo, Grafico, Indicador, Tabla, Vacio, cambio, dinero, num, pct, pos, ruta, type Col } from "./componentes";
import { Publicidad } from "./Publicidad";
import { CuandoContactan, DeVisitaACliente, QueHacer, Velocidad, VisitantesYRegiones } from "./WebExtras";

type Fuente = "gsc" | "ga4" | "bing" | "clarity" | "uptime" | "gbp" | "meta" | "gadsapi" | "velocidad";
const NOMBRE: Record<Fuente, string> = { gsc: "Search Console", ga4: "Google Analytics 4", bing: "Bing Webmaster", clarity: "Microsoft Clarity", uptime: "UptimeRobot", gbp: "Perfil de Negocio", meta: "Meta Ads", gadsapi: "Google Ads (API)", velocidad: "Velocidad (PageSpeed)" };

interface Sync { inicio: string; fin: string | null; ok: number; filas: number; mensaje: string | null; tipo: string }
interface EstadoFuente { fuente: Fuente; configurado: boolean; opcional: boolean; falta: string | null; ultima: Sync | null; ultimaOk: Sync | null; desde: string | null; hasta: string | null }
interface Progreso { tarea: string; hechas: number; total: number }
interface Estado { fuentes: EstadoFuente[]; indexacion: Sync | null; corriendo: boolean; progreso: Progreso | null; horaSync: number; camposManuales: { clave: string; etiqueta: string; ayuda: string }[] }
// El informe lo arma el backend (analitica.informe.ts); aquí se tipa lo necesario.
type Informe = any;
type Par = [number | null, number | null];

const fechaHora = (s?: string | null) => (s ? new Date(s).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" }) : "—");
const PESTANAS = ["Resumen", "Búsquedas", "Páginas", "Tráfico", "Publicidad", "Comportamiento", "Salud del sitio", "Datos del mes"] as const;
type Pestana = (typeof PESTANAS)[number];
const CL: Record<string, string> = {
  Traffic: "Sesiones", ScrollDepth: "Scroll medio", EngagementTime: "Tiempo activo", DeadClickCount: "Clics muertos", RageClickCount: "Clics de rabia",
  QuickbackClick: "Regresos rápidos", ExcessiveScroll: "Scroll excesivo", ScriptErrorCount: "Errores de script", ErrorClickCount: "Clics con error",
};
const CL_UNIDAD: Record<string, string> = { ScrollDepth: " %", EngagementTime: " s" };
const GBP: Record<string, string> = {
  BUSINESS_IMPRESSIONS_DESKTOP_MAPS: "Vistas en Maps (PC)", BUSINESS_IMPRESSIONS_DESKTOP_SEARCH: "Vistas en Búsqueda (PC)", BUSINESS_IMPRESSIONS_MOBILE_MAPS: "Vistas en Maps (celular)",
  BUSINESS_IMPRESSIONS_MOBILE_SEARCH: "Vistas en Búsqueda (celular)", CALL_CLICKS: "Llamadas", WEBSITE_CLICKS: "Clics al sitio web", BUSINESS_DIRECTION_REQUESTS: "Solicitudes de ruta", BUSINESS_CONVERSATIONS: "Conversaciones",
};

/** Frases sencillas con lo más importante del periodo. */
function hallazgos(inf: Informe) {
  const k: Record<string, Par> = inf.kpis;
  const items: { tipo: "sube" | "baja" | "idea" | "alerta"; texto: string }[] = [];
  const claves: [string, string, boolean?][] = [
    ["clicsSinMarca", "clics desde Google sin marca"], ["impresionesSinMarca", "apariciones en Google sin marca"], ["contactos", "contactos desde la web"],
    ["sesionesOrganicas", "visitas desde buscadores"], ["sesionesIA", "visitas desde asistentes de IA"], ["clicsBing", "clics desde Bing"], ["palabrasTop3", "búsquedas en el top 3"],
  ];
  const cambios = claves
    .map(([c, t]) => ({ c, t, a: k[c]?.[0], b: k[c]?.[1], d: cambio(k[c]?.[0], k[c]?.[1]) }))
    .filter((x) => x.d !== null && (x.b ?? 0) >= 3) as { c: string; t: string; a: number; b: number; d: number }[];
  for (const x of cambios.filter((x) => x.d >= 10).sort((a, b) => b.d - a.d).slice(0, 2))
    items.push({ tipo: "sube", texto: `Más ${x.t}: ${num(x.a)} frente a ${num(x.b)} (+${x.d.toFixed(0)} %).` });
  for (const x of cambios.filter((x) => x.d <= -10).sort((a, b) => a.d - b.d).slice(0, 2))
    items.push({ tipo: "baja", texto: `Menos ${x.t}: ${num(x.a)} frente a ${num(x.b)} (${x.d.toFixed(0)} %).` });
  const p = k.posicionSinMarca;
  if (p?.[0] && p?.[1] && Math.abs(p[0] - p[1]) >= 1) items.push({ tipo: p[0] < p[1] ? "sube" : "baja", texto: `La posición media en Google ${p[0] < p[1] ? "mejoró" : "empeoró"} de ${pos(p[1])} a ${pos(p[0])} (más bajo es mejor).` });
  const op = inf.gsc.oportunidades as any[];
  if (op.length) items.push({ tipo: "idea", texto: `${op.length === 1 ? "1 búsqueda está" : `${op.length} búsquedas están`} entre las posiciones 4 y 20. La que más puede crecer: «${op[0].clave}» (${num(op[0].impresiones)} apariciones, posición ${pos(op[0].posicion)}). Ver «Búsquedas».` });
  const top = (inf.ga4.paginasContacto as any[])[0];
  if (top?.contactos) items.push({ tipo: "idea", texto: `La página que más contactos generó fue ${top.pagina} (${num(top.contactos)}).` });
  const ix = inf.gsc.indexacion;
  if (ix.problemas.length) items.push({ tipo: "alerta", texto: `${ix.problemas.length === 1 ? "1 página tiene" : `${ix.problemas.length} páginas tienen`} problemas de indexación en Google. Ver «Salud del sitio».` });
  const fr = (inf.clarity.friccion as any[])[0];
  if (fr) items.push({ tipo: "alerta", texto: `La página con más fricción es ${fr.clave}: revisa sus grabaciones en Clarity.` });
  const errores = (inf.estado.fuentes as EstadoFuente[]).filter((f) => f.configurado && f.ultima && !f.ultima.ok);
  if (errores.length) items.push({ tipo: "alerta", texto: `No se pudo actualizar ${errores.map((f) => NOMBRE[f.fuente]).join(", ")}. Ver «Conexiones».` });
  return items;
}

export default function AnaliticaWebPage({ socket }: { socket: Socket | null }) {
  const [sel, setSel] = usePreferenciaLocal<Seleccion>("analitica:periodo", { modo: "mes", ref: ayer(), comparar: "anterior" });
  const [tab, setTab] = usePreferenciaLocal<Pestana>("analitica:pestana", "Resumen");
  const [estado, setEstado] = useState<Estado | null>(null);
  const [inf, setInf] = useState<Informe | null>(null);
  const [cargando, setCargando] = useState(true);
  const [probando, setProbando] = useState<Fuente | null>(null);
  const [verConexiones, setVerConexiones] = useState(false);
  const [conMarca, setConMarca] = useState(false);
  const [mesManual, setMesManual] = useState<string | null>(null);
  const [manual, setManual] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [exportando, setExportando] = useState(false);
  const p = useMemo(() => calcular(sel), [sel]);
  const mesM = mesManual ?? p.desde.slice(0, 7);

  const cargar = useCallback(async () => {
    if (!socket) return;
    setCargando(true);
    try {
      const [e, r] = await Promise.all([
        emitir<Estado>(socket, "analitica:estado"),
        emitir<{ resumen: Informe }>(socket, "analitica:resumen", { desde: p.desde, hasta: p.hasta, prevDesde: p.prevDesde, prevHasta: p.prevHasta }, 90000),
      ]);
      setEstado(e); setInf(r.resumen);
    } catch (err) { toast.error((err as Error).message); } finally { setCargando(false); }
  }, [socket, p.desde, p.hasta, p.prevDesde, p.prevHasta]);
  useEffect(() => { void cargar(); }, [cargar]);

  useEffect(() => {
    if (!socket) return;
    emitir<{ valores: Record<string, string> }>(socket, "analitica:manual", { mes: mesM }).then((r) => setManual(r.valores)).catch(() => setManual({}));
  }, [socket, mesM]);

  useEffect(() => {
    if (!socket) return;
    const on = (d: { corriendo: boolean; progreso: Progreso | null }) => {
      setEstado((s) => (s ? { ...s, corriendo: d.corriendo, progreso: d.progreso } : s));
      if (!d.corriendo) void cargar();
    };
    socket.on("analitica:cambio", on);
    return () => { socket.off("analitica:cambio", on); };
  }, [socket, cargar]);

  const sincronizar = async () => {
    if (!socket) return;
    try {
      const r = await emitir<{ resultados: { fuente: Fuente; ok: boolean; mensaje: string; opcional?: boolean }[] }>(socket, "analitica:sincronizar", {}, 600000);
      const malos = r.resultados.filter((x) => !x.ok && !(x.opcional && x.mensaje.startsWith("Falta configurar")));
      if (malos.length) toast.error(malos.map((m) => `${NOMBRE[m.fuente]}: ${m.mensaje}`).join("\n"), { duration: 9000 });
      else toast.success("Datos actualizados");
    } catch (e) { toast.error((e as Error).message); }
  };
  const revisarIndexacion = async () => {
    if (!socket) return;
    try { await emitir(socket, "analitica:indexacion"); toast.success("Revisando la indexación de todas las páginas. Tarda unos minutos."); }
    catch (e) { toast.error((e as Error).message); }
  };
  const probar = async (f: Fuente) => {
    if (!socket) return;
    setProbando(f);
    try {
      const r = await emitir<{ ok: boolean; mensaje: string }>(socket, "analitica:probar", { fuente: f }, 60000);
      (r.ok ? toast.success : toast.error)(`${NOMBRE[f]}: ${r.mensaje}`, { duration: 8000 });
      void cargar();
    } catch (e) { toast.error((e as Error).message); } finally { setProbando(null); }
  };
  const exportar = async () => {
    if (!socket) return;
    setExportando(true);
    try {
      const r = await emitir<{ nombre: string; contenido: string }>(socket, "analitica:exportar", { desde: p.desde, hasta: p.hasta, prevDesde: p.prevDesde, prevHasta: p.prevHasta }, 90000);
      const url = URL.createObjectURL(new Blob([r.contenido], { type: "text/markdown;charset=utf-8" }));
      Object.assign(document.createElement("a"), { href: url, download: r.nombre }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Informe descargado");
    } catch (e) { toast.error((e as Error).message); } finally { setExportando(false); }
  };
  const guardarManual = async () => {
    if (!socket) return;
    setGuardando(true);
    try { const r = await emitir<{ valores: Record<string, string> }>(socket, "analitica:manual:guardar", { mes: mesM, valores: manual }); setManual(r.valores); toast.success("Datos del mes guardados"); }
    catch (e) { toast.error((e as Error).message); } finally { setGuardando(false); }
  };

  const k: Record<string, Par> = inf?.kpis ?? {};
  const prog = estado?.progreso;
  const conError = estado?.fuentes.filter((f) => (!f.configurado && !f.opcional) || (f.configurado && f.ultima && !f.ultima.ok)) ?? [];
  const ultimaCarga = estado?.fuentes.map((f) => f.ultimaOk?.fin).filter(Boolean).sort().at(-1);
  const btn2 = "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-sm font-bold disabled:opacity-50";

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col gap-5">
      {/* Encabezado: mismo diseño que «Productos Web» */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 bg-zinc-900/40 border border-zinc-800/60 rounded-2xl">
        <div>
          <h3 className="text-xl font-black text-white flex items-center gap-2"><BarChart3 className="w-5 h-5 text-red-500" />Analítica Web</h3>
          <p className="text-sm text-zinc-400 mt-1">Visitas, búsquedas y contactos de extintoresfama.com · Última actualización: {fechaHora(ultimaCarga)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setVerConexiones((v) => !v)} className={btn2}>
            <Settings2 className="w-4 h-4" />Conexiones{conError.length > 0 && <span className="grid size-5 place-items-center rounded-full bg-red-700 text-xs text-white">{conError.length}</span>}
          </button>
          <button onClick={exportar} disabled={exportando || !inf} className={btn2} title="Descarga el informe completo del periodo en un archivo">
            {exportando ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}Exportar
          </button>
          <button onClick={sincronizar} disabled={estado?.corriendo} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-bold">
            {estado?.corriendo ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}Sincronizar
          </button>
        </div>
      </div>

      {estado?.corriendo && (
        <div className="rounded-2xl border border-amber-900/50 bg-amber-950/10 p-4 flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-950/50 text-amber-400"><LoaderCircle className="w-5 h-5 animate-spin" /></span>
          <div className="flex-1">
            <p className="text-sm font-black text-white">{prog?.tarea === "indexacion" ? "Revisando la indexación en Google…" : `Actualizando ${prog ? NOMBRE[prog.tarea as Fuente] ?? prog.tarea : "datos"}…`}</p>
            <p className="text-xs text-zinc-400">{prog?.tarea === "indexacion" && prog.total ? `${prog.hechas} de ${prog.total} páginas` : "Puedes seguir usando el sistema mientras tanto."}</p>
          </div>
        </div>
      )}

      {(verConexiones) && estado && (
        <Bloque titulo="Conexiones" icono={PlugZap} ayuda="Estado de cada herramienta. Las claves se configuran en el archivo .env del backend (ver la guía de accesos).">
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {estado.fuentes.map((f) => {
              const error = f.configurado && f.ultima && !f.ultima.ok;
              return (
                <div key={f.fuente} className="flex items-start gap-3 rounded-xl border border-zinc-800/60 bg-zinc-900/40 p-3">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${!f.configurado ? "bg-zinc-800 text-zinc-500" : error ? "bg-red-950/50 text-red-400" : "bg-emerald-950/40 text-emerald-400"}`}>
                    {!f.configurado || error ? <CircleAlert className="w-4 h-4" /> : <CircleCheck className="w-4 h-4" />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-black text-white">{NOMBRE[f.fuente]}{f.opcional && <span className="ml-1.5 text-xs font-bold text-zinc-500">OPCIONAL</span>}</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5 break-words">
                      {!f.configurado ? `Falta ${f.falta} en el .env` : error ? f.ultima?.mensaje : f.hasta ? `Datos del ${f.desde} al ${f.hasta}` : "Sin datos: pulsa Sincronizar"}
                    </p>
                  </div>
                  <button onClick={() => probar(f.fuente)} disabled={!f.configurado || probando !== null} className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-bold disabled:opacity-40" title="Probar conexión">
                    {probando === f.fuente ? <LoaderCircle className="w-3.5 h-3.5 animate-spin" /> : <PlugZap className="w-3.5 h-3.5" />}Probar
                  </button>
                </div>
              );
            })}
          </div>
        </Bloque>
      )}

      {/* Periodo */}
      <div className="flex flex-col gap-3 p-4 rounded-2xl border border-zinc-800/60 bg-zinc-900/30">
        <div className="flex flex-wrap gap-2">
          {MODOS.map((m) => (
            <button key={m.id} onClick={() => setSel({ ...sel, modo: m.id, ref: m.id === "28d" ? ayer() : sel.modo === "28d" || sel.modo === "rango" ? ayer() : sel.ref, desde: m.id === "rango" ? p.desde : sel.desde, hasta: m.id === "rango" ? p.hasta : sel.hasta })}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${sel.modo === m.id ? "bg-red-700 text-white" : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"}`}>{m.label}</button>
          ))}
        </div>
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {sel.modo === "rango" ? (
            <div className="flex flex-wrap items-center gap-2">
              <CalendarRange className="w-4 h-4 text-zinc-500" />
              <input type="date" value={p.desde} max={p.hasta} onChange={(e) => e.target.value && setSel({ ...sel, desde: e.target.value })} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-red-600 [color-scheme:dark]" />
              <span className="text-zinc-500 text-sm">a</span>
              <input type="date" value={p.hasta} min={p.desde} max={ayer()} onChange={(e) => e.target.value && setSel({ ...sel, hasta: e.target.value })} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-red-600 [color-scheme:dark]" />
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button onClick={() => setSel(mover(sel, -1))} className="grid size-9 place-items-center rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white" aria-label="Periodo anterior"><ChevronLeft className="w-4 h-4" /></button>
              <p className="min-w-[13rem] text-center text-base font-black text-white">{p.etiqueta}</p>
              <button onClick={() => setSel(mover(sel, 1))} disabled={!puedeAvanzar(sel)} className="grid size-9 place-items-center rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white disabled:opacity-30" aria-label="Periodo siguiente"><ChevronRight className="w-4 h-4" /></button>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 md:ml-auto">
            <span className="text-xs font-bold text-zinc-500">Comparar con</span>
            {([["anterior", "Periodo anterior"], ["anio", "Mismo periodo del año pasado"]] as const).map(([id, l]) => (
              <button key={id} onClick={() => setSel({ ...sel, comparar: id })} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${sel.comparar === id ? "bg-zinc-200 text-zinc-900" : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"}`}>{l}</button>
            ))}
          </div>
        </div>
        <p className="text-[11px] text-zinc-500">
          {p.dias} {p.dias === 1 ? "día" : "días"} · del {p.desde} al {p.hasta}{p.enCurso ? " (periodo en curso)" : ""} · comparado con {p.etiquetaPrev}. Google entrega los datos con 2 a 3 días de atraso.
        </p>
      </div>

      {/* Pestañas */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {PESTANAS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition-all ${tab === t ? "bg-red-700 text-white" : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"}`}>{t}</button>
        ))}
      </div>

      {cargando && !inf ? (
        <div className="flex items-center justify-center py-20"><LoaderCircle className="w-6 h-6 text-red-500 animate-spin" /></div>
      ) : !inf ? (
        <Vacio texto="No se pudieron cargar los datos." />
      ) : (
        <div className={`flex flex-col gap-5 transition-opacity ${cargando ? "opacity-50" : ""}`}>
          {tab === "Resumen" && (
            <>
              <QueHacer inf={inf} onIr={(t) => setTab(t as Pestana)} />
              <Bloque titulo="Lo más importante del periodo" icono={Lightbulb}>
                {(() => {
                  const h = hallazgos(inf);
                  if (!h.length) return <p className="text-sm text-zinc-400">Sin cambios importantes respecto al periodo de comparación.</p>;
                  return (
                    <ul className="grid gap-2 lg:grid-cols-2">
                      {h.map((x, i) => {
                        const I = x.tipo === "sube" ? TrendingUp : x.tipo === "baja" ? TrendingDown : x.tipo === "idea" ? Lightbulb : CircleAlert;
                        const c = x.tipo === "sube" ? "bg-emerald-900/40 text-emerald-300" : x.tipo === "baja" ? "bg-red-900/40 text-red-300" : x.tipo === "idea" ? "bg-sky-900/40 text-sky-300" : "bg-amber-900/40 text-amber-300";
                        return (
                          <li key={i} className="flex items-center gap-3 rounded-xl bg-zinc-900/50 p-3">
                            <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${c}`}><I className="w-4 h-4" /></span>
                            <span className="text-sm text-zinc-200">{x.texto}</span>
                          </li>
                        );
                      })}
                    </ul>
                  );
                })()}
              </Bloque>

              <p className="text-xs font-black text-zinc-300 uppercase tracking-wider -mb-2">Resultados</p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <Indicador icono={MessageCircle} tono="verde" titulo="Contactos desde la web" valor={k.contactos?.[0]} anterior={k.contactos?.[1]}
                  detalle={`WhatsApp ${num(k.whatsapp?.[0])} · Llamadas ${num(k.llamadas?.[0])} · Formularios ${num(k.formularios?.[0])}`}
                  ayuda="Clics en WhatsApp, en el teléfono y formularios enviados en la web (GA4)." />
                <Indicador icono={Phone} titulo="Solicitudes en el sistema" valor={k.leadsSistema?.[0]} anterior={k.leadsSistema?.[1]} ayuda="Formularios y carritos de cotización que llegaron a «Solicitudes web»." />
                <Indicador icono={Download} titulo="Descargas de ficha técnica" valor={k.descargasFicha?.[0]} anterior={k.descargasFicha?.[1]} ayuda="Veces que alguien descargó un PDF de ficha técnica desde una página de producto." />
                <Indicador icono={Bot} tono="azul" titulo="Visitas desde IA" valor={k.sesionesIA?.[0]} anterior={k.sesionesIA?.[1]} ayuda="Visitas que llegaron desde ChatGPT, Gemini, Perplexity, Copilot y otros asistentes." />
              </div>
              <DeVisitaACliente inf={inf} />
              {(inf.publicidad?.google.conDatos || inf.publicidad?.meta.conDatos) && (
                <>
                  <p className="text-xs font-black text-zinc-300 uppercase tracking-wider -mb-2">Publicidad</p>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <Indicador icono={Megaphone} tono="ambar" titulo="Inversión en anuncios" valor={k.gastoAnuncios?.[0]} anterior={k.gastoAnuncios?.[1]} formato={(x) => dinero(x, inf.publicidad.moneda)} detalle="Google Ads + Meta Ads" ayuda="Lo invertido en anuncios en el periodo. Más inversión no es buena ni mala por sí sola: mira el costo por contacto." />
                    <Indicador icono={MessageCircle} tono="verde" titulo="Contactos desde anuncios" valor={k.contactosAnuncios?.[0]} anterior={k.contactosAnuncios?.[1]} ayuda="Contactos en la web desde anuncios de Google, más conversaciones, formularios y llamadas de Meta." />
                    <Indicador icono={Target} titulo="Costo por contacto" valor={k.costoContacto?.[0]} anterior={k.costoContacto?.[1]} formato={(x) => dinero(x, inf.publicidad.moneda)} invertido ayuda="Inversión dividida entre contactos. Más bajo es mejor." />
                    <Indicador icono={MousePointerClick} titulo="Clics en anuncios" valor={(inf.publicidad.google.clics ?? 0) + (inf.publicidad.meta.clics ?? 0)} anterior={(inf.publicidad.google.prev?.clics ?? 0) + (inf.publicidad.meta.prev?.clics ?? 0)} ayuda="Clics en anuncios de Google y clics al enlace en Meta." />
                  </div>
                </>
              )}
              <p className="text-xs font-black text-zinc-300 uppercase tracking-wider -mb-2">Visibilidad en buscadores</p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <Indicador icono={MousePointerClick} tono="rojo" titulo="Clics sin marca (Google)" valor={k.clicsSinMarca?.[0]} anterior={k.clicsSinMarca?.[1]} ayuda="Clics desde Google de personas que no buscaron «Fama»: clientes nuevos que nos encuentran." />
                <Indicador icono={Eye} titulo="Apariciones sin marca" valor={k.impresionesSinMarca?.[0]} anterior={k.impresionesSinMarca?.[1]} detalle={`CTR ${pct(k.ctrSinMarca?.[0])}`} ayuda="Veces que la web apareció en Google para búsquedas sin «Fama». El CTR es el % que hizo clic." />
                <Indicador icono={Target} titulo="Posición media" valor={k.posicionSinMarca?.[0]} anterior={k.posicionSinMarca?.[1]} formato={pos} invertido ayuda="Lugar promedio en Google para búsquedas sin marca. Más bajo es mejor (1 = primer resultado)." />
                <Indicador icono={Trophy} tono="ambar" titulo="Búsquedas en el top 3" valor={k.palabrasTop3?.[0]} anterior={k.palabrasTop3?.[1]} detalle={`${num(k.palabrasTop10?.[0])} en el top 10`} ayuda="Cantidad de búsquedas sin marca en las que la web sale entre los 3 primeros resultados." />
              </div>
              <p className="text-xs font-black text-zinc-300 uppercase tracking-wider -mb-2">Visitas</p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <Indicador icono={Search} titulo="Visitas desde buscadores" valor={k.sesionesOrganicas?.[0]} anterior={k.sesionesOrganicas?.[1]} ayuda="Sesiones del canal «Organic Search» en GA4 (Google, Bing y otros buscadores, sin anuncios)." />
                <Indicador icono={Globe} titulo="Clics totales (Google)" valor={k.clicsTotales?.[0]} anterior={k.clicsTotales?.[1]} detalle={`${num(k.impresionesTotales?.[0])} apariciones`} ayuda="Todos los clics desde Google, incluidas las búsquedas con «Fama»." />
                <Indicador icono={Activity} titulo="Clics desde Bing" valor={k.clicsBing?.[0]} anterior={k.clicsBing?.[1]} detalle={`${num(k.impresionesBing?.[0])} apariciones`} ayuda="Bing también alimenta a Copilot y a otros buscadores con IA." />
                <Indicador icono={ShieldCheck} tono="verde" titulo="Disponibilidad" valor={k.disponibilidad?.[0]} formato={(x) => (x === null || x === undefined ? "—" : `${x.toFixed(2)} %`)} detalle="Tiempo en línea según UptimeRobot" ayuda="Porcentaje del tiempo en que la web estuvo disponible." />
              </div>

              <Bloque titulo="Evolución" icono={BarChart3} ayuda="Elige la métrica. Con periodos largos las barras se agrupan por semana o por mes. Pasa el mouse sobre una barra para ver su valor.">
                <Grafico serie={inf.gsc.serie} dias={p.dias} />
              </Bloque>

              <Bloque titulo="Embudos" icono={Filter} ayuda="De las personas que empiezan cada recorrido, cuántas llegan a cada paso. Se calculan con GA4 para el periodo elegido.">
                {inf.ga4.embudos.length ? (
                  <div className="grid gap-3 xl:grid-cols-2">{inf.ga4.embudos.map((e: any) => <Embudo key={e.nombre} e={e} prev={inf.ga4.embudosPrev.find((x: any) => x.nombre === e.nombre)} />)}</div>
                ) : <Vacio texto="Aún sin datos de embudos para este periodo." />}
              </Bloque>
            </>
          )}

          {tab === "Búsquedas" && <Busquedas inf={inf} conMarca={conMarca} setConMarca={setConMarca} />}
          {tab === "Páginas" && <Paginas inf={inf} />}
          {tab === "Tráfico" && <Trafico inf={inf} dias={p.dias} />}
          {tab === "Publicidad" && <Publicidad inf={inf} dias={p.dias} />}
          {tab === "Comportamiento" && <Comportamiento inf={inf} />}
          {tab === "Salud del sitio" && <Salud inf={inf} estado={estado} onRevisar={revisarIndexacion} />}
          {tab === "Datos del mes" && estado && (
            <Bloque titulo="Datos que se anotan a mano" icono={Save} ayuda="Lo que no tiene API. Se guarda por mes y se incluye en el informe exportado."
              accion={
                <div className="flex items-center gap-2">
                  <CampoMes value={mesM} onChange={(v) => v && setMesManual(v)} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-red-600" />
                  <button onClick={guardarManual} disabled={guardando} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-bold">
                    {guardando ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}Guardar
                  </button>
                </div>
              }>
              <div className="grid md:grid-cols-2 gap-4">
                {estado.camposManuales.map((c) => {
                  const largo = ["notas", "bing_paginas_citadas_ia", "bing_places"].includes(c.clave);
                  return (
                    <label key={c.clave} className={`flex flex-col gap-1.5 ${largo ? "md:col-span-2" : ""}`}>
                      <span className="text-xs font-black text-zinc-200">{c.etiqueta}</span>
                      {largo
                        ? <textarea rows={3} value={manual[c.clave] ?? ""} onChange={(e) => setManual((m) => ({ ...m, [c.clave]: e.target.value }))} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-red-600" />
                        : <input value={manual[c.clave] ?? ""} onChange={(e) => setManual((m) => ({ ...m, [c.clave]: e.target.value }))} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-red-600" />}
                      <span className="text-[11px] text-zinc-500">{c.ayuda}</span>
                    </label>
                  );
                })}
              </div>
            </Bloque>
          )}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Pestañas ───────────────────────── */

type Q = { clave: string; clics: number; impresiones: number; ctr: number; posicion: number | null; posicionPrev: number | null; impresionesPrev?: number; pagina: string | null; marca?: boolean; ctrEsperado?: number };
const colBusqueda: Col<Q> = { t: "Búsqueda", v: (q) => q.clave, orden: (q) => q.clave, ancho: true };
const colImpr: Col<Q> = { t: "Apariciones", v: (q) => num(q.impresiones), orden: (q) => q.impresiones, der: true };
const colClics: Col<Q> = { t: "Clics", v: (q) => num(q.clics), orden: (q) => q.clics, der: true };
const colCtr: Col<Q> = { t: "CTR", v: (q) => pct(q.ctr), orden: (q) => q.ctr, der: true };
const colPos: Col<Q> = {
  t: "Posición", der: true, orden: (q) => q.posicion ?? 999,
  v: (q) => (
    <span className="inline-flex items-center gap-1.5">
      {pos(q.posicion)}
      {q.posicionPrev !== null && q.posicion !== null && Math.abs(q.posicion - q.posicionPrev) >= 0.5 && (
        <span className={`text-xs font-black ${q.posicion < q.posicionPrev ? "text-emerald-400" : "text-red-400"}`}>{q.posicion < q.posicionPrev ? "▲" : "▼"}{Math.abs(q.posicion - q.posicionPrev).toFixed(1)}</span>
      )}
    </span>
  ),
};
const colPagina: Col<Q> = { t: "Página", v: (q) => <span className="text-zinc-400">{q.pagina ?? "—"}</span>, ancho: true };

function Busquedas({ inf, conMarca, setConMarca }: { inf: Informe; conMarca: boolean; setConMarca: (v: boolean) => void }) {
  return (
    <>
      <Bloque titulo="Oportunidades" icono={Lightbulb} ayuda="Búsquedas en posición 4 a 20 con apariciones. Subir unas posiciones aquí es lo que más tráfico trae. Ordenadas por potencial.">
        <Tabla filas={inf.gsc.oportunidades as Q[]} cols={[colBusqueda, colImpr, colClics, colPos, colPagina]} max={10} />
      </Bloque>
      <div className="grid gap-5 xl:grid-cols-2">
        <Bloque titulo="Títulos que no atraen clics" icono={MousePointerClick} ayuda="Salen arriba en Google pero casi nadie hace clic. Conviene mejorar el título y la descripción de esa página.">
          <Tabla filas={inf.gsc.ctrBajo as Q[]} cols={[colBusqueda, { t: "Posición", v: (q) => pos(q.posicion), der: true }, colCtr, { t: "Esperado", v: (q) => pct(q.ctrEsperado, 0), der: true }]} max={8} vacio="Ninguna: los títulos funcionan bien." />
        </Bloque>
        <Bloque titulo="Páginas que compiten entre sí" icono={Users} ayuda="Varias páginas aparecen para la misma búsqueda (últimos 28 días). Google duda cuál mostrar y ninguna sube.">
          <Tabla filas={inf.gsc.canibalizacion as any[]} max={8} vacio="Ninguna: cada búsqueda tiene una sola página."
            cols={[
              { t: "Búsqueda", v: (c) => c.consulta, ancho: true },
              { t: "Páginas (apariciones · posición)", v: (c) => <div className="flex flex-col gap-0.5">{c.paginas.map((x: any) => <span key={x.pagina} className="text-zinc-400 text-xs">{x.pagina} <span className="text-zinc-500">({num(x.impresiones)} · {pos(x.posicion)})</span></span>)}</div> },
            ]} />
        </Bloque>
      </div>
      <Bloque titulo="Todas las búsquedas" icono={Search} ayuda="Búsquedas de Google en el periodo. Las flechas muestran cuántas posiciones subió o bajó frente al periodo de comparación."
        accion={<label className="inline-flex items-center gap-2 text-xs font-bold text-zinc-400 cursor-pointer"><input type="checkbox" checked={conMarca} onChange={(e) => setConMarca(e.target.checked)} className="accent-red-600" />Incluir «Fama»</label>}>
        <Tabla filas={(inf.gsc.consultas as Q[]).filter((q) => conMarca || !q.marca)} buscar={(q) => q.clave} cols={[colBusqueda, colClics, colImpr, colCtr, colPos, colPagina]} max={15} />
      </Bloque>
      <div className="grid gap-5 xl:grid-cols-2">
        <Bloque titulo="Búsquedas nuevas" icono={TrendingUp} ayuda="Aparecen en este periodo y no en el de comparación.">
          <Tabla filas={inf.gsc.nuevas as Q[]} cols={[colBusqueda, colImpr, { t: "Posición", v: (q) => pos(q.posicion), orden: (q) => q.posicion ?? 999, der: true }]} max={8} />
        </Bloque>
        <Bloque titulo="Búsquedas que cayeron" icono={TrendingDown} ayuda="Perdieron más del 60 % de sus apariciones frente al periodo de comparación.">
          <Tabla filas={inf.gsc.perdidas as Q[]} vacio="Ninguna búsqueda importante cayó."
            cols={[colBusqueda, { t: "Antes", v: (q) => num(q.impresionesPrev), der: true }, { t: "Ahora", v: (q) => num(q.impresiones), der: true }]} max={8} />
        </Bloque>
      </div>
      <Bloque titulo="Búsquedas en Bing" icono={Activity} ayuda="Bing entrega estos datos agrupados por semana.">
        <Tabla filas={inf.bing.consultas as Q[]} buscar={(q) => q.clave} cols={[colBusqueda, colClics, colImpr, { t: "Posición", v: (q) => pos(q.posicion), orden: (q) => q.posicion ?? 999, der: true }]} max={10} />
      </Bloque>
    </>
  );
}

function Paginas({ inf }: { inf: Informe }) {
  type P = { pagina: string; clics: number; clicsPrev: number; impresiones: number; ctr: number; posicion: number | null; sesionesOrganicas: number; contactos: number };
  return (
    <>
      <Bloque titulo="Páginas en Google" icono={Globe} ayuda="Une Search Console (clics y posición) con GA4 (visitas desde buscadores y contactos) para cada página.">
        <Tabla filas={inf.gsc.paginas as P[]} buscar={(x) => x.pagina} max={15} cols={[
          { t: "Página", v: (x) => x.pagina, orden: (x) => x.pagina, ancho: true },
          { t: "Clics", v: (x) => <span className="inline-flex items-center gap-1.5">{num(x.clics)}<Delta a={x.clics} b={x.clicsPrev} /></span>, orden: (x) => x.clics, der: true },
          { t: "Apariciones", v: (x) => num(x.impresiones), orden: (x) => x.impresiones, der: true },
          { t: "Posición", v: (x) => pos(x.posicion), orden: (x) => x.posicion ?? 999, der: true },
          { t: "Visitas", v: (x) => num(x.sesionesOrganicas), orden: (x) => x.sesionesOrganicas, der: true },
          { t: "Contactos", v: (x) => num(x.contactos), orden: (x) => x.contactos, der: true },
        ]} />
      </Bloque>
      <div className="grid gap-5 xl:grid-cols-2">
        <Bloque titulo="Dónde se generan los contactos" icono={MessageCircle} ayuda="Página en la que la persona hizo clic en WhatsApp, llamó, envió un formulario o descargó la ficha.">
          <Tabla filas={inf.ga4.paginasContacto as any[]} max={10} cols={[
            { t: "Página", v: (x) => x.pagina, ancho: true },
            { t: "WhatsApp", v: (x) => num(x.click_whatsapp ?? 0), orden: (x) => x.click_whatsapp ?? 0, der: true },
            { t: "Llamada", v: (x) => num(x.click_telefono ?? 0), orden: (x) => x.click_telefono ?? 0, der: true },
            { t: "Form.", v: (x) => num(x.generate_lead ?? 0), orden: (x) => x.generate_lead ?? 0, der: true },
            { t: "Ficha", v: (x) => num(x.descarga_ficha ?? 0), orden: (x) => x.descarga_ficha ?? 0, der: true },
          ]} />
        </Bloque>
        <Bloque titulo="Páginas de entrada" icono={MapPin} ayuda="Página donde empezó la visita. «Contacto» es el % de esas visitas que terminó en un contacto.">
          <Tabla filas={inf.ga4.landings as any[]} buscar={(x) => x.pagina} max={10} cols={[
            { t: "Página", v: (x) => x.pagina, ancho: true },
            { t: "Visitas", v: (x) => num(x.sesiones), orden: (x) => x.sesiones, der: true },
            { t: "Buscadores", v: (x) => num(x.organicas), orden: (x) => x.organicas, der: true },
            { t: "Contacto", v: (x) => pct(x.tasa), orden: (x) => x.tasa, der: true },
          ]} />
        </Bloque>
      </div>
      <Bloque titulo="Páginas más vistas" icono={Eye}>
        <Tabla filas={inf.ga4.vistas as any[]} buscar={(x) => x.pagina} max={10} cols={[
          { t: "Página", v: (x) => x.pagina, ancho: true },
          { t: "Vistas", v: (x) => num(x.vistas), orden: (x) => x.vistas, der: true },
          { t: "Tiempo medio", v: (x) => `${num(x.tiempoMedio)} s`, orden: (x) => x.tiempoMedio, der: true },
        ]} />
      </Bloque>
    </>
  );
}

function Trafico({ inf, dias }: { inf: Informe; dias: number }) {
  const total = (inf.ga4.canales as any[]).reduce((s, c) => s + c.sesiones, 0) || 1;
  return (
    <>
      <Bloque titulo="De dónde llegan las visitas" icono={Users} ayuda="Canales de GA4. «Organic Search» son buscadores sin anuncios; «Paid Search» son anuncios de Google.">
        <ul className="flex flex-col gap-2.5">
          {(inf.ga4.canales as any[]).map((c) => (
            <li key={c.clave} className="grid grid-cols-[9rem_1fr_auto] sm:grid-cols-[11rem_1fr_14rem] items-center gap-3 text-sm">
              <span className="font-bold text-zinc-200 truncate">{c.clave}</span>
              <div className="h-5 rounded-md bg-zinc-900 overflow-hidden"><div className="h-5 rounded-md bg-red-700/80" style={{ width: `${Math.max(1, (c.sesiones / total) * 100)}%` }} /></div>
              <span className="flex items-center justify-end gap-2 text-xs text-zinc-400 tabular-nums">
                <b className="text-zinc-100">{num(c.sesiones)}</b> visitas · {num(c.contactos)} contactos <Delta a={c.sesiones} b={c.sesionesPrev} />
              </span>
            </li>
          ))}
        </ul>
      </Bloque>
      <CuandoContactan inf={inf} dias={dias} />
      <VisitantesYRegiones inf={inf} />
      <div className="grid gap-5 xl:grid-cols-2">
        <Bloque titulo="Asistentes de IA" icono={Bot} ayuda="Visitas que llegaron desde ChatGPT, Gemini, Perplexity, Copilot y otros.">
          <Tabla filas={inf.ga4.ia as any[]} vacio="No llegaron visitas desde asistentes de IA." cols={[
            { t: "Fuente", v: (f) => f.fuente }, { t: "Visitas", v: (f) => num(f.sesiones), orden: (f) => f.sesiones, der: true }, { t: "Contactos", v: (f) => num(f.contactos), orden: (f) => f.contactos, der: true },
          ]} />
        </Bloque>
        <Bloque titulo="Dispositivos" icono={Smartphone}>
          <Tabla filas={inf.ga4.dispositivos as any[]} cols={[
            { t: "Dispositivo", v: (d) => ({ desktop: "Computadora", mobile: "Celular", tablet: "Tablet" } as Record<string, string>)[d.clave] ?? d.clave },
            { t: "Visitas", v: (d) => num(d.sesiones), der: true }, { t: "Interacción", v: (d) => pct(d.interaccion, 0), der: true }, { t: "Contactos", v: (d) => num(d.contactos), der: true },
          ]} />
        </Bloque>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Bloque titulo="Fuentes de tráfico" icono={Globe}>
          <Tabla filas={inf.ga4.fuentes as any[]} buscar={(f) => f.clave} max={10} cols={[
            { t: "Fuente / medio", v: (f) => <span>{f.fuente} <span className="text-zinc-500">/ {f.medio}</span></span>, ancho: true },
            { t: "Visitas", v: (f) => num(f.sesiones), orden: (f) => f.sesiones, der: true }, { t: "Contactos", v: (f) => num(f.contactos), orden: (f) => f.contactos, der: true },
          ]} />
        </Bloque>
        <Bloque titulo="Ciudades y países" icono={MapPin} ayuda="«(not set)» significa que Google no pudo identificar la ciudad.">
          <Tabla filas={inf.ga4.ciudades as any[]} max={8} cols={[{ t: "Ciudad", v: (d) => d.clave }, { t: "Visitas", v: (d) => num(d.sesiones), der: true }, { t: "Contactos", v: (d) => num(d.contactos), der: true }]} />
          <Tabla filas={inf.gsc.paises as any[]} max={5} cols={[{ t: "País (Google)", v: (d) => d.clave.toUpperCase() }, { t: "Clics", v: (d) => num(d.clics), der: true }, { t: "Apariciones", v: (d) => num(d.impresiones), der: true }]} />
        </Bloque>
      </div>
    </>
  );
}

function Comportamiento({ inf }: { inf: Informe }) {
  return (
    <>
      <Bloque titulo="Comportamiento en la web" icono={MousePointerClick} ayuda="Promedios diarios de Microsoft Clarity. Clarity solo guarda historial desde que se conectó.">
        {(inf.clarity.global as any[]).length ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {(inf.clarity.global as any[]).map((c) => (
              <div key={c.metrica} className="rounded-xl bg-zinc-900/50 p-3">
                <p className="text-[11px] font-bold text-zinc-500">{CL[c.metrica] ?? c.metrica}{c.metrica !== "Traffic" && !CL_UNIDAD[c.metrica] ? " (% sesiones)" : ""}</p>
                <p className="text-xl font-black text-white tabular-nums">{num(c.promedio, 1)}{CL_UNIDAD[c.metrica] ?? ""}</p>
              </div>
            ))}
          </div>
        ) : <Vacio texto="Sin datos de Clarity en este periodo." />}
      </Bloque>
      <Bloque titulo="Páginas con más fricción" icono={CircleAlert} ayuda="Clics de rabia (varios clics seguidos), clics muertos (en algo que no responde) y regresos rápidos. Revisa sus grabaciones en Clarity.">
        <Tabla filas={inf.clarity.friccion as any[]} vacio="Ninguna página con fricción importante." cols={[
          { t: "Página", v: (u) => u.clave, ancho: true }, { t: "Sesiones", v: (u) => num(u.sesiones), der: true },
          { t: "Rabia", v: (u) => `${num(u.RageClickCount, 1)} %`, orden: (u) => u.RageClickCount ?? 0, der: true },
          { t: "Muertos", v: (u) => `${num(u.DeadClickCount, 1)} %`, orden: (u) => u.DeadClickCount ?? 0, der: true },
          { t: "Regreso", v: (u) => `${num(u.QuickbackClick, 1)} %`, orden: (u) => u.QuickbackClick ?? 0, der: true },
        ]} />
      </Bloque>
      <div className="grid gap-5 xl:grid-cols-2">
        <Bloque titulo="Páginas en Clarity" icono={Eye}>
          <Tabla filas={inf.clarity.urls as any[]} buscar={(u) => u.clave} cols={[
            { t: "Página", v: (u) => u.clave, ancho: true }, { t: "Sesiones", v: (u) => num(u.sesiones), orden: (u) => u.sesiones, der: true },
            { t: "Scroll", v: (u) => `${num(u.ScrollDepth, 0)} %`, orden: (u) => u.ScrollDepth ?? 0, der: true },
            { t: "Activo", v: (u) => `${num(u.EngagementTime, 0)} s`, orden: (u) => u.EngagementTime ?? 0, der: true },
          ]} />
        </Bloque>
        <Bloque titulo="Por dispositivo" icono={Smartphone}>
          <Tabla filas={inf.clarity.dispositivos as any[]} cols={[
            { t: "Dispositivo", v: (u) => u.clave }, { t: "Sesiones", v: (u) => num(u.sesiones), der: true },
            { t: "Scroll", v: (u) => `${num(u.ScrollDepth, 0)} %`, der: true }, { t: "Rabia", v: (u) => `${num(u.RageClickCount, 1)} %`, der: true },
          ]} />
        </Bloque>
      </div>
    </>
  );
}

function Salud({ inf, estado, onRevisar }: { inf: Informe; estado: Estado | null; onRevisar: () => void }) {
  const ix = inf.gsc.indexacion;
  const indexadas = Object.entries(ix.porCobertura as Record<string, number>).filter(([c]) => /indexada/i.test(c) && !/sin indexar/i.test(c)).reduce((s, [, n]) => s + n, 0);
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Indicador icono={FileSearch} tono={ix.problemas.length ? "ambar" : "verde"} titulo="Páginas indexadas en Google" valor={ix.revisadas ? indexadas : null} formato={(x) => (x === null || x === undefined ? "—" : `${num(x)} / ${num(ix.revisadas)}`)} detalle={ix.fecha ? `Revisado el ${ix.fecha}` : "Aún sin revisar"} ayuda="Páginas del sitemap que Google tiene en su índice." />
        <Indicador icono={CircleAlert} tono={ix.problemas.length ? "rojo" : "neutro"} titulo="Páginas con problema" valor={ix.revisadas ? ix.problemas.length : null} detalle="No indexadas, canónica distinta o sin rastrear" />
        <Indicador icono={Activity} titulo="Páginas en el índice de Bing" valor={inf.bing.rastreo?.enIndice ?? null} detalle={inf.bing.rastreo ? `${num(inf.bing.rastreo.erroresRastreo)} errores de rastreo` : "Sin datos"} />
        <Indicador icono={Gauge} tono="verde" titulo="Disponibilidad" valor={inf.uptime.disponibilidad} formato={(x) => (x === null || x === undefined ? "—" : `${x.toFixed(2)} %`)} detalle="UptimeRobot" />
      </div>
      <Velocidad inf={inf} />
      <Bloque titulo="Indexación en Google" icono={FileSearch} ayuda="Google revisa cada página del sitemap. Se repite sola cada semana; puedes lanzarla a mano (tarda unos minutos)."
        accion={<button onClick={onRevisar} disabled={estado?.corriendo} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-bold disabled:opacity-40"><FileSearch className="w-3.5 h-3.5" />Revisar ahora</button>}>
        {ix.revisadas ? (
          <>
            <div className="flex flex-wrap gap-2">
              {Object.entries(ix.porCobertura as Record<string, number>).sort((a, b) => b[1] - a[1]).map(([c, n]) => (
                <span key={c} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${/indexada/i.test(c) && !/sin indexar/i.test(c) ? "bg-emerald-950/50 text-emerald-300" : "bg-amber-950/50 text-amber-300"}`}>{c}: {n}</span>
              ))}
            </div>
            {(ix.problemas as any[]).some((x) => x.pedir) && (
              <p className="text-xs text-zinc-400 rounded-xl bg-sky-950/20 border border-sky-900/40 p-3">
                <b className="text-sky-300">{(ix.problemas as any[]).filter((x) => x.pedir).length} páginas</b> solo necesitan que pidas su indexación en Search Console: Inspección de URL → pega la dirección → «Solicitar indexación» (Google permite unas 10 por día). Empieza por los productos que más vendes.
              </p>
            )}
            <Tabla filas={ix.problemas as any[]} vacio="Ninguna página con problemas." max={15} buscar={(x) => x.url} cols={[
              { t: "Página", v: (x) => x.url, orden: (x) => x.url, ancho: true },
              { t: "Estado en Google", v: (x) => <span className="text-zinc-400 text-xs">{x.cobertura ?? "—"}</span>, orden: (x) => x.cobertura ?? "" },
              { t: "Qué hacer", v: (x) => <span className={`text-xs ${x.pedir ? "text-sky-300" : "text-amber-300"}`}>{x.accion}</span>, orden: (x) => (x.pedir ? 0 : 1) },
            ]} />
          </>
        ) : <Vacio texto="Aún no se revisó la indexación. Pulsa «Revisar ahora»." />}
      </Bloque>
      <div className="grid gap-5 xl:grid-cols-2">
        <Bloque titulo="Disponibilidad por monitor" icono={Gauge}>
          <Tabla filas={inf.uptime.monitores as any[]} vacio="Sin datos de UptimeRobot." cols={[
            { t: "Monitor", v: (m) => m.nombre, ancho: true },
            { t: "Disponible", v: (m) => (m.disponibilidad === null ? "—" : `${m.disponibilidad.toFixed(2)} %`), der: true },
            { t: "Peor día", v: (m) => <span className={m.peorDia < 99 ? "text-amber-300" : ""}>{m.peorDia.toFixed(2)} %</span>, der: true },
          ]} />
        </Bloque>
        <Bloque titulo="Sitemaps y Bing" icono={Globe}>
          <Tabla filas={inf.gsc.sitemaps as any[]} vacio="Sin datos de sitemaps." cols={[
            { t: "Sitemap", v: (s) => ruta(s.ruta), ancho: true }, { t: "Enviadas", v: (s) => num(s.enviados), der: true }, { t: "Errores", v: (s) => num(s.errores ?? 0), der: true },
          ]} />
          <Tabla filas={inf.bing.problemas as any[]} vacio="Bing no reporta problemas de rastreo." cols={[{ t: "URL con problema en Bing", v: (x) => x.url, ancho: true }, { t: "Código", v: (x) => x.codigo || "—", der: true }]} />
        </Bloque>
      </div>
      <Bloque titulo="Perfil de Negocio de Google" icono={MapPin} ayuda="Se llena solo cuando Google apruebe el acceso a la API. Mientras tanto, anota las cifras en «Datos del mes».">
        <Tabla filas={Object.entries(inf.gbp.metricas as Record<string, { valor: number; prev: number }>)} vacio="Pendiente de aprobación de Google." cols={[
          { t: "Métrica", v: ([kk]) => GBP[kk] ?? kk }, { t: "Periodo", v: ([, v]) => num(v.valor), der: true }, { t: "Cambio", v: ([, v]) => <Delta a={v.valor} b={v.prev} />, der: true },
        ]} />
      </Bloque>
    </>
  );
}
