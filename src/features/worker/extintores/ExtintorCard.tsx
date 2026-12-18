import { ArrowRightLeft, Camera, CircleAlert, Cog, History, MapPin, Pencil, Sparkles, Trash2, TriangleAlert } from "lucide-react";
import { COMP_KEYS, COMP_LABELS, ESTADO_BADGE } from "../../../constants";
import MenuMas from "../../../components/ui/MenuMas";
import type { Extintor } from "../../../types";
import { esExtintorIncompleto, getCamposFaltantes } from "../../../utils/extintores";
import { estadoRequiereDatosPH } from "../../../utils/estadosExtintor";
import { phVenceEsteAnio, phVencida, formatRealizadoPH, formatVencimPH } from "../../../utils/pruebaHidrostatica";

interface ExtintorCardProps {
    ext: Extintor;
    index: number;
    context?: "lista" | "historial";
    hasSedes?: boolean;
    sedeNameById?: Record<string, string>;
    onVerHistorial?: (ext: Extintor) => void;
    onEditar?: (ext: Extintor) => void;
    onEliminar?: (ext: Extintor) => void;
    onTrasladar?: (ext: Extintor) => void;
    onUbicar?: (ext: Extintor) => void;
}

const SinDefinir = () => <span className="inline-flex items-center gap-1 text-amber-600 font-black"><TriangleAlert className="w-3.5 h-3.5" />Sin definir</span>;

