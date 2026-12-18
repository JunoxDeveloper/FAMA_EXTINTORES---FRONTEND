import type { ReactNode } from "react";
import { useState } from "react";
import { CalendarClock, CircleAlert, ExternalLink, Gauge, KeyRound, Layers, Lightbulb, MapPin, Megaphone, MessageCircle, MonitorSmartphone, MousePointerClick, Search, Target, Users, Wallet } from "lucide-react";
import { Bloque, Delta, Grafico, Indicador, Tabla, Vacio, cambio, dinero, num, pct, type Col, type MetricaSerie } from "./componentes";

/* Pestaña «Publicidad»: Resumen, Google Ads (API directa o, si no está, vía GA4) y Meta Ads (Facebook e Instagram). */

type Informe = any;
type Fmt = (x: number | null | undefined) => string;

function Dato({ label, valor, antes, invertido, neutro, ayuda }: { label: string; valor: ReactNode; antes?: { a: number | null | undefined; b: number | null | undefined }; invertido?: boolean; neutro?: boolean; ayuda?: string }) {
  return (
    <div className="rounded-xl bg-zinc-900/50 p-3 min-w-0" title={ayuda}>
      <p className="text-[11px] font-bold text-zinc-500">{label}</p>
      <p className="text-lg font-black text-white tabular-nums mt-0.5 break-all">{valor}</p>
      {antes && !neutro && cambio(antes.a, antes.b) !== null && <div className="mt-1"><Delta a={antes.a} b={antes.b} invertido={invertido} /></div>}
    </div>
  );
}

function SinConexion({ titulo, pasos, nota }: { titulo: string; pasos: string[]; nota?: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-dashed border-zinc-800 p-4">
      <p className="flex items-center gap-2 text-sm font-black text-zinc-200"><CircleAlert className="w-4 h-4 text-amber-400" />{titulo}</p>
      <ol className="list-decimal pl-5 text-xs text-zinc-400 space-y-1">{pasos.map((p) => <li key={p}>{p}</li>)}</ol>
      {nota && <p className="text-[11px] text-zinc-500">{nota}</p>}
    </div>
  );
}

function HoyEnCurso({ children }: { children: ReactNode }) {
  return <p className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 rounded-xl border border-sky-900/50 bg-sky-950/20 text-xs text-sky-200"><span className="font-black">Hoy, en curso:</span>{children}</p>;
}

/** Barra de participación (porcentaje) con el número al lado. */
const Barra = ({ x, color = "bg-indigo-500" }: { x: number; color?: string }) => (
  <span className="inline-flex items-center gap-2 justify-end w-full"><span className="w-20 h-1.5 rounded-full bg-zinc-800 overflow-hidden"><span className={`block h-full ${color}`} style={{ width: `${Math.round(Math.min(1, x) * 100)}%` }} /></span>{pct(x)}</span>
);

/** Columnas de métricas de Google Ads, con los mismos nombres que su panel. */
function colsGoogle<T extends Record<string, any>>($: Fmt, conConv = true): Col<T>[] {
  const c: Col<T>[] = [
    { t: "Coste", v: (x) => $(x.gasto), orden: (x) => x.gasto, der: true },
    { t: "Impr.", v: (x) => num(x.impresiones), orden: (x) => x.impresiones, der: true },
    { t: "Clics", v: (x) => num(x.clics), orden: (x) => x.clics, der: true },
    { t: "CTR", v: (x) => pct(x.ctr), orden: (x) => x.ctr, der: true },
    { t: "CPC medio", v: (x) => $(x.cpc), orden: (x) => x.cpc ?? 0, der: true },
  ];
  if (conConv) c.push(
    { t: "Conv.", v: (x) => num(x.conversiones, x.conversiones % 1 ? 1 : 0), orden: (x) => x.conversiones, der: true },
    { t: "Coste/conv.", v: (x) => $(x.costoConv), orden: (x) => x.costoConv ?? 1e9, der: true },
  );
  return c;
}

const SUBPESTANAS = [["resumen", "Resumen"], ["google", "Google Ads"], ["meta", "Meta Ads"]] as const;
type Sub = (typeof SUBPESTANAS)[number][0];

