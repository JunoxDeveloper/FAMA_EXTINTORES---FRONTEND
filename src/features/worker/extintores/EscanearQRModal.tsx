import { useEffect, useState } from "react";
import type { Socket } from "socket.io-client";
import { Building, History, Link2, MapPin, Plus, ScanQrCode, TriangleAlert, X } from "lucide-react";
import type { Extintor, Servicio, TrasladoSede } from "../../../types";
import ExtintorCard from "./ExtintorCard";
import ExtintorHistorialModal from "./ExtintorHistorialModal";
import { useTeclaEscape } from "../../../hooks/useTeclaEscape";
import { useBloqueoScroll } from "../../../hooks/useBloqueoScroll";
import { useLectorQR } from "./useLectorQR";
import { rastreoUbicacion } from "../ubicacion/rastreoUbicacion";
import { useRastreoUbicacion } from "../ubicacion/useUbicacion";
import { formatearPrecision } from "../../../utils/geo";

export type ResultadoScan = {
    extintor: Extintor;
    empresa: { id: string; razonSocial: string };
    sede: { id: string; nombre: string } | null;
    servicios: Servicio[];
    traslados: TrasladoSede[];
};

interface Props {
    isOpen: boolean;
    socket: Socket | null;
    onClose: () => void;
    onAsociar?: (r: ResultadoScan) => void;
    onCrearServicio?: (r: ResultadoScan) => void;
    onIrAlServicio?: (r: ResultadoScan, servicio: Servicio) => void;
    scopeEmpresaId?: string;
    scopeSedeId?: string | null;
    onAsociarDirecto?: (r: ResultadoScan) => void;
}

