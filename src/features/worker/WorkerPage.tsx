import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Building, Building2, ChevronLeft, ChevronRight, ClipboardCheck, FireExtinguisher, FolderClock, History, LayoutDashboard, LogOut, UserRound, type LucideIcon } from "lucide-react";
import { MESES } from "../../constants";
import type { CampanaInspeccion, Extintor, Servicio, WorkerView as View, Usuario } from "../../types";
import { anioFromFecha, mesFromFecha } from "../../utils/fechas";
import { emptyEmpresa } from "../../utils/empresas";
import { useSocket } from "../../hooks/useSocket";
import { useListasCatalogo } from "../../hooks/useListasCatalogo";
import EmpresaFormView from "./empresas/EmpresaFormView";
import ExtintoresListaView from "./extintores/ExtintoresListaView";
import ExtintorFormView from "./extintores/ExtintorFormView";
import EmpresasInicioView from "./empresas/EmpresasInicioView";
import SedesView from "./sedes/SedesView";
import HistorialMesesView from "./historial/HistorialMesesView";
import HistorialMesView from "./historial/HistorialMesView";
import ServicioDetalleView from "./historial/ServicioDetalleView";
import EscanearQRModal from "./extintores/EscanearQRModal";
import { useEmpresaWorker } from "./hooks/useEmpresaWorker";
import { useFiltrosExtintores } from "./extintores/useFiltrosExtintores";
import { useExtintorWorkerForm } from "./extintores/useExtintorWorkerForm";
import { useRespaldoFormulario } from "./extintores/useRespaldoFormulario";
import { useCapturaFoto } from "./extintores/useCapturaFoto";
import { useSedes } from "../../hooks/useSedes";
import { useServicios } from "../../hooks/useServicios";
import { useTraslados } from "../../hooks/useTraslados";
import TrasladoSedeModal from "../../components/extintores/TrasladoSedeModal";
import { areasDe } from "../../components/extintores/CampoArea";
import { useDirectorioEmpresas } from "./hooks/useDirectorioEmpresas";
import Notificaciones, { confirmar } from "../../components/ui/Notificaciones";
import { useSocketSinSenal } from "./sinSenal/useSocketSinSenal";
import EstadoSincronizacion from "./sinSenal/EstadoSincronizacion";
import { rastreoUbicacion } from "./ubicacion/rastreoUbicacion";
import InspeccionesView from "./inspecciones/InspeccionesView";

