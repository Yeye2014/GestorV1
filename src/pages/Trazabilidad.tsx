import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useModals } from '../components/ModalProvider';

interface AuditLog {
  id: string;
  usuario_nombre: string;
  accion: string;
  entidad_tipo: string;
  entidad_id: string;
  detalle: any;
  fecha_hora: string;
  ip_origen?: string;
  estado_badge?: 'Success' | 'System' | 'Alert' | 'Info';
}

export const Trazabilidad: React.FC = () => {
  const { showAlert } = useModals();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('log_auditoria')
        .select('*')
        .order('fecha_hora', { ascending: false });

      if (error) throw error;

      let formatted: AuditLog[] = [];
      if (data && data.length > 0) {
        formatted = data.map((item: any) => {
          // Determine status badge based on action keyword
          let badge: 'Success' | 'System' | 'Alert' | 'Info' = 'Info';
          const action = item.accion.toLowerCase();
          if (action.includes('aprob') || action.includes('firm') || action.includes('cre')) {
            badge = 'Success';
          } else if (action.includes('error') || action.includes('fall') || action.includes('bloque')) {
            badge = 'Alert';
          } else if (action.includes('sincron') || action.includes('automat') || action.includes('sistema')) {
            badge = 'System';
          }

          return {
            id: item.id,
            usuario_nombre: item.usuario_nombre || 'Sistema',
            accion: item.accion,
            entidad_tipo: item.entidad_tipo || 'N/A',
            entidad_id: item.entidad_id || '',
            detalle: item.detalle || {},
            fecha_hora: item.fecha_hora,
            ip_origen: item.ip_origen,
            estado_badge: badge
          };
        });
      } else {
        // Fallback mock logs if database is empty
        formatted = [
          {
            id: 'evt-1001',
            usuario_nombre: 'Dra. Elena Rojas',
            accion: 'Aprobar documento',
            entidad_tipo: 'versiones_documento',
            entidad_id: 'v-992',
            detalle: { doc_codigo: 'CONS-INF-091', version: '2.0', firma: 'firma_digital_sha256' },
            fecha_hora: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15m ago
            estado_badge: 'Success'
          },
          {
            id: 'evt-1002',
            usuario_nombre: 'Sistema RAG',
            accion: 'Sincronizar base vectorial',
            entidad_tipo: 'embeddings',
            entidad_id: 'emb-04',
            detalle: { chunks_indexed: 42, duration_ms: 1205, status: 'synced_ok' },
            fecha_hora: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2h ago
            estado_badge: 'System'
          },
          {
            id: 'evt-1003',
            usuario_nombre: 'Carlos Mendoza',
            accion: 'Intento fallido de firma',
            entidad_tipo: 'firmas_aprobacion',
            entidad_id: 'f-881',
            detalle: { error: 'Token OTP incorrecto', ip: '192.168.1.45', intentos: 3 },
            fecha_hora: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), // 5h ago
            estado_badge: 'Alert'
          },
          {
            id: 'evt-1004',
            usuario_nombre: 'Ana Silva',
            accion: 'Descargar copia controlada',
            entidad_tipo: 'copias_controladas',
            entidad_id: 'copia-3342',
            detalle: { doc_codigo: 'HIST-CLIN-882', destinatario: 'Pabellón B', n_copia: 4 },
            fecha_hora: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(), // 8h ago
            estado_badge: 'Info'
          }
        ];
      }
      setLogs(formatted);
    } catch (err) {
      console.error('Error fetching audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetail = (log: AuditLog) => {
    setSelectedLog(log);
    setModalOpen(true);
  };

  const handleExportCSV = () => {
    if (logs.length === 0) return;
    const headers = ['ID Evento', 'Usuario', 'Acción', 'Fecha Hora', 'Entidad', 'Detalle JSON'];
    const rows = logs.map(l => [
      l.id.substring(0, 8),
      l.usuario_nombre,
      l.accion,
      l.fecha_hora,
      l.entidad_tipo,
      JSON.stringify(l.detalle).replace(/"/g, '""')
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,'
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `bitacora_auditoria_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredLogs = logs.filter(l => {
    const term = search.toLowerCase();
    const docCodigo = l.detalle?.doc_codigo || '';
    return (
      l.id.toLowerCase().includes(term) ||
      l.usuario_nombre.toLowerCase().includes(term) ||
      l.accion.toLowerCase().includes(term) ||
      docCodigo.toLowerCase().includes(term)
    );
  });

  return (
    <div className="flex flex-col gap-lg">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-lg gap-sm pb-md border-b border-outline-variant">
        <div>
          <h1 className="font-display-lg text-display-lg text-on-background">Log de Auditoría y Bitácora</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">Registro inalterable de eventos y acciones del sistema.</p>
        </div>
        <div className="flex gap-sm">
          <button
            onClick={() => {
              const u = prompt('Ingrese el nombre de usuario a buscar:');
              if (u) setSearch(u);
            }}
            className="flex items-center gap-xs px-4 py-2 bg-surface border border-outline-variant rounded-lg font-label-md text-label-md text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">filter_list</span>
            Filtrar por usuario
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-xs px-4 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:bg-primary/90 transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            Exportar bitácora (CSV)
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative w-full max-w-md mb-md">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline-variant">search</span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-outline-variant rounded-full text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
          placeholder="Buscar por ID, usuario, acción o código de doc..."
        />
      </div>

      {/* Audit Table Card */}
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center py-xl">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant">
                  <th className="p-4 font-label-md text-label-md text-on-surface-variant w-28 text-xs uppercase tracking-wider">ID Evento</th>
                  <th className="p-4 font-label-md text-label-md text-on-surface-variant text-xs uppercase tracking-wider">Usuario</th>
                  <th className="p-4 font-label-md text-label-md text-on-surface-variant text-xs uppercase tracking-wider">Acción</th>
                  <th className="p-4 font-label-md text-label-md text-on-surface-variant text-xs uppercase tracking-wider">Fecha / Hora</th>
                  <th className="p-4 font-label-md text-label-md text-on-surface-variant text-xs uppercase tracking-wider">Documento</th>
                  <th className="p-4 font-label-md text-label-md text-on-surface-variant text-xs uppercase tracking-wider">Estado</th>
                  <th className="p-4 font-label-md text-label-md text-on-surface-variant text-center w-16 text-xs uppercase tracking-wider">Detalle</th>
                </tr>
              </thead>
              <tbody className="font-body-sm text-body-sm divide-y divide-outline-variant/50">
                {filteredLogs.map((log) => {
                  const docCodigo = log.detalle?.doc_codigo || log.detalle?.codigo || 'N/A';
                  return (
                    <tr key={log.id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="p-4 font-mono text-xs text-outline">{log.id.substring(0, 8)}</td>
                      <td className="p-4 font-medium text-on-surface">{log.usuario_nombre}</td>
                      <td className="p-4 text-on-surface-variant">{log.accion}</td>
                      <td className="p-4">
                        <div className="text-on-surface font-semibold text-xs">{new Date(log.fecha_hora).toLocaleDateString()}</div>
                        <div className="font-mono text-xs text-outline mt-0.5 text-[10px]">
                          {new Date(log.fecha_hora).toTimeString().split(' ')[0]}
                        </div>
                      </td>
                      <td className="p-4 text-secondary cursor-pointer hover:underline font-semibold text-xs">
                        {docCodigo}
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          log.estado_badge === 'Success'
                            ? 'bg-tertiary-fixed text-on-tertiary-fixed font-bold'
                            : log.estado_badge === 'Alert'
                            ? 'bg-error-container text-on-error-container font-bold'
                            : log.estado_badge === 'System'
                            ? 'bg-surface-variant text-on-surface-variant border border-outline-variant'
                            : 'bg-primary-container text-on-primary-container'
                        }`}>
                          {log.estado_badge || 'Info'}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleOpenDetail(log)}
                          className="text-outline hover:text-primary transition-colors p-1 rounded-full hover:bg-primary/10"
                          title="Ver detalle del evento"
                        >
                          <span className="material-symbols-outlined text-[20px]">visibility</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-outline-variant bg-surface-container-lowest flex items-center justify-between">
          <div className="font-body-sm text-body-sm text-on-surface-variant text-xs">
            Mostrando <span className="font-medium text-on-surface">{filteredLogs.length}</span> registros de auditoría
          </div>
          <div className="flex gap-1">
            <button className="p-1 rounded text-outline hover:bg-surface-container-low disabled:opacity-50" disabled>
              <span className="material-symbols-outlined text-[20px]">chevron_left</span>
            </button>
            <button className="px-3 py-1 rounded font-body-sm text-body-sm bg-primary-container text-on-primary-container text-xs font-semibold">1</button>
            <button
              className="p-1 rounded text-outline hover:bg-surface-container-low"
              onClick={async () => {
                await showAlert('Paginación', 'Siguiente página...');
              }}
            >
              <span className="material-symbols-outlined text-[20px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* JSON Detail Modal */}
      {modalOpen && selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-md bg-surface border-b border-outline-variant flex justify-between items-center">
              <div>
                <h3 className="font-headline-md text-base text-on-surface font-bold">Detalle Técnico del Evento</h3>
                <p className="text-xs text-on-surface-variant">ID: {selectedLog.id}</p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-on-surface-variant hover:bg-surface-container-high rounded-full p-1.5 flex items-center justify-center"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 bg-surface-container-low">
              <div className="grid grid-cols-2 gap-sm mb-md text-xs">
                <div>
                  <span className="font-semibold block text-on-surface-variant">Usuario Ejecutor:</span>
                  <span className="text-on-surface font-medium">{selectedLog.usuario_nombre}</span>
                </div>
                <div>
                  <span className="font-semibold block text-on-surface-variant">Acción Realizada:</span>
                  <span className="text-on-surface font-medium">{selectedLog.accion}</span>
                </div>
                <div>
                  <span className="font-semibold block text-on-surface-variant">Fecha y Hora Completa:</span>
                  <span className="text-on-surface font-mono font-medium">{selectedLog.fecha_hora}</span>
                </div>
                {selectedLog.ip_origen && (
                  <div>
                    <span className="font-semibold block text-on-surface-variant">IP Origen:</span>
                    <span className="text-on-surface font-mono font-medium">{selectedLog.ip_origen}</span>
                  </div>
                )}
              </div>
              <div>
                <span className="font-semibold block text-xs text-on-surface-variant mb-1">Estructura del Payload JSON (`detalle`):</span>
                <pre className="bg-surface-container-lowest border border-outline-variant p-md rounded-lg text-xs font-mono overflow-x-auto text-on-surface leading-5 select-text whitespace-pre-wrap">
                  {JSON.stringify(selectedLog.detalle, null, 2)}
                </pre>
              </div>
            </div>
            <div className="p-md border-t border-outline-variant bg-surface flex justify-end">
              <button
                onClick={() => setModalOpen(false)}
                className="px-lg py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:bg-primary-container transition-colors text-xs font-semibold"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