export default function EscanearQRModal({
    isOpen, socket, onClose, onAsociar, onCrearServicio, onIrAlServicio,
    scopeEmpresaId, scopeSedeId, onAsociarDirecto,
}: Props) {
    const [error, setError] = useState<string | null>(null);
    const [buscando, setBuscando] = useState(false);
    const [resultado, setResultado] = useState<ResultadoScan | null>(null);
    const [historialAbierto, setHistorialAbierto] = useState(false);

    const escaneoAcotado = scopeEmpresaId !== undefined;
    const rastreo = useRastreoUbicacion();

    const buscarExtintor = (uid: string) => {
        if (!socket) return;
        lector.detener();
        setBuscando(true);
        socket.emit("extintor:scan", { uid }, (res: any) => {
            setBuscando(false);
            if (!res?.success) {
                setError(res?.error || "Extintor no encontrado");
                return;
            }
            setResultado(res);
            if (res.extintor?.uid) rastreoUbicacion.alEscanear(res.extintor.uid);
            if (escaneoAcotado) {
                if (res.empresa.id !== scopeEmpresaId) {
                    setError("Este extintor pertenece a otra Empresa. No puede asociarse desde aquí.");
                    return;
                }
                if ((res.sede?.id ?? null) !== (scopeSedeId ?? null)) {
                    setError("Este extintor pertenece a otra Sede. No puede asociarse desde aquí.");
                    return;
                }
                if (res.extintor.estadoExtintor === "De Baja") {
                    setError("Este extintor está De Baja y no puede asociarse a un servicio.");
                    return;
                }
                onAsociarDirecto?.(res);
                handleClose();
            }
        });
    };

    const lector = useLectorQR((uid) => buscarExtintor(uid));
    const detenerCamara = lector.detener;

    const iniciarCamara = () => {
        setError(null);
        setResultado(null);
        void lector.iniciar();
    };

    useEffect(() => {
        if (isOpen) iniciarCamara();
        else detenerCamara();
        return () => detenerCamara();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    const handleClose = () => {
        detenerCamara();
        setResultado(null);
        setError(null);
        setHistorialAbierto(false);
        onClose();
    };

    useTeclaEscape(isOpen && !historialAbierto, handleClose);
    useBloqueoScroll(isOpen);

    if (!isOpen) return null;

    const bloqueadoPorBaja = resultado?.extintor.estadoExtintor === "De Baja";
    const sedeNameById = resultado?.sede ? { [resultado.sede.id]: resultado.sede.nombre } : {};

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label="Escanear QR">
            <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
                <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between shrink-0">
                    <h3 className="text-base font-black text-zinc-800 flex items-center gap-2"><ScanQrCode className="w-5 h-5 text-red-600" />Escanear QR</h3>
                    <button onClick={handleClose} className="w-8 h-8 rounded-xl bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-500" aria-label="Cerrar"><X className="w-4 h-4" /></button>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {!resultado ? (
                        <div className="flex flex-col gap-3 p-5">
                            <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-zinc-900">
                                <video ref={lector.videoRef} muted playsInline className="w-full h-full object-cover" />
                                <canvas ref={lector.canvasRef} className="hidden" />
                                <div className="absolute inset-8 border-4 border-white/70 rounded-2xl pointer-events-none" />
                            </div>
                            {buscando && <p className="text-sm font-bold text-zinc-500 text-center">Buscando extintor...</p>}
                            {(error || lector.errorCamara) && (
                                <div className="flex flex-col gap-2 items-center">
                                    <p className="text-sm font-bold text-red-600 text-center">{error || lector.errorCamara}</p>
                                    <button onClick={iniciarCamara} className="text-xs font-bold text-red-600 underline">Reintentar</button>
                                </div>
                            )}
                            {!error && !lector.errorCamara && !buscando && <p className="text-xs text-zinc-400 text-center">Apunta la cámara al código QR del extintor</p>}
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4 p-5">
                            <div className="flex flex-col gap-1 px-1">
                                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wide">Empresa</span>
                                <span className="text-sm font-black text-zinc-800">{resultado.empresa.razonSocial}</span>
                                {resultado.sede && (
                                    <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-500"><Building className="w-3.5 h-3.5" />{resultado.sede.nombre}</span>
                                )}
                            </div>

                            <ExtintorCard ext={resultado.extintor} index={0} context="historial" hasSedes={!!resultado.sede} sedeNameById={sedeNameById} />

                            {rastreo.activa && rastreo.uid === resultado.extintor.uid && rastreo.captura.estado !== "sin-permiso" && rastreo.captura.estado !== "no-disponible" && (
                                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-bold text-zinc-600">
                                    <MapPin className={`w-4 h-4 shrink-0 ${rastreo.guardar ? "text-red-600" : "text-zinc-400"}`} />
                                    <span className="flex-1">
                                        {!rastreo.guardar ? "No se guardará la ubicación" : rastreo.captura.lectura ? `Guardando ubicación ${formatearPrecision(rastreo.captura.lectura.precision)}` : "Buscando ubicación…"}
                                    </span>
                                    <button onClick={() => rastreoUbicacion.setGuardar(!rastreo.guardar)} className="text-red-600 underline shrink-0">{rastreo.guardar ? "No estoy junto a él" : "Guardar"}</button>
                                </div>
                            )}

                            {error && (
                                <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                                    <TriangleAlert className="w-4 h-4 shrink-0" />{error}
                                </div>
                            )}

                            <button onClick={() => setHistorialAbierto(true)} className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-sm active:scale-95 transition-all">
                                <History className="w-4 h-4" />Ver Historial Completo
                            </button>

                            {!escaneoAcotado && (
                                <div className="flex flex-col gap-2 pt-1">
                                    {bloqueadoPorBaja ? (
                                        <div className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold text-center">
                                            <TriangleAlert className="w-4 h-4 shrink-0" />Extintor De Baja: solo consulta de información e historial.
                                        </div>
                                    ) : (
                                        <>
                                            {onAsociar && (
                                                <button onClick={() => onAsociar(resultado)} className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-sm active:scale-95 transition-all">
                                                    <Link2 className="w-4 h-4" />Asociar a Servicio Existente
                                                </button>
                                            )}
                                            {onCrearServicio && (
                                                <button onClick={() => onCrearServicio(resultado)} className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-700 hover:bg-red-600 text-white font-bold text-sm active:scale-95 transition-all">
                                                    <Plus className="w-4 h-4" />Crear Nuevo Servicio
                                                </button>
                                            )}
                                        </>
                                    )}
                                </div>
                            )}
                            <button onClick={iniciarCamara} className="text-xs font-bold text-zinc-500 underline self-center">Escanear otro</button>
                        </div>
                    )}
                </div>
            </div>

            {historialAbierto && resultado && (
                <ExtintorHistorialModal
                    extintor={resultado.extintor}
                    servicios={resultado.servicios}
                    traslados={resultado.traslados}
                    sedeNameById={sedeNameById}
                    onClose={() => setHistorialAbierto(false)}
                    onIrAlServicio={onIrAlServicio ? (s) => onIrAlServicio(resultado, s) : undefined}
                />
            )}
        </div>
    );
}
