import type { ReactNode } from "react";
import { ArrowRightLeft, Camera, FireExtinguisher, History, Pencil, Trash2, X } from "lucide-react";
import type { Extintor } from "../../../types";
import { COMP_LABELS } from "../../../constants";
import { estadoColor, serviceBadge } from "../../../utils/estadosExtintor";
import { formatRealizadoPH, formatVencimPH } from "../../../utils/pruebaHidrostatica";
import { useTeclaEscape } from "../../../hooks/useTeclaEscape";
import { useBloqueoScroll } from "../../../hooks/useBloqueoScroll";

/**
 * Ficha lateral de un extintor: se abre al pulsar cualquier fila de la tabla.
 * Reúne todos sus datos y todas sus acciones en un solo lugar.
 */
export default function FichaExtintor({ ext, numero, sede, enServicio, onClose, onEditar, onHistorial, onTrasladar, onFotos, onEliminar }: {
  ext: Extintor | null;
  numero?: number;
  sede?: string | null;
  enServicio: boolean;
  onClose: () => void;
  onEditar?: () => void;
  onHistorial?: () => void;
  onTrasladar?: () => void;
  onFotos?: () => void;
  onEliminar: () => void;
}) {
  useTeclaEscape(!!ext, onClose);
  useBloqueoScroll(!!ext);
  if (!ext) return null;
  const badges = serviceBadge(ext.ma, ext.recarga, ext.ph);
  const componentes = (["valvula", "manguera", "manometro", "tobera"] as const).filter((k) => (ext as any)[k] === "SI" || (ext as any)[k] === true);
  const dato = (label: string, valor: ReactNode) => (
    <div className="flex flex-col gap-0.5 min-w-0">
      <dt className="text-xs font-bold text-zinc-400">{label}</dt>
      <dd className="text-sm font-bold text-zinc-100 break-words">{valor || <span className="text-zinc-500">—</span>}</dd>
    </div>
  );
  const boton = "flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95";

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]" onClick={onClose} role="presentation">
      <aside role="dialog" aria-modal="true" aria-label={`Extintor ${ext.nSerie || ext.nInterno || ""}`} onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-md bg-zinc-950 border-l border-zinc-800 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
        <header className="px-5 py-4 border-b border-zinc-800 flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-red-950/50 text-red-400 flex items-center justify-center shrink-0"><FireExtinguisher className="w-5 h-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-zinc-400">{numero ? `Extintor #${numero}` : "Extintor"}{sede ? ` · ${sede}` : ""}</p>
            <h2 className="text-lg font-black text-white break-words">{ext.nSerie || "Sin N° de serie"}</h2>
            <p className="text-sm text-zinc-300">N° interno {ext.nInterno || "—"}{ext.area ? ` · ${ext.area}` : ""}</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center"><X className="w-4 h-4" /></button>
        </header>

        <div className="px-5 py-3 border-b border-zinc-800 flex flex-wrap gap-2">
          {enServicio && onEditar && <button onClick={onEditar} className={`${boton} bg-red-600 hover:bg-red-500 text-white`}><Pencil className="w-4 h-4" />Editar</button>}
          {onHistorial && <button onClick={onHistorial} className={`${boton} bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100`}><History className="w-4 h-4" />Historial</button>}
          {onTrasladar && <button onClick={onTrasladar} className={`${boton} bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100`}><ArrowRightLeft className="w-4 h-4" />Trasladar de sede</button>}
          {onFotos && <button onClick={onFotos} className={`${boton} bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100`}><Camera className="w-4 h-4" />Fotos{(ext.evidenciaCount || 0) > 1 ? ` (${ext.evidenciaCount})` : ""}</button>}
        </div>
        {!enServicio && (
          <p className="mx-5 mt-3 px-3 py-2 rounded-lg bg-zinc-900 text-xs text-zinc-300">Para editar sus datos, ábrelo desde un servicio (botón «Historial» → «Ir al servicio»). Así el cambio queda registrado en ese servicio.</p>
        )}

        <dl className="flex-1 overflow-y-auto px-5 py-4 grid grid-cols-2 gap-x-4 gap-y-4 content-start">
          {dato("Estado", ext.estadoExtintor ? <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold border ${estadoColor[ext.estadoExtintor] || "bg-zinc-800 text-zinc-300 border-zinc-700"}`}>{ext.estadoExtintor}</span> : null)}
          {dato("Marca", ext.marca)}
          {dato("Agente", ext.agenteExtintor)}
          {dato("Peso", ext.peso ? `${ext.peso} ${ext.unidadPeso || ""}` : null)}
          {dato("Fabricación", ext.fechaFabricacion)}
          {dato("Prueba hidrostática realizada", formatRealizadoPH(ext.mesRealizadoPH, ext.realizadoPH))}
          {dato("Vence prueba hidrostática", formatVencimPH(ext.vencimPH))}
          {sede !== undefined && dato("Sede", sede || "Sin sede")}
          {enServicio && dato("Servicio aplicado", badges.length ? <span className="flex flex-wrap gap-1">{badges.map((b) => <span key={b.label} className={`px-2 py-0.5 rounded-md text-xs font-black border ${b.cls}`}>{b.label}</span>)}</span> : null)}
          {enServicio && dato("Componentes nuevos", componentes.length ? componentes.map((k) => COMP_LABELS[k] || k).join(", ") : null)}
          {enServicio && dato("Servicios extra", ext.servicioExtra)}
          {dato("Motivo de baja", ext.motivoBaja)}
          <div className="col-span-2">{dato("Observaciones", ext.observaciones ? <span className="font-medium whitespace-pre-wrap">{ext.observaciones}</span> : null)}</div>
        </dl>

        <footer className="px-5 py-3 border-t border-zinc-800">
          <button onClick={onEliminar} className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold text-red-400 hover:bg-red-950/50"><Trash2 className="w-4 h-4" />Eliminar extintor</button>
        </footer>
      </aside>
    </div>
  );
}
