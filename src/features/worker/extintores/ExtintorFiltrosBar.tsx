import { useState, type Dispatch, type SetStateAction } from "react";
import { FilterX, Search, SlidersHorizontal, TriangleAlert, X } from "lucide-react";
import { useTeclaEscape } from "../../../hooks/useTeclaEscape";
import { useBloqueoScroll } from "../../../hooks/useBloqueoScroll";

interface ExtintorFiltrosBarProps {
    search: string;
    setSearch: (v: string) => void;
    fMarca: string;
    setFMarca: (v: string) => void;
    fAgente: string;
    setFAgente: (v: string) => void;
    fPeso: string;
    setFPeso: (v: string) => void;
    fEstado: string;
    setFEstado: (v: string) => void;
    soloIncompletos: boolean;
    setSoloIncompletos: Dispatch<SetStateAction<boolean>>;
    incompletosCount: number;
    marcasDisponibles: string[];
    agentesDisponibles: string[];
    pesosDisponibles: string[];
    estadosDisponibles: string[];
    fSede?: string;
    setFSede?: (v: string) => void;
    fArea?: string;
    setFArea?: (v: string) => void;
    areasDisponibles?: string[];
    sedesFiltroDisponibles?: { value: string; label: string }[];
}

export default function ExtintorFiltrosBar({
    search, setSearch,
    fMarca, setFMarca,
    fAgente, setFAgente,
    fPeso, setFPeso,
    fEstado, setFEstado,
    soloIncompletos, setSoloIncompletos,
    incompletosCount,
    marcasDisponibles,
    agentesDisponibles,
    pesosDisponibles,
    estadosDisponibles,
    fSede,
    setFSede,
    sedesFiltroDisponibles,
    fArea,
    setFArea,
    areasDisponibles,
}: ExtintorFiltrosBarProps) {
    const [hojaAbierta, setHojaAbierta] = useState(false);
    useTeclaEscape(hojaAbierta, () => setHojaAbierta(false));
    useBloqueoScroll(hojaAbierta);
    const nombreSede = (v?: string) => sedesFiltroDisponibles?.find((x) => x.value === v)?.label || v;
    const activos = [
        fMarca && { etiqueta: fMarca, quitar: () => setFMarca("") },
        fAgente && { etiqueta: fAgente, quitar: () => setFAgente("") },
        fPeso && { etiqueta: fPeso, quitar: () => setFPeso("") },
        fEstado && { etiqueta: fEstado, quitar: () => setFEstado("") },
        fSede && setFSede && { etiqueta: `Sede: ${nombreSede(fSede)}`, quitar: () => setFSede("") },
        fArea && setFArea && { etiqueta: `Área: ${fArea}`, quitar: () => setFArea("") },
    ].filter(Boolean) as { etiqueta: string; quitar: () => void }[];
    const selects = (
        <>
                <select value={fMarca} onChange={(e) => setFMarca(e.target.value)} className="border-2 border-zinc-200 rounded-xl px-3 py-3 md:py-2 text-sm md:text-xs font-bold text-zinc-700 bg-zinc-50 focus:outline-none focus:border-red-600">
                    <option value="">Marca (todas)</option>
                    {marcasDisponibles.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <select value={fAgente} onChange={(e) => setFAgente(e.target.value)} className="border-2 border-zinc-200 rounded-xl px-3 py-3 md:py-2 text-sm md:text-xs font-bold text-zinc-700 bg-zinc-50 focus:outline-none focus:border-red-600">
                    <option value="">Agente (todos)</option>
                    {agentesDisponibles.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
                <select value={fPeso} onChange={(e) => setFPeso(e.target.value)} className="border-2 border-zinc-200 rounded-xl px-3 py-3 md:py-2 text-sm md:text-xs font-bold text-zinc-700 bg-zinc-50 focus:outline-none focus:border-red-600">
                    <option value="">Peso (todos)</option>
                    {pesosDisponibles.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <select value={fEstado} onChange={(e) => setFEstado(e.target.value)} className="border-2 border-zinc-200 rounded-xl px-3 py-3 md:py-2 text-sm md:text-xs font-bold text-zinc-700 bg-zinc-50 focus:outline-none focus:border-red-600">
                    <option value="">Estado (todos)</option>
                    {estadosDisponibles.map((es) => <option key={es} value={es}>{es}</option>)}
                </select>
                {setFSede && sedesFiltroDisponibles && sedesFiltroDisponibles.length > 0 && (
                    <select value={fSede || ""} onChange={(e) => setFSede(e.target.value)} className="border-2 border-zinc-200 rounded-xl px-3 py-3 md:py-2 text-sm md:text-xs font-bold text-zinc-700 bg-zinc-50 focus:outline-none focus:border-red-600">
                        <option value="">Sede (todas)</option>
                        {sedesFiltroDisponibles.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                )}
                {setFArea && areasDisponibles && (areasDisponibles.length > 0 || fArea) && (
                    <select value={fArea || ""} onChange={(e) => setFArea(e.target.value)} className="border-2 border-zinc-200 rounded-xl px-3 py-3 md:py-2 text-sm md:text-xs font-bold text-zinc-700 bg-zinc-50 focus:outline-none focus:border-red-600">
                        <option value="">Área (todas)</option>
                        {areasDisponibles.map((a) => <option key={a} value={a}>{a}</option>)}
                    </select>
                )}
        </>
    );
    return (
        <div className="flex flex-col gap-3 p-4 bg-white border border-zinc-200/80 rounded-2xl shadow-sm">
            <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={areasDisponibles?.length ? "Buscar por N° Serie, N° Interno o área..." : "Buscar por N° Serie o N° Interno..."}
                    className="w-full border-2 border-zinc-200 rounded-xl pl-9 pr-10 py-2.5 text-sm font-bold text-zinc-800 bg-zinc-50 placeholder-zinc-400 focus:outline-none focus:border-red-600 focus:bg-white focus:ring-4 focus:ring-red-600/10 transition-all"
                />
                {search && (
                    <button type="button" onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-200" aria-label="Limpiar búsqueda">
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>
            {/* Celular: un botón «Filtros» abre una hoja desde abajo. PC/tablet: los filtros a la vista. */}
            <div className="flex items-center gap-2 md:hidden">
                <button type="button" onClick={() => setHojaAbierta(true)} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 text-sm font-bold ${activos.length ? "border-red-600 bg-red-50 text-red-700" : "border-zinc-200 bg-zinc-50 text-zinc-700"}`}>
                    <SlidersHorizontal className="w-4 h-4" />Filtros{activos.length ? ` (${activos.length})` : ""}
                </button>
            </div>
            {activos.length > 0 && (
                <div className="flex flex-wrap gap-1.5 md:hidden">
                    {activos.map((a) => (
                        <button key={a.etiqueta} type="button" onClick={a.quitar} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-100 text-xs font-bold text-zinc-700" aria-label={`Quitar filtro ${a.etiqueta}`}>
                            {a.etiqueta}<X className="w-3.5 h-3.5" />
                        </button>
                    ))}
                </div>
            )}
            <div className="hidden md:grid grid-cols-4 gap-2">
                {selects}
            </div>
            {hojaAbierta && (
                <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end bg-black/40" onClick={() => setHojaAbierta(false)} role="presentation">
                    <div role="dialog" aria-modal="true" aria-label="Filtros" onClick={(e) => e.stopPropagation()} className="bg-white rounded-t-3xl p-5 pb-8 flex flex-col gap-3 max-h-[85dvh] overflow-y-auto shadow-2xl">
                        <div className="flex items-center justify-between">
                            <p className="text-base font-black text-zinc-800">Filtrar extintores</p>
                            <button type="button" onClick={() => setHojaAbierta(false)} className="w-9 h-9 rounded-full bg-zinc-100 flex items-center justify-center" aria-label="Cerrar"><X className="w-4 h-4" /></button>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5">{selects}</div>
                        <button type="button" onClick={() => setHojaAbierta(false)} className="mt-2 py-3.5 rounded-xl bg-red-700 text-white font-black text-sm">Ver resultados</button>
                    </div>
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
                {incompletosCount > 0 && (
                    <button
                        type="button"
                        onClick={() => setSoloIncompletos((v) => {
                            const next = !v;
                            if (next) { setFMarca(""); setFAgente(""); setFPeso(""); setFEstado(""); setFSede?.(""); setFArea?.(""); }
                            return next;
                        })}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border-2 transition-all active:scale-95 ${soloIncompletos ? "bg-amber-400 border-amber-500 text-amber-950" : "bg-amber-50 border-amber-300 text-amber-700"}`}
                    >
                        <TriangleAlert className="w-3.5 h-3.5" />
                        Solo incompletos ({incompletosCount})
                    </button>
                )}
                {(fMarca || fAgente || fPeso || fEstado || fSede || fArea || soloIncompletos) && (
                    <button
                        type="button"
                        onClick={() => { setFMarca(""); setFAgente(""); setFPeso(""); setFEstado(""); setFSede?.(""); setFArea?.(""); setSoloIncompletos(false); }}
                        className="flex items-center gap-1 text-xs font-bold text-red-600 hover:text-red-700 px-1"
                    >
                        <FilterX className="w-3.5 h-3.5" />
                        Limpiar filtros
                    </button>
                )}
            </div>
        </div>
    );
}
