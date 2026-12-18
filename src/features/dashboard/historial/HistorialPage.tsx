import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Combine, FolderClock, History } from "lucide-react";
import { MESES } from "../../../constants";
import { useEmpresaScope } from "../empresas/EmpresaScopeContext";
import { useServicios } from "../../../hooks/useServicios";
import { anioFromFecha, mesFromFecha } from "../../../utils/fechas";
import FusionServiciosModal from "./FusionServiciosModal";

const ANIO_DEFAULT = new Date().getFullYear();

export default function HistorialPage() {
  const scope = useEmpresaScope() as any;
  const { selectedEmpresa, activeSede, socket, sedes, role } = scope;
  const [fusionModal, setFusionModal] = useState(false);
  const puedeUnificar = role === "admin" || role === "boss";

  const { servicios } = useServicios(socket, selectedEmpresa?.id, activeSede?.id ?? null);

  const [searchParams, setSearchParams] = useSearchParams();
  const anio = parseInt(searchParams.get("anio") || "") || ANIO_DEFAULT;
  const setAnio = (valor: number) => setSearchParams(valor === ANIO_DEFAULT ? {} : { anio: String(valor) }, { replace: true });

  const esHistorialPreviAsedes = !activeSede && sedes.sedes.length > 0;

  const aniosDisponibles = [...new Set([ANIO_DEFAULT, ...servicios.map((s: any) => anioFromFecha(s.fechaRetiro)).filter((y: number | null): y is number => y !== null)])]
    .sort((a, b) => b - a);

  const serviciosDelAnio = servicios.filter((s: any) => anioFromFecha(s.fechaRetiro) === anio);

  const countByMes: Record<number, number> = {};
  serviciosDelAnio.forEach((s: any) => {
    const m = mesFromFecha(s.fechaRetiro);
    if (m) countByMes[m] = (countByMes[m] || 0) + 1;
  });

  return (
    <div className="flex flex-col gap-6">
      {esHistorialPreviAsedes && (
        <div className="flex items-start gap-2.5 bg-sky-950/20 px-4 py-3 rounded-xl border border-sky-900/40">
          <FolderClock className="w-4 h-4 shrink-0 text-sky-400" />
          <p className="text-[11px] text-sky-300 leading-relaxed">
            Este historial corresponde a los servicios registrados <span className="font-bold">antes de que la empresa tuviera sedes</span>. No se muestra dentro de ninguna sede específica.
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4 px-1">
        <h3 className="text-xl font-black text-white flex items-center gap-3">
          {esHistorialPreviAsedes ? <FolderClock className="w-5 h-5 text-red-500" /> : <History className="w-5 h-5 text-red-500" />}
          {esHistorialPreviAsedes ? "Historial sin sede" : "Historial de servicios"}
        </h3>
        <div className="flex items-center gap-3">
          {puedeUnificar && servicios.length > 1 && (
            <button
              onClick={() => setFusionModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-sm font-bold text-zinc-200 transition-all active:scale-95"
            >
              <Combine className="w-4 h-4" />Unificar servicios
            </button>
          )}
          <span className="text-xs font-bold text-zinc-500">{serviciosDelAnio.length} registro{serviciosDelAnio.length === 1 ? "" : "s"} en {anio}</span>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Año</span>
            <select
              value={anio}
              onChange={(e) => setAnio(parseInt(e.target.value))}
              className="rounded-xl px-3.5 py-2 text-sm font-bold border border-zinc-800 bg-zinc-950 text-white focus:outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-600 cursor-pointer"
            >
              {aniosDisponibles.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {MESES.map((m) => {
          const count = countByMes[parseInt(m.value)] || 0;
          const hasRecord = count > 0;
          return (
            <Link
              key={m.value}
              to={`${anio}/${m.label.toLowerCase()}`}
              className={`flex flex-col gap-3 p-5 rounded-2xl border transition-all hover:-translate-y-1 ${
                hasRecord
                  ? "bg-red-950/20 border-red-900/40 hover:border-red-700 hover:shadow-xl hover:shadow-red-900/10"
                  : "bg-zinc-900/20 border-zinc-800/50 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-lg font-black ${hasRecord ? "text-white" : "text-zinc-500"}`}>{m.label}</span>
                <span className={`w-2.5 h-2.5 rounded-full ${hasRecord ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" : "bg-zinc-700"}`} />
              </div>
              {hasRecord ? (
                <span className="text-xs font-bold text-red-400">
                  {count} servicio{count === 1 ? "" : "s"}
                </span>
              ) : (
                <span className="text-xs font-medium text-zinc-500">Sin registros</span>
              )}
            </Link>
          );
        })}
      </div>
      {puedeUnificar && (
        <FusionServiciosModal isOpen={fusionModal} onClose={() => setFusionModal(false)} socket={socket} empresaId={selectedEmpresa?.id} sedeId={activeSede?.id ?? null} servicios={servicios} />
      )}
    </div>
  );
}