export function Publicidad({ inf, dias }: { inf: Informe; dias: number }) {
  const pb = inf.publicidad;
  const mon = pb?.moneda ?? "PEN";
  const $: Fmt = (x) => dinero(x, mon);
  const g = pb.google, m = pb.meta;
  const [sub, setSub] = useState<Sub>("resumen");

  return (
    <>
      <div className="flex gap-1 p-1 rounded-xl bg-zinc-900/60 self-start" role="tablist">
        {SUBPESTANAS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={sub === k} onClick={() => setSub(k)} className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${sub === k ? "bg-red-700 text-white" : "text-zinc-400 hover:text-white"}`}>{l}</button>
        ))}
      </div>
      {sub === "resumen" && <Resumen inf={inf} dias={dias} $={$} irA={setSub} />}
      {sub === "google" && <GoogleAds g={g} serie={inf.gsc.serie} dias={dias} $={$} />}
      {sub === "meta" && <MetaAds m={m} serie={inf.gsc.serie} dias={dias} $={$} />}
    </>
  );
}

/* ───────────────────────── Resumen ───────────────────────── */

function Resumen({ inf, dias, $, irA }: { inf: Informe; dias: number; $: Fmt; irA: (s: Sub) => void }) {
  const pb = inf.publicidad, k = inf.kpis, g = pb.google, m = pb.meta;
  const metricas: MetricaSerie[] = [
    { id: "gastoGoogle", label: "Inversión Google Ads", color: "bg-sky-500", formato: $ },
    { id: "gastoMeta", label: "Inversión Meta Ads", color: "bg-indigo-500", formato: $ },
    { id: "convGoogle", label: "Conversiones Google", color: "bg-emerald-500" },
    { id: "mensajesMeta", label: "Conversaciones Meta", color: "bg-amber-400" },
  ];
  const api = g.api;
  const contactosG = api ? "conversiones en Google Ads" : "contactos en la web (GA4)";
  const recs: any[] = pb.recomendaciones ?? [];
  const filasComp = [
    { label: "Inversión", g: $(g.gasto), m: $(m.gasto) },
    { label: "Impresiones", g: num(g.impresiones), m: num(m.impresiones) },
    { label: "Clics", g: num(g.clics), m: num(m.clics) },
    { label: "CTR", g: pct(g.ctr), m: pct(m.ctr) },
    { label: "Costo por clic", g: $(g.cpc), m: $(m.cpc) },
    { label: "Contactos", g: `${num(g.contactos, g.contactos % 1 ? 1 : 0)}`, m: num(m.contactos) },
    { label: "Costo por contacto", g: $(api?.costoConv ?? g.costoContacto), m: $(m.costoContacto) },
  ];

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Indicador icono={Wallet} tono="ambar" titulo="Inversión total" valor={k.gastoAnuncios?.[0]} anterior={k.gastoAnuncios?.[1]} formato={$} detalle={`Google ${$(g.gasto)} · Meta ${$(m.gasto)}`} ayuda="Lo invertido en anuncios en el periodo. Más inversión no es buena ni mala por sí sola: mira el costo por contacto." />
        <Indicador icono={MessageCircle} tono="verde" titulo="Contactos desde anuncios" valor={k.contactosAnuncios?.[0]} anterior={k.contactosAnuncios?.[1]} detalle={`Google ${num(g.contactos)} · Meta ${num(m.contactos)}`} ayuda={`Google: ${contactosG}. Meta: conversaciones de WhatsApp/Messenger, formularios, llamadas y contactos en la web.`} />
        <Indicador icono={Target} titulo="Costo por contacto" valor={k.costoContacto?.[0]} anterior={k.costoContacto?.[1]} formato={$} invertido ayuda="Inversión total dividida entre contactos. Más bajo es mejor." />
        <Indicador icono={MousePointerClick} titulo="Clics en anuncios" valor={(g.clics ?? 0) + (m.clics ?? 0)} anterior={(g.prev?.clics ?? 0) + (m.prev?.clics ?? 0)} detalle={`Google ${num(g.clics)} · Meta ${num(m.clics)}`} />
      </div>

      <Bloque titulo="Qué hacer con la publicidad" icono={Lightbulb} ayuda="Alertas calculadas con los datos del periodo: búsquedas que gastan sin convertir, presupuesto que se acaba, palabras con calidad baja, anuncios cansados, públicos caros. No son las recomendaciones de Google ni de Meta.">
        {recs.length ? (
          <ul className="flex flex-col gap-2">
            {recs.map((r, i) => (
              <li key={i} className="flex gap-3 rounded-xl bg-zinc-900/50 p-3">
                <span className={`shrink-0 h-fit px-2 py-0.5 rounded-md text-xs font-black uppercase ${r.prioridad === "alta" ? "bg-red-900/60 text-red-200" : r.prioridad === "media" ? "bg-amber-900/50 text-amber-200" : "bg-zinc-800 text-zinc-300"}`}>{r.prioridad}</span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-zinc-100">{r.titulo} <span className="text-[11px] font-bold text-zinc-500">· {r.plataforma}</span></p>
                  <p className="text-xs text-zinc-400 mt-0.5">{r.detalle}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : <Vacio texto={g.conDatos || m.conDatos ? "Sin alertas en este periodo." : "Cuando conectes Google Ads o Meta Ads aparecerán aquí las alertas."} />}
      </Bloque>

      <div className="grid gap-5 xl:grid-cols-2">
        <Bloque titulo="Google Ads frente a Meta Ads" icono={Target} ayuda="Comparación lado a lado del periodo. Los contactos no son idénticos: en Google son conversiones (WhatsApp, llamadas, formularios), en Meta son sobre todo conversaciones de WhatsApp o Messenger.">
          <table className="w-full text-sm">
            <thead><tr className="text-[11px] text-zinc-500"><th className="text-left font-bold py-1"></th><th className="text-right font-bold py-1">Google Ads</th><th className="text-right font-bold py-1">Meta Ads</th></tr></thead>
            <tbody>{filasComp.map((f) => (
              <tr key={f.label} className="border-t border-zinc-800/60"><td className="py-1.5 text-zinc-400">{f.label}</td><td className="py-1.5 text-right font-bold text-white tabular-nums">{g.conDatos ? f.g : "—"}</td><td className="py-1.5 text-right font-bold text-white tabular-nums">{m.conDatos ? f.m : "—"}</td></tr>
            ))}</tbody>
          </table>
          <div className="flex gap-2">
            <button onClick={() => irA("google")} className="px-3 py-1.5 rounded-lg bg-zinc-900 text-xs font-bold text-zinc-300 hover:text-white">Ver Google Ads →</button>
            <button onClick={() => irA("meta")} className="px-3 py-1.5 rounded-lg bg-zinc-900 text-xs font-bold text-zinc-300 hover:text-white">Ver Meta Ads →</button>
          </div>
        </Bloque>
        {(g.conDatos || m.conDatos) ? (
          <Bloque titulo="Por día" icono={Wallet} ayuda="Con periodos largos se agrupa por semana o por mes.">
            <Grafico serie={inf.gsc.serie} dias={dias} metricas={metricas} />
          </Bloque>
        ) : <Vacio texto="Cuando conectes Google Ads o Meta Ads, aquí verás inversión, campañas y costo por contacto." />}
      </div>
    </>
  );
}

/* ───────────────────────── Google Ads ───────────────────────── */

const PASOS_API = [
  "En Google Cloud (el mismo proyecto de la cuenta de servicio): APIs y servicios → Biblioteca → «Google Ads API» → Habilitar.",
  "En la página de la Google Ads API del proyecto, solicita el acceso «Explorer» (basta para leer tu propia cuenta).",
  "En Google Ads: Administrador → Acceso y seguridad → «+» → pega el correo de la cuenta de servicio con acceso «Solo lectura».",
  "En el .env del backend: GOOGLE_ADS_CUSTOMER_ID=1234567890 (el número de 10 dígitos de arriba a la derecha, sin guiones). Reinicia.",
  "En «Conexiones», pulsa «Probar» en Google Ads (API) y luego «Sincronizar».",
];

function GoogleAds({ g, serie, dias, $ }: { g: any; serie: any[]; dias: number; $: Fmt }) {
  const a = g.api;
  if (!g.conDatos && !a) return (
    <SinConexion titulo="Aún no llegan datos de Google Ads" pasos={PASOS_API} nota="Mientras tanto, si vinculas Google Ads con GA4 (Administrar → Vinculación de productos), verás al menos inversión, clics y búsquedas." />
  );
  if (!a) return <GoogleViaGa4 g={g} $={$} />;
  const metricas: MetricaSerie[] = [
    { id: "gastoGoogle", label: "Coste", color: "bg-sky-500", formato: $ },
    { id: "clicsGoogle", label: "Clics", color: "bg-red-400" },
    { id: "convGoogle", label: "Conversiones", color: "bg-emerald-500" },
  ];
  const cuota = a.cuota;
  return (
    <>
      <Bloque titulo={`Google Ads${a.cuenta ? ` · ${a.cuenta}` : ""}`} icono={Search} ayuda="Datos directos de la API de Google Ads: los mismos números que el «Resumen» de Google Ads. El periodo llega hasta ayer; lo de hoy se muestra aparte.">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Dato label="Clics" valor={num(a.clics)} antes={{ a: a.clics, b: a.prev?.clics }} />
          <Dato label="Impresiones" valor={num(a.impresiones)} antes={{ a: a.impresiones, b: a.prev?.impresiones }} />
          <Dato label="CPC medio" valor={$(a.cpc)} antes={{ a: a.cpc, b: a.prev?.cpc }} invertido />
          <Dato label="Coste" valor={$(a.gasto)} antes={{ a: a.gasto, b: a.prev?.gasto }} neutro />
          <Dato label="CTR" valor={pct(a.ctr)} antes={{ a: a.ctr, b: a.prev?.ctr }} />
          <Dato label="Conversiones" valor={num(a.conversiones, a.conversiones % 1 ? 1 : 0)} antes={{ a: a.conversiones, b: a.prev?.conversiones }} />
          <Dato label="Coste/conv." valor={$(a.costoConv)} antes={{ a: a.costoConv, b: a.prev?.costoConv }} invertido />
          <Dato label="Tasa de conv." valor={pct(a.tasaConv)} antes={{ a: a.tasaConv, b: a.prev?.tasaConv }} />
        </div>
        {a.hoy && (
          <HoyEnCurso>
            <span>{$(a.hoy.gasto)} · {num(a.hoy.clics)} clic{a.hoy.clics === 1 ? "" : "s"}</span>
            <span className="text-sky-300/80">Con hoy: {$(a.hoy.gastoConHoy)} y {num(a.hoy.clicsConHoy)} clics (lo que ves en Google Ads). Hoy se suma al periodo mañana.</span>
          </HoyEnCurso>
        )}
        <p className="text-xs text-zinc-400">Visitas a la web desde Google Ads (GA4): {num(g.sesiones)} · contactos en la web: {num(g.contactosWeb)}</p>
      </Bloque>

      <div className="grid gap-5 xl:grid-cols-2">
        <Bloque titulo="Cuota de impresiones" icono={Gauge} ayuda="De todas las veces que tu anuncio pudo salir en Google, en cuántas salió. Lo perdido por presupuesto se arregla con más presupuesto; lo perdido por ranking, con mejor anuncio, página o puja.">
          {cuota ? (
            <div className="flex flex-col gap-3">
              <div className="flex h-4 rounded-full overflow-hidden bg-zinc-800">
                <span className="bg-emerald-500" style={{ width: `${cuota.cuota * 100}%` }} title="Salió" />
                <span className="bg-amber-500" style={{ width: `${cuota.perdidaPresupuesto * 100}%` }} title="Perdida por presupuesto" />
                <span className="bg-red-600" style={{ width: `${cuota.perdidaRanking * 100}%` }} title="Perdida por ranking" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Dato label="Salió" valor={pct(cuota.cuota)} />
                <Dato label="Perdida por presupuesto" valor={pct(cuota.perdidaPresupuesto)} />
                <Dato label="Perdida por ranking" valor={pct(cuota.perdidaRanking)} />
              </div>
            </div>
          ) : <Vacio texto="Google solo reporta la cuota en campañas de búsqueda con suficientes impresiones." />}
        </Bloque>
        <Bloque titulo="Nivel de optimización y recomendaciones de Google" icono={Lightbulb} ayuda="Lo que Google sugiere en la pestaña «Recomendaciones». No todas convienen: subir presupuesto o pasar a concordancia amplia suelen aumentar el gasto sin garantía de más contactos.">
          {a.optimizacion != null && (
            <div className="flex items-center gap-3">
              <span className="text-3xl font-black text-white tabular-nums">{pct(a.optimizacion)}</span>
              <span className="flex-1 h-2 rounded-full bg-zinc-800 overflow-hidden"><span className="block h-full bg-sky-500" style={{ width: `${a.optimizacion * 100}%` }} /></span>
            </div>
          )}
          {a.recomendacionesGoogle?.length ? (
            <ul className="flex flex-col gap-1.5">{a.recomendacionesGoogle.map((r: any) => (
              <li key={r.tipo} className="flex items-center justify-between gap-2 text-sm rounded-lg bg-zinc-900/50 px-3 py-2"><span className="text-zinc-200">{r.texto}</span><span className="text-xs font-bold text-zinc-500">{r.cantidad}</span></li>
            ))}</ul>
          ) : <Vacio texto="Google no tiene recomendaciones pendientes." />}
        </Bloque>
      </div>

      <Bloque titulo="Por día" icono={Wallet}>
        <Grafico serie={serie} dias={dias} metricas={metricas} />
      </Bloque>

      <Bloque titulo="Campañas" icono={Search} ayuda="Estado, estrategia de puja y presupuesto diario son los actuales. La cuota de impresiones es la del periodo.">
        <Tabla filas={a.campanas as any[]} buscar={(c) => c.campana} cols={[
          { t: "Campaña", v: (c) => <span>{c.campana}<span className="block text-[11px] text-zinc-500">{[c.estado, c.tipo, c.estrategia, c.presupuestoDiario != null ? `${$(c.presupuestoDiario)}/día` : null].filter(Boolean).join(" · ")}</span></span>, orden: (c) => c.campana, ancho: true },
          ...colsGoogle<any>($),
          { t: "Cuota impr.", v: (c) => pct(c.cuota), orden: (c) => c.cuota ?? 0, der: true, ayuda: "Cuota de impresiones de búsqueda" },
        ]} />
      </Bloque>
      <Bloque titulo="Grupos de anuncios" icono={Layers}>
        <Tabla filas={a.grupos as any[]} buscar={(x) => `${x.grupo} ${x.campana}`} cols={[
          { t: "Grupo", v: (x) => <span>{x.grupo}<span className="block text-[11px] text-zinc-500">{x.campana}</span></span>, orden: (x) => x.grupo, ancho: true },
          ...colsGoogle<any>($),
        ]} />
      </Bloque>
      <Bloque titulo="Palabras clave" icono={KeyRound} ayuda="Nivel de calidad de 1 a 10 (Google lo calcula con el CTR esperado, la relevancia del anuncio y la experiencia en la página). 4 o menos encarece cada clic.">
        <Tabla filas={a.palabras as any[]} buscar={(x) => `${x.palabra} ${x.grupo}`} cols={[
          { t: "Palabra clave", v: (x) => <span>{x.palabra}<span className="block text-[11px] text-zinc-500">{x.concordancia} · {x.grupo}</span></span>, orden: (x) => x.palabra, ancho: true },
          { t: "Calidad", v: (x) => x.calidad == null ? "—" : <span className={x.calidad <= 4 ? "text-red-400 font-black" : x.calidad >= 7 ? "text-emerald-400 font-black" : "text-amber-300 font-black"}>{x.calidad}/10</span>, orden: (x) => x.calidad ?? 0, der: true },
          ...colsGoogle<any>($),
        ]} />
      </Bloque>
      <Bloque titulo={`Términos de búsqueda (${num(a.terminosTotal)})`} icono={Search} ayuda="Lo que la gente escribió en Google y activó tu anuncio. «Sugerida» marca los que gastan sin traer conversiones: candidatos a palabra clave negativa.">
        <Tabla filas={a.terminos as any[]} buscar={(x) => x.termino} vacio="Google aún no reporta términos para este periodo." cols={[
          { t: "Término de búsqueda", v: (x) => <span>{x.termino}<span className="block text-[11px] text-zinc-500">{[x.grupo, x.estado].filter(Boolean).join(" · ")}</span></span>, orden: (x) => x.termino, ancho: true },
          ...colsGoogle<any>($),
          { t: "¿Negativa?", v: (x) => x.sugerirNegativa ? <span className="px-2 py-0.5 rounded-md bg-red-900/50 text-red-200 text-xs font-black">Sugerida</span> : null, orden: (x) => (x.sugerirNegativa ? 1 : 0), der: true },
        ]} />
      </Bloque>
      <Bloque titulo="Anuncios" icono={Megaphone}>
        <Tabla filas={a.anuncios as any[]} buscar={(x) => `${x.titulos} ${x.grupo}`} max={5} cols={[
          { t: "Anuncio", v: (x) => <span className="block max-w-md"><span className="text-sky-300">{x.titulos || "(sin títulos)"}</span><span className="block text-[11px] text-zinc-500 truncate">{x.url ? x.url.replace(/^https?:\/\//, "") : ""}{x.grupo ? ` · ${x.grupo}` : ""}</span>{x.descripcion && <span className="block text-[11px] text-zinc-400">{x.descripcion}</span>}</span>, orden: (x) => x.titulos ?? "", ancho: true },
          ...colsGoogle<any>($),
        ]} />
      </Bloque>

      <QuienGoogle a={a} $={$} />

      <div className="grid gap-5 xl:grid-cols-2">
        <Bloque titulo="Día y hora" icono={CalendarClock} ayuda="Cuándo se muestran y rinden los anuncios (hora de la cuenta). Si ciertas horas gastan sin convertir, puedes ajustar la programación de anuncios.">
          <MapaCalor celdas={a.horas} $={$} />
        </Bloque>
        <Bloque titulo="Conversiones por acción" icono={Target} ayuda="Qué cuenta Google como conversión. Si aparece algo que no es un contacto real (por ejemplo, ver una página), la puja automática optimiza mal.">
          <Tabla filas={a.conversionesPorAccion as any[]} vacio="Google no registró conversiones en el periodo." cols={[
            { t: "Acción", v: (x) => x.accion, orden: (x) => x.accion, ancho: true },
            { t: "Conversiones", v: (x) => num(x.conversiones, x.conversiones % 1 ? 1 : 0), orden: (x) => x.conversiones, der: true },
          ]} />
        </Bloque>
      </div>
    </>
  );
}

const PESTANAS_G = [["dispositivos", "Dispositivo", MonitorSmartphone], ["edad", "Edad", Users], ["sexo", "Sexo", Users], ["ubicaciones", "Ciudad", MapPin]] as const;

function QuienGoogle({ a, $ }: { a: any; $: Fmt }) {
  const [tab, setTab] = useState<(typeof PESTANAS_G)[number][0]>("dispositivos");
  const nombre = PESTANAS_G.find((p) => p[0] === tab)![1];
  return (
    <Bloque titulo="¿A quién le llegaron los anuncios de Google?" icono={Users} ayuda="Reparto del coste y de las conversiones. Si un grupo gasta mucho y convierte poco, ajusta su puja. Edad y sexo pueden incluir «Desconocido» (Google no siempre lo sabe)."
      accion={<Pestanas items={PESTANAS_G.map(([k, l]) => [k, l])} activa={tab} onCambio={(k) => setTab(k as any)} />}>
      <Tabla filas={(a[tab] ?? []) as any[]} buscar={(x) => x.clave} vacio="Google no reporta este desglose para el periodo." cols={[
        { t: nombre, v: (x) => x.clave, orden: (x) => x.clave, ancho: true },
        { t: "% del coste", v: (x) => <Barra x={x.participacion} color="bg-sky-500" />, orden: (x) => x.participacion, der: true },
        ...colsGoogle<any>($),
      ]} />
    </Bloque>
  );
}

function Pestanas({ items, activa, onCambio }: { items: readonly (readonly [string, string])[]; activa: string; onCambio: (k: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1">{items.map(([k, l]) => (
      <button key={k} onClick={() => onCambio(k)} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${activa === k ? "bg-red-700 text-white" : "bg-zinc-900 text-zinc-400 hover:text-white"}`}>{l}</button>
    ))}</div>
  );
}

