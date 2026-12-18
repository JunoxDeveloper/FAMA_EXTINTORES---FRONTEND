import { useEffect, useState } from "react";
import { esExtintorIncompleto } from "../../../utils/extintores";
import MenuMas from "../../../components/ui/MenuMas";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ChevronLeft, Download, FileText, History, Link2, LoaderCircle, SearchX, Trash2 } from "lucide-react";
import { useEmpresaScope } from "../empresas/EmpresaScopeContext";
import { useExportacion } from "../exportacion/useExportacion";
import { useServicios } from "../../../hooks/useServicios";
import { useCertificadoEditor } from "../../certificados/hooks/useCertificadoEditor";
import WhatsappModal from "../exportacion/WhatsappModal";
import AsociarExtintorModal from "../../../components/extintores/AsociarExtintorModal";
import CertificadoEditorModal from "../../certificados/components/CertificadoEditorModal";
import TablaExtintoresPanel from "../extintores/TablaExtintoresPanel";
import { getSnapshotHastaFecha, ordinalServicio } from "../../../utils/historial";
import { MESES } from "../../../constants";
import { mesAnioLabel } from "../../../utils/fechas";
import { parseEvidencias } from "../../../utils/archivos";
import { sortExtintoresPersonalizado } from "../../../utils/ordenamiento";

