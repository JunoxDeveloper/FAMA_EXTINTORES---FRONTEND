import type { Dispatch, SetStateAction } from "react";
import CampoDistrito from "../../../components/ui/CampoDistrito";
import { Building2, Check, LoaderCircle, MapPin, Save, TriangleAlert, User } from "lucide-react";
import type { EmpresaData } from "../../../types";
import { validarRucPorTipo, detectarTipoClientePorRuc } from "../../../utils/empresas";
import { Card, Field, inputCls } from "../components/FormularioUI";
import { buscarEmpresasParecidas, detectarPosiblesSedes } from "../../../utils/duplicados";
import AvisoEmpresasParecidas from "../../../components/ui/AvisoEmpresasParecidas";

interface EmpresaFormViewProps {
  empresa: EmpresaData;
  setEmpresa: Dispatch<SetStateAction<EmpresaData>>;
  handleEmpresaSave: () => void;
  saving: boolean;
  connected: boolean;
  empresasExistentes?: { id: string; razonSocial: string; ruc?: string | null; sedes?: { id: string; nombre: string }[] }[];
  onUsarEmpresa?: (id: string, sedeId: string | null) => void;
}

export default function EmpresaFormView({ empresa, setEmpresa, handleEmpresaSave, saving, connected, empresasExistentes = [], onUsarEmpresa }: EmpresaFormViewProps) {
  const tipoCliente = empresa.tipoCliente || "";
  const esPersona = tipoCliente === "persona";
  const maxLen = esPersona ? 8 : 11;
  const errorRuc = tipoCliente ? validarRucPorTipo(tipoCliente, empresa.ruc) : null;
  const parecidas = empresa.razonSocial.trim().length >= 3 || empresa.ruc
    ? buscarEmpresasParecidas({ id: empresa.id, razonSocial: empresa.razonSocial, ruc: empresa.ruc }, empresasExistentes)
    : [];
  const NUEVA = "__empresa_nueva__";
  const posibleSede = !empresa.id && empresa.razonSocial.trim().length >= 5
    ? detectarPosiblesSedes([...empresasExistentes, { id: NUEVA, razonSocial: empresa.razonSocial }]).find((p) => p.origen === NUEVA) || null
    : null;
  const matriz = posibleSede ? empresasExistentes.find((e) => e.id === posibleSede.destino) : null;
  const motivoBloqueo = !connected
    ? "Sin conexión con el servidor"
    : !empresa.razonSocial
      ? "Ingresa la razón social para poder guardar"
      : empresa.ruc.length > 0 && empresa.ruc.length !== maxLen
        ? `El ${esPersona ? "DNI" : "RUC"} debe tener ${maxLen} dígitos`
        : null;

  const setRuc = (valor: string) => {
    const limpio = valor.replace(/\D/g, "").slice(0, maxLen);
    setEmpresa((p) => {
      const detectado = p.tipoCliente !== "persona" ? detectarTipoClientePorRuc(limpio) : null;
      return { ...p, ruc: limpio, tipoCliente: detectado || p.tipoCliente };
    });
  };

  return (
    <div className="scroll-area h-full overflow-y-auto p-4 md:p-8 flex flex-col gap-6 max-w-4xl mx-auto w-full">
      <Card title="Datos de la Empresa" icon={Building2}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
          <Field label="Razón Social" className="sm:col-span-2">
            <input className={inputCls} value={empresa.razonSocial} onChange={(e) => setEmpresa((p) => ({ ...p, razonSocial: e.target.value }))} placeholder="Nombre oficial de la empresa" />
          </Field>
          {posibleSede && matriz && (
            <div className="sm:col-span-2 flex flex-col gap-2.5 p-4 rounded-2xl bg-sky-50 border-2 border-sky-200">
              <p className="flex items-start gap-2 text-sm font-bold text-sky-900">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-sky-600" />
                <span>{posibleSede.sedeNombre ? <>Parece la sede <b>«{posibleSede.sedeNombre}»</b> de <b>{matriz.razonSocial}</b>.</> : <>Parece una sede o área de <b>{matriz.razonSocial}</b>, que ya está registrada.</>}</span>
              </p>
              {onUsarEmpresa && (
                <button type="button" onClick={() => onUsarEmpresa(matriz.id, posibleSede.sedeId)} className="self-start px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-black">
                  Usar {matriz.razonSocial}{posibleSede.sedeNombre ? ` → ${posibleSede.sedeNombre}` : ""}
                </button>
              )}
              <p className="text-xs font-medium text-sky-800/80">Si es otra empresa, puedes guardarla igual.</p>
            </div>
          )}
          {parecidas.length > 0 && (
            <div className="sm:col-span-2">
              <AvisoEmpresasParecidas parecidas={parecidas} tema="claro" />
            </div>
          )}
          <Field label="Dirección" className="sm:col-span-2">
            <input className={inputCls} value={empresa.direccion} onChange={(e) => setEmpresa((p) => ({ ...p, direccion: e.target.value }))} placeholder="Dirección completa" />
          </Field>
          <Field label="Distrito">
            <CampoDistrito className={inputCls} value={empresa.distrito || ""} onChange={(v) => setEmpresa((p) => ({ ...p, distrito: v }))} tema="claro" />
          </Field>
          <Field label="Tipo de Cliente">
            <select className={inputCls} value={tipoCliente} onChange={(e) => setEmpresa((p) => ({ ...p, tipoCliente: e.target.value || null }))}>
              <option value="">Sin clasificar</option>
              <option value="persona">Persona (DNI)</option>
              <option value="ruc10">RUC 10</option>
              <option value="ruc20">RUC 20</option>
            </select>
          </Field>
          <Field label={esPersona ? "DNI" : "RUC"} className="sm:col-span-2">
            <div className="relative">
              <input className={inputCls} value={empresa.ruc} onChange={(e) => setRuc(e.target.value)} placeholder={esPersona ? "8 dígitos" : "20xxxxxxxxx"} inputMode="numeric" maxLength={maxLen} style={{ paddingRight: "4.5rem" }} />
              <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs md:text-xs font-bold ${empresa.ruc.length === maxLen ? "text-emerald-500" : "text-zinc-400 bg-zinc-50 px-1"}`}>
                <span className="inline-flex items-center gap-0.5">{empresa.ruc.length}/{maxLen}{empresa.ruc.length === maxLen && <Check className="w-3.5 h-3.5" strokeWidth={3} />}</span>
              </span>
            </div>
            {errorRuc && <p className="flex items-center gap-1 text-xs font-bold text-amber-600 mt-1.5"><TriangleAlert className="w-3.5 h-3.5" />{errorRuc}</p>}
          </Field>
        </div>
      </Card>

      <Card title="Datos del Solicitante" icon={User}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
          <Field label="Nombres y Apellidos" className="sm:col-span-2">
            <input className={inputCls} value={empresa.nombresApellidos} onChange={(e) => setEmpresa((p) => ({ ...p, nombresApellidos: e.target.value }))} placeholder="Nombre completo del contacto" />
          </Field>
          <Field label="Celular">
            <input className={inputCls} value={empresa.celular} onChange={(e) => setEmpresa((p) => ({ ...p, celular: e.target.value }))} placeholder="9xx xxx xxx" inputMode="tel" />
          </Field>
          <Field label="N° Orden de Trabajo">
            <input className={inputCls} value={empresa.nOrdenTrabajo} onChange={(e) => setEmpresa((p) => ({ ...p, nOrdenTrabajo: e.target.value }))} placeholder="Ej: OT-0001" />
          </Field>
        </div>
      </Card>

      <div className="flex flex-col pt-2 pb-8">
        <button
          onClick={handleEmpresaSave}
          disabled={saving || !!motivoBloqueo}
          className="w-full py-4 md:py-5 rounded-2xl bg-red-700 text-white font-black text-sm md:text-base disabled:opacity-50 hover:bg-red-600 shadow-xl shadow-red-900/20 transition-all active:scale-95 hover:-translate-y-0.5 flex items-center justify-center gap-2"
        >
          {saving ? <LoaderCircle className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          {saving ? "Guardando información..." : "Guardar Datos de Empresa"}
        </button>
        {motivoBloqueo && !saving && (
          <p className="text-xs font-bold text-zinc-400 text-center mt-2.5">{motivoBloqueo}</p>
        )}
      </div>
    </div>
  );
}
