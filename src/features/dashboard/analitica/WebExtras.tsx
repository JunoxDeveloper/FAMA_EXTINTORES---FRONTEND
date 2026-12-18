import { useState } from "react";
import { CalendarClock, Gauge, Handshake, Lightbulb, MapPin, UserPlus } from "lucide-react";
import { Bloque, Grafico, Tabla, Vacio, dinero, num, pct, type MetricaSerie } from "./componentes";

/* Bloques nuevos de Analítica: «Qué hacer», de la visita al cliente, cuándo contactan, visitantes y velocidad. */

type Informe = any;
type Rec = { prioridad: "alta" | "media" | "baja"; area: string; titulo: string; detalle: string; pestana?: string };

const COLOR_PRIORIDAD = { alta: "bg-red-900/60 text-red-200", media: "bg-amber-900/50 text-amber-200", baja: "bg-zinc-800 text-zinc-300" } as const;

/** Lista priorizada de acciones: web, búsquedas, velocidad, ventas y las 3 principales de publicidad. */
export function QueHacer({ inf, onIr }: { inf: Informe; onIr: (pestana: string) => void }) {
  const [todas, setTodas] = useState(false);
  const pub: Rec[] = (inf.publicidad?.recomendaciones ?? []).slice(0, 3).map((r: any) => ({ prioridad: r.prioridad, area: r.plataforma, titulo: r.titulo, detalle: r.detalle, pestana: "Publicidad" }));
  const orden: Record<string, number> = { alta: 0, media: 1, baja: 2 };
  const recs: Rec[] = [...((inf.recomendaciones ?? []) as Rec[]), ...pub].sort((a, b) => orden[a.prioridad] - orden[b.prioridad]);
  const vis = todas ? recs : recs.slice(0, 6);
  return (
    <Bloque titulo="Qué hacer" icono={Lightbulb} ayuda="Acciones concretas calculadas con los datos del periodo: ventas, velocidad, búsquedas, páginas que no convierten y publicidad. Pulsa una para ir a la pestaña con el detalle.">
      {recs.length ? (
        <>
          <ul className="grid gap-2 xl:grid-cols-2">
            {vis.map((r, i) => (
              <li key={i}>
                <button onClick={() => r.pestana && onIr(r.pestana)} className="flex w-full gap-3 rounded-xl bg-zinc-900/50 p-3 text-left hover:bg-zinc-900 transition-colors">
                  <span className={`shrink-0 h-fit px-2 py-0.5 rounded-md text-xs font-black uppercase ${COLOR_PRIORIDAD[r.prioridad]}`}>{r.prioridad}</span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-zinc-100">{r.titulo}</span>
                    <span className="block text-xs text-zinc-400 mt-0.5">{r.detalle}</span>
                    <span className="block text-[11px] font-bold text-zinc-500 mt-1">{r.area}{r.pestana ? ` · ver «${r.pestana}» →` : ""}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {recs.length > 6 && <button onClick={() => setTodas(!todas)} className="self-start text-xs font-bold text-zinc-400 hover:text-white">{todas ? "Ver menos" : `Ver las ${recs.length}`}</button>}
        </>
      ) : <p className="text-sm text-zinc-400">Sin alertas en este periodo.</p>}
    </Bloque>
  );
}

/** Inversión → contactos → solicitudes → cotizaciones → clientes, por canal. */
export function DeVisitaACliente({ inf }: { inf: Informe }) {
  const v = inf.ventas;
  const mon = inf.publicidad?.moneda ?? "PEN";
  const $ = (x: number | null | undefined) => dinero(x, mon);
  if (!v) return null;
  const t = v.total;
  const pasos = [["Contactos", t.contactos], ["Solicitudes web", t.solicitudes], ["Cotizaciones", t.cotizaciones], ["Clientes", t.clientes]] as const;
  const max = Math.max(...pasos.map((p) => p[1]), 1);
  return (
    <Bloque titulo="De la visita al cliente" icono={Handshake} ayuda="Por canal: contactos en la web (y chats de Meta), solicitudes del formulario, cotizaciones del sistema y clientes. «Cliente» = cotización cuyo RUC o razón social tuvo un servicio desde esa fecha (aproximado: el sistema no guarda «cotización aceptada»). El canal de una cotización es el que eliges en Cotizaciones; si está vacío, se toma el de la solicitud web del mismo cliente.">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {pasos.map(([l, x]) => (
          <div key={l} className="rounded-xl bg-zinc-900/50 p-3">
            <p className="text-[11px] font-bold text-zinc-500">{l}</p>
            <p className="text-lg font-black text-white tabular-nums">{num(x)}</p>
            <div className="mt-1.5 h-1.5 rounded-full bg-zinc-800 overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: `${(x / max) * 100}%` }} /></div>
          </div>
        ))}
      </div>
      <p className="text-xs text-zinc-400">
        Tasa de cierre (clientes ÷ cotizaciones): <b className="text-zinc-200">{pct(t.tasaCierre)}</b>
        {t.costoCliente != null && <> · Costo por cliente con anuncios: <b className="text-zinc-200">{$(t.costoCliente)}</b></>}
        {v.cotizacionesSinOrigen > 0 && <> · <span className="text-amber-300">{v.cotizacionesSinOrigen} cotizacion{v.cotizacionesSinOrigen === 1 ? "" : "es"} sin canal: elígelo en Cotizaciones.</span></>}
      </p>
      <Tabla filas={v.canales as any[]} vacio="Sin datos de canales en este periodo." cols={[
        { t: "Canal", v: (c) => c.canal, orden: (c) => c.canal, ancho: true },
        { t: "Inversión", v: (c) => (c.gasto ? $(c.gasto) : "—"), orden: (c) => c.gasto, der: true },
        { t: "Contactos", v: (c) => num(c.contactos), orden: (c) => c.contactos, der: true, ayuda: "Clics en WhatsApp, llamada y formularios de la web; en Meta Ads suma los chats iniciados desde anuncios." },
        { t: "Solicitudes", v: (c) => num(c.solicitudes), orden: (c) => c.solicitudes, der: true },
        { t: "Cotizaciones", v: (c) => num(c.cotizaciones), orden: (c) => c.cotizaciones, der: true },
        { t: "Clientes", v: (c) => <b className="text-emerald-300">{num(c.clientes)}</b>, orden: (c) => c.clientes, der: true },
        { t: "Cierre", v: (c) => pct(c.tasaCierre), orden: (c) => c.tasaCierre ?? -1, der: true },
        { t: "Costo/contacto", v: (c) => $(c.costoContacto), orden: (c) => c.costoContacto ?? 1e9, der: true },
        { t: "Costo/cliente", v: (c) => $(c.costoCliente), orden: (c) => c.costoCliente ?? 1e9, der: true },
        { t: "Monto ganado", v: (c) => $(c.montoGanado), orden: (c) => c.montoGanado, der: true, ayuda: "Suma de las cotizaciones que terminaron en servicio (aproximado)." },
      ]} />
      {v.cotizaciones?.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer text-xs font-bold text-zinc-400 hover:text-white">Ver las cotizaciones del periodo ({v.cotizaciones.length})</summary>
          <div className="mt-2">
            <Tabla filas={v.cotizaciones as any[]} buscar={(c) => `${c.numero} ${c.cliente} ${c.canal}`} cols={[
              { t: "Cotización", v: (c) => <span>{c.numero}<span className="block text-[11px] text-zinc-500">{c.fecha}</span></span>, orden: (c) => c.fecha },
              { t: "Cliente", v: (c) => c.cliente, orden: (c) => c.cliente, ancho: true },
              { t: "Canal", v: (c) => <span className={c.canal === "Sin dato" ? "text-amber-300" : ""}>{c.canal}{c.origenDe === "solicitud web" && <span className="block text-[11px] text-zinc-500">por la solicitud web</span>}</span>, orden: (c) => c.canal },
              { t: "Monto", v: (c) => $(c.monto), orden: (c) => c.monto, der: true },
              { t: "¿Cliente?", v: (c) => (c.ganada ? <span className="text-emerald-300 font-bold">Sí</span> : <span className="text-zinc-500">Aún no</span>), orden: (c) => (c.ganada ? 1 : 0), der: true },
            ]} />
          </div>
        </details>
      )}
    </Bloque>
  );
}

const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const BOTONES = [["total", "Todos"], ["whatsapp", "WhatsApp"], ["llamadas", "Llamadas"], ["formularios", "Formularios"]] as const;

/** Día de la semana × hora de los contactos, y la serie diaria por botón. */
export function CuandoContactan({ inf, dias }: { inf: Informe; dias: number }) {
  const [met, setMet] = useState<(typeof BOTONES)[number][0]>("total");
  const celdas: any[] = inf.ga4.horasContacto ?? [];
  const mapa = new Map(celdas.map((c) => [`${c.orden}-${c.hora}`, c]));
  const max = Math.max(...celdas.map((c) => c[met] ?? 0), 0) || 1;
  const porHora = Array.from({ length: 24 }, (_, h) => celdas.filter((c) => c.hora === h).reduce((s, c) => s + (c[met] ?? 0), 0));
  const total = porHora.reduce((s, x) => s + x, 0);
  const pico = porHora.indexOf(Math.max(...porHora));
  const metricas: MetricaSerie[] = [
    { id: "whatsapp", label: "WhatsApp", color: "bg-emerald-500" },
    { id: "llamadas", label: "Llamadas", color: "bg-sky-500" },
    { id: "formularios", label: "Formularios", color: "bg-amber-400" },
    { id: "contactos", label: "Todos", color: "bg-red-500" },
  ];
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Bloque titulo="Cuándo contactan" icono={CalendarClock} ayuda="Clics en WhatsApp, llamada y formularios por día de la semana y hora (zona horaria de GA4). Sirve para saber a qué hora responder más rápido y cuándo publicitar.">
        <div className="flex flex-wrap gap-1">{BOTONES.map(([k, l]) => (
          <button key={k} onClick={() => setMet(k)} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${met === k ? "bg-red-700 text-white" : "bg-zinc-900 text-zinc-400 hover:text-white"}`}>{l}</button>
        ))}</div>
        {total ? (
          <>
            <div className="overflow-x-auto">
              <div className="grid gap-[2px] min-w-[520px]" style={{ gridTemplateColumns: "32px repeat(24, minmax(0, 1fr))" }}>
                <span />
                {Array.from({ length: 24 }, (_, h) => <span key={h} className="text-xs text-zinc-500 text-center">{h % 3 === 0 ? h : ""}</span>)}
                {DIAS.map((d, i) => (
                  <div key={d} className="contents">
                    <span className="text-xs font-bold text-zinc-400 self-center">{d}</span>
                    {Array.from({ length: 24 }, (_, h) => {
                      const c = mapa.get(`${i}-${h}`);
                      const x = c ? c[met] ?? 0 : 0;
                      return <span key={h} className="h-5 rounded-sm" style={{ background: x ? `rgba(16,185,129,${0.15 + 0.85 * (x / max)})` : "rgb(39 39 42 / 0.5)" }} title={`${d} ${String(h).padStart(2, "0")}:00 · ${num(x)} contacto${x === 1 ? "" : "s"}${c ? ` (WhatsApp ${num(c.whatsapp)}, llamadas ${num(c.llamadas)}, formularios ${num(c.formularios)})` : ""}`} />;
                    })}
                  </div>
                ))}
              </div>
            </div>
            <p className="text-xs text-zinc-400">Hora con más contactos: <b className="text-zinc-200">{String(pico).padStart(2, "0")}:00–{String(pico + 1).padStart(2, "0")}:00</b>. Más oscuro = más contactos.</p>
          </>
        ) : <Vacio texto="Sin datos por hora todavía (llegan con la próxima sincronización de GA4)." />}
      </Bloque>
      <Bloque titulo="Contactos por día y botón" icono={CalendarClock}>
        <Grafico serie={inf.gsc.serie} dias={dias} metricas={metricas} />
      </Bloque>
    </div>
  );
}

/** Nuevos frente a recurrentes, y región (departamento). */
export function VisitantesYRegiones({ inf }: { inf: Informe }) {
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Bloque titulo="Visitantes nuevos y recurrentes" icono={UserPlus} ayuda="Recurrente = ya había visitado la web antes. Si los recurrentes contactan mucho más, la web convence en la segunda visita: refuerza la confianza en la primera.">
        <Tabla filas={(inf.ga4.visitantes ?? []) as any[]} vacio="Sin datos todavía (llegan con la próxima sincronización de GA4)." cols={[
          { t: "Visitante", v: (x) => x.nombre, ancho: true },
          { t: "Visitas", v: (x) => num(x.sesiones), orden: (x) => x.sesiones, der: true },
          { t: "Interacción", v: (x) => pct(x.interaccion, 0), orden: (x) => x.interaccion, der: true },
          { t: "Contactos", v: (x) => num(x.contactos), orden: (x) => x.contactos, der: true },
          { t: "Tasa de contacto", v: (x) => pct(x.tasa), orden: (x) => x.tasa, der: true },
        ]} />
      </Bloque>
      <Bloque titulo="Regiones (departamentos)" icono={MapPin} ayuda="Departamento según GA4. Útil para ver si conviene una página o anuncios para provincias.">
        <Tabla filas={(inf.ga4.regiones ?? []) as any[]} max={8} buscar={(x) => x.clave} vacio="Sin datos todavía." cols={[
          { t: "Región", v: (x) => x.clave, ancho: true },
          { t: "Visitas", v: (x) => num(x.sesiones), orden: (x) => x.sesiones, der: true },
          { t: "Contactos", v: (x) => num(x.contactos), orden: (x) => x.contactos, der: true },
          { t: "Tasa", v: (x) => pct(x.tasa), orden: (x) => x.tasa, der: true },
        ]} />
      </Bloque>
    </div>
  );
}

const CAT: Record<string, [string, string]> = { FAST: ["Bueno", "text-emerald-300"], AVERAGE: ["Mejorable", "text-amber-300"], SLOW: ["Malo", "text-red-400"] };
const LIMITES = { lcp: [2500, 4000], inp: [200, 500], cls: [0.1, 0.25] } as const;
const catDe = (k: keyof typeof LIMITES, v: number) => (v <= LIMITES[k][0] ? "FAST" : v <= LIMITES[k][1] ? "AVERAGE" : "SLOW");
const colorPuntaje = (p: number | null) => (p == null ? "text-zinc-400" : p >= 90 ? "text-emerald-300" : p >= 50 ? "text-amber-300" : "text-red-400");
const fmt = (k: string, v: number | null | undefined) => (v == null ? "—" : k === "cls" ? v.toFixed(2) : k === "inp" ? `${num(v)} ms` : `${(v / 1000).toFixed(1)} s`);

/** Velocidad: usuarios reales (Chrome UX Report) y prueba de laboratorio por página. */
export function Velocidad({ inf }: { inf: Informe }) {
  const v = inf.velocidad;
  if (!v) return null;
  const real = v.sitio?.metricas;
  const hist: any[] = v.historial ?? [];
  return (
    <Bloque titulo="Velocidad en celular" icono={Gauge} ayuda="Google usa la velocidad real de los usuarios (Core Web Vitals) para posicionar. LCP: cuánto tarda en verse lo principal (bueno < 2,5 s). INP: cuánto tarda en reaccionar al tocar (bueno < 200 ms). CLS: cuánto salta el contenido (bueno < 0,1). El puntaje de 0 a 100 es una prueba de laboratorio. Se mide una vez al día: la portada y las 5 páginas con más visitas.">
      {!v.paginas.length && !real ? (
        <Vacio texto="Aún no hay mediciones. En «Conexiones», pulsa «Sincronizar» en Velocidad (PageSpeed)." />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(["lcp", "inp", "cls"] as const).map((k) => {
              const m = real?.[k];
              const c = m ? CAT[m.categoria] ?? CAT[catDe(k, m.p75)] : null;
              return (
                <div key={k} className="rounded-xl bg-zinc-900/50 p-3">
                  <p className="text-[11px] font-bold text-zinc-500">{{ lcp: "Carga de lo principal (LCP)", inp: "Respuesta al tocar (INP)", cls: "Estabilidad (CLS)" }[k]}</p>
                  <p className="text-lg font-black text-white tabular-nums">{fmt(k, m?.p75)}</p>
                  <p className={`text-[11px] font-bold ${c?.[1] ?? "text-zinc-500"}`}>{c?.[0] ?? "Sin datos de usuarios reales"}</p>
                </div>
              );
            })}
          </div>
          {!real && <p className="text-[11px] text-zinc-500">Google aún no tiene suficientes visitas desde Chrome para mostrar datos de usuarios reales; mientras tanto, guíate por el puntaje de laboratorio.</p>}
          {hist.length > 1 && (
            <div className="flex items-end gap-[3px] h-16" title="LCP semanal (usuarios reales)">
              {hist.map((h) => {
                const mx = Math.max(...hist.map((x) => x.lcp ?? 0), 1);
                const cat = h.lcp == null ? null : catDe("lcp", h.lcp);
                return <span key={h.fecha} className={`flex-1 rounded-t-sm ${cat === "FAST" ? "bg-emerald-500/80" : cat === "AVERAGE" ? "bg-amber-500/80" : "bg-red-600/80"}`} style={{ height: `${Math.max(4, ((h.lcp ?? 0) / mx) * 100)}%` }} title={`Semana al ${h.fecha}: LCP ${fmt("lcp", h.lcp)} · INP ${fmt("inp", h.inp)} · CLS ${fmt("cls", h.cls)}`} />;
              })}
            </div>
          )}
          <Tabla filas={v.paginas as any[]} vacio="Sin mediciones por página." cols={[
            { t: "Página", v: (p) => p.url, orden: (p) => p.url, ancho: true },
            { t: "Puntaje", v: (p) => <b className={colorPuntaje(p.puntaje)}>{p.puntaje ?? "—"}</b>, orden: (p) => p.puntaje ?? 0, der: true },
            { t: "LCP (lab.)", v: (p) => fmt("lcp", p.lab?.lcp), orden: (p) => p.lab?.lcp ?? 0, der: true },
            { t: "Bloqueo (TBT)", v: (p) => (p.lab?.tbt == null ? "—" : `${num(p.lab.tbt)} ms`), orden: (p) => p.lab?.tbt ?? 0, der: true },
            { t: "CLS (lab.)", v: (p) => fmt("cls", p.lab?.cls), orden: (p) => p.lab?.cls ?? 0, der: true },
            { t: "Qué mejorar", v: (p) => <span className="text-xs text-zinc-400">{(p.oportunidades ?? []).slice(0, 2).map((o: any) => `${o.titulo} (−${(o.ahorroMs / 1000).toFixed(1)} s)`).join(" · ") || "—"}</span> },
          ]} />
          <p className="text-[11px] text-zinc-500">Medido el {v.fecha ?? "—"}{v.pc ? ` · Portada en computadora: ${v.pc.puntaje ?? "—"}/100` : ""}.</p>
        </>
      )}
    </Bloque>
  );
}
