import { useEffect, useState } from "react";
import { ArrowRightLeft, X } from "lucide-react";
import { useTeclaEscape } from "../../hooks/useTeclaEscape";
import { useBloqueoScroll } from "../../hooks/useBloqueoScroll";

type Props = {
    isOpen: boolean;
    extintorNombre: string;
    sedeOrigenNombre: string;
    sedesDisponibles: { id: string; nombre: string }[];
    onClose: () => void;
    onConfirm: (data: { sedeDestinoId: string; fecha: string; motivo?: string }) => void;
    saving?: boolean;
    /** Tema del modal: oscuro (panel) o claro (app de técnicos). */
    tema?: "oscuro" | "claro";
};

export default function TrasladoSedeModal({ isOpen, extintorNombre, sedeOrigenNombre, sedesDisponibles, onClose, onConfirm, saving, tema = "oscuro" }: Props) {
    const [sedeDestinoId, setSedeDestinoId] = useState("");
    const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
    const [motivo, setMotivo] = useState("");

    useEffect(() => {
        if (!isOpen) return;
        setSedeDestinoId(sedesDisponibles.length === 1 ? sedesDisponibles[0].id : "");
        setFecha(new Date().toISOString().slice(0, 10));
        setMotivo("");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    useTeclaEscape(isOpen && !saving, onClose);
    useBloqueoScroll(isOpen);

    if (!isOpen) return null;

    const handleConfirm = () => {
        if (!sedeDestinoId) return;
        onConfirm({ sedeDestinoId, fecha, motivo: motivo || undefined });
    };

    const claro = tema === "claro";
    const c = {
        panel: claro ? "bg-white border-zinc-200" : "bg-zinc-900 border-zinc-800",
        borde: claro ? "border-zinc-100" : "border-zinc-800",
        titulo: claro ? "text-zinc-900" : "text-white",
        valor: claro ? "text-zinc-800" : "text-zinc-100",
        texto: claro ? "text-zinc-600" : "text-zinc-300",
        etiqueta: claro ? "text-zinc-500" : "text-zinc-500",
        botonIcono: claro ? "bg-zinc-100 hover:bg-zinc-200 text-zinc-500 hover:text-zinc-700" : "bg-zinc-900 hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300",
        campo: claro ? "border-zinc-200 bg-zinc-50 text-zinc-800" : "border-zinc-800 bg-zinc-950 text-white",
        pie: claro ? "bg-zinc-50" : "bg-zinc-900/50",
        cancelar: claro ? "border-zinc-300 text-zinc-700 hover:bg-zinc-100" : "border-zinc-700 text-zinc-300 hover:bg-zinc-800",
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-label="Trasladar extintor de sede">
            <div className={`border rounded-2xl w-full max-w-md shadow-2xl ${c.panel}`}>
                <div className={`px-6 py-4 border-b flex items-center justify-between ${c.borde}`}>
                    <h3 className={`text-lg font-bold flex items-center gap-2 ${c.titulo}`}><ArrowRightLeft className="w-5 h-5 text-amber-500" />Trasladar de Sede</h3>
                    <button onClick={onClose} className={`w-8 h-8 flex items-center justify-center rounded-xl ${c.botonIcono}`} aria-label="Cerrar"><X className="w-4 h-4" /></button>
                </div>

                <div className="px-6 py-5 flex flex-col gap-4">
                    <div className="flex flex-col gap-1">
                        <span className={`text-xs font-bold uppercase tracking-wider ${c.etiqueta}`}>Extintor</span>
                        <span className={`text-sm font-bold ${c.valor}`}>{extintorNombre}</span>
                    </div>

                    <div className="flex flex-col gap-1">
                        <span className={`text-xs font-bold uppercase tracking-wider ${c.etiqueta}`}>Sede actual</span>
                        <span className={`text-sm ${c.texto}`}>{sedeOrigenNombre}</span>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className={`text-xs font-bold uppercase tracking-wider ${c.etiqueta}`}>Sede destino</label>
                        <select
                            value={sedeDestinoId}
                            onChange={(e) => setSedeDestinoId(e.target.value)}
                            className={`rounded-xl px-3.5 py-2.5 text-sm font-bold border focus:outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-600 ${c.campo}`}
                        >
                            <option value="">Seleccionar...</option>
                            {sedesDisponibles.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className={`text-xs font-bold uppercase tracking-wider ${c.etiqueta}`}>Fecha de traslado</label>
                        <input
                            type="date"
                            value={fecha}
                            onChange={(e) => setFecha(e.target.value)}
                            className={`rounded-xl px-3.5 py-2.5 text-sm font-bold border focus:outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-600 ${c.campo}`}
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className={`text-xs font-bold uppercase tracking-wider ${c.etiqueta}`}>Motivo (opcional)</label>
                        <textarea
                            value={motivo}
                            onChange={(e) => setMotivo(e.target.value)}
                            className={`rounded-xl px-3.5 py-2.5 text-sm border resize-none min-h-20 focus:outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-600 ${c.campo}`}
                        />
                    </div>
                </div>

                <div className={`px-6 py-4 border-t flex gap-3 justify-end ${c.borde} ${c.pie}`}>
                    <button onClick={onClose} className={`px-5 py-2.5 rounded-xl border text-sm font-semibold ${c.cancelar}`}>Cancelar</button>
                    <button onClick={handleConfirm} disabled={!sedeDestinoId || saving} className="px-6 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 text-sm font-bold text-white disabled:opacity-50">
                        {saving ? "Trasladando..." : "Trasladar"}
                    </button>
                </div>
            </div>
        </div>
    );
}