export default function ExtintorCard({
    ext,
    index,
    context = "lista",
    hasSedes,
    sedeNameById,
    onVerHistorial,
    onEditar,
    onEliminar,
    onTrasladar,
    onUbicar,
}: ExtintorCardProps) {
    const esHistorial = context === "historial";
    const componentesInstalados = COMP_KEYS.filter((k) => ext[k] === "SI");
    const sinDefinir = (v?: string | null) => !v || !String(v).trim();
    const datosPHRequeridos = estadoRequiereDatosPH(ext.estadoExtintor || "");
    const incompleto = esExtintorIncompleto(ext);
    const camposFaltantes = incompleto ? getCamposFaltantes(ext) : [];

    return (
        <div className={`bg-white rounded-2xl overflow-hidden transition-all flex flex-col hover:-translate-y-1 ${incompleto ? "border-2 border-amber-400 shadow-[0_0_0_4px_rgba(251,191,36,0.15)] hover:shadow-xl" : "border border-zinc-200/80 shadow-sm hover:shadow-xl"}`}>
            {incompleto && (
                <div className="flex items-center gap-2 px-4 py-2 bg-amber-400 text-amber-950 text-[11px] font-black uppercase tracking-wide">
                    <TriangleAlert className="w-4 h-4 shrink-0" />
                    <span className="truncate">Información incompleta · {camposFaltantes.length} {camposFaltantes.length === 1 ? "dato" : "datos"}</span>
                </div>
            )}

            <div className="flex items-center justify-between px-5 py-4 bg-zinc-50/80 border-b border-zinc-100">
                <div className="flex items-center gap-3 min-w-0">
                    <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-red-100 text-red-700 font-black text-sm shrink-0">
                        {index + 1}
                    </span>
                    <div className="min-w-0">
                        <span className="block text-base md:text-lg font-black text-zinc-800 truncate">
                            {ext.nSerie || "S/N"}
                        </span>
                        {ext.nInterno && (
                            <span className="block text-xs font-bold text-zinc-400 truncate">N° Interno: {ext.nInterno}</span>
                        )}
                    </div>
                </div>
                <div className="flex gap-1.5 shrink-0 ml-2">
                    {esHistorial && ext.evidencia === "__HAS_EVIDENCIA__" && (
                        <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center relative" title={`${ext.evidenciaCount || 1} foto(s)`}>
                            <Camera className="w-4 h-4" />
                            {(ext.evidenciaCount || 0) > 1 && (
                                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-xs font-black flex items-center justify-center">{ext.evidenciaCount}</span>
                            )}
                        </span>
                    )}
                    {/* Una acción visible con texto; el resto en «⋯» (eliminar al final y en rojo) */}
                    {onEditar ? (
                        <button onClick={() => onEditar(ext)} className="h-9 px-3 rounded-xl bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100 transition-colors flex items-center gap-1.5 text-xs font-bold shadow-sm active:scale-95" aria-label="Editar extintor">
                            <Pencil className="w-4 h-4" />Editar
                        </button>
                    ) : onVerHistorial ? (
                        <button onClick={() => onVerHistorial(ext)} className="h-9 px-3 rounded-xl bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100 transition-colors flex items-center gap-1.5 text-xs font-bold shadow-sm active:scale-95" aria-label="Ver historial">
                            <History className="w-4 h-4" />Historial
                        </button>
                    ) : null}
                    <MenuMas tema="claro" etiqueta="Más acciones del extintor" acciones={[
                        { label: "Ver historial", icono: History, onClick: () => onVerHistorial?.(ext), oculto: !onVerHistorial || !onEditar },
                        { label: "Ubicar en el mapa", icono: MapPin, onClick: () => onUbicar?.(ext), oculto: !onUbicar },
                        { label: "Trasladar de sede", icono: ArrowRightLeft, onClick: () => onTrasladar?.(ext), oculto: !onTrasladar },
                        { label: esHistorial ? "Quitar del servicio" : "Eliminar extintor", icono: Trash2, onClick: () => onEliminar?.(ext), oculto: !onEliminar, peligro: true },
                    ]} />
                </div>
            </div>

            <div className="px-5 py-5 flex flex-col gap-3 flex-1">
                {incompleto && (
                    <div className="flex flex-col gap-1.5 px-3 py-2.5 rounded-xl bg-amber-50 border-2 border-amber-300 text-amber-800">
                        <span className="text-xs font-black uppercase tracking-wider">Falta completar</span>
                        <div className="flex flex-wrap gap-1">
                            {camposFaltantes.map((c) => (
                                <span key={c} className="px-2 py-0.5 rounded-md bg-amber-200/70 text-[11px] font-black">{c}</span>
                            ))}
                        </div>
                    </div>
                )}
                {phVencida(ext) ? (
                    <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px] font-bold">
                        <CircleAlert className="w-4 h-4 shrink-0" />
                        <span className="leading-snug">Prueba hidrostática vencida — realizar urgentemente</span>
                    </div>
                ) : phVenceEsteAnio(ext) && (
                    <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold">
                        <TriangleAlert className="w-4 h-4 shrink-0" />
                        <span className="leading-snug">Debe realizarse la prueba hidrostática este año</span>
                    </div>
                )}
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                    <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Marca</span>
                        <span className="font-bold text-zinc-800 text-sm truncate">{sinDefinir(ext.marca) ? <SinDefinir /> : ext.marca}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Agente</span>
                        <span className="font-bold text-zinc-800 text-sm truncate">{sinDefinir(ext.agenteExtintor) ? <SinDefinir /> : ext.agenteExtintor}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Peso</span>
                        <span className="font-black text-zinc-800 text-sm">{ext.peso ? `${ext.peso} ${ext.unidadPeso}` : <SinDefinir />}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Estado</span>
                        {sinDefinir(ext.estadoExtintor) ? (
                            <span className="inline-flex items-center gap-1 w-fit font-black text-[11px] px-2 py-0.5 rounded-md border truncate bg-amber-50 text-amber-700 border-amber-200"><TriangleAlert className="w-3 h-3" />Sin definir</span>
                        ) : (
                            <span className={`inline-block w-fit font-black text-[11px] px-2 py-0.5 rounded-md border truncate ${ESTADO_BADGE[ext.estadoExtintor] || "bg-zinc-50 text-zinc-500 border-zinc-200"}`}>
                                {ext.estadoExtintor}
                            </span>
                        )}
                    </div>
                    {hasSedes && (
                        <div className={`flex flex-col gap-0.5 ${ext.area ? "" : "col-span-2"}`}>
                            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Sede</span>
                            <span className="font-bold text-zinc-800 text-sm truncate">{ext.sedeId ? ((sedeNameById || {})[ext.sedeId] || "—") : "Sin sede"}</span>
                        </div>
                    )}
                    {ext.area && (
                        <div className={`flex flex-col gap-0.5 ${hasSedes ? "" : "col-span-2"}`}>
                            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Área</span>
                            <span className="w-fit max-w-full font-black text-[11px] px-2 py-0.5 rounded-md border truncate bg-sky-50 text-sky-700 border-sky-200">{ext.area}</span>
                        </div>
                    )}
                    {ext.motivoBaja && (
                        <div className="flex flex-col gap-0.5 col-span-2">
                            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Motivo Baja</span>
                            <span className="font-bold text-red-700 text-sm truncate">{ext.motivoBaja}</span>
                        </div>
                    )}
                    {esHistorial && ext.servicioExtra && (
                        <div className="flex flex-col gap-1 col-span-2">
                            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Servicio Extra</span>
                            <div className="flex flex-wrap gap-1.5">
                                {ext.servicioExtra.split(",").map(s => s.trim()).filter(Boolean).map((s) => (
                                    <span key={s} className="bg-purple-50 text-purple-700 text-xs font-black px-2.5 py-1 rounded-md border border-purple-100 inline-flex items-center gap-1"><Sparkles className="w-3 h-3" />{s}</span>
                                ))}
                            </div>
                        </div>
                    )}
                    {esHistorial && componentesInstalados.length > 0 && (
                        <div className="flex flex-col gap-1 col-span-2">
                            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Componentes Instalados</span>
                            <div className="flex flex-wrap gap-1.5">
                                {componentesInstalados.map((k) => (
                                    <span key={k} className="bg-blue-50 text-blue-700 text-xs font-black px-2.5 py-1 rounded-md border border-blue-100 inline-flex items-center gap-1"><Cog className="w-3 h-3" />{COMP_LABELS[k]}</span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-zinc-400 font-semibold">
                    {(ext.fechaFabricacion || datosPHRequeridos) && <span>Fab.: <b className="text-zinc-600">{sinDefinir(ext.fechaFabricacion) ? <SinDefinir /> : ext.fechaFabricacion}</b></span>}
                    {(ext.realizadoPH || datosPHRequeridos) && <span>PH Realiz.: <b className="text-zinc-600">{sinDefinir(ext.realizadoPH) ? <SinDefinir /> : formatRealizadoPH(ext.mesRealizadoPH, ext.realizadoPH)}</b></span>}
                    {(ext.vencimPH || datosPHRequeridos) && <span>PH Venc.: <b className="text-zinc-600">{sinDefinir(ext.vencimPH) ? <SinDefinir /> : formatVencimPH(ext.vencimPH)}</b></span>}
                </div>

                {ext.observaciones && (
                    <div className="flex flex-col gap-1 px-3 py-2 rounded-lg bg-zinc-50 border border-zinc-100">
                        <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Observaciones</span>
                        <span className="text-xs text-zinc-600 leading-snug">{ext.observaciones}</span>
                    </div>
                )}

                {esHistorial && (
                    <>
                        <div className="w-full h-px bg-zinc-100 my-1" />
                        <div className="flex flex-wrap gap-2 mt-auto">
                            {ext.ma === "SI" && <span className="bg-red-50 text-red-700 text-xs font-black px-2.5 py-1 rounded-md border border-red-100 shadow-sm">MA</span>}
                            {ext.recarga && <span className="bg-amber-50 text-amber-700 text-xs font-black px-2.5 py-1 rounded-md border border-amber-100 shadow-sm">RE: {ext.recarga}</span>}
                            {ext.ph === "SI" && <span className="bg-blue-50 text-blue-700 text-xs font-black px-2.5 py-1 rounded-md border border-blue-100 shadow-sm">PH</span>}
                            {!ext.ma && !ext.recarga && !ext.ph && <span className="text-xs font-medium text-zinc-400 italic">Sin servicios registrados</span>}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
