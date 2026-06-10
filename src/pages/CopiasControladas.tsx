import React, { useState } from 'react';
import { useModals } from '../components/ModalProvider';
import { printSolicitudDocumental, type SolicitudPrintData } from '../lib/printHelper';

interface ImpresionLog {
  id: string;
  watermark: string;
  tiempo: string;
  documento: string;
  responsable: string;
}

interface CopiaControlada {
  id: string;
  codigo: string;
  titulo: string;
  version: string;
  numeroCopia: string;
  ubicacion: string;
  custodio: string;
  fechaEntrega: string;
  estado: 'vigente' | 'retirada' | 'anulada';
}

export const CopiasControladas: React.FC = () => {
  const { showAlert, showConfirm } = useModals();
  const [impresiones, setImpresiones] = useState<ImpresionLog[]>([
    { id: '1', watermark: 'SALUD-WD-482', tiempo: 'Hace 5 min', documento: 'Protocolo de Bioseguridad V3', responsable: 'Dra. Elena Rojas' },
    { id: '2', watermark: 'SALUD-WD-481', tiempo: 'Hace 42 min', documento: 'Guía Clínica - Hipertensión', responsable: 'Dr. Carlos Mendoza' },
    { id: '3', watermark: 'SALUD-WD-480', tiempo: 'Ayer, 16:30', documento: 'Manual de Residuos', responsable: 'Enf. Marta Díaz' }
  ]);

  const [copias, setCopias] = useState<CopiaControlada[]>([
    { id: '1', codigo: 'DOC-045-v3', titulo: 'Protocolo Bioseguridad', version: 'v3', numeroCopia: '001', ubicacion: 'Área de Esterilización', custodio: 'Enf. Marta Díaz', fechaEntrega: '12 Oct 2023', estado: 'vigente' },
    { id: '2', codigo: 'MAN-112-v1', titulo: 'Manual de Farmacia', version: 'v1', numeroCopia: '003', ubicacion: 'Farmacia Central', custodio: 'Lic. Roberto Paz', fechaEntrega: '05 Sep 2023', estado: 'vigente' },
    { id: '3', codigo: 'GUI-089-v2', titulo: 'Guía Laboratorio Clínico', version: 'v2', numeroCopia: '002', ubicacion: 'Laboratorio General', custodio: 'Dra. Silvia Gómez', fechaEntrega: '10 Mar 2023', estado: 'retirada' },
    { id: '4', codigo: 'PLA-012-v4', titulo: 'Plan de Emergencias', version: 'v4', numeroCopia: '005', ubicacion: 'Recepción Principal', custodio: 'Julián Castro', fechaEntrega: '02 Nov 2023', estado: 'vigente' }
  ]);

  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);

  // Modals state
  const [showSolicitarModal, setShowSolicitarModal] = useState(false);
  const [showEntregarModal, setShowEntregarModal] = useState(false);

  // Form states
  const [solicitarForm, setSolicitarForm] = useState({ documento: '', custodio: '', ubicacion: '', justificacion: '' });
  const [entregarForm, setEntregarForm] = useState({ documento: '', custodio: '', ubicacion: '', numeroCopia: '' });

  const handlePrintCopiaSolicitud = (c: CopiaControlada) => {
    const printData: SolicitudPrintData = {
      tipoSolicitud: 'Copia',
      fechaSolicitud: c.fechaEntrega,
      area: c.ubicacion,
      nombreSolicitante: c.custodio,
      cargoSolicitante: 'Custodio Autorizado',
      nombreDocumento: c.titulo,
      tipoDocumento: c.codigo.startsWith('POE') ? 'Procedimiento Operativo Estándar' :
                     c.codigo.startsWith('MAN') ? 'Manual de Calidad' :
                     c.codigo.startsWith('GUI') ? 'Guía de Práctica Clínica' : 'Documento de Calidad',
      codigo: c.codigo,
      version: c.version,
      justificacion: 'Requerido para consulta física en el puesto de trabajo según procedimientos operativos de la IPS.',
      tipoCopia: 'Controlada',
      medioEntrega: 'Físico',
      areaUso: c.ubicacion,
      responsableCustodia: c.custodio,
      numeroCopias: c.numeroCopia,
      fechaEntrega: c.fechaEntrega,
      resultado: c.estado === 'anulada' ? 'Rechazado' : 'Aprobado',
      observacionesDecision: `Copia física número ${c.numeroCopia} autorizada y entregada en estado ${c.estado}.`,
      fechaRespuesta: c.fechaEntrega,
      nombreRecibidoCalidad: 'Dra. Elena Garzón',
      nombreAutorizadoPor: 'Líder de Control Documental'
    };
    printSolicitudDocumental(printData);
  };

  const showToastMsg = (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleRetirar = (id: string) => {
    setCopias(prev => prev.map(c => c.id === id ? { ...c, estado: 'retirada' } : c));
    showToastMsg('Copia controlada marcada como RETIRADA del servicio.', 'info');
  };

  const handleAnular = async (id: string) => {
    const confirmed = await showConfirm('Anular Copia', '¿Está seguro de que desea anular y destruir esta copia física?');
    if (confirmed) {
      setCopias(prev => prev.map(c => c.id === id ? { ...c, estado: 'anulada' } : c));
      showToastMsg('Copia física anulada e instruida para destrucción.', 'warning');
    }
  };

  const handleSolicitarSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!solicitarForm.documento || !solicitarForm.custodio) {
      await showAlert('Campos Incompletos', 'Por favor complete los campos obligatorios');
      return;
    }
    setShowSolicitarModal(false);

    const docName = solicitarForm.documento;
    const custodian = solicitarForm.custodio;
    const loc = solicitarForm.ubicacion;
    const reason = solicitarForm.justificacion;

    // Show toast first, then ask for print
    showToastMsg(`Solicitud de copia registrada para: ${docName}. Pendiente por entregar.`, 'success');

    // Prompt user to print
    setTimeout(async () => {
      const confirmPrint = await showConfirm(
        'Solicitud Registrada',
        '¿Desea descargar la solicitud oficial CID-FT-MC-09 autocompletada con estos datos?'
      );
      if (confirmPrint) {
        const printData: SolicitudPrintData = {
          tipoSolicitud: 'Copia',
          fechaSolicitud: new Date().toLocaleDateString('es-CO'),
          area: loc || 'General / IPS',
          nombreSolicitante: custodian,
          cargoSolicitante: 'Colaborador Solicitante',
          nombreDocumento: docName,
          tipoDocumento: 'Documento Controlado',
          justificacion: reason || 'Requerido para consulta física en puesto de trabajo.',
          
          tipoCopia: 'Controlada',
          medioEntrega: 'Físico',
          areaUso: loc || 'General / IPS',
          responsableCustodia: custodian,
          numeroCopias: '1',
          fechaEntrega: new Date().toLocaleDateString('es-CO'),
          resultado: 'Pendiente'
        };
        printSolicitudDocumental(printData);
      }
    }, 600);

    setSolicitarForm({ documento: '', custodio: '', ubicacion: '', justificacion: '' });
  };

  const handleEntregarSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entregarForm.documento || !entregarForm.custodio || !entregarForm.numeroCopia) {
      await showAlert('Campos Incompletos', 'Por favor complete todos los campos');
      return;
    }
    const newCopia: CopiaControlada = {
      id: Date.now().toString(),
      codigo: `COP-${Math.floor(Math.random() * 900) + 100}-v1`,
      titulo: entregarForm.documento,
      version: 'v1',
      numeroCopia: entregarForm.numeroCopia.padStart(3, '0'),
      ubicacion: entregarForm.ubicacion || 'General',
      custodio: entregarForm.custodio,
      fechaEntrega: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }),
      estado: 'vigente'
    };
    setCopias(prev => [newCopia, ...prev]);
    
    // Log printing watermark
    const newImpresion: ImpresionLog = {
      id: Date.now().toString(),
      watermark: `SALUD-WD-${Math.floor(Math.random() * 500) + 400}`,
      tiempo: 'Hace un momento',
      documento: `${entregarForm.documento} V1`,
      responsable: entregarForm.custodio
    };
    setImpresiones(prev => [newImpresion, ...prev]);

    setShowEntregarModal(false);
    showToastMsg(`Copia controlada Nº ${newCopia.numeroCopia} entregada con éxito.`, 'success');
    setEntregarForm({ documento: '', custodio: '', ubicacion: '', numeroCopia: '' });
  };

  const filteredCopias = copias.filter(c => 
    c.titulo.toLowerCase().includes(search.toLowerCase()) ||
    c.codigo.toLowerCase().includes(search.toLowerCase()) ||
    c.custodio.toLowerCase().includes(search.toLowerCase()) ||
    c.ubicacion.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-xl relative">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-xl shadow-lg border transition-all duration-300 flex items-center gap-3 animate-fade-in ${
          toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
          toast.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-800' :
          'bg-blue-50 border-blue-200 text-blue-800'
        }`}>
          <span className="material-symbols-outlined text-[20px]">
            {toast.type === 'success' ? 'check_circle' : toast.type === 'warning' ? 'warning' : 'info'}
          </span>
          <span className="font-body-md font-medium">{toast.message}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-md">
        <div>
          <div className="flex items-center gap-2 text-outline font-label-md text-label-md mb-2">
            <span className="material-symbols-outlined text-[16px]">folder_managed</span>
            <span>Módulo de Registros</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-primary font-semibold">Aseguramiento de Calidad</span>
          </div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Control de Copias e Impresiones</h2>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1 max-w-2xl">Gestiona el ciclo de vida de los documentos físicos y registra las impresiones con marca de agua de seguridad.</p>
        </div>
        <div className="flex items-center gap-sm shrink-0">
          <button 
            onClick={() => setShowSolicitarModal(true)}
            className="px-md py-2 bg-surface text-primary border border-outline-variant rounded-lg font-label-md text-label-md hover:bg-surface-container-high transition-colors shadow-sm flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">receipt_long</span>
            Solicitar copia digital
          </button>
          <button 
            onClick={() => setShowEntregarModal(true)}
            className="px-md py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:bg-primary-fixed-variant hover:shadow-md transition-all flex items-center gap-2 shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">send</span>
            Entrega de copia física
          </button>
        </div>
      </div>

      {/* Content Grid (Bento Style) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
        {/* Control de Impresiones (Log Panel) */}
        <div className="lg:col-span-1 bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden flex flex-col h-[calc(100vh-270px)] min-h-[580px]">
          <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
            <h3 className="font-label-md text-label-md text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">print</span>
              Control de Impresiones (Logs)
            </h3>
            <button className="text-outline hover:text-primary transition-colors" title="Filtrar">
              <span className="material-symbols-outlined text-[18px]">filter_list</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-sm space-y-sm bg-surface-container-lowest sidebar-scroll">
            {impresiones.map((log) => (
              <div key={log.id} className="p-sm bg-surface-container-low rounded border border-outline-variant hover:border-primary transition-colors">
                <div className="flex justify-between items-start mb-1">
                  <span className="font-code-sm text-code-sm text-secondary bg-secondary-fixed px-2 py-0.5 rounded">{log.watermark}</span>
                  <span className="font-body-sm text-[11px] text-outline">{log.tiempo}</span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface font-medium truncate">{log.documento}</p>
                <p className="font-body-sm text-[12px] text-on-surface-variant flex items-center gap-1 mt-1">
                  <span className="material-symbols-outlined text-[14px]">person</span> {log.responsable}
                </p>
              </div>
            ))}
          </div>
          <div className="p-sm border-t border-outline-variant bg-surface-container-low">
            <button 
              onClick={() => showToastMsg('Funcionalidad de visualización de bitácora de impresión cargada.', 'info')}
              className="w-full py-1.5 text-center font-label-md text-label-md text-primary hover:bg-surface-container-high rounded transition-colors"
            >
              Ver registro completo
            </button>
          </div>
        </div>

        {/* Tabla de control (Main Data Table) */}
        <div className="lg:col-span-2 bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden flex flex-col h-[calc(100vh-270px)] min-h-[580px]">
          <div className="p-md border-b border-outline-variant bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-md">
            <h3 className="font-headline-md text-[18px] font-semibold text-on-surface flex items-center gap-2">
              Tabla de Copias Distribuidas
            </h3>
            <div className="flex items-center gap-sm">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-outline text-[18px]">search</span>
                <input 
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9 pr-3 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg font-body-sm text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary w-full sm:w-64 transition-all" 
                  placeholder="Buscar por título, código o custodio..." 
                  type="text"
                />
              </div>
            </div>
          </div>
          <div className="flex-1 overflow-auto sidebar-scroll">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-surface-container-low border-b border-outline-variant z-10">
                <tr>
                  <th className="py-sm px-md font-label-md text-[12px] text-on-surface-variant uppercase tracking-wider whitespace-nowrap">Documento</th>
                  <th className="py-sm px-md font-label-md text-[12px] text-on-surface-variant uppercase tracking-wider whitespace-nowrap">Nº Copia</th>
                  <th className="py-sm px-md font-label-md text-[12px] text-on-surface-variant uppercase tracking-wider whitespace-nowrap">Ubicación</th>
                  <th className="py-sm px-md font-label-md text-[12px] text-on-surface-variant uppercase tracking-wider whitespace-nowrap">Custodio</th>
                  <th className="py-sm px-md font-label-md text-[12px] text-on-surface-variant uppercase tracking-wider whitespace-nowrap">Entrega</th>
                  <th className="py-sm px-md font-label-md text-[12px] text-on-surface-variant uppercase tracking-wider whitespace-nowrap">Estado</th>
                  <th className="py-sm px-md font-label-md text-[12px] text-on-surface-variant uppercase tracking-wider whitespace-nowrap text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant bg-surface-container-lowest">
                {filteredCopias.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-lg text-center font-body-md text-outline">
                      No se encontraron copias distribuidas con los filtros actuales.
                    </td>
                  </tr>
                ) : (
                  filteredCopias.map((c) => (
                    <tr key={c.id} className="hover:bg-surface-container-low/50 transition-colors group">
                      <td className="py-md px-md align-top">
                        <div className="flex items-start gap-3">
                          <div className={`p-1.5 rounded ${c.estado === 'vigente' ? 'bg-primary-fixed text-primary' : 'bg-surface-container-highest text-outline opacity-60'}`}>
                            <span className="material-symbols-outlined text-[20px] block">description</span>
                          </div>
                          <div>
                            <p className={`font-label-md text-[14px] text-on-surface leading-snug ${c.estado === 'retirada' || c.estado === 'anulada' ? 'line-through decoration-outline-variant opacity-60' : ''}`}>{c.titulo}</p>
                            <p className="font-code-sm text-[11px] text-outline mt-0.5">{c.codigo}</p>
                          </div>
                        </div>
                      </td>
                      <td className={`py-md px-md align-top font-code-sm text-body-sm ${c.estado !== 'vigente' ? 'text-outline opacity-60' : 'text-on-surface-variant'}`}>{c.numeroCopia}</td>
                      <td className={`py-md px-md align-top font-body-sm text-body-sm ${c.estado !== 'vigente' ? 'text-outline opacity-60' : 'text-on-surface'}`}>{c.ubicacion}</td>
                      <td className={`py-md px-md align-top font-body-sm text-body-sm ${c.estado !== 'vigente' ? 'text-outline opacity-60' : 'text-on-surface'}`}>{c.custodio}</td>
                      <td className="py-md px-md align-top font-body-sm text-body-sm text-on-surface-variant">{c.fechaEntrega}</td>
                      <td className="py-md px-md align-top">
                        {c.estado === 'vigente' && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#e6f4ea] text-[#137333] font-label-md text-[11px] border border-[#ceead6]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#137333]"></span> Vigente
                          </span>
                        )}
                        {c.estado === 'retirada' && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-surface-container-high text-outline font-label-md text-[11px] border border-outline-variant">
                            <span className="w-1.5 h-1.5 rounded-full bg-outline"></span> Retirada
                          </span>
                        )}
                        {c.estado === 'anulada' && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-50 text-red-700 font-label-md text-[11px] border border-red-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-600"></span> Destruida
                          </span>
                        )}
                      </td>
                      <td className="py-md px-md align-top text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button 
                            onClick={() => handlePrintCopiaSolicitud(c)}
                            className="p-1.5 text-on-surface-variant hover:text-primary hover:bg-primary-fixed rounded transition-colors cursor-pointer" 
                            title="Descargar Formato Solicitud (CID-FT-MC-09)"
                          >
                            <span className="material-symbols-outlined text-[18px]">description</span>
                          </button>
                          {c.estado === 'vigente' && (
                            <>
                              <button 
                                onClick={() => handleRetirar(c.id)}
                                className="p-1.5 text-on-surface-variant hover:text-primary hover:bg-primary-fixed rounded transition-colors cursor-pointer" 
                                title="Retirar copia"
                              >
                                <span className="material-symbols-outlined text-[18px]">keyboard_return</span>
                              </button>
                              <button 
                                onClick={() => handleAnular(c.id)}
                                className="p-1.5 text-on-surface-variant hover:text-error hover:bg-error-container rounded transition-colors cursor-pointer" 
                                title="Anular / destruir"
                              >
                                <span className="material-symbols-outlined text-[18px]">delete_forever</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          <div className="p-sm border-t border-outline-variant bg-surface-container-low flex items-center justify-between text-outline font-body-sm text-body-sm">
            <span>Mostrando {filteredCopias.length} de {copias.length} registros</span>
            <div className="flex items-center gap-2">
              <button className="p-1 rounded hover:bg-surface-container-high transition-colors disabled:opacity-50" disabled>
                <span className="material-symbols-outlined text-[20px]">chevron_left</span>
              </button>
              <span className="px-2 font-medium text-on-surface">1</span>
              <button className="p-1 rounded hover:bg-surface-container-high transition-colors disabled:opacity-50" disabled>
                <span className="material-symbols-outlined text-[20px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: SOLICITAR COPIA */}
      {showSolicitarModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-md w-full overflow-hidden animate-zoom-in">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">receipt_long</span>
                Solicitar Copia Controlada
              </h3>
              <button onClick={() => setShowSolicitarModal(false)} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSolicitarSubmit} className="p-md space-y-md">
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Documento Solicitado *</label>
                <input 
                  required
                  placeholder="Ej. Protocolo de Bioseguridad y Limpieza"
                  value={solicitarForm.documento}
                  onChange={e => setSolicitarForm({...solicitarForm, documento: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Custodio / Responsable *</label>
                  <input 
                    required
                    placeholder="Nombre completo"
                    value={solicitarForm.custodio}
                    onChange={e => setSolicitarForm({...solicitarForm, custodio: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Destino / Ubicación</label>
                  <input 
                    placeholder="Ej. Laboratorio"
                    value={solicitarForm.ubicacion}
                    onChange={e => setSolicitarForm({...solicitarForm, ubicacion: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Justificación del uso físico</label>
                <textarea 
                  rows={3}
                  placeholder="Describa el motivo por el cual requiere el documento impreso..."
                  value={solicitarForm.justificacion}
                  onChange={e => setSolicitarForm({...solicitarForm, justificacion: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="flex items-center justify-end gap-sm pt-sm border-t border-outline-variant">
                <button 
                  type="button" 
                  onClick={() => setShowSolicitarModal(false)}
                  className="px-md py-2 text-outline font-label-md text-label-md hover:bg-surface-container-high rounded transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-md py-2 bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-fixed-variant rounded shadow transition-colors"
                >
                  Registrar Solicitud
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ENTREGAR COPIA */}
      {showEntregarModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-md w-full overflow-hidden animate-zoom-in">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">send</span>
                Registrar Entrega de Copia Física
              </h3>
              <button onClick={() => setShowEntregarModal(false)} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleEntregarSubmit} className="p-md space-y-md">
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Documento a Entregar *</label>
                <input 
                  required
                  placeholder="Ej. Manual de Calidad ISO 9001"
                  value={entregarForm.documento}
                  onChange={e => setEntregarForm({...entregarForm, documento: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Nº de Copia Autorizado *</label>
                  <input 
                    required
                    type="number"
                    min="1"
                    placeholder="Ej. 6"
                    value={entregarForm.numeroCopia}
                    onChange={e => setEntregarForm({...entregarForm, numeroCopia: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Ubicación Destino *</label>
                  <input 
                    required
                    placeholder="Ej. Radiología"
                    value={entregarForm.ubicacion}
                    onChange={e => setEntregarForm({...entregarForm, ubicacion: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Custodio Responsable *</label>
                <input 
                  required
                  placeholder="Nombre de quien recibe la copia"
                  value={entregarForm.custodio}
                  onChange={e => setEntregarForm({...entregarForm, custodio: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="flex items-center justify-end gap-sm pt-sm border-t border-outline-variant">
                <button 
                  type="button" 
                  onClick={() => setShowEntregarModal(false)}
                  className="px-md py-2 text-outline font-label-md text-label-md hover:bg-surface-container-high rounded transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-md py-2 bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-fixed-variant rounded shadow transition-colors"
                >
                  Entregar e Imprimir
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