const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const METRICAS_CALOR = [["clics", "Clics"], ["conversiones", "Conversiones"], ["gasto", "Coste"]] as const;

/** Mapa de calor día × hora (7 × 24). */
function MapaCalor({ celdas, $ }: { celdas: { dia: string; orden: number; hora: number; clics: number; conversiones: number; gasto: number }[]; $: Fmt }) {
  const [met, setMet] = useState<(typeof METRICAS_CALOR)[number][0]>("clics");
  if (!celdas?.length) return <Vacio texto="Sin datos por hora en este periodo." />;
  const mapa = new Map(celdas.map((c) => [`${c.orden}-${c.hora}`, c]));
  const max = Math.max(...celdas.map((c) => c[met]), 0) || 1;
  const fmt = (x: number) => (met === "gasto" ? $(x) : num(x, x % 1 ? 1 : 0));
  return (
    <div className="flex flex-col gap-2">
      <Pestanas items={METRICAS_CALOR} activa={met} onCambio={(k) => setMet(k as any)} />
      <div className="overflow-x-auto">
        <div className="grid gap-[2px] min-w-[560px]" style={{ gridTemplateColumns: "32px repeat(24, minmax(0, 1fr))" }}>
          <span />
          {Array.from({ length: 24 }, (_, h) => <span key={h} className="text-xs text-zinc-500 text-center">{h % 3 === 0 ? h : ""}</span>)}
          {DIAS_SEMANA.map((d, i) => (
            <div key={d} className="contents">
              <span className="text-xs font-bold text-zinc-400 self-center">{d}</span>
              {Array.from({ length: 24 }, (_, h) => {
                const c = mapa.get(`${i}-${h}`);
                const v = c ? c[met] : 0;
                return <span key={h} className="h-5 rounded-sm" style={{ background: v ? `rgba(14,165,233,${0.15 + 0.85 * (v / max)})` : "rgb(39 39 42 / 0.5)" }} title={`${d} ${String(h).padStart(2, "0")}:00 · ${fmt(v)}${c ? ` · ${num(c.clics)} clics · ${num(c.conversiones, 1)} conv. · ${$(c.gasto)}` : ""}`} />;
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="text-[11px] text-zinc-500">Más oscuro = más {METRICAS_CALOR.find((x) => x[0] === met)![1].toLowerCase()}. Pasa el cursor por una celda para ver el detalle.</p>
    </div>
  );
}

/** Sin la API: lo que llega por la vinculación con GA4. */
function GoogleViaGa4({ g, $ }: { g: any; $: Fmt }) {
  return (
    <>
      <SinConexion titulo="Datos básicos (vía GA4). Para palabras clave, términos, calidad, cuota de impresiones, edades y horas, conecta la API de Google Ads:" pasos={PASOS_API} />
      <Bloque titulo="Google Ads (vía GA4)" icono={Search} ayuda="Llega por la vinculación de Google Ads con GA4. Los contactos son los de la web (WhatsApp, llamadas y formularios) de visitas que vinieron de un anuncio.">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Dato label="Inversión" valor={$(g.gasto)} />
          <Dato label="Clics" valor={num(g.clics)} antes={{ a: g.clics, b: g.prev?.clics }} />
          <Dato label="CTR" valor={pct(g.ctr)} />
          <Dato label="Costo por clic" valor={$(g.cpc)} />
          <Dato label="Impresiones" valor={num(g.impresiones)} antes={{ a: g.impresiones, b: g.prev?.impresiones }} />
          <Dato label="Visitas a la web" valor={num(g.sesiones)} antes={{ a: g.sesiones, b: g.prev?.sesiones }} />
          <Dato label="Contactos" valor={num(g.contactos)} antes={{ a: g.contactos, b: g.prev?.contactos }} />
          <Dato label="Costo por contacto" valor={$(g.costoContacto)} />
        </div>
      </Bloque>
      <Bloque titulo="Campañas de Google Ads" icono={Search}>
        <Tabla filas={g.campanas as any[]} buscar={(c) => c.campana} cols={[
          { t: "Campaña", v: (c) => c.campana, orden: (c) => c.campana, ancho: true },
          { t: "Inversión", v: (c) => $(c.gasto), orden: (c) => c.gasto, der: true },
          { t: "Clics", v: (c) => num(c.clics), orden: (c) => c.clics, der: true },
          { t: "CTR", v: (c) => pct(c.ctr), orden: (c) => c.ctr, der: true },
          { t: "Visitas", v: (c) => num(c.sesiones), orden: (c) => c.sesiones ?? 0, der: true },
          { t: "Contactos", v: (c) => num(c.contactos), orden: (c) => c.contactos, der: true },
          { t: "Costo/contacto", v: (c) => $(c.costoContacto), orden: (c) => c.costoContacto ?? 1e9, der: true },
        ]} />
      </Bloque>
      <Bloque titulo="Lo que buscaron antes de hacer clic en el anuncio" icono={Search}>
        <Tabla filas={g.busquedas as any[]} buscar={(b) => b.busqueda} vacio="Google aún no reporta búsquedas para este periodo." cols={[
          { t: "Búsqueda", v: (b) => b.busqueda, orden: (b) => b.busqueda, ancho: true },
          { t: "Visitas", v: (b) => num(b.sesiones), orden: (b) => b.sesiones, der: true },
          { t: "Contactos", v: (b) => num(b.contactos), orden: (b) => b.contactos, der: true },
        ]} />
      </Bloque>
    </>
  );
}

/* ───────────────────────── Meta Ads ───────────────────────── */

function MetaAds({ m, serie, dias, $ }: { m: any; serie: any[]; dias: number; $: Fmt }) {
  if (!m.conDatos) return (
    <SinConexion titulo="Meta Ads no está conectado" pasos={[
      "Sigue el paso «Meta Ads» de la guía de accesos para crear el usuario del sistema.",
      "Agrega META_ACCESS_TOKEN y META_AD_ACCOUNT_ID al .env del backend y reinícialo.",
      "En «Conexiones», pulsa «Probar» en Meta Ads y luego «Sincronizar».",
    ]} />
  );
  const metricas: MetricaSerie[] = [
    { id: "gastoMeta", label: "Importe gastado", color: "bg-indigo-500", formato: $ },
    { id: "mensajesMeta", label: "Conversaciones", color: "bg-amber-400" },
    { id: "clicsMeta", label: "Clics en el enlace", color: "bg-red-400" },
  ];
  return (
    <>
      <Bloque titulo="Meta Ads (Facebook e Instagram)" icono={Megaphone} ayuda="Datos de la cuenta publicitaria de Meta, con los mismos nombres del Administrador de anuncios. El periodo llega hasta ayer; lo de hoy se muestra aparte porque el día aún no termina.">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Dato label="Conversaciones con mensajes iniciadas" valor={num(m.mensajes)} antes={{ a: m.mensajes, b: m.prev?.mensajes }} />
          <Dato label="Costo por conversación iniciada" valor={$(m.costoConversacion)} />
          <Dato label="Importe gastado" valor={$(m.gasto)} />
        </div>
        {m.hoy && (
          <HoyEnCurso>
            <span>{$(m.hoy.gasto)} · {num(m.hoy.mensajes)} conversacion{m.hoy.mensajes === 1 ? "" : "es"}</span>
            <span className="text-sky-300/80">Con hoy: {$(m.hoy.gastoConHoy)} y {num(m.hoy.mensajesConHoy)} conversaciones (lo que ves en el Administrador de anuncios). Hoy se suma al periodo mañana.</span>
          </HoyEnCurso>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Dato label="Impresiones" valor={num(m.impresiones)} antes={{ a: m.impresiones, b: m.prev?.impresiones }} />
          <Dato label="Personas alcanzadas" valor={m.alcance == null ? "—" : num(m.alcance)} antes={{ a: m.alcance, b: m.prev?.alcance }} />
          <Dato label="Frecuencia" valor={m.frecuencia ? `${m.frecuencia.toFixed(1)} veces` : "—"} />
          <Dato label="Costo por mil (CPM)" valor={$(m.cpm)} />
          <Dato label="Clics en el enlace" valor={num(m.clics)} antes={{ a: m.clics, b: m.prev?.clics }} />
          <Dato label="CTR (enlace)" valor={pct(m.ctr)} />
          <Dato label="Costo por clic (enlace)" valor={$(m.cpc)} />
          <Dato label="Formularios y llamadas" valor={num((m.leads ?? 0) + (m.llamadas ?? 0))} />
        </div>
        <p className="text-xs text-zinc-400">Visitas a la web desde Meta (GA4): {num(m.web?.sesiones)} · Costo por contacto (conversaciones + formularios + llamadas): {$(m.costoContacto)}</p>
      </Bloque>

      <Bloque titulo="Por día" icono={Wallet}>
        <Grafico serie={serie} dias={dias} metricas={metricas} />
      </Bloque>

      <Bloque titulo="Campañas" icono={Megaphone}>
        <Tabla filas={m.campanas as any[]} buscar={(c) => c.campana} cols={[
          { t: "Campaña", v: (c) => c.campana, orden: (c) => c.campana, ancho: true },
          { t: "Importe gastado", v: (c) => $(c.gasto), orden: (c) => c.gasto, der: true },
          { t: "Impresiones", v: (c) => num(c.impresiones), orden: (c) => c.impresiones, der: true },
          { t: "Alcance", v: (c) => num(c.alcance), orden: (c) => c.alcance ?? 0, der: true },
          { t: "Frecuencia", v: (c) => (c.frecuencia ? c.frecuencia.toFixed(1) : "—"), orden: (c) => c.frecuencia ?? 0, der: true },
          { t: "Clics", v: (c) => num(c.clics), orden: (c) => c.clics, der: true },
          { t: "CTR", v: (c) => pct(c.ctr), orden: (c) => c.ctr, der: true },
          { t: "Conversaciones", v: (c) => num(c.mensajes), orden: (c) => c.mensajes ?? 0, der: true },
          { t: "Costo/conversación", v: (c) => $(c.mensajes ? c.gasto / c.mensajes : null), orden: (c) => (c.mensajes ? c.gasto / c.mensajes : 1e9), der: true },
        ]} />
      </Bloque>
      <Bloque titulo="Conjuntos de anuncios" icono={Layers} ayuda="Cada conjunto define a quién se muestra el anuncio (público, zona, edad). Compara su costo por contacto.">
        <Tabla filas={(m.conjuntos ?? []) as any[]} buscar={(c) => `${c.conjunto} ${c.campana}`} cols={[
          { t: "Conjunto", v: (c) => <span>{c.conjunto}<span className="block text-[11px] text-zinc-500">{c.campana} · {c.anuncios} anuncio{c.anuncios === 1 ? "" : "s"}</span></span>, orden: (c) => c.conjunto, ancho: true },
          { t: "Importe gastado", v: (c) => $(c.gasto), orden: (c) => c.gasto, der: true },
          { t: "Clics", v: (c) => num(c.clics), orden: (c) => c.clics, der: true },
          { t: "CTR", v: (c) => pct(c.ctr), orden: (c) => c.ctr, der: true },
          { t: "Contactos", v: (c) => num(c.contactos), orden: (c) => c.contactos, der: true },
          { t: "Costo/contacto", v: (c) => $(c.costoContacto), orden: (c) => c.costoContacto ?? 1e9, der: true },
        ]} />
      </Bloque>
      <Bloque titulo="Anuncios" icono={Megaphone} ayuda="Qué imagen o video funciona mejor. «Ver» abre la publicación del anuncio en Facebook o Instagram.">
        <Tabla filas={(m.anuncios ?? []) as any[]} buscar={(a) => `${a.nombre} ${a.conjunto}`} cols={[
          { t: "Anuncio", v: (a) => <span>{a.nombre}<span className="block text-[11px] text-zinc-500">{a.conjunto}</span></span>, orden: (a) => a.nombre, ancho: true },
          { t: "Importe gastado", v: (a) => $(a.gasto), orden: (a) => a.gasto, der: true },
          { t: "Impresiones", v: (a) => num(a.impresiones), orden: (a) => a.impresiones, der: true },
          { t: "CTR", v: (a) => pct(a.ctr), orden: (a) => a.ctr, der: true },
          { t: "CPM", v: (a) => $(a.cpm), orden: (a) => a.cpm ?? 0, der: true },
          { t: "Contactos", v: (a) => num(a.contactos), orden: (a) => a.contactos, der: true },
          { t: "Costo/contacto", v: (a) => $(a.costoContacto), orden: (a) => a.costoContacto ?? 1e9, der: true },
          { t: "", v: (a) => a.enlace ? <a href={a.enlace} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-zinc-300 hover:text-white"><ExternalLink className="w-3.5 h-3.5" />Ver</a> : null, der: true },
        ]} />
      </Bloque>
      <Desgloses d={m.desgloses} $={$} />
      <Bloque titulo="Hora del día" icono={CalendarClock} ayuda="Inversión y conversaciones por hora (zona horaria de la cuenta publicitaria), sumando todos los días del periodo.">
        <HorasMeta horas={m.horas ?? []} $={$} />
      </Bloque>
    </>
  );
}

const PESTANAS_DESGLOSE = [["plataforma", "Plataforma"], ["ubicacion", "Ubicación"], ["dispositivo", "Dispositivo"], ["edadSexo", "Edad y sexo"], ["region", "Región"]] as const;

/** A quién llegaron los anuncios de Meta: plataforma, ubicación, dispositivo, edad y sexo, región. */
function Desgloses({ d, $ }: { d: any; $: Fmt }) {
  const [tab, setTab] = useState<(typeof PESTANAS_DESGLOSE)[number][0]>("plataforma");
  const filas: any[] = d?.[tab] ?? [];
  return (
    <Bloque titulo="¿A quién le llegaron los anuncios de Meta?" icono={Users} ayuda="Reparto de la inversión y de los contactos. «Ubicación» separa Feed, Stories, Reels, etc. Si un grupo gasta mucho y trae pocos contactos, conviene excluirlo o bajarle presupuesto."
      accion={<Pestanas items={PESTANAS_DESGLOSE} activa={tab} onCambio={(k) => setTab(k as any)} />}>
      <Tabla filas={filas} buscar={(x) => x.etiqueta} vacio="Meta no reporta este desglose para el periodo (sincroniza de nuevo si acabas de actualizar)." cols={[
        { t: PESTANAS_DESGLOSE.find((p) => p[0] === tab)![1], v: (x) => x.etiqueta, orden: (x) => x.etiqueta, ancho: true },
        { t: "% de la inversión", v: (x) => <Barra x={x.participacion} />, orden: (x) => x.participacion, der: true },
        { t: "Importe gastado", v: (x) => $(x.gasto), orden: (x) => x.gasto, der: true },
        { t: "Impresiones", v: (x) => num(x.impresiones), orden: (x) => x.impresiones, der: true },
        { t: "CTR", v: (x) => pct(x.ctr), orden: (x) => x.ctr, der: true },
        { t: "Contactos", v: (x) => num(x.contactos), orden: (x) => x.contactos, der: true },
        { t: "Costo/contacto", v: (x) => $(x.costoContacto), orden: (x) => x.costoContacto ?? 1e9, der: true },
      ]} />
    </Bloque>
  );
}

function HorasMeta({ horas, $ }: { horas: { hora: number; gasto: number; impresiones: number; clics: number; mensajes: number }[]; $: Fmt }) {
  const [met, setMet] = useState<"gasto" | "mensajes" | "clics">("mensajes");
  if (!horas.length) return <Vacio texto="Sin datos por hora (sincroniza de nuevo si acabas de actualizar)." />;
  const por = new Map(horas.map((h) => [h.hora, h]));
  const max = Math.max(...horas.map((h) => h[met]), 0) || 1;
  return (
    <div className="flex flex-col gap-2">
      <Pestanas items={[["mensajes", "Conversaciones"], ["gasto", "Importe gastado"], ["clics", "Clics"]]} activa={met} onCambio={(k) => setMet(k as any)} />
      <div className="flex items-end gap-[3px] h-32">
        {Array.from({ length: 24 }, (_, h) => {
          const x = por.get(h);
          const v = x ? x[met] : 0;
          return <span key={h} className="flex-1 rounded-t-sm bg-indigo-500/80 hover:bg-indigo-400" style={{ height: `${Math.max(2, (v / max) * 100)}%` }} title={`${String(h).padStart(2, "0")}:00 · ${x ? `${$(x.gasto)} · ${num(x.mensajes)} conversaciones · ${num(x.clics)} clics` : "sin datos"}`} />;
        })}
      </div>
      <div className="flex gap-[3px]">{Array.from({ length: 24 }, (_, h) => <span key={h} className="flex-1 text-center text-xs text-zinc-500">{h % 3 === 0 ? h : ""}</span>)}</div>
    </div>
  );
}
