import { useState } from "react";
import { areasDe } from "../../../components/extintores/CampoArea";
import toast from "react-hot-toast";
import { ArrowDownUp, ArrowRightLeft, Building, ChartColumn, ChevronDown, ChevronUp, Camera, Columns3, Download, Flame, FireExtinguisher, History, ListOrdered, LoaderCircle, Pencil, Plus, Scale, Tags, Trash2, TriangleAlert } from "lucide-react";
import MenuMas from "../../../components/ui/MenuMas";
import FichaExtintor from "./FichaExtintor";
import { usePreferenciaLocal } from "../../../hooks/usePreferenciaLocal";
import { COMP_LABELS } from "../../../constants";
import { estadoColor, serviceBadge } from "../../../utils/estadosExtintor";
import { formatRealizadoPH, formatVencimPH } from "../../../utils/pruebaHidrostatica";
import { computeBaseMetrics, getDuplicateSets, getPesoEntriesWithAgents } from "../../../utils/metricasExtintores";
import { FilterSelect, MetricPanel, ComponentDots } from "../components/PanelUI";
import ExtintorModal from "./ExtintorModal";
import ObservacionModal from "./ObservacionModal";
import EvidenciaModal from "./EvidenciaModal";
import OrdenPersonalizadoModal from "./OrdenPersonalizadoModal";
import HistorialExtintorModal from "./HistorialExtintorModal";
import TrasladoSedeModal from "../../../components/extintores/TrasladoSedeModal";
import StickersModal from "./StickersModal";
import { useEmpresaScope } from "../empresas/EmpresaScopeContext";
import { useFiltrosDashboard } from "../hooks/useFiltrosDashboard";
import { useServiciosExtintor } from "../../../hooks/useServicios";
import { useTraslados } from "../../../hooks/useTraslados";
import type { Extintor } from "../../../types";

interface TablaExtintoresPanelProps {
    variant: "resumen" | "historial";
    onExportExcel?: () => void;
    exporting?: boolean;
    onWhatsapp?: () => void;
    hasWhatsapp?: boolean;
    extintoresOverride?: Extintor[];
}