export default function WorkerPage({ user, onLogout }: { user: Usuario; onLogout: () => void }) {
  const { socket: socketReal, connected, catalogs: catalogosServidor } = useSocket(user.id, onLogout, true);
  const { socket, sinSenal, resumen: estadoSinSenal } = useSocketSinSenal(socketReal, user.id);
  const catalogs = catalogosServidor.marcas.length > 0 || !estadoSinSenal.catalogos ? catalogosServidor : estadoSinSenal.catalogos;
  const puedeGuardar = connected || estadoSinSenal.listo;
  const { MARCAS, AGENTES, RECARGAS, MOTIVOS_BAJA, SERVICIOS_EXTRA, ETIQUETAS_CERTIFICADO } = useListasCatalogo(catalogs);

  const cerrarSesion = async () => {
    if (estadoSinSenal.pendientes > 0) {
      const ok = await confirmar({
        titulo: `Tienes ${estadoSinSenal.pendientes} cambio${estadoSinSenal.pendientes === 1 ? "" : "s"} sin enviar`,
        mensaje: "Quedarán guardados en este teléfono y se enviarán la próxima vez que inicies sesión con este usuario y haya señal.",
        textoConfirmar: "Cerrar sesión igual",
        textoCancelar: "Quedarme",
      });
      if (!ok) return;
    }
    onLogout();
  };

  useEffect(() => {
    rastreoUbicacion.conectar(socket);
  }, [socket]);

  const [inspecciones, setInspecciones] = useState<CampanaInspeccion[]>([]);
  useEffect(() => {
    if (!socket) return;
    const cargar = () => socket.emit("insp:disponibles", {}, (res: any) => { if (res?.success) setInspecciones(res.lista || []); });
    cargar();
    socket.on("insp:cambio", cargar);
    socket.on("connect", cargar);
    return () => {
      socket.off("insp:cambio", cargar);
      socket.off("connect", cargar);
    };
  }, [socket]);

  const [view, setView] = useState<View>("home");
  const [saving, setSaving] = useState(false);

  const showToast = (msg: string, type: "ok" | "err" = "ok") => {
    if (type === "err") toast.error(msg);
    else toast.success(msg);
  };

  const empresaData = useEmpresaWorker(socket, setView, showToast, setSaving);
  const {
    empresas, empresasCargadas, activeId, activeIdRef, empresa, setEmpresa, extintores, extintoresGlobal,
    activeSedeId, changeActiveSede, changeActiveId, selectEmpresa, handleEmpresaSave,
  } = empresaData;

  const extintorForm = useExtintorWorkerForm(
    socket,
    user.role,
    activeId,
    setView,
    showToast,
    setSaving,
    () => formBackup.clearFormBackup(),
    activeSedeId
  );
  const {
    form, setForm, editingRow, setEditingRow, returnView,
    lastSavedExtintor, clearLastSavedExtintor,
    handleRealizadoPH, handleMesRealizadoPH, handleExtintorSave, handleEdit, openCrearExtintor, handleDelete, deleteExtintorSilent, setF,
    coincidencias, cerrarAvisoDuplicado, confirmarYGuardar,
  } = extintorForm;

  const formBackup = useRespaldoFormulario(
    socket, form, editingRow, activeIdRef, view, empresa.razonSocial,
    changeActiveId, setForm, setEditingRow, setView, showToast
  );
  const { persistFormState, clearFormBackup } = formBackup;

  const photoCapture = useCapturaFoto(setForm, showToast, form.evidencias.length);
  const {
    cameraInputRef, galleryInputRef, compressingPhoto,
    handleCameraCapture, removeEvidencia, MAX_EVIDENCIAS,
  } = photoCapture;

  const directorio = useDirectorioEmpresas(socketReal, connected);
  const abrirEmpresa = (id: string, sedeId?: string | null) => {
    selectEmpresa(id);
    if (sedeId) changeActiveSede(sedeId);
  };

  const filters = useFiltrosExtintores(extintores, empresa);
  const {
    search, setSearch, fMarca, setFMarca, fAgente, setFAgente,
    fPeso, setFPeso, fEstado, setFEstado, soloIncompletos, setSoloIncompletos,
    incompletosCount, marcasDisponibles, agentesDisponibles,
    pesosDisponibles, estadosDisponibles, extintoresOrdenados,
    fArea, setFArea, areasDisponibles,
  } = filters;

  const sedesHook = useSedes(socket, activeId);
  const { sedes, sedeModal, setSedeModal, editingSede, setEditingSede, savingSede, openCreateSede, openEditSede, saveSede } = sedesHook;
  const hasSedes = sedes.length > 0;
  const sedeNameById = Object.fromEntries(sedes.map((s) => [s.id, s.nombre]));

  const serviciosHook = useServicios(socket, activeId, activeSedeId ?? null);
  const { servicios, saveServicio, deleteServicio, updateServicioDatos, addExtintorToServicio, removeExtintorDeServicio, setExtintorEstado } = serviciosHook;
  const serviciosGlobalHook = useServicios(socket, activeId, undefined);
  const { servicios: serviciosGlobal } = serviciosGlobalHook;

  const [activeAnio, setActiveAnio] = useState(() => new Date().getFullYear());
  const [activeMes, setActiveMes] = useState<number | null>(null);
  const [activeServicioId, setActiveServicioId] = useState<string | null>(null);
  const activeServicio = servicios.find((s) => s.id === activeServicioId) || null;

  useEffect(() => {
    if (!activeServicio) return;
    const anio = anioFromFecha(activeServicio.fechaRetiro);
    const mes = mesFromFecha(activeServicio.fechaRetiro);
    if (anio !== null) setActiveAnio(anio);
    if (mes !== null) setActiveMes(mes);
  }, [activeServicio?.id, activeServicio?.fechaRetiro]);

  const [trasladoExtintor, setTrasladoExtintor] = useState<Extintor | null>(null);
  const trasladosHook = useTraslados(socket, trasladoExtintor?.uid);

  const [qrModal, setQrModal] = useState(false);
  const [scanUidParaAsociar, setScanUidParaAsociar] = useState<string | null>(null);
  const [pendingScan, setPendingScan] = useState<{ empresaId: string; sedeId: string | null; uid: string; action: "asociar" | "crear" | "servicio"; servicioId?: string } | null>(null);

  useEffect(() => {
    const saved = lastSavedExtintor;
    if (saved?.enServicio) {
      clearLastSavedExtintor();
      return;
    }
    if (!saved || !activeServicio || returnView !== "servicio") return;
    if (saved.isNew && !activeServicio.extintorUids.includes(saved.uid)) {
      addExtintorToServicio(activeServicio.id, saved.uid);
    }
    setExtintorEstado(activeServicio.id, saved.uid, saved.estado);
    clearLastSavedExtintor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastSavedExtintor, activeServicio?.id, returnView]);

  const onSelectMes = (anio: number, mes: number) => {
    setActiveAnio(anio);
    setActiveMes(mes);
    setView("historialMes");
  };

  const onCrearServicio = (fechaRetiro: string, fechaEntrega: string) => {
    saveServicio({ fechaRetiro, fechaEntrega, extintorUids: [] }, (ok, id) => {
      if (ok && id) {
        setActiveServicioId(id);
        setView("servicio");
      }
    });
  };

  /** Servicio de hoy: si ya existe uno con fecha de hoy en esta empresa/sede se abre; si no, se crea. Luego abre el registro de extintor. */
  const iniciarServicioHoy = async () => {
    const d = new Date();
    const hoy = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const abrir = (id: string) => {
      setActiveAnio(d.getFullYear());
      setActiveMes(d.getMonth() + 1);
      setActiveServicioId(id);
      openCrearExtintor("servicio", id);
    };
    const existente = servicios.find((s) => s.fechaRetiro === hoy && (s.sedeId ?? null) === (activeSedeId ?? null));
    if (existente) { abrir(existente.id); return; }
    const ok = await confirmar({ titulo: "¿Iniciar el servicio de hoy?", mensaje: `Se creará el servicio del ${d.toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" })} y se abrirá el registro del primer extintor.`, textoConfirmar: "Iniciar servicio" });
    if (!ok) return;
    saveServicio({ fechaRetiro: hoy, fechaEntrega: hoy, extintorUids: [] }, (okGuardado, id) => {
      if (okGuardado && id) abrir(id);
    });
  };

  const iniciarFlujoQR = (r: { extintor: Extintor; empresa: { id: string; razonSocial: string }; sede: { id: string; nombre: string } | null }, accion: "asociar" | "crear") => {
    setQrModal(false);
    selectEmpresa(r.empresa.id);
    changeActiveSede(r.sede?.id ?? null);
    setPendingScan({ empresaId: r.empresa.id, sedeId: r.sede?.id ?? null, uid: r.extintor.uid, action: accion });
  };

  const irAlServicioDesdeQR = (r: { empresa: { id: string; razonSocial: string } }, servicio: Servicio) => {
    setQrModal(false);
    selectEmpresa(r.empresa.id);
    changeActiveSede(servicio.sedeId ?? null);
    setPendingScan({ empresaId: r.empresa.id, sedeId: servicio.sedeId ?? null, uid: "", action: "servicio", servicioId: servicio.id });
  };

  useEffect(() => {
    if (!pendingScan) return;
    if (activeId !== pendingScan.empresaId || activeSedeId !== pendingScan.sedeId) return;
    setScanUidParaAsociar(pendingScan.uid);
    if (pendingScan.action === "servicio" && pendingScan.servicioId) {
      setActiveServicioId(pendingScan.servicioId);
      setView("servicio");
    } else {
      setView("historial");
    }
    setPendingScan(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingScan, activeId, activeSedeId]);

  const irAlServicioDesdeHistorial = (s: Servicio) => {
    const anio = anioFromFecha(s.fechaRetiro);
    const mes = mesFromFecha(s.fechaRetiro);
    if (anio === null || mes === null) return;
    if (s.sedeId !== activeSedeId) changeActiveSede(s.sedeId);
    setActiveAnio(anio);
    setActiveMes(mes);
    setActiveServicioId(s.id);
    setView("servicio");
  };

  const goBack = () => {
    if (view === "inspecciones") { setView("home"); return; }
    if (view === "form") { setView(returnView); return; }
    if (view === "servicio") { setView("historialMes"); return; }
    if (view === "historialMes") { setView("historial"); return; }
    if (view === "historial" && activeSedeId) { changeActiveSede(null); setView("todos"); return; }
    setView("home");
  };

  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;
  const trampaAtrasRef = useRef(false);
  const ignorarPopRef = useRef(false);

  useEffect(() => {
    if (view !== "home" && !trampaAtrasRef.current) {
      window.history.pushState({ ...(window.history.state || {}), famaWorker: true }, "");
      trampaAtrasRef.current = true;
    } else if (view === "home" && trampaAtrasRef.current) {
      trampaAtrasRef.current = false;
      ignorarPopRef.current = true;
      window.history.back();
    }
  }, [view]);

  useEffect(() => {
    const onPop = () => {
      if (ignorarPopRef.current) { ignorarPopRef.current = false; return; }
      if (!trampaAtrasRef.current) return;
      trampaAtrasRef.current = false;
      goBackRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const mesActivoLabel = MESES.find((m) => parseInt(m.value) === activeMes)?.label || "";

  const mostrarTabs = activeId && view !== "home" && !["historialMes", "servicio", "form", "inspecciones"].includes(view);

  return (
    <div className="app-workers flex flex-col h-dvh w-full bg-zinc-50/50 shadow-2xl relative">

      <header className="relative flex items-center justify-between px-5 md:px-8 bg-linear-to-r from-red-800 to-red-700 shrink-0 h-16 md:h-20 shadow-md z-20">
        <div className="flex items-center justify-start gap-4 z-10 w-1/3">
          {view !== "home" && (
            <button
              onClick={goBack}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-red-900/40 hover:bg-red-900/60 text-white transition-all active:scale-95"
              aria-label="Volver"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}
          <EstadoSincronizacion resumen={estadoSinSenal} sinSenal={sinSenal} />
        </div>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
          <div className="text-white font-black text-2xl md:text-3xl tracking-[4px] leading-none drop-shadow-sm">
            FAMA
          </div>
          <div className="text-red-200 text-xs md:text-xs font-bold tracking-[5px] uppercase mt-1 opacity-90">
            Extintores
          </div>
        </div>

        <div className="flex items-center justify-end z-10 w-1/3">
          <MenuPerfil user={user} onSalir={cerrarSesion} />
        </div>
      </header>

      {activeId && view !== "home" && view !== "inspecciones" && (
        <div className="px-4 md:px-8 pt-3 flex items-center gap-1.5 text-xs font-bold text-zinc-500 flex-wrap">
          <button onClick={() => { changeActiveSede(null); setView("todos"); }} className="text-zinc-700 hover:text-red-600 transition-colors">
            {empresa.razonSocial || activeId}
          </button>
          {activeSedeId && <><ChevronRight className="w-3.5 h-3.5 text-zinc-300 shrink-0" /><button onClick={() => setView("sedes")} className="text-red-600 hover:text-red-700 transition-colors">{sedeNameById[activeSedeId] || "Sede"}</button></>}
          {(view === "historial" || view === "historialMes" || view === "servicio") && <><ChevronRight className="w-3.5 h-3.5 text-zinc-300 shrink-0" /><button onClick={() => setView("historial")} disabled={view === "historial"} className="text-red-600 hover:text-red-700 transition-colors disabled:hover:text-red-600">Historial</button></>}
          {(view === "historialMes" || view === "servicio") && <><ChevronRight className="w-3.5 h-3.5 text-zinc-300 shrink-0" /><button onClick={() => setView("historialMes")} disabled={view === "historialMes"} className="text-red-600 hover:text-red-700 transition-colors disabled:hover:text-red-600">{mesActivoLabel} {activeAnio}</button></>}
          {view === "servicio" && <><ChevronRight className="w-3.5 h-3.5 text-zinc-300 shrink-0" /><span className="text-red-600">Servicio</span></>}
        </div>
      )}

      {mostrarTabs && (
        <nav aria-label="Secciones de la empresa" className="flex items-stretch gap-1.5 sm:gap-2 p-2 sm:p-3 md:p-4 bg-white border-b border-zinc-200 shrink-0 shadow-sm z-10">
          {(activeSedeId
            ? (["todos", "historial"] as const)
            : (["empresa", "todos", "historial", "sedes"] as const)
          ).map((v) => {
            const pestanas: Record<string, { label: string; corto: string; icono: LucideIcon; badge?: number }> = {
              empresa: { label: "Datos", corto: "Datos", icono: Building2 },
              todos: { label: "Extintores", corto: "Extintores", icono: FireExtinguisher, badge: extintores.length || undefined },
              historial: hasSedes && !activeSedeId ? { label: "Historial sin sede", corto: "Sin sede", icono: FolderClock } : { label: "Historial", corto: "Historial", icono: History },
              sedes: { label: "Sedes", corto: "Sedes", icono: Building },
            };
            const { label, corto, icono: Icono, badge } = pestanas[v];
            const isActive = view === v;
            return (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-current={isActive ? "page" : undefined}
                title={label}
                className={`flex-1 min-w-0 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1.5 sm:px-4 py-2 md:py-3 rounded-xl text-xs md:text-sm font-bold transition-all active:scale-95 ${isActive ? "bg-red-700 text-white shadow-md shadow-red-900/20" : "bg-zinc-100/80 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-800"}`}
              >
                <Icono className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-full"><span className="sm:hidden">{corto}</span><span className="hidden sm:inline">{label}</span>{badge ? <span className={`hidden sm:inline ml-1 tabular-nums ${isActive ? "text-red-100" : "text-zinc-500"}`}>{badge}</span> : null}</span>
              </button>
            );
          })}
        </nav>
      )}

      <Notificaciones tema="claro" />

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleCameraCapture}
      />

      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleCameraCapture}
      />

      <main className="flex-1 overflow-hidden relative bg-zinc-50/50">

        {view === "inspecciones" && (
          <InspeccionesView socket={socket} campanas={inspecciones} onAviso={(m, err) => showToast(m, err ? "err" : "ok")} />
        )}

        {view === "home" && (
          <div className="h-full flex flex-col">
            {inspecciones.length > 0 && (
              <div className="shrink-0 px-4 md:px-8 pt-3">
                <button onClick={() => setView("inspecciones")} className="w-full max-w-3xl mx-auto flex items-center gap-3 px-4 py-3 rounded-2xl bg-zinc-900 text-white shadow-lg active:scale-[0.99]">
                  <ClipboardCheck className="w-5 h-5 text-red-400 shrink-0" />
                  <span className="flex-1 text-left text-sm font-black">Inspecciones activas ({inspecciones.length})</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            )}
            <div className="flex-1 min-h-0">
              <EmpresasInicioView
                empresas={empresas}
                connected={connected || estadoSinSenal.listo}
                cargadas={empresasCargadas || (!connected && estadoSinSenal.listo)}
                disponiblesSinSenal={connected ? null : estadoSinSenal.empresasDisponibles}
                directorio={directorio}
                selectEmpresa={abrirEmpresa}
                onCreateNew={() => { setEmpresa(emptyEmpresa()); changeActiveId(""); setView("empresa"); }}
                onEscanearQR={() => setQrModal(true)}
              />
            </div>
          </div>
        )}

        {view === "empresa" && (
          <EmpresaFormView
            empresa={empresa}
            setEmpresa={setEmpresa}
            handleEmpresaSave={handleEmpresaSave}
            saving={saving}
            connected={puedeGuardar}
            empresasExistentes={empresas}
            onUsarEmpresa={abrirEmpresa}
          />
        )}

        {view === "sedes" && (
          <SedesView
            sedes={sedes}
            sedeModal={sedeModal}
            setSedeModal={setSedeModal}
            editingSede={editingSede}
            setEditingSede={setEditingSede}
            savingSede={savingSede}
            openCreateSede={openCreateSede}
            openEditSede={openEditSede}
            saveSede={saveSede}
            activeSedeId={activeSedeId}
            changeActiveSede={changeActiveSede}
            setView={setView}
          />
        )}

        {view === "historial" && (
          <HistorialMesesView servicios={servicios} onSelectMes={onSelectMes} esHistorialPrevioASedes={hasSedes && !activeSedeId} />
        )}

        {view === "historialMes" && activeMes !== null && (
          <HistorialMesView
            anio={activeAnio}
            mes={activeMes}
            servicios={servicios}
            savingServicio={serviciosHook.savingServicio}
            onCrear={onCrearServicio}
            onSelectServicio={(id) => { setActiveServicioId(id); setView("servicio"); }}
            sedeNameById={hasSedes && !activeSedeId ? sedeNameById : undefined}
          />
        )}

        {view === "servicio" && activeServicio && (
          <ServicioDetalleView
            servicio={activeServicio}
            extintores={extintoresGlobal}
            servicios={servicios}
            empresa={empresa}
            activeId={activeId}
            socket={socket}
            hasSedes={hasSedes}
            sedeNameById={sedeNameById}
            onDelete={() => deleteServicio(activeServicio.id, () => setView("historialMes"))}
            onGuardarFechas={(fechaRetiro, fechaEntrega, notas) => updateServicioDatos(activeServicio.id, fechaRetiro, fechaEntrega, notas)}
            addExtintorToServicio={addExtintorToServicio}
            removeExtintorDeServicio={removeExtintorDeServicio}
            setExtintorEstado={setExtintorEstado}
            onNuevoExtintor={() => openCrearExtintor("servicio", activeServicio?.id)}
            onEditarExtintor={(ext) => handleEdit(ext, "servicio")}
            deleteExtintorSilent={deleteExtintorSilent}
            autoAsociarUid={scanUidParaAsociar}
            onAutoAsociarConsumido={() => setScanUidParaAsociar(null)}
            etiquetasDisponibles={ETIQUETAS_CERTIFICADO}
          />
        )}

        {view === "todos" && (
          <ExtintoresListaView
            empresa={empresa}
            activeId={activeId}
            setView={setView}
            extintores={extintores}
            servicios={serviciosGlobal}
            socket={socket}
            search={search}
            setSearch={setSearch}
            fMarca={fMarca}
            setFMarca={setFMarca}
            fAgente={fAgente}
            setFAgente={setFAgente}
            fPeso={fPeso}
            setFPeso={setFPeso}
            fEstado={fEstado}
            setFEstado={setFEstado}
            soloIncompletos={soloIncompletos}
            setSoloIncompletos={setSoloIncompletos}
            incompletosCount={incompletosCount}
            marcasDisponibles={marcasDisponibles}
            agentesDisponibles={agentesDisponibles}
            pesosDisponibles={pesosDisponibles}
            estadosDisponibles={estadosDisponibles}
            fArea={fArea}
            setFArea={setFArea}
            areasDisponibles={areasDisponibles}
            extintoresOrdenados={extintoresOrdenados}
            handleDelete={handleDelete}
            hasSedes={hasSedes}
            activeSedeId={activeSedeId}
            sedeNameById={sedeNameById}
            onTrasladar={setTrasladoExtintor}
            onIrAlServicio={irAlServicioDesdeHistorial}
            onIniciarServicioHoy={iniciarServicioHoy}
          />
        )}

        {view === "form" && (
          <ExtintorFormView
            editingRow={editingRow}
            form={form}
            setForm={setForm}
            setF={setF}
            handleRealizadoPH={handleRealizadoPH}
            handleMesRealizadoPH={handleMesRealizadoPH}
            handleExtintorSave={handleExtintorSave}
            socket={socket}
            userRole={user.role}
            MARCAS={MARCAS}
            AGENTES={AGENTES}
            RECARGAS={RECARGAS}
            MOTIVOS_BAJA={MOTIVOS_BAJA}
            SERVICIOS_EXTRA={SERVICIOS_EXTRA}
            AREAS={areasDe(extintoresGlobal?.length ? extintoresGlobal : extintores, form.sedeId ?? activeSedeId ?? null)}
            saving={saving}
            connected={puedeGuardar}
            sinSenal={!connected}
            setView={setView}
            setEditingRow={setEditingRow}
            clearFormBackup={clearFormBackup}
            onCancel={() => setView(returnView)}
            MAX_EVIDENCIAS={MAX_EVIDENCIAS}
            removeEvidencia={removeEvidencia}
            persistFormState={persistFormState}
            cameraInputRef={cameraInputRef}
            galleryInputRef={galleryInputRef}
            compressingPhoto={compressingPhoto}
            coincidencias={coincidencias}
            onUsarExistente={(rowIndex) => {
              const ext = extintoresGlobal.find((e) => e.rowIndex === rowIndex) || extintores.find((e) => e.rowIndex === rowIndex);
              if (ext) handleEdit(ext, returnView);
              else cerrarAvisoDuplicado();
            }}
            onCerrarAvisoDuplicado={cerrarAvisoDuplicado}
            onConfirmarYGuardar={confirmarYGuardar}
          />
        )}
      </main>

      <TrasladoSedeModal
        tema="claro"
        isOpen={!!trasladoExtintor}
        extintorNombre={trasladoExtintor?.nSerie || "S/N"}
        sedeOrigenNombre={trasladoExtintor?.sedeId ? (sedeNameById[trasladoExtintor.sedeId] || "—") : "Sin sede"}
        sedesDisponibles={sedes.filter((s) => s.id !== trasladoExtintor?.sedeId)}
        onClose={() => setTrasladoExtintor(null)}
        saving={trasladosHook.savingTraslado}
        onConfirm={(data) => {
          if (!trasladoExtintor || !activeId) return;
          trasladosHook.trasladarExtintor({
            extintorUid: trasladoExtintor.uid,
            rowIndex: trasladoExtintor.rowIndex,
            empresaId: activeId,
            sedeOrigenId: trasladoExtintor.sedeId,
            sedeDestinoId: data.sedeDestinoId,
            fecha: data.fecha,
            motivo: data.motivo,
          }, (ok, error) => {
            if (ok) setTrasladoExtintor(null);
            else if (error) showToast(error, "err");
          });
        }}
      />

      <EscanearQRModal
        isOpen={qrModal}
        socket={socket}
        onClose={() => setQrModal(false)}
        onAsociar={(r) => iniciarFlujoQR(r, "asociar")}
        onCrearServicio={(r) => iniciarFlujoQR(r, "crear")}
        onIrAlServicio={irAlServicioDesdeQR}
      />
    </div>
  );
}

/** Perfil: nombre, acceso al panel (solo administrador y jefe) y salir, en un solo botón. */
function MenuPerfil({ user, onSalir }: { user: Usuario; onSalir: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setAbierto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", fuera); document.removeEventListener("keydown", esc); };
  }, [abierto]);
  const nombre = user.displayName.split(" ")[0];
  const rol = user.role === "boss" ? "Jefe" : user.role === "admin" ? "Administrador" : "Técnico";
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setAbierto((v) => !v)} aria-haspopup="menu" aria-expanded={abierto} aria-label={`Perfil de ${nombre}`}
        className="flex items-center gap-2 h-10 pl-1 pr-3 rounded-full bg-red-900/40 hover:bg-red-900/60 text-white transition-all active:scale-95">
        <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center"><UserRound className="w-4 h-4" /></span>
        <span className="text-sm font-bold truncate max-w-24">{nombre}</span>
      </button>
      {abierto && (
        <div role="menu" className="absolute right-0 top-12 w-56 rounded-2xl bg-white shadow-xl border border-zinc-200 p-2 text-zinc-800 z-50">
          <div className="px-3 py-2 border-b border-zinc-100 mb-1">
            <p className="text-sm font-black truncate">{user.displayName}</p>
            <p className="text-xs font-bold text-zinc-500">{rol}</p>
          </div>
          {(user.role === "admin" || user.role === "boss") && (
            <Link role="menuitem" to="/dashboard" className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold hover:bg-zinc-100">
              <LayoutDashboard className="w-4 h-4 text-zinc-500" />Ir al panel
            </Link>
          )}
          <button role="menuitem" onClick={onSalir} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-red-700 hover:bg-red-50">
            <LogOut className="w-4 h-4" />Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
