import { useEffect, useState } from "react";
import { Ban, Cog, Link2, Search, Sparkles, TriangleAlert, X } from "lucide-react";
import { COMP_KEYS, COMP_LABELS } from "../../constants";
import type { Extintor } from "../../types";
import { estadoColor, serviceBadge } from "../../utils/estadosExtintor";
import { formatRealizadoPH, formatVencimPH } from "../../utils/pruebaHidrostatica";
import { useTeclaEscape } from "../../hooks/useTeclaEscape";
import { useBloqueoScroll } from "../../hooks/useBloqueoScroll";

type Props = {
  isOpen: boolean;
  disponibles: Extintor[];
  onClose: () => void;
  onConfirm: (uid: string) => void;
  saving?: boolean;
  /** Tema del modal: oscuro (panel) o claro (app de técnicos). */
  tema?: "oscuro" | "claro";
};

export default function AsociarExtintorModal({ isOpen, disponibles, onClose, onConfirm, saving, tema = "oscuro" }: Props) {
  const [seleccionado, setSeleccionado] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setSeleccionado(null);
      setBusqueda("");
    }
  }, [isOpen]);

  useTeclaEscape(isOpen, onClose);
  useBloqueoScroll(isOpen);

  if (!isOpen) return null;

  const claro = tema === "claro";
  const c = {
    panel: claro ? "bg-white border-zinc-200" : "bg-zinc-900 border-zinc-800",
    borde: claro ? "border-zinc-100" : "border-zinc-800",
    titulo: claro ? "text-zinc-900" : "text-white",
    texto: claro ? "text-zinc-700" : "text-zinc-300",
    botonIcono: claro ? "bg-zinc-100 hover:bg-zinc-200 text-zinc-500 hover:text-zinc-700" : "bg-zinc-900 hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300",
    input: claro ? "bg-zinc-50 border-zinc-200 text-zinc-800 placeholder-zinc-400" : "bg-zinc-950/50 border-zinc-800 text-zinc-100 placeholder-zinc-500",
    tarjeta: (checked: boolean) =>
      checked
        ? claro ? "bg-red-50 border-red-500" : "bg-red-950/20 border-red-700 shadow-[0_0_0_1px_rgba(220,38,38,0.3)]"
        : claro ? "bg-zinc-50 border-zinc-200 hover:border-zinc-400" : "bg-zinc-950/40 border-zinc-800 hover:border-zinc-600",
    separador: claro ? "border-zinc-200" : "border-zinc-800/60",
    pie: claro ? "bg-zinc-50" : "bg-zinc-900/50",
    cancelar: claro ? "border-zinc-300 text-zinc-700 hover:bg-zinc-100" : "border-zinc-700 text-zinc-300 hover:bg-zinc-800",
  };
  const estadoClaro: Record<string, string> = {
    Bueno: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Regular: "bg-amber-50 text-amber-700 border-amber-200",
    Malo: "bg-red-50 text-red-700 border-red-200",
    Inoperativo: "bg-zinc-100 text-zinc-600 border-zinc-200",
  };
  const badgeClaro = (label: string) => {
    if (label === "MA") return "bg-red-50 text-red-700 border-red-200";
    if (label === "PH") return "bg-blue-50 text-blue-700 border-blue-200";
    if (label.startsWith("RE:")) return "bg-amber-50 text-amber-700 border-amber-200";
    return "bg-zinc-100 text-zinc-600 border-zinc-200";
  };

  const handleConfirm = () => {
    if (!seleccionado) return;
    onConfirm(seleccionado);
    setSeleccionado(null);
    setBusqueda("");
  };

  const q = busqueda.trim().toLowerCase();
  const filtrados = q
    ? disponibles.filter((e) =>
        (e.nSerie || "").toLowerCase().includes(q) ||
        (e.nInterno || "").toLowerCase().includes(q) ||
        (e.marca || "").toLowerCase().includes(q)
      )
    : disponibles;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-label="Asociar extintor existente">
      <div className={`border rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl ${c.panel}`}>
        <div className={`px-6 py-4 border-b flex items-center justify-between shrink-0 ${c.borde}`}>
          <div>
            <h3 className={`text-lg font-bold flex items-center gap-2 ${c.titulo}`}><Link2 className="w-5 h-5 text-red-600" />Asociar Extintor Existente</h3>
            <p className="text-xs text-zinc-500 mt-0.5">Selecciona un extintor — la información corresponde a su último servicio anterior a la fecha de este registro.</p>
          </div>
          <button onClick={onClose} className={`w-8 h-8 flex items-center justify-center rounded-xl shrink-0 ${c.botonIcono}`} aria-label="Cerrar"><X className="w-4 h-4" /></button>
        </div>

        <div className="px-6 pt-4 shrink-0">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por N° Serie, N° Interno o Marca..."
              autoFocus
              className={`w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 transition-all ${c.input}`}
            />
          </div>
        </div>

        <div className="px-6 py-4 flex-1 overflow-y-auto">
          {filtrados.length === 0 ? (
            <p className="text-sm text-zinc-500 px-2 py-6 text-center flex flex-col items-center gap-2">
              <Ban className={`w-8 h-8 ${claro ? "text-zinc-400" : "text-zinc-700"}`} />
              {disponibles.length === 0 ? "Todos los extintores de este contexto ya están asociados a este registro." : "Ningún extintor coincide con la búsqueda."}
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filtrados.map((ext) => {
                const checked = seleccionado === ext.uid;
                const badges = serviceBadge(ext.ma, ext.recarga, ext.ph);
                const componentesInstalados = COMP_KEYS.filter((k) => ext[k] === "SI");
                return (
                  <label
                    key={ext.uid}
                    className={`flex flex-col gap-2.5 p-4 rounded-xl border-2 transition-all cursor-pointer ${c.tarjeta(checked)}`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="asociar-extintor"
                        checked={checked}
                        onChange={() => setSeleccionado(ext.uid)}
                        className="accent-red-600 w-4 h-4 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className={`font-black text-base leading-tight truncate ${c.titulo}`}>{ext.nSerie || "S/N"}</p>
                        <p className="text-[11px] text-zinc-500 truncate">N° Interno: {ext.nInterno || "—"}</p>
                      </div>
                      <span className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${(claro ? estadoClaro[ext.estadoExtintor || ""] : estadoColor[ext.estadoExtintor || ""]) || (claro ? "bg-zinc-100 text-zinc-600 border-zinc-200" : "bg-zinc-800 text-zinc-400 border-zinc-700")}`}>
                        {ext.estadoExtintor || "Sin estado"}
                      </span>
                    </div>

                    <div className={`grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 pl-7 py-2 border-y text-[11px] ${c.separador}`}>
                      <div>
                        <span className="text-zinc-500 uppercase tracking-wide block">Marca</span>
                        <span className={`font-bold ${c.texto}`}>{ext.marca || "—"}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 uppercase tracking-wide block">Agente</span>
                        <span className={`font-bold ${c.texto}`}>{ext.agenteExtintor || "—"}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 uppercase tracking-wide block">Peso</span>
                        <span className={`font-bold ${c.texto}`}>{ext.peso ? `${ext.peso} ${ext.unidadPeso}` : "—"}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 uppercase tracking-wide block">Fabricación</span>
                        <span className={`font-bold ${c.texto}`}>{ext.fechaFabricacion || "—"}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 uppercase tracking-wide block">PH Realizado</span>
                        <span className={`font-bold ${c.texto}`}>{formatRealizadoPH(ext.mesRealizadoPH, ext.realizadoPH) || "—"}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 uppercase tracking-wide block">Vencimiento PH</span>
                        <span className={`font-bold ${c.texto}`}>{formatVencimPH(ext.vencimPH) || "—"}</span>
                      </div>
                    </div>

                    {(badges.length > 0 || componentesInstalados.length > 0 || ext.servicioExtra || ext.motivoBaja || ext.observaciones) && (
                      <div className="pl-7 flex flex-col gap-2">
                        {badges.length > 0 && (
                          <div>
                            <span className="text-zinc-500 uppercase tracking-wide text-[11px] block mb-1">Servicios</span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {badges.map((b) => (
                                <span key={b.label} className={`px-2 py-0.5 rounded-md text-xs font-black border ${claro ? badgeClaro(b.label) : b.cls}`}>{b.label}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        {ext.servicioExtra && (
                          <div>
                            <span className="text-zinc-500 uppercase tracking-wide text-[11px] block mb-1">Adicionales</span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {ext.servicioExtra.split(",").map((s) => s.trim()).filter(Boolean).map((s) => (
                                <span key={s} className={`px-2 py-0.5 rounded-md text-xs font-black border inline-flex items-center gap-1 ${claro ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-amber-900/40 text-amber-400 border-amber-800"}`}><Sparkles className="w-3 h-3" />{s}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        {componentesInstalados.length > 0 && (
                          <div>
                            <span className="text-zinc-500 uppercase tracking-wide text-[11px] block mb-1">Componentes instalados</span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {componentesInstalados.map((k) => (
                                <span key={k} className={`px-2 py-0.5 rounded-md text-xs font-black border inline-flex items-center gap-1 ${claro ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-blue-900/40 text-blue-400 border-blue-800"}`}><Cog className="w-3 h-3" />{COMP_LABELS[k]}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        {(ext.motivoBaja || ext.observaciones) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {ext.motivoBaja && (
                              <span className={`px-2 py-0.5 rounded-md text-xs font-black border inline-flex items-center gap-1 ${claro ? "bg-red-50 text-red-700 border-red-200" : "bg-red-950/50 text-red-400 border-red-900"}`}><TriangleAlert className="w-3 h-3" />{ext.motivoBaja}</span>
                            )}
                            {ext.observaciones && (
                              <span className="text-xs text-zinc-500 italic truncate max-w-60">"{ext.observaciones}"</span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <div className={`px-6 py-4 border-t flex items-center gap-3 justify-between shrink-0 ${c.borde} ${c.pie}`}>
          <span className="text-xs font-bold text-zinc-500">
            {seleccionado ? "1 seleccionado" : ""}
          </span>
          <div className="flex gap-3">
            <button onClick={onClose} className={`px-5 py-2.5 rounded-xl border text-sm font-semibold ${c.cancelar}`}>Cancelar</button>
            <button onClick={handleConfirm} disabled={!seleccionado || saving} className="px-6 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 text-sm font-bold text-white disabled:opacity-50">
              {saving ? "Asociando..." : "Asociar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
