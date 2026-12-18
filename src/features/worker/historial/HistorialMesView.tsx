import { useState } from "react";
import { Building, CalendarDays, ChevronRight, FolderClock, History, Plus } from "lucide-react";
import { MESES } from "../../../constants";
import type { Servicio } from "../../../types";
import { ordinalServicio } from "../../../utils/historial";

interface HistorialMesViewProps {
    anio: number;
    mes: number;
    servicios: Servicio[];
    savingServicio: boolean;
    onCrear: (fechaRetiro: string, fechaEntrega: string) => void;
    onSelectServicio: (id: string) => void;
    sedeNameById?: Record<string, string>;
}

export default function HistorialMesView({ anio, mes, servicios, savingServicio, onCrear, onSelectServicio, sedeNameById }: HistorialMesViewProps) {
    const mesLabel = MESES.find((m) => parseInt(m.value) === mes)?.label || "";
    const pad2 = (n: number) => String(n).padStart(2, "0");
    const hoy = new Date();
    const diaDefault = hoy.getFullYear() === anio && hoy.getMonth() + 1 === mes ? hoy.getDate() : 1;
    const fechaDefault = `${anio}-${pad2(mes)}-${pad2(diaDefault)}`;

    // Antes de crear el servicio se confirma la fecha: un toque por error ya no deja un servicio vacío.
    const [confirmando, setConfirmando] = useState(false);
    const [fecha, setFecha] = useState(fechaDefault);
    const fechaValida = fecha.startsWith(`${anio}-${pad2(mes)}-`);

    const registros = servicios
        .filter((s) => s.fechaRetiro?.startsWith(`${anio}-${pad2(mes)}`))
        .sort((a, b) => (a.secuencia ?? 0) - (b.secuencia ?? 0));

    return (
        <div className="scroll-area h-full overflow-y-auto p-4 md:p-8 flex flex-col gap-5 max-w-3xl mx-auto w-full">
            <div className="flex items-center justify-between">
                <h2 className="text-xl md:text-2xl font-black text-zinc-800 flex items-center gap-2"><History className="w-6 h-6 text-red-600" />{mesLabel} {anio}</h2>
                <button
                    onClick={() => { setFecha(fechaDefault); setConfirmando(true); }}
                    disabled={savingServicio || !!sedeNameById || confirmando}
                    title={sedeNameById ? "Los servicios nuevos se registran dentro de una sede" : undefined}
                    className="px-4 py-2.5 rounded-xl bg-red-700 text-white font-bold text-sm hover:bg-red-600 shadow-md active:scale-95 transition-all disabled:opacity-50 flex items-center gap-1.5"
                >
                    <Plus className="w-4 h-4" /> Nuevo servicio
                </button>
            </div>

            {confirmando && (
                <div className="flex flex-col gap-3 p-4 rounded-2xl bg-white border-2 border-red-200 shadow-sm">
                    <p className="text-sm font-black text-zinc-800">Nuevo servicio de {mesLabel} {anio}</p>
                    <label className="flex flex-col gap-1.5 text-xs font-bold text-zinc-600">
                        <span className="flex items-center gap-1.5"><CalendarDays className="w-4 h-4" />Fecha de retiro</span>
                        <input type="date" value={fecha} min={`${anio}-${pad2(mes)}-01`} max={`${anio}-${pad2(mes)}-${pad2(new Date(anio, mes, 0).getDate())}`} onChange={(e) => setFecha(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border-2 border-zinc-200 bg-white text-base font-bold text-zinc-800 focus:border-red-500 focus:outline-none" />
                    </label>
                    {!fechaValida && <p className="text-xs font-bold text-amber-700">La fecha debe ser de {mesLabel} {anio}.</p>}
                    <div className="flex gap-2">
                        <button onClick={() => setConfirmando(false)} className="flex-1 py-3 rounded-xl bg-zinc-100 text-zinc-700 font-bold text-sm">Cancelar</button>
                        <button onClick={() => { setConfirmando(false); onCrear(fecha, fecha); }} disabled={!fechaValida || savingServicio}
                            className="flex-1 py-3 rounded-xl bg-red-700 text-white font-black text-sm disabled:opacity-50">Crear servicio</button>
                    </div>
                </div>
            )}

            {registros.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 py-16 text-zinc-400 bg-white/60 border-2 border-dashed border-zinc-200 rounded-3xl">
                    <History className="w-12 h-12 text-zinc-300" strokeWidth={1.5} />
                    <p className="text-sm font-bold text-zinc-500">Sin servicios en {mesLabel}</p>
                </div>
            ) : (
                <div className="flex flex-col gap-2.5">
                    {registros.map((s, index) => (
                        <button
                            key={s.id}
                            onClick={() => onSelectServicio(s.id)}
                            className="flex items-center justify-between p-4 bg-white border border-zinc-200 rounded-2xl text-left hover:border-red-300 transition-all"
                        >
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <p className="text-sm font-bold text-zinc-800">{ordinalServicio(index + 1)} Servicio de {mesLabel} {anio}</p>
                                    {sedeNameById && (
                                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-black uppercase tracking-wide border ${s.sedeId ? "bg-zinc-100 border-zinc-200 text-zinc-500" : "bg-sky-50 border-sky-200 text-sky-600"}`}>
                                            {s.sedeId ? <Building className="w-3 h-3" /> : <FolderClock className="w-3 h-3" />}
                                            {s.sedeId ? (sedeNameById[s.sedeId] || "Sede") : "Sin sede"}
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs text-zinc-500 mt-0.5">{s.extintorUids.length} extintor{s.extintorUids.length === 1 ? "" : "es"}</p>
                            </div>
                            <ChevronRight className="w-5 h-5 text-zinc-400 shrink-0" />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
