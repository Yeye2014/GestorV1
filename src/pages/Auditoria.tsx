import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useModals } from '../components/ModalProvider';

interface ReportRow {
  id: string;
  nombre: string;
  tipo: string;
  fechaGeneracion: string;
  formato: string;
}

interface LogEntry {
  id: string;
  usuario_nombre: string;
  accion: string;
  fecha_hora: string;
  detalle: any;
}

export const Auditoria: React.FC = () => {
  const { showAlert } = useModals();
  const [reports, setReports] = useState<ReportRow[]>([
    { id: '1', nombre: 'Informe de Desempeño Documental ISO 9001 - Q1 2026', tipo: 'Calidad', fechaGeneracion: '07/06/2026 12:35', formato: 'PDF' },
    { id: '2', nombre: 'Bitácora Completa de Trazabilidad y Log de Auditoría', tipo: 'Sistemas', fechaGeneracion: '06/06/2026 09:12', formato: 'XLSX' },
    { id: '3', nombre: 'Reporte de Cumplimiento BPER y Radiofarmacia', tipo: 'Clínico', fechaGeneracion: '01/06/2026 15:44', formato: 'PDF' }
  ]);

  const [findings] = useState([
    { id: '1', titulo: 'Copia obsoleta en Lab 2', subtitulo: 'Doc: M-LAB-012 • Hace 2h', icon: 'history_edu', alert: true },
    { id: '2', titulo: 'Cambio sin firma - POE-045', subtitulo: 'Dpto. Calidad • Hace 5h', icon: 'edit_document', alert: false }
  ]);

  const [loading, setLoading] = useState(false);
  const [recentLogs, setRecentLogs] = useState<LogEntry[]>([]);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('log_auditoria')
        .select('*')
        .order('fecha_hora', { ascending: false })
        .limit(5);

      if (error) throw error;
      if (data) {
        setRecentLogs(data);
      }
    } catch (err) {
      console.error('Error fetching auditoria logs:', err);
    }
  };

  const handleGenerateReport = async (nombre: string, tipo: string, formato: string) => {
    setLoading(true);
    try {
      const dateStr = new Date().toLocaleString();
      const newReport: ReportRow = {
        id: (reports.length + 1).toString(),
        nombre: `${nombre} - ${new Date().toLocaleDateString()}`,
        tipo,
        fechaGeneracion: dateStr,
        formato
      };

      // Insert log in Supabase
      const { error } = await supabase.from('log_auditoria').insert({
        usuario_nombre: 'Administrador de Calidad',
        accion: 'generó_reporte',
        entidad_tipo: 'reportes',
        detalle: { nombre: newReport.nombre, tipo, formato }
      });

      if (error) throw error;

      setReports(prev => [newReport, ...prev]);
      await fetchLogs();
      await showAlert('Reporte Creado', `Reporte "${newReport.nombre}" generado y registrado exitosamente.`);
    } catch (err: any) {
      console.error('Error generating report:', err);
      await showAlert('Error', 'Error al generar el reporte: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-lg">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-xl pb-md border-b border-outline-variant gap-4">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Centro de Auditoría y Generación de Reportes</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">Gestión centralizada de cumplimiento documental y evidencias normativas.</p>
        </div>
        <button
          disabled={loading}
          onClick={() => handleGenerateReport('Reporte Ejecutivo de Cumplimiento', 'Calidad', 'PDF')}
          className="bg-primary hover:bg-secondary text-on-primary font-label-md text-label-md py-3 px-6 rounded-lg shadow-sm hover:shadow transition-all duration-200 flex items-center justify-center whitespace-nowrap gap-2 group disabled:opacity-50"
        >
          <span className="material-symbols-outlined group-hover:scale-110 transition-transform">add_chart</span>
          {loading ? 'Generando...' : 'Generar Reporte Personalizado'}
        </button>
      </div>

      {/* Bento Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
        {/* Quick Actions Row */}
        <div className="lg:col-span-8 flex flex-col gap-lg">
          <h3 className="font-headline-md text-headline-md text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">bolt</span>
            Generación Rápida
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
            {/* Card 1 */}
            <div
              onClick={() => handleGenerateReport('Reporte ISO 9001', 'Calidad', 'PDF')}
              className="bg-surface-container-lowest border border-outline-variant rounded-xl p-md shadow-sm hover:shadow-md transition-all duration-200 flex flex-col group cursor-pointer relative overflow-hidden"
            >
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-primary/5 rounded-full group-hover:scale-150 transition-transform duration-500 ease-out"></div>
              <div className="w-12 h-12 rounded-lg bg-primary-fixed flex items-center justify-center mb-md border border-primary/20 z-10">
                <span className="material-symbols-outlined text-primary text-2xl">verified</span>
              </div>
              <h4 className="font-label-md text-label-md text-on-surface mb-xs z-10">Reporte ISO 9001</h4>
              <p className="font-body-sm text-body-sm text-on-surface-variant mb-md flex-1 z-10">Informe de información documentada y control de calidad.</p>
              <div className="flex items-center text-primary font-label-md text-label-md mt-auto z-10 group-hover:text-secondary transition-colors">
                <span>Generar</span>
                <span className="material-symbols-outlined ml-1 text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span>
              </div>
            </div>

            {/* Card 2 */}
            <div
              onClick={() => handleGenerateReport('Reporte BPER 560', 'Clínico', 'PDF')}
              className="bg-surface-container-lowest border border-outline-variant rounded-xl p-md shadow-sm hover:shadow-md transition-all duration-200 flex flex-col group cursor-pointer relative overflow-hidden"
            >
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-tertiary-container/10 rounded-full group-hover:scale-150 transition-transform duration-500 ease-out"></div>
              <div className="w-12 h-12 rounded-lg bg-tertiary-fixed flex items-center justify-center mb-md border border-tertiary/20 z-10">
                <span className="material-symbols-outlined text-tertiary text-2xl">science</span>
              </div>
              <h4 className="font-label-md text-label-md text-on-surface mb-xs z-10">Reporte BPER 560</h4>
              <p className="font-body-sm text-body-sm text-on-surface-variant mb-md flex-1 z-10">Cumplimiento normativo para radiofarmacia y trazabilidad.</p>
              <div className="flex items-center text-tertiary font-label-md text-label-md mt-auto z-10 group-hover:text-tertiary-container transition-colors">
                <span>Generar</span>
                <span className="material-symbols-outlined ml-1 text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span>
              </div>
            </div>

            {/* Card 3 */}
            <div
              onClick={async () => {
                await showAlert('Descargar ZIP', 'Descargando paquete consolidado en formato ZIP...');
              }}
              className="bg-surface-container-lowest border border-outline-variant rounded-xl p-md shadow-sm hover:shadow-md transition-all duration-200 flex flex-col group cursor-pointer relative overflow-hidden"
            >
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-on-surface-variant/5 rounded-full group-hover:scale-150 transition-transform duration-500 ease-out"></div>
              <div className="w-12 h-12 rounded-lg bg-surface-container flex items-center justify-center mb-md border border-outline-variant z-10">
                <span className="material-symbols-outlined text-on-surface-variant text-2xl">folder_zip</span>
              </div>
              <h4 className="font-label-md text-label-md text-on-surface mb-xs z-10">Exportar Paquete</h4>
              <p className="font-body-sm text-body-sm text-on-surface-variant mb-md flex-1 z-10">Descarga batch de documentos auditados y evidencias.</p>
              <div className="flex items-center text-on-surface-variant font-label-md text-label-md mt-auto z-10 group-hover:text-on-surface transition-colors">
                <span>Descargar ZIP</span>
                <span className="material-symbols-outlined ml-1 text-sm group-hover:translate-y-1 transition-transform">download</span>
              </div>
            </div>
          </div>
        </div>

        {/* Real-time Compliance Panel */}
        <div className="lg:col-span-4 flex flex-col gap-md">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-lg shadow-sm h-full flex flex-col">
            <h3 className="font-headline-md text-headline-md text-on-surface flex items-center gap-2 mb-lg border-b border-outline-variant pb-sm">
              <span className="material-symbols-outlined text-primary">donut_large</span>
              Cumplimiento Documental
            </h3>
            {/* Chart Area */}
            <div className="flex-1 flex flex-col items-center justify-center mb-lg relative">
              <div className="w-40 h-40 rounded-full border-8 border-surface-container flex items-center justify-center relative shadow-inner" style={{ background: 'conic-gradient(#0052cc 0% 85%, #ba1a1a 85% 95%, #737685 95% 100%)' }}>
                <div className="w-32 h-32 bg-surface-container-lowest rounded-full flex flex-col items-center justify-center shadow-sm absolute">
                  <span className="font-display-lg text-display-lg text-primary font-bold">85%</span>
                  <span className="font-code-sm text-code-sm text-on-surface-variant uppercase tracking-wider text-[10px]">Al Día</span>
                </div>
              </div>
              <div className="flex flex-col gap-1 mt-6 w-full text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-primary"></div>
                  <span className="text-on-surface-variant">85% Al día (Vigentes)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-error"></div>
                  <span className="text-on-surface-variant">10% Vencidos</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-outline"></div>
                  <span className="text-on-surface-variant">5% Sin socializar</span>
                </div>
              </div>
            </div>

            {/* Recent Findings */}
            <div className="mt-auto">
              <h4 className="font-label-md text-label-md text-on-surface mb-sm flex items-center gap-2">
                <span className="material-symbols-outlined text-error text-sm">warning</span>
                Hallazgos Recientes
              </h4>
              <ul className="space-y-2">
                {findings.map((item) => (
                  <li
                    key={item.id}
                    className={`border rounded-lg p-2 px-3 flex items-start gap-3 ${
                      item.alert
                        ? 'bg-error-container/30 border-error/20'
                        : 'bg-surface-container border-outline-variant/50'
                    }`}
                  >
                    <span className={`material-symbols-outlined mt-0.5 text-base ${item.alert ? 'text-error' : 'text-on-surface-variant'}`}>
                      {item.icon}
                    </span>
                    <div>
                      <p className="font-body-sm text-body-sm font-medium text-on-surface">{item.titulo}</p>
                      <p className="font-code-sm text-code-sm text-on-surface-variant text-[11px]">{item.subtitulo}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <button
                onClick={async () => {
                  await showAlert('Hallazgos SGC', 'Mostrando listado consolidado de no conformidades del SGC...');
                }}
                className="w-full mt-4 text-primary font-label-md text-label-md hover:underline text-center text-xs"
              >
                Ver todos los hallazgos
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Reports Table Section */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden mt-md">
        <div className="p-md border-b border-outline-variant bg-surface-container-low flex justify-between items-center">
          <h3 className="font-headline-md text-sm text-on-surface font-semibold">Reportes Generados Recientemente</h3>
          <button
            onClick={fetchLogs}
            className="text-primary hover:bg-primary/10 rounded-full p-1 flex items-center justify-center"
            title="Refrescar logs"
          >
            <span className="material-symbols-outlined text-[20px]">refresh</span>
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="p-md font-label-md text-label-md text-on-surface-variant">Nombre de Reporte</th>
                <th className="p-md font-label-md text-label-md text-on-surface-variant">Tipo / Enfoque</th>
                <th className="p-md font-label-md text-label-md text-on-surface-variant">Fecha de Generación</th>
                <th className="p-md font-label-md text-label-md text-on-surface-variant">Formato</th>
                <th className="p-md font-label-md text-label-md text-on-surface-variant text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="font-body-sm text-body-sm text-on-surface divide-y divide-outline-variant">
              {reports.map((r) => (
                <tr key={r.id} className="hover:bg-surface-container-low transition-colors">
                  <td className="p-md font-medium">{r.nombre}</td>
                  <td className="p-md text-on-surface-variant">{r.tipo}</td>
                  <td className="p-md text-on-surface-variant">{r.fechaGeneracion}</td>
                  <td className="p-md font-bold text-primary">{r.formato}</td>
                  <td className="p-md text-center">
                    <button
                      onClick={async () => {
                        await showAlert('Descargar Reporte', `Descargando archivo en formato ${r.formato}: ${r.nombre}`);
                      }}
                      className="text-primary hover:underline font-label-md text-xs font-semibold"
                    >
                      Descargar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Log Feed */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden mt-md">
        <div className="p-md border-b border-outline-variant bg-surface-container-low">
          <h3 className="font-headline-md text-sm text-on-surface font-semibold">Trazabilidad Reciente de Reportes (Supabase `log_auditoria`)</h3>
        </div>
        <div className="p-md">
          {recentLogs.length === 0 ? (
            <p className="text-sm text-on-surface-variant italic">No se han registrado auditorías recientes.</p>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {recentLogs.map((log) => (
                <li key={log.id} className="py-2 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-primary">{log.usuario_nombre || 'Sistema'}</span>{' '}
                    <span className="text-on-surface">{log.accion}</span>{' '}
                    {log.detalle && <span className="text-on-surface-variant">({JSON.stringify(log.detalle)})</span>}
                  </div>
                  <span className="text-on-surface-variant text-[11px] font-mono">{new Date(log.fecha_hora).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
