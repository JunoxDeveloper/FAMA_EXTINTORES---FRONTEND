import { useEffect, useState, type ReactNode } from "react";
import { Archive, BarChart3, Bell, Briefcase, ClipboardList, Settings2, Wrench, BookOpen, ChevronLeft, ClipboardCheck, DatabaseBackup, FlaskConical, Globe, Store, GraduationCap, LoaderCircle, FireExtinguisher, LogOut, MapPin, Mic, Package, PanelLeftClose, PanelLeftOpen, Receipt, Smartphone, Users, type LucideIcon } from "lucide-react";
import Notificaciones from "../../components/ui/Notificaciones";
import type { Usuario } from "../../types";
import { Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { useSocket } from "../../hooks/useSocket";
import { useArchivados } from "./administracion/useArchivados";
import { useUsuarios } from "./administracion/useUsuarios";
import { useRespaldo } from "./administracion/useRespaldo";
import UsuariosModal from "./administracion/UsuariosModal";
import ArchivadosModal from "./administracion/ArchivadosModal";
import CatalogosModal from "./administracion/CatalogosModal";
import EmpresasPage from "./empresas/EmpresasPage";
import EmpresaLayout from "./empresas/EmpresaLayout";
import ExtintoresPage from "./extintores/ExtintoresPage";
import HistorialPage from "./historial/HistorialPage";
import HistorialMesPage from "./historial/HistorialMesPage";
import ServicioDetallePage from "./historial/ServicioDetallePage";
import CertificadosPage from "./certificados/CertificadosPage";
import SedesPage from "./sedes/SedesPage";
import InventarioPage from "./inventario/InventarioPage";
import CotizacionesPage from "./cotizaciones/CotizacionesPage";
import SolicitudesWebPage from "./web/SolicitudesWebPage";
import ProductosWebPage from "./web/productos/ProductosWebPage";
import AnaliticaWebPage from "./analitica/AnaliticaWebPage";
import CapacitacionPage from "./capacitacion/CapacitacionPage";
import UbicacionesPage from "./ubicaciones/UbicacionesPage";
import InspeccionesPage from "./inspecciones/InspeccionesPage";
import { useSolicitudesWebBadge } from "./web/useSolicitudesWeb";
import AlertasPage from "./alertas/AlertasPage";
import VozAprendizajePage from "./voz/VozAprendizajePage";
import { useAlertasBadge } from "./alertas/useAlertas";

const SIDEBAR_KEY = "fama_dashboard_sidebar";

const NOMBRE_ROL: Record<string, string> = { boss: "Jefe", admin: "Administrador", worker: "Técnico" };


export default function DashboardPage({ user, onLogout }: { user: Usuario; onLogout: () => void }) {
  const { socket, connected, catalogs } = useSocket(user.id, onLogout);
  const location = useLocation();

  const [, setCatalogModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    try { return localStorage.getItem(SIDEBAR_KEY) !== "0"; } catch { return true; }
  });
  // En pantallas de menos de 1280 px el menú empieza contraído para dejar espacio al contenido.
  const [pantallaAncha, setPantallaAncha] = useState(() => typeof window === "undefined" || window.matchMedia("(min-width: 1280px)").matches);
  const [abiertoEnChica, setAbiertoEnChica] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const cambio = () => { setPantallaAncha(mq.matches); setAbiertoEnChica(false); };
    mq.addEventListener("change", cambio);
    return () => mq.removeEventListener("change", cambio);
  }, []);
  const menuAbierto = pantallaAncha ? sidebarOpen : abiertoEnChica;
  const alternarSidebar = () => {
    if (!pantallaAncha) { setAbiertoEnChica((v) => !v); return; }
    setSidebarOpen((v) => {
      try { localStorage.setItem(SIDEBAR_KEY, v ? "0" : "1"); } catch { }
      return !v;
    });
  };

  const archived = useArchivados(socket, user.role);
  const respaldo = useRespaldo(socket);
  const {
    setArchivedView, archivedEmpresas, archivedExtintores, archivedInventario, archivedCotizaciones,
    archivedTab, setArchivedTab, loadingArchived, expandedArchived, setExpandedArchived,
    openArchivedView, restoreEmpresa, hardDeleteEmpresa, restoreExtintor, hardDeleteExtintor,
    restoreInventario, hardDeleteInventario, restoreCotizacion, hardDeleteCotizacion,
  } = archived;

  const usersManagement = useUsuarios(socket, user.role);
  const {
    setUsersModal, usersList, userForm, setUserForm,
    editingUserId, setEditingUserId, savingUser, userError,
    openUsersModal, saveUser, deleteUser,
  } = usersManagement;

  const enSeccionAlterna = location.pathname.startsWith("/dashboard/inventario") || location.pathname.startsWith("/dashboard/cotizaciones") || location.pathname.startsWith("/dashboard/web") || location.pathname.startsWith("/dashboard/productos-web") || location.pathname.startsWith("/dashboard/analitica-web") || location.pathname.startsWith("/dashboard/capacitacion") || location.pathname.startsWith("/dashboard/ubicaciones") || location.pathname.startsWith("/dashboard/inspecciones") || location.pathname.startsWith("/dashboard/alertas") || location.pathname.startsWith("/dashboard/voz") || location.pathname.startsWith("/dashboard/revision-datos") || ["/dashboard/usuarios", "/dashboard/catalogos", "/dashboard/archivados", "/dashboard/respaldo"].some((r) => location.pathname.startsWith(r));

  const totalAlertas = useAlertasBadge(socket);
  const solicitudesWeb = useSolicitudesWebBadge(socket);

  const enRuta = (ruta: string) => location.pathname.startsWith(ruta);
  type ItemMenu = { to: string; label: string; icono: LucideIcon; activo: boolean; badge?: number };
  const esGestion = user.role === "boss" || user.role === "admin";
  // Menú agrupado por secciones (como «Experimental»).
  type Grupo = { titulo: string; icono: LucideIcon; tono: string; items: ItemMenu[] };
  const grupos: Grupo[] = [
    { titulo: "Operación", icono: Wrench, tono: "text-zinc-500", items: [
      { to: "/dashboard", label: "Clientes", icono: FireExtinguisher, activo: !enSeccionAlterna },
      ...(esGestion ? [{ to: "/dashboard/inspecciones", label: "Inspecciones", icono: ClipboardCheck, activo: enRuta("/dashboard/inspecciones") }] : []),
      { to: "/dashboard/alertas", label: "Alertas", icono: Bell, activo: enRuta("/dashboard/alertas"), badge: totalAlertas },
      ...(user.role === "boss" ? [{ to: "/dashboard/voz", label: "Dictado por Voz", icono: Mic, activo: enRuta("/dashboard/voz") }] : []),
    ] },
    { titulo: "Comercial", icono: Briefcase, tono: "text-zinc-500", items: [
      { to: "/dashboard/inventario", label: "Inventario", icono: Package, activo: enRuta("/dashboard/inventario") },
      { to: "/dashboard/cotizaciones", label: "Cotizaciones", icono: Receipt, activo: enRuta("/dashboard/cotizaciones") },
    ] },
    { titulo: "Web", icono: Globe, tono: "text-zinc-500", items: [
      { to: "/dashboard/web", label: "Solicitudes Web", icono: Globe, activo: enRuta("/dashboard/web"), badge: solicitudesWeb },
      ...(esGestion ? [
        { to: "/dashboard/productos-web", label: "Productos Web", icono: Store, activo: enRuta("/dashboard/productos-web") },
        { to: "/dashboard/analitica-web", label: "Analítica Web", icono: BarChart3, activo: enRuta("/dashboard/analitica-web") },
      ] : []),
    ] },
    { titulo: "Administración", icono: Settings2, tono: "text-zinc-500", items: esGestion ? [
      ...(user.role === "boss" ? [{ to: "/dashboard/usuarios", label: "Usuarios", icono: Users, activo: enRuta("/dashboard/usuarios") }] : []),
      { to: "/dashboard/catalogos", label: "Catálogos", icono: BookOpen, activo: enRuta("/dashboard/catalogos") },
      { to: "/dashboard/archivados", label: "Archivados", icono: Archive, activo: enRuta("/dashboard/archivados") },
      { to: "/dashboard/revision-datos", label: "Revisión de datos", icono: ClipboardList, activo: enRuta("/dashboard/revision-datos") },
      ...(user.role === "boss" ? [{ to: "/dashboard/respaldo", label: "Respaldo", icono: DatabaseBackup, activo: enRuta("/dashboard/respaldo") }] : []),
    ] : [] },
    { titulo: "Experimental", icono: FlaskConical, tono: "text-amber-500/80", items: esGestion ? [
      { to: "/dashboard/ubicaciones", label: "Ubicación de extintores", icono: MapPin, activo: enRuta("/dashboard/ubicaciones") },
      { to: "/dashboard/capacitacion", label: "Capacitaciones virtuales", icono: GraduationCap, activo: enRuta("/dashboard/capacitacion") },
    ] : [] },
  ].filter((g) => g.items.length > 0);

  const enlaceMenu = (grupo: string) => ({ to, label, icono: Icono, activo, badge }: ItemMenu) => (
    <Link key={to} to={to} title={menuAbierto ? undefined : `${grupo} · ${label}`} aria-label={menuAbierto ? undefined : label} aria-current={activo ? "page" : undefined}
      className={`relative flex-1 md:flex-none whitespace-nowrap rounded-xl text-sm font-bold transition-all flex items-center gap-2.5 ${menuAbierto ? "px-3 py-2.5" : "px-0 py-2.5 justify-center"} ${activo ? "bg-red-950/40 text-red-300" : "text-zinc-400 hover:text-white hover:bg-zinc-900/70"}`}>
      {activo && <span className="hidden md:block absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-red-500" aria-hidden />}
      <Icono className="w-4 h-4 shrink-0" />
      {menuAbierto && <span className="hidden sm:inline md:inline">{label}</span>}
      {!!badge && (
        <span className={`${menuAbierto ? "ml-auto" : "absolute top-0.5 right-0.5"} min-w-5 h-5 px-1.5 rounded-full bg-red-600 text-white text-xs font-black flex items-center justify-center`}>
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Link>
  );

  return (
    <div className="panel-oscuro min-h-screen bg-zinc-950 text-zinc-100 selection:bg-red-500/30 pb-10">

      <Notificaciones tema="oscuro" />

      <header className="sticky top-0 z-30 backdrop-blur-2xl bg-zinc-950/80 border-b border-zinc-800/60 shadow-sm">
        <div className="max-w-480 mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            {location.pathname !== "/dashboard" && (
              <Link to="/dashboard"
                className="w-9 h-9 shrink-0 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 flex items-center justify-center transition-all text-zinc-400 hover:text-white shadow-sm hover:shadow-md active:scale-95"
                title="Volver al directorio" aria-label="Volver al directorio">
                <ChevronLeft className="w-5 h-5" />
              </Link>
            )}
            <div className="flex items-center gap-3">
              <div>
                <p className="text-lg sm:text-xl font-black tracking-[3px] text-white leading-none">FAMA</p>
                <p className="text-xs font-bold tracking-[4px] uppercase text-red-500 mt-0.5">Dashboard</p>
              </div>
              <div className="h-7 w-px bg-zinc-800 mx-1 sm:mx-2 hidden sm:block" />
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900/50 border border-zinc-800/50">
                <span className={`w-2 h-2 rounded-full ${connected ? "bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" : "bg-zinc-600"}`} />
                <span className="text-[11px] text-zinc-400 font-semibold tracking-wide whitespace-nowrap">
                  {connected ? "En línea" : "Desconectado"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/app" title="Abrir la app móvil de técnicos"
              className="px-3 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-900/50 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 transition-all flex items-center gap-2 whitespace-nowrap">
              <Smartphone className="w-4 h-4" />
              <span className="hidden xl:inline">App móvil</span>
            </Link>
            <div className="h-7 w-px bg-zinc-800 mx-1 hidden sm:block" />
            <div className="flex items-center gap-3 pl-1 sm:pl-0">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-zinc-200 leading-none whitespace-nowrap">{user.displayName}</p>
                <p className={`text-[11px] font-bold mt-1 leading-none ${user.role === "boss" ? "text-red-400" : "text-amber-400"}`}>{NOMBRE_ROL[user.role] ?? user.role}</p>
              </div>
              <button onClick={onLogout}
                className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-red-950/50 border border-zinc-800 hover:border-red-900/50 flex items-center justify-center text-zinc-400 hover:text-red-400 transition-all active:scale-95 shadow-sm"
                title="Cerrar sesión" aria-label="Cerrar sesión">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-480 mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col md:flex-row gap-6">
        <aside aria-label="Menú principal" className={`shrink-0 flex md:flex-col gap-1.5 md:gap-0 transition-all md:sticky md:top-24 md:self-start md:max-h-[calc(100vh-7rem)] md:overflow-y-auto overflow-x-auto scrollbar-hide ${menuAbierto ? "md:w-56" : "md:w-14"}`}>
          <button
            onClick={alternarSidebar}
            className={`hidden md:flex py-2.5 mb-1 rounded-xl text-sm font-bold text-zinc-500 hover:text-white hover:bg-zinc-900/50 items-center gap-2 ${menuAbierto ? "px-3" : "justify-center"}`}
            title={menuAbierto ? "Contraer menú" : "Expandir menú"}
            aria-label={menuAbierto ? "Contraer menú" : "Expandir menú"}
            aria-expanded={menuAbierto}
          >
            {menuAbierto ? <PanelLeftClose className="w-4 h-4 shrink-0" /> : <PanelLeftOpen className="w-4 h-4 shrink-0" />}
            {menuAbierto && "Contraer menú"}
          </button>
          {grupos.map((g, i) => (
            <nav key={g.titulo} aria-label={g.titulo}
              className={`contents md:flex md:flex-col md:gap-0.5 ${i > 0 ? "md:mt-2 md:pt-3 md:border-t md:border-zinc-800/80" : "md:mt-1"}`}>
              {menuAbierto ? (
                <p className={`hidden md:flex items-center gap-2 px-3 pb-1.5 text-[11px] font-black uppercase tracking-[0.14em] ${g.titulo === "Experimental" ? "text-amber-500/90" : "text-zinc-500"}`}>
                  {g.titulo}
                  {g.titulo === "Experimental" && <span className="px-1.5 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-xs tracking-normal normal-case">Beta</span>}
                </p>
              ) : (
                <span className="sr-only">{g.titulo}</span>
              )}
              {i > 0 && <div className="md:hidden w-px bg-zinc-800 shrink-0 mx-1" />}
              {g.items.map(enlaceMenu(g.titulo))}
            </nav>
          ))}
        </aside>
        <div className="flex-1 min-w-0">
        <Routes>
          <Route index element={<EmpresasPage socket={socket} role={user.role} catalogs={catalogs} />} />
          <Route path="inventario" element={<InventarioPage socket={socket} catalogs={catalogs} userRole={user.role} />} />
          <Route path="cotizaciones" element={<CotizacionesPage socket={socket} />} />
          <Route path="web" element={<SolicitudesWebPage socket={socket} />} />
          {(user.role === "boss" || user.role === "admin") && <Route path="productos-web" element={<ProductosWebPage socket={socket} />} />}
          {(user.role === "boss" || user.role === "admin") && <Route path="analitica-web" element={<AnaliticaWebPage socket={socket} />} />}
          {(user.role === "boss" || user.role === "admin") && <Route path="capacitacion" element={<CapacitacionPage socket={socket} />} />}
          {(user.role === "boss" || user.role === "admin") && <Route path="ubicaciones" element={<UbicacionesPage socket={socket} />} />}
          {(user.role === "boss" || user.role === "admin") && <Route path="inspecciones" element={<InspeccionesPage socket={socket} />} />}
          <Route path="alertas" element={<AlertasPage socket={socket} />} />
          {(user.role === "boss" || user.role === "admin") && <Route path="revision-datos" element={<EmpresasPage socket={socket} role={user.role} catalogs={catalogs} modo="revision" />} />}
          {user.role === "boss" && <Route path="usuarios" element={<PaginaAdmin alEntrar={openUsersModal} listo={!!socket && connected}><UsuariosModal comoPagina isOpen onClose={() => setUsersModal(false)} usersList={usersList} userForm={userForm} setUserForm={setUserForm} editingUserId={editingUserId} setEditingUserId={setEditingUserId} savingUser={savingUser} userError={userError} claveFabrica={usersManagement.claveFabrica} onSave={saveUser} onDelete={deleteUser} /></PaginaAdmin>} />}
          {(user.role === "boss" || user.role === "admin") && <Route path="catalogos" element={<CatalogosModal comoPagina isOpen onClose={() => setCatalogModal(false)} catalogs={catalogs} socket={socket} userRole={user.role} />} />}
          {(user.role === "boss" || user.role === "admin") && <Route path="archivados" element={<PaginaAdmin alEntrar={openArchivedView} listo={!!socket && connected}><ArchivadosModal
            comoPagina
            isOpen
            onClose={() => setArchivedView(false)}
            tab={archivedTab}
            setTab={setArchivedTab}
            empresas={archivedEmpresas}
            extintores={archivedExtintores}
            inventario={archivedInventario}
            cotizaciones={archivedCotizaciones}
            loading={loadingArchived}
            expanded={expandedArchived}
            setExpanded={setExpandedArchived}
            onRestoreEmpresa={restoreEmpresa}
            onHardDeleteEmpresa={hardDeleteEmpresa}
            onRestoreExtintor={restoreExtintor}
            onHardDeleteExtintor={hardDeleteExtintor}
            onRestoreInventario={restoreInventario}
            onHardDeleteInventario={hardDeleteInventario}
            onRestoreCotizacion={restoreCotizacion}
            onHardDeleteCotizacion={hardDeleteCotizacion}
            userRole={user.role}
          /></PaginaAdmin>} />}
          {user.role === "boss" && <Route path="respaldo" element={<PaginaRespaldo descargar={respaldo.descargar} descargando={respaldo.descargando} />} />}
          {user.role === "boss" && <Route path="voz" element={<VozAprendizajePage socket={socket} catalogs={catalogs} role={user.role} />} />}
          <Route path=":empresaSlug" element={<EmpresaLayout socket={socket} catalogs={catalogs} user={user} />}>
            <Route index element={<Navigate to="extintores" replace />} />
            <Route path="extintores" element={<ExtintoresPage />} />
            <Route path="historial" element={<HistorialPage />} />
            <Route path="historial/:anio/:mes" element={<HistorialMesPage />} />
            <Route path="historial/:anio/:mes/:registroId" element={<ServicioDetallePage />} />
            <Route path="certificados" element={<CertificadosPage />} />
            <Route path="sedes" element={<SedesPage />} />
            <Route path="sedes/:sedeSlug">
              <Route index element={<Navigate to="extintores" replace />} />
              <Route path="extintores" element={<ExtintoresPage />} />
              <Route path="historial" element={<HistorialPage />} />
              <Route path="historial/:anio/:mes" element={<HistorialMesPage />} />
              <Route path="historial/:anio/:mes/:registroId" element={<ServicioDetallePage />} />
              <Route path="certificados" element={<CertificadosPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>

        </div>
      </main>
    </div>
  );
}

/** Páginas de Administración: carga sus datos al entrar. */
function PaginaAdmin({ alEntrar, listo, children }: { alEntrar: () => void; listo: boolean; children: ReactNode }) {
  // Se pide la información cuando la conexión está lista (y otra vez si se reconecta).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (listo) alEntrar(); }, [listo]);
  return <>{children}</>;
}

function PaginaRespaldo({ descargar, descargando }: { descargar: () => void; descargando: boolean }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-black text-white flex items-center gap-2.5"><DatabaseBackup className="w-5 h-5 text-red-500" />Respaldo</h1>
        <p className="text-sm text-zinc-400 mt-1">Una copia completa de los datos del sistema para guardarla fuera del servidor.</p>
      </div>
      <div className="bg-zinc-900/40 border border-zinc-800/60 rounded-2xl p-6 flex flex-col gap-4 max-w-2xl">
        <ul className="text-sm text-zinc-300 space-y-1.5 list-disc pl-5">
          <li>Incluye todos los datos: empresas, sedes, extintores, servicios, fotos, certificados, cotizaciones, inventario y configuraciones. Las contraseñas de los usuarios no se incluyen.</li>
          <li>Contiene información de tus clientes: no lo compartas por correo ni lo subas a carpetas públicas.</li>
          <li>Guárdalo en un lugar seguro y fuera de esta computadora (por ejemplo, un disco externo de la empresa).</li>
          <li>Recomendado: descargar uno cada semana y antes de cualquier actualización del sistema.</li>
        </ul>
        <button onClick={descargar} disabled={descargando} className="self-start flex items-center gap-2 px-5 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-sm font-bold text-white disabled:opacity-60 active:scale-95 transition-all">
          {descargando ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <DatabaseBackup className="w-4 h-4" />}
          {descargando ? "Preparando respaldo…" : "Descargar respaldo"}
        </button>
      </div>
    </div>
  );
}