export default function ServicioDetallePage() {
  const { mes, registroId } = useParams<{ mes: string; registroId: string }>();
  const navigate = useNavigate();
  const scope = useEmpresaScope() as any;
  const { selectedEmpresa, customOrdersServicio, activeSede, socket, extintoresEmpresa: extintores, extintorForm, catalogLists } = scope;

  const { servicios, serviciosCargados, deleteServicio, addExtintorToServicio, setExtintorEstado } =
    useServicios(socket, selectedEmpresa?.id, activeSede?.id ?? null);
  const servicio = servicios.find((s: any) => s.id === registroId);

  const [asociarModal, setAsociarModal] = useState(false);

  // Si el servicio no está en la sede de esta dirección (enlace con la sede equivocada o sede mal asignada),
  // se pregunta al servidor dónde está, se corrige su sede si hace falta y se abre en la dirección correcta.
  const [ubicando, setUbicando] = useState<"no" | "buscando" | "no-existe">("no");
  useEffect(() => {
    if (servicio || !serviciosCargados || !socket || !registroId || ubicando !== "no") return;
    setUbicando("buscando");
    socket.timeout(15000).emit("servicio:ubicar", { id: registroId }, (err: unknown, res: any) => {
      const u = !err && res?.success ? res.servicio : null;
      if (!u || u.eliminado || !u.empresaSlug) { setUbicando("no-existe"); return; }
      const [anio, mesNum] = String(u.fechaRetiro || "").split("-");
      const mesLabel = MESES.find((m: any) => m.value === String(Number(mesNum)))?.label.toLowerCase();
      const base = u.sedeSlug ? `/dashboard/${u.empresaSlug}/sedes/${u.sedeSlug}` : `/dashboard/${u.empresaSlug}`;
      const destino = anio && mesLabel ? `${base}/historial/${anio}/${mesLabel}/${u.id}` : `${base}/historial`;
      if (destino === window.location.pathname) { setUbicando("no-existe"); return; }
      navigate(destino, { replace: true });
      setTimeout(() => setUbicando("no"), 0);
    });
  }, [servicio, serviciosCargados, socket, registroId, ubicando, navigate]);

  const sincronizarEstadoActual = (uid: string, actual: { servicioId: string; fecha: string; estado: Record<string, any> }) => {
    const rowIndex = extintores.find((e: any) => e.uid === uid)?.rowIndex;
    if (rowIndex === undefined) return;

    let mejor = { fecha: actual.fecha || "", estado: actual.estado };
    servicios.forEach((s: any) => {
      if (s.id === actual.servicioId) return;
      const snap = s.extintorEstados?.[uid];
      if (snap && s.extintorUids.includes(uid) && (s.fechaRetiro || "") > mejor.fecha) {
        mejor = { fecha: s.fechaRetiro || "", estado: snap };
      }
    });
    extintorForm.restoreEstado(rowIndex, mejor.estado);
  };

  useEffect(() => {
    if (!servicio?.id) return;
    extintorForm?.setServicioDestino(servicio.id);
    return () => extintorForm?.setServicioDestino(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servicio?.id]);

  useEffect(() => {
    const saved = extintorForm?.lastSavedExtintor;
    if (!saved || !servicio) return;
    if (saved.isNew && !saved.enServicio && !servicio.extintorUids.includes(saved.uid)) {
      addExtintorToServicio(servicio.id, saved.uid);
    }
    const snapPrevio = servicio.extintorEstados?.[saved.uid];
    const estadoAGuardar = { ...saved.estado, evidencia: snapPrevio?.evidencia ?? saved.estado.evidencia ?? "[]" };
    setExtintorEstado(servicio.id, saved.uid, estadoAGuardar);

    sincronizarEstadoActual(saved.uid, { servicioId: servicio.id, fecha: servicio.fechaRetiro, estado: estadoAGuardar });
    extintorForm.clearLastSavedExtintor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extintorForm?.lastSavedExtintor, servicio?.id]);

  const exportActions = useExportacion(
    socket,
    selectedEmpresa,
    customOrdersServicio.customWeightOrder,
    customOrdersServicio.customEstadoOrder,
    customOrdersServicio.customAgenteOrder,
    activeSede?.id ?? null,
    "historial",
    servicio?.extintorUids ?? [],
    servicio?.id,
    customOrdersServicio.customSedeOrder
  );
  const {
    exporting, whatsappModal, setWhatsappModal, whatsappFormat, setWhatsappFormat,
    whatsappMsg, setWhatsappMsg, exportExcel, executeWhatsapp, openWhatsappModal,
  } = exportActions;

  const extintoresDelRegistro = sortExtintoresPersonalizado(
    extintores
      .filter((e: any) => (servicio?.extintorUids ?? []).includes(e.uid))
      .map((e: any) => {
        const snap = servicio?.extintorEstados?.[e.uid];
        if (!snap) return e;
        const merged = { ...e, ...snap };
        if (typeof snap.evidencia === "string") {
          const fotos = parseEvidencias(snap.evidencia);
          merged.evidencia = fotos.length > 0 ? "__HAS_EVIDENCIA__" : "";
          merged.evidenciaCount = fotos.length;
          merged.evidenciaFotos = fotos;
        } else {
          merged.evidencia = "";
          merged.evidenciaCount = 0;
          merged.evidenciaFotos = [];
        }
        return merged;
      }),
    customOrdersServicio.customWeightOrder,
    customOrdersServicio.customEstadoOrder,
    customOrdersServicio.customAgenteOrder,
    extintores
  );

  const certificado = useCertificadoEditor(socket, selectedEmpresa, activeSede, servicio, extintoresDelRegistro);

  if (!servicio && (!serviciosCargados || ubicando === "buscando")) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 text-zinc-500">
        <div className="w-10 h-10 border-4 border-zinc-800 border-t-red-500 rounded-full animate-spin" />
        <p className="text-sm font-semibold">Cargando servicio...</p>
      </div>
    );
  }

  if (!servicio) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20 text-zinc-500 bg-zinc-900/20 rounded-3xl border border-dashed border-zinc-800">
        <SearchX className="w-14 h-14 text-zinc-600" strokeWidth={1.5} />
        <p className="text-base font-medium">Este registro no existe o fue eliminado.</p>
        <Link to={`../../${mes}`} relative="path" className="text-sm font-bold text-red-400 hover:text-red-300 underline decoration-dotted underline-offset-4">
          Volver al mes
        </Link>
      </div>
    );
  }

  const extintoresDisponibles = extintores
    .filter((e: any) => !servicio.extintorUids.includes(e.uid))
    .filter((e: any) => (e.sedeId || null) === (servicio.sedeId || null))
    .map((e: any) => {
      const snap = getSnapshotHastaFecha(servicios, e.uid, servicio.fechaRetiro);
      return snap ? { ...e, ...snap } : e;
    });

  const registrosDelMes = servicios
    .filter((s: any) => (s.fechaRetiro || "").slice(0, 7) === (servicio.fechaRetiro || "").slice(0, 7))
    .sort((a: any, b: any) => (a.secuencia ?? 0) - (b.secuencia ?? 0));
  const posicionServicio = registrosDelMes.findIndex((s: any) => s.id === servicio.id) + 1;
  const etiquetaServicio = servicio.fechaRetiro
    ? `${ordinalServicio(posicionServicio)} Servicio de ${mesAnioLabel(servicio.fechaRetiro)}`
    : "Servicio";

  const handleDelete = () => {
    deleteServicio(servicio.id, () => navigate(`../../${mes}`, { relative: "path" }));
  };

  const handleAsociarExtintor = (uid: string) => {
    const snap = getSnapshotHastaFecha(servicios, uid, servicio.fechaRetiro);
    const ext = extintores.find((e: any) => e.uid === uid);
    const estadoHistorico = snap || (ext ? {
      estadoExtintor: ext.estadoExtintor,
      realizadoPH: ext.realizadoPH,
      vencimPH: ext.vencimPH,
      motivoBaja: ext.motivoBaja,
    } : null);
    if (estadoHistorico?.estadoExtintor === "De Baja") {
      toast.error("No se puede asociar un extintor dado de baja");
      return;
    }

    addExtintorToServicio(servicio.id, uid, (ok, error) => {
      if (ok) toast.success("Extintor asociado al servicio");
      else toast.error(error || "No se pudo asociar el extintor");
    });
    const estado = estadoHistorico ? {
      estadoExtintor: estadoHistorico.estadoExtintor,
      realizadoPH: estadoHistorico.realizadoPH,
      vencimPH: estadoHistorico.vencimPH,
      motivoBaja: estadoHistorico.motivoBaja,
    } : {};
    setExtintorEstado(servicio.id, uid, estado);
    sincronizarEstadoActual(uid, { servicioId: servicio.id, fecha: servicio.fechaRetiro, estado });
    setAsociarModal(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <Link to=".." relative="path" className="-mb-4 flex items-center gap-1 self-start text-xs font-bold text-zinc-500 hover:text-white transition-colors">
        <ChevronLeft className="w-4 h-4" />Volver a {mesAnioLabel(servicio.fechaRetiro)}
      </Link>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-zinc-900/40 border border-zinc-800/60 rounded-2xl">
        <div>
          <h3 className="text-xl font-black text-white flex items-center gap-2"><History className="w-5 h-5 text-red-500" />{etiquetaServicio}</h3>
          {servicio.notas && <p className="text-sm text-zinc-400 mt-1">{servicio.notas}</p>}
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button onClick={certificado.abrir} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-sm font-bold text-white transition-all active:scale-95">
            <FileText className="w-4 h-4" />Generar certificados
          </button>
          <button onClick={exportExcel} disabled={exporting} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-sm font-bold text-zinc-200 border border-zinc-700 transition-all disabled:opacity-50">
            {exporting ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {exporting ? "Generando..." : "Exportar Excel"}
          </button>
          <MenuMas acciones={[
            { label: "Asociar extintor existente", icono: Link2, onClick: () => setAsociarModal(true) },
            { label: "Eliminar servicio", icono: Trash2, onClick: handleDelete, peligro: true },
          ]} />
        </div>
      </div>

      <TablaExtintoresPanel
        variant="historial"
        extintoresOverride={extintoresDelRegistro}
        onWhatsapp={openWhatsappModal}
        hasWhatsapp={!!selectedEmpresa?.celular}
      />

      {selectedEmpresa && (
        <WhatsappModal
          isOpen={whatsappModal}
          onClose={() => setWhatsappModal(false)}
          empresa={selectedEmpresa}
          format={whatsappFormat}
          setFormat={setWhatsappFormat}
          msg={whatsappMsg}
          setMsg={setWhatsappMsg}
          exporting={exporting}
          onExecute={executeWhatsapp}
        />
      )}

      <AsociarExtintorModal
        isOpen={asociarModal}
        disponibles={extintoresDisponibles}
        onClose={() => setAsociarModal(false)}
        onConfirm={handleAsociarExtintor}
      />

      <CertificadoEditorModal
        incompletos={extintoresDelRegistro.filter((e: any) => esExtintorIncompleto(e)).length}
        isOpen={certificado.modal}
        onClose={() => certificado.setModal(false)}
        datos={certificado.datos}
        onChange={certificado.actualizar}
        filtroAgente={certificado.filtroAgente}
        onCambiarFiltroAgente={certificado.cambiarFiltroAgente}
        filtroEstado={certificado.filtroEstado}
        onCambiarFiltroEstado={certificado.cambiarFiltroEstado}
        estadosDisponibles={certificado.estadosDisponibles}
        onCambiarTipoCertificado={certificado.cambiarTipoCertificado}
        onCambiarTipoIdentificacion={certificado.cambiarTipoIdentificacion}
        onActualizarRating={certificado.actualizarRating}
        onCambiarColumna={certificado.cambiarColumna}
        onCambiarAccionTrabajo={certificado.cambiarAccionTrabajo}
        familiasDisponibles={certificado.familiasDisponibles}
        hayPqs={certificado.hayPqs}
        pqsVariante={certificado.pqsVariante}
        onCambiarPqsVariante={certificado.cambiarPqsVariante}
        plantillas={certificado.plantillas}
        onCargarPlantilla={certificado.cargarPlantilla}
        onGuardarPlantilla={certificado.guardarComoPlantilla}
        guardandoPlantilla={certificado.guardandoPlantilla}
        hojas={certificado.hojas}
        hojasMeta={certificado.hojasMeta}
        hojaActivaIdx={certificado.hojaActivaIdx}
        onSetHojaActivaIdx={certificado.setHojaActivaIdx}
        onAgregarHoja={certificado.agregarHoja}
        onDuplicarHoja={certificado.duplicarHojaActual}
        onEliminarHoja={certificado.eliminarHoja}
        plantillaActivaId={certificado.plantillaActivaId}
        plantillaActivaNombre={certificado.plantillaActivaNombre}
        onActualizarPlantilla={certificado.actualizarPlantilla}
        certificadoGuardadoId={certificado.certificadoGuardadoId}
        guardandoCertificado={certificado.guardandoCertificado}
        hayCambiosPendientes={certificado.hayCambiosPendientes}
        onGuardarCertificado={certificado.guardarCertificado}
        web={certificado.web}
        modoEdicion={certificado.modoEdicion}
        etiquetasDisponibles={catalogLists.ETIQUETAS_CERTIFICADO}
        onCrearEtiqueta={certificado.crearEtiquetaCertificado}
        onUsarModoEstandar={certificado.usarModoEstandar}
      />
    </div>
  );
}