export default function TablaExtintoresPanel({ variant, onExportExcel, exporting, extintoresOverride }: TablaExtintoresPanelProps) {
    const scope = useEmpresaScope();
    const {
        showMetrics, setShowMetrics, obsModal, setObsModal, evidencia,
        activeSede, extintores: scopeExtintores,
    } = scope as any;

    const baseExtintoresRaw: Extintor[] = extintoresOverride ?? scopeExtintores;

    const baseExtintores: Extintor[] = Array.from(
        new Map(baseExtintoresRaw.map((e) => [e.uid, e])).values()
    );

    const [historialExtintor, setHistorialExtintor] = useState<Extintor | null>(null);
    const [trasladoExtintor, setTrasladoExtintor] = useState<Extintor | null>(null);
    const [stickersModal, setStickersModal] = useState(false);
    // Ficha lateral: se abre al pulsar una fila.
    const [ficha, setFicha] = useState<{ ext: Extintor; numero: number } | null>(null);
    // Columnas opcionales (las poco usadas empiezan ocultas). Se recuerda por navegador.
    const [columnas, setColumnas] = usePreferenciaLocal<Record<string, boolean>>("fama_tabla_columnas", {});
    const COLUMNAS_OPCIONALES: { clave: string; label: string; porDefecto: boolean; soloServicio?: boolean }[] = [
        { clave: "fab", label: "Año de fabricación", porDefecto: false },
        { clave: "phRealiz", label: "Prueba hidrostática realizada", porDefecto: false },
        { clave: "phVenc", label: "Vence prueba hidrostática", porDefecto: true },
        { clave: "servicio", label: "Servicio aplicado", porDefecto: true, soloServicio: true },
        { clave: "comp", label: "Componentes nuevos", porDefecto: true, soloServicio: true },
        { clave: "servExtra", label: "Servicios extra", porDefecto: false, soloServicio: true },
        { clave: "motivoBaja", label: "Motivo de baja", porDefecto: false },
        { clave: "obs", label: "Observaciones", porDefecto: true },
    ];
    const [menuColumnas, setMenuColumnas] = useState(false);
    const { servicios: historialCompletoExtintor } = useServiciosExtintor(scope.socket, scope.selectedEmpresa?.id, historialExtintor?.uid);
    const traslados = useTraslados(scope.socket, historialExtintor?.uid);
    const trasladoDestino = useTraslados(scope.socket, trasladoExtintor?.uid);

    const {
        estadoCounts, marcaCounts, agenteCounts, pesoCounts, pesoAgentBreakdown, serviceCounts, compCounts,
    } = computeBaseMetrics(baseExtintores);
    const { duplicateSeries, duplicateInternos } = getDuplicateSets(baseExtintores);

    const sedesList = scope.sedes.sedes as any[];
    const hasSedes = sedesList.length > 0;

    const showSedeExtras = variant === "resumen" && !activeSede && hasSedes;
    const sedeNameById: Record<string, string> = Object.fromEntries(sedesList.map((s) => [s.id, s.nombre]));
    const rutaBaseDeSede = (sedeId: string | null) => {
        const sedeSlug = sedeId ? sedesList.find((s) => s.id === sedeId)?.slug : null;
        return sedeSlug ? `/dashboard/${scope.selectedEmpresa?.slug}/sedes/${sedeSlug}` : `/dashboard/${scope.selectedEmpresa?.slug}`;
    };

    const isScopedToRegistro = !!extintoresOverride;
    const {
        customWeightOrder, customEstadoOrder, customAgenteOrder, customSedeOrder,
        setCustomWeightOrder, setCustomEstadoOrder, setCustomAgenteOrder, setCustomSedeOrder,
        weightOrderModal, setWeightOrderModal, estadoOrderModal, setEstadoOrderModal, agenteOrderModal, setAgenteOrderModal, sedeOrderModal, setSedeOrderModal, persistOrders,
    } = isScopedToRegistro ? scope.customOrdersServicio : scope.customOrders;

    const pesoEntriesWithAgents = getPesoEntriesWithAgents(pesoCounts, pesoAgentBreakdown, customWeightOrder);

    const filters = useFiltrosDashboard([], baseExtintores, customWeightOrder, customEstadoOrder, customAgenteOrder, customSedeOrder, sedeNameById);
    const {
        fMarca, setFMarca, fAgente, setFAgente, fEstado, setFEstado, fPeso, setFPeso,
        fServicio, setFServicio, fComponente, setFComponente, fSede, setFSede,
        fArea, setFArea, areasDisponibles,
        filteredExt, sortedExt, totalExtintores, hasFilters,
    } = filters;

    // Si una columna opcional está vacía en todos los extintores visibles, se oculta sola
    // (salvo que la hayas activado tú en «Columnas»). Así no se llena la tabla de «—».
    const conDatos: Record<string, boolean> = {
        fab: filteredExt.some((e) => e.fechaFabricacion),
        phRealiz: filteredExt.some((e) => e.realizadoPH || e.mesRealizadoPH),
        phVenc: filteredExt.some((e) => e.vencimPH),
        servicio: filteredExt.some((e) => e.ma || e.recarga || e.ph),
        comp: filteredExt.some((e: any) => ["valvula", "manguera", "manometro", "tobera"].some((k) => e[k] === "SI" || e[k] === true)),
        servExtra: filteredExt.some((e) => e.servicioExtra),
        motivoBaja: filteredExt.some((e) => e.motivoBaja),
        obs: filteredExt.some((e) => e.observaciones),
    };
    const ver = (clave: string) => columnas[clave] ?? ((COLUMNAS_OPCIONALES.find((c) => c.clave === clave)?.porDefecto ?? true) && conDatos[clave] !== false);

    const {
        extintorModal, setExtintorModal, extintorForm, setExtintorForm, editingRowIndex, saving,
        openAddExtintor, openEditExtintor, saveExtintor, deleteExtintor,
        coincidencias, usarExtintorExistente, cerrarAvisoDuplicado, confirmarYGuardar,
    } = scope.extintorForm;
    const { MARCAS, AGENTES, RECARGAS, MOTIVOS_BAJA, SERVICIOS_EXTRA } = scope.catalogLists;

    const handleOpenAddExtintor = () => {
        openAddExtintor();
        if (activeSede) setExtintorForm((p: any) => ({ ...p, sedeId: activeSede.id }));
    };

    const handleUsarExtintorExistente = (rowIndex: number) => {
        const ext = baseExtintores.find((e) => e.rowIndex === rowIndex);
        if (ext) usarExtintorExistente(ext);
        else cerrarAvisoDuplicado();
    };

    const sinSedeCount = scopeExtintores.filter((e: any) => !e.sedeId).length;
    const sedeDistribution: [string, number][] = showSedeExtras
        ? [
            ...sedesList.map((s) => [s.nombre, scopeExtintores.filter((e: any) => e.sedeId === s.id).length] as [string, number]),
            ...(sinSedeCount > 0 ? [["Sin sede", sinSedeCount] as [string, number]] : []),
        ]
        : [];

    return (
        <div className="flex flex-col gap-6">
            {/* Tabla de extintores */}
            <div className="bg-zinc-900/40 border border-zinc-800/60 rounded-3xl overflow-hidden shadow-xl">
                <div className="px-6 py-5 border-b border-zinc-800/60 bg-zinc-950/30">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                        <h3 className="text-xl font-black text-white flex items-center gap-3">
                            <FireExtinguisher className="w-5 h-5 text-red-500" />Extintores Registrados
                            <span className="px-3 py-1 rounded-lg bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-300">
                                {hasFilters ? `${filteredExt.length} filtrados de ${totalExtintores}` : `Total: ${totalExtintores}`}
                            </span>
                        </h3>
                        {variant === "historial" && (
                            <button
                                onClick={handleOpenAddExtintor}
                                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-sm font-bold text-white transition-all shadow-[0_0_15px_rgba(220,38,38,0.2)] hover:shadow-[0_0_20px_rgba(220,38,38,0.3)] hover:-translate-y-0.5 active:scale-95 flex items-center gap-2"
                            >
                                <Plus className="w-4 h-4" /> Nuevo extintor
                            </button>
                        )}
                        <div className="flex items-center gap-2 self-start sm:self-auto sm:ml-auto">
                            {variant === "resumen" && onExportExcel && (
                                <button
                                    onClick={onExportExcel}
                                    disabled={exporting}
                                    className="px-4 py-2.5 rounded-xl bg-emerald-950/30 hover:bg-emerald-900/40 text-sm font-bold text-emerald-400 border border-emerald-800/50 transition-all flex items-center gap-2 disabled:opacity-50 hover:shadow-lg hover:shadow-emerald-900/20 active:scale-95"
                                >
                                    {exporting ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                                    {exporting ? "Generando..." : "Exportar Excel"}
                                </button>
                            )}
                            <button
                                onClick={() => setStickersModal(true)}
                                className="px-4 py-2.5 rounded-xl bg-zinc-950/30 hover:bg-zinc-800/60 text-sm font-bold text-zinc-300 border border-zinc-700/60 transition-all flex items-center gap-2 hover:shadow-lg active:scale-95"
                            >
                                <Tags className="w-4 h-4" />Generar Stickers
                            </button>
                        </div>
                    </div>

                    {/* Filtros */}
                    <div className="flex flex-wrap gap-3 items-center bg-zinc-900/50 p-3 rounded-2xl border border-zinc-800/50">
                        <span className="text-xs font-bold text-zinc-500 ml-1 mr-2 uppercase tracking-wider hidden lg:block">Filtros:</span>
                        <FilterSelect label="Marca" value={fMarca} onChange={setFMarca} options={marcaCounts.map(([v]) => v)} />
                        <FilterSelect label="Agente" value={fAgente} onChange={setFAgente} options={agenteCounts.map(([v]) => v)} />
                        <FilterSelect label="Estado" value={fEstado} onChange={setFEstado} options={estadoCounts.map(([v]) => v)} />
                        <FilterSelect
                            label="Peso"
                            value={fPeso}
                            onChange={setFPeso}
                            options={Object.keys(pesoCounts)}
                        />
                        {showSedeExtras && (
                            <FilterSelect
                                label="Sede"
                                value={fSede}
                                onChange={setFSede}
                                options={[
                                    ...sedesList.map((s) => ({ value: s.id, label: s.nombre })),
                                    { value: "__SIN_SEDE__", label: "Sin sede" },
                                ]}
                            />
                        )}
                        {(areasDisponibles.length > 0 || fArea) && (
                            <FilterSelect label="Área" value={fArea} onChange={setFArea} options={areasDisponibles} />
                        )}
                        {variant === "historial" && (
                            <FilterSelect label="Servicio" value={fServicio} onChange={setFServicio} options={["Mantenimiento", "Recarga", "Prueba Hidrostatica"]} />
                        )}
                        {variant === "historial" && (
                            <FilterSelect label="Comp. Nuevo" value={fComponente} onChange={setFComponente}
                                options={[
                                    { value: "valvula", label: "Válvula" },
                                    { value: "manguera", label: "Manguera" },
                                    { value: "manometro", label: "Manómetro" },
                                    { value: "tobera", label: "Tobera" },
                                ]} />
                        )}
                        {hasFilters && (
                            <button
                                onClick={() => {
                                    setFMarca(""); setFAgente(""); setFEstado(""); setFSede(""); setFArea("");
                                    setFServicio(""); setFComponente(""); setFPeso("");
                                }}
                                className="px-3.5 py-2 rounded-xl text-xs font-bold text-red-400 hover:text-red-300 bg-red-950/20 border border-red-900/30 hover:bg-red-900/40 transition-all ml-auto sm:ml-0"
                            >
                                Limpiar
                            </button>
                        )}
                        <div className="flex gap-2 ml-auto flex-wrap">
                            <MenuMas etiqueta="Ordenar la tabla" boton={<span className="px-3.5 py-2 rounded-xl text-xs font-bold text-zinc-200 hover:text-white bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 transition-all flex items-center gap-1.5"><ArrowDownUp className="w-3.5 h-3.5" />Ordenar{[customSedeOrder, customEstadoOrder, customAgenteOrder, customWeightOrder].filter((o) => o.length > 0).length > 0 ? ` (${[customSedeOrder, customEstadoOrder, customAgenteOrder, customWeightOrder].filter((o) => o.length > 0).length} personalizado${[customSedeOrder, customEstadoOrder, customAgenteOrder, customWeightOrder].filter((o) => o.length > 0).length === 1 ? "" : "s"})` : ""}</span>} acciones={[
                                { label: `Orden de sedes${customSedeOrder.length ? ` (${customSedeOrder.length})` : ""}`, icono: Building, onClick: () => setSedeOrderModal(true), oculto: !showSedeExtras },
                                { label: `Orden de estados${customEstadoOrder.length ? ` (${customEstadoOrder.length})` : ""}`, icono: ListOrdered, onClick: () => setEstadoOrderModal(true) },
                                { label: `Orden de tipos de agente${customAgenteOrder.length ? ` (${customAgenteOrder.length})` : ""}`, icono: FireExtinguisher, onClick: () => setAgenteOrderModal(true) },
                                { label: `Orden de pesos${customWeightOrder.length ? ` (${customWeightOrder.length})` : ""}`, icono: Scale, onClick: () => setWeightOrderModal(true) },
                            ]} />
                            <div className="relative">
                                <button onClick={() => setMenuColumnas(!menuColumnas)} aria-expanded={menuColumnas} className="px-3.5 py-2 rounded-xl text-xs font-bold text-zinc-200 hover:text-white bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 transition-all flex items-center gap-1.5">
                                    <Columns3 className="w-3.5 h-3.5" />Columnas
                                </button>
                                {menuColumnas && (
                                    <div className="absolute right-0 z-40 mt-1.5 w-64 rounded-xl border border-zinc-700 bg-zinc-900 p-2 shadow-xl" onMouseLeave={() => setMenuColumnas(false)}>
                                        <p className="px-2 pt-1 pb-2 text-xs text-zinc-400">Las columnas sin datos se ocultan solas. Marca una para verla siempre.</p>
                                        {COLUMNAS_OPCIONALES.filter((c) => !c.soloServicio || variant === "historial").map((c) => (
                                            <label key={c.clave} className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-zinc-800 text-sm font-bold text-zinc-200 cursor-pointer">
                                                <input type="checkbox" className="w-4 h-4 accent-red-600" checked={ver(c.clave)} onChange={(e) => setColumnas({ ...columnas, [c.clave]: e.target.checked })} />{c.label}
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {filteredExt.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-4 py-20 text-zinc-500 bg-zinc-950/20">
                        <FireExtinguisher className="w-16 h-16 text-zinc-600" strokeWidth={1.5} />
                        <p className="text-base font-medium">{hasFilters ? "No hay extintores que coincidan con los filtros aplicados." : "Aún no se han registrado extintores para esta empresa."}</p>
                        {!hasFilters && variant === "historial" && (
                            <button onClick={handleOpenAddExtintor} className="mt-2 text-sm font-bold text-red-400 hover:text-red-300 underline decoration-dotted underline-offset-4 transition-colors">
                                Registrar el primero
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto max-h-[65vh] relative scroll-smooth rounded-b-3xl">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                                    <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">#</th>
                                    <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">N° Serie</th>
                                    <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">N° Interno</th>
                                    <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">Marca</th>
                                    <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">Agente</th>
                                    <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">Peso</th>
                                    <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">Estado</th>
                                    {showSedeExtras && <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">Sede</th>}
                                    {ver("fab") && <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">Fab.</th>}
                                    {ver("phRealiz") && <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]" title="Prueba hidrostática realizada">PH realizada</th>}
                                    {ver("phVenc") && <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]" title="Vencimiento de la prueba hidrostática">Vence PH</th>}
                                    {variant === "historial" && ver("servicio") && <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">Servicio</th>}
                                    {variant === "historial" && ver("comp") && <th className="px-3 py-3 border-b border-zinc-800 min-w-35 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">Comp. nuevos</th>}
                                    {variant === "historial" && ver("servExtra") && <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">Serv. extra</th>}
                                    {ver("motivoBaja") && <th className="px-3 py-3 border-b border-zinc-800 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">Motivo baja</th>}
                                    {ver("obs") && <th className="px-3 py-3 border-b border-zinc-800 max-w-50 sticky top-0 z-20 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]">Observaciones</th>}
                                    <th className="px-3 py-3 border-b border-zinc-800 text-right sticky top-0 right-0 z-30 bg-zinc-950 shadow-[inset_0_-1px_0_#3f3f46]"><span className="sr-only">Acciones</span></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-800/40">
                                {sortedExt.map((ext, i) => {
                                    const badges = serviceBadge(ext.ma, ext.recarga, ext.ph);
                                    const claveSedeExt = ext.sedeId || "__sin_sede__";
                                    const esSerieDuplicada = ext.nSerie && duplicateSeries.has(`${claveSedeExt}|${ext.nSerie.trim()}`);
                                    const esInternoDuplicado = ext.nInterno && duplicateInternos.has(`${claveSedeExt}|${ext.nInterno.trim()}`);
                                    return (
                                        <tr
                                            key={ext.rowIndex}
                                            onClick={(e) => { if ((e.target as HTMLElement).closest("button, a, input, [role=menu]")) return; setFicha({ ext, numero: i + 1 }); }}
                                            title="Ver ficha del extintor"
                                            className={`hover:bg-zinc-800/40 transition-colors group cursor-pointer ${i % 2 === 0 ? "bg-transparent" : "bg-zinc-900/20"}`}
                                        >
                                            <td className="px-3 py-2.5 text-red-500 font-black">
                                                {i + 1}
                                            </td>
                                            <td className={`px-3 py-2.5 transition-colors ${esSerieDuplicada ? "bg-yellow-500/20" : ""}`}>
                                                <span className={`font-bold ${esSerieDuplicada ? "text-yellow-400" : "text-zinc-100"}`} title={esSerieDuplicada ? "Número de Serie duplicado en esta sede" : ""}>
                                                    {esSerieDuplicada && <TriangleAlert className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />}
                                                    {ext.nSerie || "—"}
                                                </span>
                                            </td>
                                            <td className={`px-3 py-2.5 transition-colors ${esInternoDuplicado ? "bg-yellow-500/20" : ""}`}>
                                                <span className={`font-medium ${esInternoDuplicado ? "text-yellow-400" : "text-zinc-400"}`} title={esInternoDuplicado ? "Número Interno duplicado en esta sede" : ""}>
                                                    {esInternoDuplicado && <TriangleAlert className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />}
                                                    {ext.nInterno || "—"}
                                                </span>
                                                {ext.area && <span className="block w-fit mt-1 px-1.5 py-0.5 rounded-md bg-sky-950/40 border border-sky-900/50 text-xs font-bold text-sky-300 whitespace-nowrap" title="Área">{ext.area}</span>}
                                            </td>
                                            <td className="px-3 py-2.5 font-medium text-zinc-300">
                                                {ext.marca || "—"}
                                            </td>
                                            <td className="px-3 py-2.5 font-medium text-zinc-300 whitespace-nowrap">
                                                {ext.agenteExtintor || "—"}
                                            </td>
                                            <td className="px-3 py-2.5 font-bold text-zinc-300 whitespace-nowrap">
                                                {ext.peso ? `${ext.peso} ${ext.unidadPeso}` : "—"}
                                            </td>
                                            <td className="px-3 py-2.5">
                                                <span
                                                    className={`inline-block px-3 py-1 rounded-lg text-[11px] font-bold border shadow-sm ${estadoColor[ext.estadoExtintor] || "bg-zinc-800 text-zinc-400 border-zinc-700"}`}
                                                >
                                                    {ext.estadoExtintor || "—"}
                                                </span>
                                            </td>
                                            {showSedeExtras && (
                                                <td className="px-3 py-2.5">
                                                    <span className={`inline-block px-2.5 py-1 rounded-lg text-[11px] font-bold ${ext.sedeId ? "bg-zinc-800 text-zinc-300 border border-zinc-700" : "bg-zinc-900 text-zinc-500 border border-dashed border-zinc-700"}`}>
                                                        {ext.sedeId ? (sedeNameById[ext.sedeId] || "—") : "Sin sede"}
                                                    </span>
                                                </td>
                                            )}
                                            {ver("fab") && (
                                            <td className="px-3 py-2.5 font-medium text-zinc-400 text-xs">
                                                {ext.fechaFabricacion || "—"}
                                            </td>
                                            )}
                                            {ver("phRealiz") && (
                                            <td className="px-3 py-2.5 font-medium text-zinc-400 text-xs">
                                                {formatRealizadoPH(ext.mesRealizadoPH, ext.realizadoPH) || "—"}
                                            </td>
                                            )}
                                            {ver("phVenc") && (
                                            <td className="px-3 py-2.5 font-bold text-zinc-300 text-xs">
                                                {formatVencimPH(ext.vencimPH) || "—"}
                                            </td>
                                            )}
                                            {variant === "historial" && ver("servicio") && (
                                                <td className="px-3 py-2.5">
                                                    <div className="flex gap-1.5 flex-wrap">
                                                        {badges.length > 0
                                                            ? badges.map((b) => (
                                                                <span
                                                                    key={b.label}
                                                                    className={`px-2.5 py-1 rounded-md text-xs font-black border shadow-sm ${b.cls}`}
                                                                >
                                                                    {b.label}
                                                                </span>
                                                            ))
                                                            : <span className="text-zinc-500 font-medium">—</span>}
                                                    </div>
                                                </td>
                                            )}
                                            {variant === "historial" && ver("comp") && (
                                                <td className="px-3 py-2.5">
                                                    <ComponentDots ext={ext} />
                                                </td>
                                            )}
                                            {variant === "historial" && ver("servExtra") && (
                                                <td className="px-3 py-2.5">
                                                    {ext.servicioExtra ? (
                                                        <div className="flex flex-wrap gap-1">
                                                            {ext.servicioExtra.split(",").map(s => s.trim()).filter(Boolean).map(s => (
                                                                <span key={s} className="px-2 py-0.5 rounded-md text-xs font-black bg-amber-900/40 text-amber-400 border border-amber-800 shadow-sm whitespace-nowrap">
                                                                    {s}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <span className="text-zinc-500 font-medium">—</span>
                                                    )}
                                                </td>
                                            )}
                                            {ver("motivoBaja") && (
                                            <td className="px-3 py-2.5">
                                                {ext.motivoBaja ? (
                                                    <div className="flex flex-wrap gap-1">
                                                        {ext.motivoBaja.split(",").map(m => m.trim()).filter(Boolean).map(m => (
                                                            <span key={m} className="px-2 py-0.5 rounded-md text-xs font-black bg-red-900/40 text-red-400 border border-red-800 shadow-sm whitespace-nowrap">
                                                                {m}
                                                            </span>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <span className="text-zinc-500 font-medium">—</span>
                                                )}
                                            </td>
                                            )}
                                            {ver("obs") && (
                                            <td className="px-3 py-2.5 text-xs max-w-50">
                                                {ext.observaciones ? (
                                                    <button
                                                        onClick={() => setObsModal(ext.observaciones)}
                                                        className="text-left truncate block text-zinc-400 hover:text-zinc-100 transition-colors underline decoration-dotted underline-offset-4 cursor-pointer w-full font-medium"
                                                        title="Ver observación completa"
                                                    >
                                                        {ext.observaciones}
                                                    </button>
                                                ) : (
                                                    <span className="text-zinc-500 font-medium">—</span>
                                                )}
                                            </td>
                                            )}
                                            <td className="px-3 py-2 sticky right-0 bg-zinc-950/80 backdrop-blur-md group-hover:bg-zinc-800/90 transition-colors border-l border-zinc-800/40">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {variant === "historial" && (
                                                        <button onClick={() => openEditExtintor(ext)} className="w-8 h-8 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200 flex items-center justify-center border border-zinc-700" title="Editar extintor" aria-label="Editar extintor">
                                                            <Pencil className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                    <MenuMas etiqueta="Más acciones del extintor" boton={<span className="w-8 h-8 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200 flex items-center justify-center border border-zinc-700 text-base font-black leading-none">⋯</span>} acciones={[
                                                        { label: "Ver ficha", icono: FireExtinguisher, onClick: () => setFicha({ ext, numero: i + 1 }) },
                                                        { label: "Historial de servicios", icono: History, onClick: () => setHistorialExtintor(ext), oculto: variant !== "resumen" },
                                                        { label: "Trasladar de sede", icono: ArrowRightLeft, onClick: () => setTrasladoExtintor(ext), oculto: variant !== "resumen" || !hasSedes },
                                                        { label: `Ver fotos${(ext.evidenciaCount || 0) > 1 ? ` (${ext.evidenciaCount})` : ""}`, icono: Camera, onClick: () => evidencia.open(ext, ext.evidenciaFotos), oculto: !(ext.evidencia === "__HAS_EVIDENCIA__" && (variant === "historial" || ext.estadoExtintor === "De Baja")) },
                                                        { label: "Eliminar extintor", icono: Trash2, onClick: () => deleteExtintor(ext.rowIndex), peligro: true },
                                                    ]} />
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Métricas */}
            <div className="flex flex-col gap-4 bg-zinc-900/20 p-5 rounded-3xl border border-zinc-800/40">
                <div className="flex items-center justify-between px-2">
                    <h3 className="text-lg font-black text-white flex items-center gap-2">
                        <ChartColumn className="w-5 h-5 text-red-500" />Métricas
                    </h3>
                    <button
                        onClick={() => setShowMetrics((p: any) => !p)}
                        className="px-4 py-1.5 rounded-full bg-zinc-800/80 hover:bg-zinc-700 text-xs font-bold text-zinc-300 hover:text-white transition-all flex items-center gap-1.5"
                    >
                        {showMetrics ? "Ocultar" : "Mostrar métricas"} {showMetrics ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                </div>

                {showMetrics && (
                    <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                            <MetricPanel title="Estado de Extintores" data={estadoCounts} total={totalExtintores} accent />
                            <MetricPanel title="Inventario por Marca" data={marcaCounts} total={totalExtintores} />
                            <MetricPanel title="Tipo de Agente" data={agenteCounts} total={totalExtintores} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <MetricPanel title="Capacidad / Peso" data={pesoEntriesWithAgents} total={totalExtintores} />
                            {variant === "historial" && (
                                <>
                                    <MetricPanel title="Servicios Aplicados" data={Object.entries(serviceCounts)} total={totalExtintores} />
                                    <MetricPanel title="Componentes Reemplazados" data={Object.entries(compCounts).map(([k, v]) => [COMP_LABELS[k] || k, v] as [string, number])} total={totalExtintores} />
                                </>
                            )}
                            {showSedeExtras && (
                                <MetricPanel title="Distribución por Sede" data={sedeDistribution} total={totalExtintores} />
                            )}
                        </div>
                    </div>
                )}
            </div>

            <FichaExtintor
                ext={ficha?.ext ?? null}
                numero={ficha?.numero}
                sede={hasSedes && ficha ? (ficha.ext.sedeId ? sedeNameById[ficha.ext.sedeId] || "—" : null) : undefined}
                enServicio={variant === "historial"}
                onClose={() => setFicha(null)}
                onEditar={() => { const e = ficha!.ext; setFicha(null); openEditExtintor(e); }}
                onHistorial={variant === "resumen" ? () => { const e = ficha!.ext; setFicha(null); setHistorialExtintor(e); } : undefined}
                onTrasladar={variant === "resumen" && hasSedes ? () => { const e = ficha!.ext; setFicha(null); setTrasladoExtintor(e); } : undefined}
                onFotos={ficha && ficha.ext.evidencia === "__HAS_EVIDENCIA__" ? () => { const e = ficha.ext; setFicha(null); evidencia.open(e, e.evidenciaFotos); } : undefined}
                onEliminar={() => { const e = ficha!.ext; setFicha(null); deleteExtintor(e.rowIndex); }}
            />

            {/* Modales del inventario */}
            {extintorModal && (
                <ExtintorModal areas={areasDe(baseExtintores, extintorForm.sedeId ?? null)} form={extintorForm} setForm={setExtintorForm} isEditing={editingRowIndex !== null} onClose={() => setExtintorModal(false)} onSave={saveExtintor} saving={saving} marcas={MARCAS} agentes={AGENTES} recargas={RECARGAS} motivosBaja={MOTIVOS_BAJA} serviciosExtra={SERVICIOS_EXTRA} socket={scope.socket} userRole={scope.role} coincidencias={coincidencias} onUsarExistente={handleUsarExtintorExistente} onCerrarAvisoDuplicado={cerrarAvisoDuplicado} onConfirmarYGuardar={confirmarYGuardar} />
            )}
            <ObservacionModal observation={obsModal} onClose={() => setObsModal(null)} />
            <EvidenciaModal
                isOpen={evidencia.isOpen}
                loading={evidencia.loading}
                list={evidencia.list}
                extInfo={evidencia.extInfo}
                activeIdx={evidencia.activeIdx}
                setActiveIdx={evidencia.setActiveIdx}
                onClose={evidencia.close}
            />
            <OrdenPersonalizadoModal
                isOpen={estadoOrderModal}
                onClose={() => setEstadoOrderModal(false)}
                availableWeights={estadoCounts.map(([v]: [string, number]) => v)}
                currentOrder={customEstadoOrder}
                title="Ordenar por Estado"
                icon={Flame}
                label="Estados Disponibles"
                onSave={(newOrder: string[]) => { setCustomEstadoOrder(newOrder); setEstadoOrderModal(false); persistOrders({ estadoOrder: newOrder }); }}
            />
            <OrdenPersonalizadoModal
                isOpen={agenteOrderModal}
                onClose={() => setAgenteOrderModal(false)}
                availableWeights={agenteCounts.map(([v]: [string, number]) => v)}
                currentOrder={customAgenteOrder}
                title="Ordenar por Tipo"
                icon={FireExtinguisher}
                label="Tipos Disponibles"
                onSave={(newOrder: string[]) => { setCustomAgenteOrder(newOrder); setAgenteOrderModal(false); persistOrders({ agenteOrder: newOrder }); }}
            />
            <OrdenPersonalizadoModal
                isOpen={weightOrderModal}
                onClose={() => setWeightOrderModal(false)}
                availableWeights={Object.keys(pesoCounts)}
                currentOrder={customWeightOrder}
                title="Ordenar por Peso"
                icon={Scale}
                label="Pesos Disponibles"
                onSave={(newOrder: string[]) => { setCustomWeightOrder(newOrder); setWeightOrderModal(false); persistOrders({ weightOrder: newOrder }); }}
            />
            {showSedeExtras && (
                <OrdenPersonalizadoModal
                    isOpen={sedeOrderModal}
                    onClose={() => setSedeOrderModal(false)}
                    availableWeights={[...sedesList.map((s) => s.nombre), "Sin sede"]}
                    currentOrder={customSedeOrder}
                    title="Ordenar por Sede"
                    icon={Building}
                    label="Sedes Disponibles"
                    onSave={(newOrder: string[]) => { setCustomSedeOrder(newOrder); setSedeOrderModal(false); persistOrders({ sedeOrder: newOrder }); }}
                />
            )}
            <HistorialExtintorModal
                isOpen={!!historialExtintor}
                extintor={historialExtintor}
                servicios={historialCompletoExtintor}
                traslados={traslados.traslados}
                sedeNameById={sedeNameById}
                rutaBaseDeSede={rutaBaseDeSede}
                onClose={() => setHistorialExtintor(null)}
            />
            <TrasladoSedeModal
                isOpen={!!trasladoExtintor}
                extintorNombre={trasladoExtintor?.nSerie || "S/N"}
                sedeOrigenNombre={trasladoExtintor?.sedeId ? (sedeNameById[trasladoExtintor.sedeId] || "—") : "Sin sede"}
                sedesDisponibles={sedesList.filter((s) => s.id !== trasladoExtintor?.sedeId)}
                onClose={() => setTrasladoExtintor(null)}
                saving={trasladoDestino.savingTraslado}
                onConfirm={(data: any) => {
                    if (!trasladoExtintor || !scope.selectedEmpresa?.id) return;
                    trasladoDestino.trasladarExtintor({
                        extintorUid: trasladoExtintor.uid,
                        rowIndex: trasladoExtintor.rowIndex,
                        empresaId: scope.selectedEmpresa.id,
                        sedeOrigenId: trasladoExtintor.sedeId,
                        sedeDestinoId: data.sedeDestinoId,
                        fecha: data.fecha,
                        motivo: data.motivo,
                    }, (ok, error) => {
                        if (ok) setTrasladoExtintor(null);
                        else if (error) toast.error(error);
                    });
                }}
            />
            <StickersModal
                isOpen={stickersModal}
                extintores={sortedExt}
                empresaNombre={scope.selectedEmpresa?.razonSocial}
                sedeNombreById={sedeNameById}
                onClose={() => setStickersModal(false)}
            />
        </div>
    );
}
