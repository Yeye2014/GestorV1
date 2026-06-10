import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDashboardStats, getMyPendings, getRecentAlerts } from '../lib/services';
import { getEstadoDetails } from '../lib/statusHelper';
import type { DashboardStats, PendienteItem, AlertaCritica } from '../lib/services';

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    vigentes: 0,
    proximosVencer: 0,
    vencidos: 0,
    copiasActivas: 0
  });
  const [pendings, setPendings] = useState<PendienteItem[]>([]);
  const [alerts, setAlerts] = useState<AlertaCritica[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [dashboardStats, myPendings, recentAlerts] = await Promise.all([
          getDashboardStats(),
          getMyPendings(),
          getRecentAlerts()
        ]);
        setStats(dashboardStats);
        setPendings(myPendings);
        setAlerts(recentAlerts);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-xxl">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Header Section */}
      <div className="mb-xl">
        <h2 className="font-display-lg text-display-lg text-on-surface">Dashboard de Control Documental</h2>
        <p className="font-body-lg text-body-lg text-on-surface-variant mt-xs">Resumen general del estado del sistema de gestión de calidad.</p>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-lg mb-xl">
        {/* Card 1 */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-lg shadow-[0px_2px_4px_rgba(0,0,0,0.05)] flex flex-col justify-between">
          <div className="flex justify-between items-start mb-md">
            <h3 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Documentos Vigentes</h3>
            <div className="p-sm bg-primary-fixed rounded-lg text-primary">
              <span className="material-symbols-outlined">description</span>
            </div>
          </div>
          <div>
            <span className="font-display-lg text-display-lg text-on-surface">{stats.vigentes}</span>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-lg shadow-[0px_2px_4px_rgba(0,0,0,0.05)] flex flex-col justify-between">
          <div className="flex justify-between items-start mb-md">
            <h3 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Próximos a Vencer</h3>
            <div className="p-sm bg-secondary-fixed rounded-lg text-secondary">
              <span className="material-symbols-outlined">event_upcoming</span>
            </div>
          </div>
          <div>
            <span className="font-display-lg text-display-lg text-on-surface">{stats.proximosVencer}</span>
          </div>
        </div>

        {/* Card 3 */}
        <div className={`border rounded-xl p-lg shadow-[0px_2px_4px_rgba(0,0,0,0.05)] flex flex-col justify-between ${
          stats.vencidos > 0 
            ? 'bg-error-container border-error text-on-error-container' 
            : 'bg-surface-container-lowest border-outline-variant'
        }`}>
          <div className="flex justify-between items-start mb-md">
            <h3 className="font-label-md text-label-md uppercase tracking-wider">Vencidos</h3>
            <div className={`p-sm rounded-lg ${stats.vencidos > 0 ? 'bg-error text-on-error' : 'bg-surface-variant text-on-surface'}`}>
              <span className="material-symbols-outlined">warning</span>
            </div>
          </div>
          <div>
            <span className="font-display-lg text-display-lg">{stats.vencidos}</span>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-lg shadow-[0px_2px_4px_rgba(0,0,0,0.05)] flex flex-col justify-between">
          <div className="flex justify-between items-start mb-md">
            <h3 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Copias Controladas Activas</h3>
            <div className="p-sm bg-tertiary-fixed rounded-lg text-tertiary">
              <span className="material-symbols-outlined">content_copy</span>
            </div>
          </div>
          <div>
            <span className="font-display-lg text-display-lg text-on-surface">{stats.copiasActivas}</span>
          </div>
        </div>
      </div>

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl">
        {/* Left Column: Mis Pendientes */}
        <div className="col-span-1 lg:col-span-4 flex flex-col gap-md">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-[0px_2px_4px_rgba(0,0,0,0.05)] overflow-hidden h-full">
            <div className="p-lg border-b border-outline-variant bg-surface">
              <h3 className="font-headline-md text-headline-md text-on-surface">Mis Pendientes</h3>
            </div>
            <div className="p-md flex flex-col gap-md">
              {pendings.length === 0 ? (
                <p className="text-sm text-on-surface-variant text-center py-md">No tienes tareas pendientes.</p>
              ) : (
                pendings.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-md bg-surface-container-low rounded-lg border border-outline-variant">
                    <div className="flex items-center gap-sm">
                      <div className={`w-[40px] h-[40px] rounded-full flex items-center justify-center ${
                        item.tipo === 'revision' ? 'bg-secondary-fixed text-secondary' : 'bg-tertiary-fixed text-tertiary'
                      }`}>
                        <span className="material-symbols-outlined">
                          {item.tipo === 'revision' ? 'rate_review' : 'fact_check'}
                        </span>
                      </div>
                      <div>
                        <p className="font-label-md text-label-md text-on-surface">
                          {item.tipo === 'revision' ? 'Revisión Pendiente' : 'Aprobación Pendiente'}
                        </p>
                        <p className="font-body-sm text-body-sm text-on-surface-variant mt-xs truncate max-w-[150px]">{item.titulo}</p>
                      </div>
                    </div>
                    <Link
                      to="/revision"
                      className="px-md py-sm bg-primary text-on-primary rounded-full font-label-md text-label-md hover:bg-primary-container transition-colors"
                    >
                      {item.tipo === 'revision' ? 'Revisar' : 'Aprobar'}
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Alertas Críticas */}
        <div className="col-span-1 lg:col-span-8">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-[0px_2px_4px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="p-lg border-b border-outline-variant bg-surface flex justify-between items-center">
              <h3 className="font-headline-md text-headline-md text-on-surface">Alertas Críticas ISO 9001 / BPER</h3>
              <Link to="/alertas" className="text-primary font-label-md text-label-md hover:underline flex items-center gap-xs">
                Ver todas <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>arrow_forward</span>
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant">
                    <th className="p-md font-label-md text-label-md text-on-surface-variant">ID Doc</th>
                    <th className="p-md font-label-md text-label-md text-on-surface-variant">Nombre</th>
                    <th className="p-md font-label-md text-label-md text-on-surface-variant">Tipo de Alerta</th>
                    <th className="p-md font-label-md text-label-md text-on-surface-variant">Fecha Límite</th>
                    <th className="p-md font-label-md text-label-md text-on-surface-variant text-right">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.map((alert) => (
                    <tr key={alert.id} className="border-b border-outline-variant hover:bg-surface-container-lowest transition-colors">
                      <td className="p-md font-code-sm text-code-sm text-on-surface">{alert.codigo}</td>
                      <td className="p-md font-body-md text-body-md text-on-surface font-medium">{alert.nombre}</td>
                      <td className="p-md">
                        <span className={`inline-flex items-center px-sm py-xs rounded-full font-label-md text-label-md gap-xs ${
                          alert.estadoAlerta === 'vencido' 
                            ? 'bg-error-container text-on-error-container' 
                            : alert.estadoAlerta === 'sin_socializar'
                            ? 'bg-secondary-fixed text-on-secondary-fixed'
                            : 'bg-surface-variant text-on-surface-variant border border-outline-variant'
                        }`}>
                          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                            {alert.estadoAlerta === 'vencido' ? 'warning' : alert.estadoAlerta === 'sin_socializar' ? 'campaign' : 'archive'}
                          </span> 
                          {alert.tipoAlerta}
                        </span>
                      </td>
                      <td className={`p-md font-body-sm text-body-sm font-medium ${alert.estadoAlerta === 'vencido' ? 'text-error' : 'text-on-surface-variant'}`}>
                        {alert.fechaLimite}
                      </td>
                      <td className="p-md text-right">
                        <Link to="/listado-maestro" className="p-xs text-on-surface-variant hover:text-primary transition-colors inline-block">
                          <span className="material-symbols-outlined">visibility</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Section: Mi Histórico */}
      <div className="mt-xl">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-[0px_2px_4px_rgba(0,0,0,0.05)] overflow-hidden">
          <div className="p-lg border-b border-outline-variant bg-surface flex justify-between items-center">
            <div className="flex items-center gap-sm">
              <span className="material-symbols-outlined text-primary">history</span>
              <h3 className="font-headline-md text-headline-md text-on-surface">Mi Histórico (Acciones Recientes)</h3>
            </div>
            <span className="text-xs text-on-surface-variant font-medium">Usuario: Dra. Elena Garzón</span>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant">
                  <th className="p-md font-label-md text-label-md text-on-surface-variant text-xs uppercase tracking-wider">Documento</th>
                  <th className="p-md font-label-md text-label-md text-on-surface-variant text-xs uppercase tracking-wider">Acción Realizada</th>
                  <th className="p-md font-label-md text-label-md text-on-surface-variant text-xs uppercase tracking-wider">Versión</th>
                  <th className="p-md font-label-md text-label-md text-on-surface-variant text-xs uppercase tracking-wider">Fecha / Hora</th>
                  <th className="p-md font-label-md text-label-md text-on-surface-variant text-xs uppercase tracking-wider">Estado</th>
                  <th className="p-md font-label-md text-label-md text-on-surface-variant text-xs uppercase tracking-wider">Detalles de la Operación</th>
                </tr>
              </thead>
              <tbody className="font-body-sm text-body-sm divide-y divide-outline-variant/50">
                <tr className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="p-md font-code-sm text-code-sm text-primary font-bold">POE-001</td>
                  <td className="p-md text-on-surface font-medium">Revisado y Aprobado</td>
                  <td className="p-md font-mono text-xs">v2.0</td>
                  <td className="p-md text-on-surface-variant text-xs">Hoy - {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                  <td className="p-md">
                    {(() => {
                      const details = getEstadoDetails('Vigente');
                      return (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${details.classes}`}>
                          {details.label}
                        </span>
                      );
                    })()}
                  </td>
                  <td className="p-md text-on-surface-variant text-xs">Firma digital registrada. Aprobación de EPP N95 y amonios de 5ta gen.</td>
                </tr>
                <tr className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="p-md font-code-sm text-code-sm text-primary font-bold">FOR-045</td>
                  <td className="p-md text-on-surface font-medium">Revisado y Aprobado</td>
                  <td className="p-md font-mono text-xs">v1.2</td>
                  <td className="p-md text-on-surface-variant text-xs">Ayer</td>
                  <td className="p-md">
                    {(() => {
                      const details = getEstadoDetails('Vigente');
                      return (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${details.classes}`}>
                          {details.label}
                        </span>
                      );
                    })()}
                  </td>
                  <td className="p-md text-on-surface-variant text-xs">Aprobación de cláusula de exención de responsabilidad civil médica.</td>
                </tr>
                <tr className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="p-md font-code-sm text-code-sm text-primary font-bold">MAN-002</td>
                  <td className="p-md text-on-surface font-medium">Creado Borrador</td>
                  <td className="p-md font-mono text-xs">v1.0</td>
                  <td className="p-md text-on-surface-variant text-xs">Hace 3 días</td>
                  <td className="p-md">
                    {(() => {
                      const details = getEstadoDetails('En revisión');
                      return (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${details.classes}`}>
                          {details.label}
                        </span>
                      );
                    })()}
                  </td>
                  <td className="p-md text-on-surface-variant text-xs">Creación inicial del Manual de Inducción de Personal Nuevo.</td>
                </tr>
                <tr className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="p-md font-code-sm text-code-sm text-primary font-bold">FOR-015</td>
                  <td className="p-md text-on-surface font-medium">Aprobado y Publicado</td>
                  <td className="p-md font-mono text-xs">v1.0</td>
                  <td className="p-md text-on-surface-variant text-xs">15 Feb 2026</td>
                  <td className="p-md">
                    {(() => {
                      const details = getEstadoDetails('Vigente');
                      return (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${details.classes}`}>
                          {details.label}
                        </span>
                      );
                    })()}
                  </td>
                  <td className="p-md text-on-surface-variant text-xs">Formatos para el registro de hallazgos en auditorías internas ISO 9001.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
