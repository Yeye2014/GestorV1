import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useModals } from '../components/ModalProvider';

interface ObsoletoDoc {
  id: string;
  codigo: string;
  titulo: string;
  version: string;
  fechaRetiro: string;
  motivoCambio: string;
  disposicion: string;
  responsable: string;
  contenidoHtml?: string;
  alcance?: string;
  objetivo?: string;
}

export const DocumentosObsoletos: React.FC = () => {
  const { showAlert } = useModals();
  const [docs, setDocs] = useState<ObsoletoDoc[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<ObsoletoDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals and interactive state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);
  const [showRetiroModal, setShowRetiroModal] = useState(false);
  const [showMarcarModal, setShowMarcarModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  // Form states
  const [retiroForm, setRetiroForm] = useState({ documentoId: '', custodio: '', copiasRetiradas: '1', actaNumero: '' });
  const [marcarForm, setMarcarForm] = useState({ titulo: '', codigo: '', version: '', motivo: '', disposicion: 'Archivo inactivo', responsable: '' });

  const mockDocs: ObsoletoDoc[] = [
    {
      id: 'mock-1',
      codigo: 'DOC-OBS-001',
      titulo: 'POE-042 Bioseguridad en Quirófanos',
      version: '2.4',
      fechaRetiro: '15 Oct 2023',
      motivoCambio: 'Actualización normativa MinSalud',
      disposicion: 'Archivo inactivo',
      responsable: 'Dra. M. Ríos',
      objetivo: 'Establecer las normas de bioseguridad necesarias para prevenir infecciones asociadas a la atención en salud (IAAS) en el área de quirófanos de SaludIPS.',
      alcance: 'Este documento aplica a todo el personal médico, de enfermería, instrumentación y servicios generales que ingrese a la zona quirúrgica.'
    },
    {
      id: 'mock-2',
      codigo: 'DOC-OBS-002',
      titulo: 'MAN-012 Manual de Usuario Equipos RX',
      version: '1.0',
      fechaRetiro: '02 Sep 2023',
      motivoCambio: 'Equipos dados de baja',
      disposicion: 'Destrucción',
      responsable: 'Ing. C. Gómez',
      objetivo: 'Describir los procedimientos de operación, calibración y seguridad para el uso de los equipos de rayos X de la IPS.',
      alcance: 'Aplica a todo el personal del área de radiología e imágenes diagnósticas.'
    },
    {
      id: 'mock-3',
      codigo: 'DOC-OBS-003',
      titulo: 'FRM-089 Formato Consentimiento Informado (Antiguo)',
      version: '3.1',
      fechaRetiro: '20 Ago 2023',
      motivoCambio: 'Revisión legal anual',
      disposicion: 'Archivo inactivo',
      responsable: 'Lic. A. Vargas',
      objetivo: 'Establecer el registro formal del consentimiento libre y voluntario del paciente para procedimientos invasivos.',
      alcance: 'Aplica para cirugías generales y procedimientos terapéuticos complejos.'
    },
    {
      id: 'mock-4',
      codigo: 'DOC-OBS-004',
      titulo: 'GUI-005 Guía de Manejo Residuos Sólidos',
      version: '1.2',
      fechaRetiro: '10 Jul 2023',
      motivoCambio: 'Reemplazado por GUI-006',
      disposicion: 'Archivo inactivo',
      responsable: 'Dr. L. Fernández',
      objetivo: 'Proveer directrices para la clasificación, segregación y disposición final de residuos hospitalarios.',
      alcance: 'Aplica a todas las dependencias asistenciales y administrativas de la IPS.'
    }
  ];

  const showToastMsg = (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    async function loadObsoletos() {
      try {
        const { data, error } = await supabase
          .from('versiones_documento')
          .select(`
            id,
            numero_version,
            motivo_cambio,
            actualizado_en,
            documento:documentos_maestros!versiones_documento_documento_id_fkey (
              codigo_oficial,
              titulo,
              alcance
            )
          `)
          .eq('estado_flujo', 'obsoleto');

        if (error) throw error;

        if (data && data.length > 0) {
          const formatted = data.map((v: any) => ({
            id: v.id,
            codigo: v.documento?.codigo_oficial || 'N/A',
            titulo: v.documento?.titulo || 'Sin Título',
            version: v.numero_version,
            motivoCambio: v.motivo_cambio || 'Reemplazado por nueva versión',
            fechaRetiro: new Date(v.actualizado_en).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }),
            disposicion: 'Archivo inactivo',
            responsable: 'Calidad IPS',
            objetivo: 'Establecer las normas de control de calidad y bioseguridad del documento retirado.',
            alcance: v.documento?.alcance || 'Aplica a todo el personal de la institución.'
          }));
          setDocs(formatted);
          setSelectedDoc(formatted[0]);
        } else {
          setDocs(mockDocs);
          setSelectedDoc(mockDocs[0]);
        }
      } catch (err) {
        console.error('Error loading obsolete documents:', err);
        setDocs(mockDocs);
        setSelectedDoc(mockDocs[0]);
      } finally {
        setLoading(false);
      }
    }
    loadObsoletos();
  }, []);

  const handleRetiroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetDoc = docs.find(d => d.id === retiroForm.documentoId);
    if (!targetDoc) return;
    
    setShowRetiroModal(false);
    showToastMsg(`Retiro físico registrado. Acta Nº ${retiroForm.actaNumero} creada para ${targetDoc.codigo}.`, 'success');
    setRetiroForm({ documentoId: '', custodio: '', copiasRetiradas: '1', actaNumero: '' });
  };

  const handleMarcarSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!marcarForm.titulo || !marcarForm.codigo || !marcarForm.version) {
      await showAlert('Campos Incompletos', 'Por favor complete los campos obligatorios');
      return;
    }
    const newDoc: ObsoletoDoc = {
      id: 'new-' + Date.now(),
      codigo: marcarForm.codigo,
      titulo: marcarForm.titulo,
      version: marcarForm.version,
      fechaRetiro: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }),
      motivoCambio: marcarForm.motivo || 'Retirado por obsolescencia tecnológica',
      disposicion: marcarForm.disposicion,
      responsable: marcarForm.responsable || 'Control de Calidad',
      objetivo: 'Establecer las políticas históricas asociadas a este documento.',
      alcance: 'Histórico - Obsoleto.'
    };
    setDocs(prev => [newDoc, ...prev]);
    setSelectedDoc(newDoc);
    setShowMarcarModal(false);
    showToastMsg(`Documento ${marcarForm.codigo} marcado como OBSOLETO correctamente.`, 'warning');
    setMarcarForm({ titulo: '', codigo: '', version: '', motivo: '', disposicion: 'Archivo inactivo', responsable: '' });
  };

  const handleDownload = () => {
    if (!selectedDoc) return;
    showToastMsg(`Iniciando descarga segura de PDF histórico (${selectedDoc.codigo}_obsoleto.pdf)...`, 'info');
  };

  const filteredDocs = docs.filter(
    d =>
      d.titulo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.codigo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-lg relative">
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

      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-md">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Archivo de Documentos Obsoletos</h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-3xl">
            Gestión y control del "Archivo muerto". Registro histórico de documentos reemplazados o retirados de circulación para asegurar el cumplimiento normativo y prevenir el uso involuntario de versiones desactualizadas.
          </p>
        </div>
        <div className="flex flex-wrap gap-md">
          <button 
            onClick={() => setShowRetiroModal(true)}
            className="bg-surface-container-lowest border border-outline text-on-surface font-label-md text-label-md py-sm px-md rounded-lg hover:bg-surface-container-low transition-colors shadow-sm flex items-center gap-sm"
          >
            <span className="material-symbols-outlined text-[18px]">inventory_2</span>
            Registrar retiro físico
          </button>
          <button 
            onClick={() => setShowMarcarModal(true)}
            className="bg-primary hover:bg-opacity-90 text-on-primary font-label-md text-label-md py-sm px-md rounded-lg transition-colors shadow-sm flex items-center gap-sm"
          >
            <span className="material-symbols-outlined text-[18px]">block</span>
            Marcar documento como obsoleto
          </button>
        </div>
      </div>

      {/* Main Content Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-lg">
        {/* Table Section */}
        <div className="xl:col-span-2 bg-surface-container-lowest rounded-xl shadow-md border border-outline-variant overflow-hidden flex flex-col h-[700px]">
          <div className="p-lg border-b border-outline-variant bg-surface-bright flex justify-between items-center">
            <h2 className="font-headline-md text-headline-md text-on-surface">Registro Histórico</h2>
            <div className="relative w-64">
              <span className="material-symbols-outlined absolute left-sm top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
              <input
                className="w-full pl-xl pr-sm py-sm rounded-lg border border-outline-variant bg-surface focus:ring-2 focus:ring-primary focus:border-primary font-body-sm text-body-sm text-on-surface"
                placeholder="Buscar por nombre o código..."
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="flex justify-center items-center h-full">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : filteredDocs.length === 0 ? (
              <div className="p-xl text-center text-on-surface-variant h-full flex justify-center items-center">
                No hay documentos obsoletos que coincidan con la búsqueda.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-surface-container-low font-label-md text-label-md text-on-surface-variant border-b border-outline-variant z-10">
                  <tr>
                    <th className="py-sm px-md font-semibold">Documento reemplazado/obsoleto</th>
                    <th className="py-sm px-md font-semibold">Versión</th>
                    <th className="py-sm px-md font-semibold">Fecha de retiro</th>
                    <th className="py-sm px-md font-semibold">Motivo de retiro</th>
                    <th className="py-sm px-md font-semibold">Disposición final</th>
                    <th className="py-sm px-md font-semibold">Responsable</th>
                  </tr>
                </thead>
                <tbody className="font-body-sm text-body-sm text-on-surface divide-y divide-outline-variant">
                  {filteredDocs.map((d) => (
                    <tr
                      key={d.id}
                      onClick={() => setSelectedDoc(d)}
                      className={`hover:bg-surface-container-low transition-colors cursor-pointer ${
                        selectedDoc?.id === d.id ? 'bg-primary-fixed-dim/20' : ''
                      }`}
                    >
                      <td className="py-md px-md">
                        <div className="flex items-center gap-sm">
                          <span className="material-symbols-outlined text-error">picture_as_pdf</span>
                          <div>
                            <p className="font-medium text-on-surface">{d.titulo}</p>
                            <p className="text-on-surface-variant text-xs">Cód: {d.codigo}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-md px-md font-medium font-code-sm">v{d.version}</td>
                      <td className="py-md px-md">{d.fechaRetiro}</td>
                      <td className="py-md px-md text-on-surface-variant max-w-[200px] truncate" title={d.motivoCambio}>{d.motivoCambio}</td>
                      <td className="py-md px-md">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${
                          d.disposicion === 'Destrucción' 
                            ? 'bg-red-50 text-red-700 border-red-200' 
                            : 'bg-surface-container-high text-on-surface-variant border-outline-variant'
                        }`}>
                          {d.disposicion}
                        </span>
                      </td>
                      <td className="py-md px-md text-on-surface-variant">{d.responsable}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="p-md border-t border-outline-variant bg-surface-bright flex justify-between items-center font-body-sm text-body-sm text-on-surface-variant">
            <span>Mostrando {filteredDocs.length} de {docs.length} registros</span>
            <div className="flex gap-sm">
              <button className="p-xs rounded hover:bg-surface-container-high disabled:opacity-50" disabled>
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              </button>
              <button className="p-xs rounded hover:bg-surface-container-high disabled:opacity-50" disabled>
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>

        {/* Document Preview Viewer */}
        <div className="xl:col-span-1 bg-surface-container-highest rounded-xl shadow-lg border border-outline-variant overflow-hidden flex flex-col h-[700px] relative">
          <div className="p-md bg-inverse-surface text-inverse-on-surface border-b border-outline-variant flex justify-between items-center z-20">
            <div className="flex items-center gap-sm">
              <span className="material-symbols-outlined text-error" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
              <h3 className="font-label-md text-label-md">Vista Previa Histórica</h3>
            </div>
            <div className="flex gap-sm">
              <button 
                onClick={handleDownload}
                className="text-inverse-on-surface hover:text-white p-xs rounded-full transition-colors" 
                title="Descargar copia PDF"
              >
                <span className="material-symbols-outlined text-[20px]">download</span>
              </button>
              <button 
                onClick={() => setShowDetailsModal(true)}
                className="text-inverse-on-surface hover:text-white p-xs rounded-full transition-colors" 
                title="Ver metadatos de auditoría"
              >
                <span className="material-symbols-outlined text-[20px]">info</span>
              </button>
            </div>
          </div>

          <div className="flex-1 bg-surface-dim p-lg overflow-auto relative flex justify-center items-start">
            {selectedDoc ? (
              <div className="bg-white w-full max-w-[400px] min-h-[600px] shadow-sm p-xl relative overflow-hidden text-black/80 font-serif select-none">
                {/* Diagonal watermark */}
                <div 
                  className="absolute pointer-events-none select-none font-bold text-6xl text-red-600/10 uppercase tracking-widest text-center"
                  style={{
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%) rotate(-45deg)',
                    whiteSpace: 'nowrap',
                    zIndex: 10
                  }}
                >
                  OBSOLETO
                </div>

                <div className="border-b border-black pb-2 mb-4 flex justify-between items-end">
                  <div className="font-sans font-bold text-base text-primary">SaludIPS</div>
                  <div className="text-right text-[10px] font-sans text-on-surface-variant leading-tight">
                    Cód: {selectedDoc.codigo}<br />
                    Versión: {selectedDoc.version}<br />
                    Retiro: {selectedDoc.fechaRetiro}
                  </div>
                </div>

                <h4 className="text-center font-bold text-sm mb-4 font-sans text-on-surface uppercase">
                  PROCEDIMIENTO HISTÓRICO<br />
                  {selectedDoc.titulo}
                </h4>

                <div className="text-xs space-y-md text-on-surface-variant leading-relaxed font-sans">
                  <p><strong>1. OBJETIVO ASOCIADO</strong></p>
                  <p className="text-justify">{selectedDoc.objetivo || 'Establecer los lineamientos históricos del procedimiento.'}</p>
                  <p><strong>2. ALCANCE DE LA VERSIÓN</strong></p>
                  <p className="text-justify">{selectedDoc.alcance || 'Aplica a todo el personal de la IPS durante el periodo de vigencia.'}</p>
                  <p><strong>3. DISPOSICIÓN FINAL</strong></p>
                  <p className="text-justify font-sans bg-amber-50 p-2 border border-amber-200 rounded">
                    Retirado de circulación. Disposición final del medio: <strong>{selectedDoc.disposicion}</strong>.
                    Responsable técnico del retiro: <strong>{selectedDoc.responsable}</strong>.
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-on-surface-variant text-center mt-xl font-body-sm">
                Seleccione un documento para visualizar la vista previa.
              </div>
            )}
          </div>

          <div className="p-md bg-surface-container-low border-t border-outline-variant z-20">
            <p className="font-body-sm text-body-sm text-red-700 font-semibold flex items-center gap-xs">
              <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
              Advertencia: Documento retirado de circulación. No válido para operaciones actuales.
            </p>
          </div>
        </div>
      </div>

      {/* MODAL: REGISTRAR RETIRO FÍSICO */}
      {showRetiroModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-md w-full overflow-hidden animate-zoom-in">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">inventory_2</span>
                Registrar Retiro Físico de Copia
              </h3>
              <button onClick={() => setShowRetiroModal(false)} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleRetiroSubmit} className="p-md space-y-md">
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Seleccionar Documento Obsoleto *</label>
                <select 
                  required
                  value={retiroForm.documentoId}
                  onChange={e => setRetiroForm({...retiroForm, documentoId: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="">-- Seleccionar documento --</option>
                  {docs.map(d => (
                    <option key={d.id} value={d.id}>{d.codigo} - {d.titulo}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Nº Acta de Destrucción *</label>
                  <input 
                    required
                    placeholder="Ej. ACTA-2023-089"
                    value={retiroForm.actaNumero}
                    onChange={e => setRetiroForm({...retiroForm, actaNumero: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Copias Recuperadas *</label>
                  <input 
                    required
                    type="number"
                    min="1"
                    value={retiroForm.copiasRetiradas}
                    onChange={e => setRetiroForm({...retiroForm, copiasRetiradas: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Responsable del Retiro *</label>
                <input 
                  required
                  placeholder="Nombre del auditor o personal de calidad"
                  value={retiroForm.custodio}
                  onChange={e => setRetiroForm({...retiroForm, custodio: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="flex items-center justify-end gap-sm pt-sm border-t border-outline-variant">
                <button 
                  type="button" 
                  onClick={() => setShowRetiroModal(false)}
                  className="px-md py-2 text-outline font-label-md text-label-md hover:bg-surface-container-high rounded transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-md py-2 bg-primary text-on-primary font-label-md text-label-md hover:bg-opacity-95 rounded shadow transition-colors"
                >
                  Registrar Retiro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MARCAR DOCUMENTO COMO OBSOLETO */}
      {showMarcarModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-md w-full overflow-hidden animate-zoom-in">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">block</span>
                Marcar Documento como Obsoleto
              </h3>
              <button onClick={() => setShowMarcarModal(false)} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleMarcarSubmit} className="p-md space-y-md">
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Título del Documento *</label>
                <input 
                  required
                  placeholder="Ej. POE-088 Gestión de Emergencias"
                  value={marcarForm.titulo}
                  onChange={e => setMarcarForm({...marcarForm, titulo: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Código del Documento *</label>
                  <input 
                    required
                    placeholder="Ej. POE-CAL-088"
                    value={marcarForm.codigo}
                    onChange={e => setMarcarForm({...marcarForm, codigo: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Versión Retirada *</label>
                  <input 
                    required
                    placeholder="Ej. 1.3"
                    value={marcarForm.version}
                    onChange={e => setMarcarForm({...marcarForm, version: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Disposición Final</label>
                  <select 
                    value={marcarForm.disposicion}
                    onChange={e => setMarcarForm({...marcarForm, disposicion: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="Archivo inactivo">Archivo inactivo</option>
                    <option value="Destrucción">Destrucción física</option>
                    <option value="Solo digital">Solo digital (historial)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Responsable del Retiro *</label>
                  <input 
                    required
                    placeholder="Ej. Ing. C. Mendoza"
                    value={marcarForm.responsable}
                    onChange={e => setMarcarForm({...marcarForm, responsable: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Motivo del Retiro / Obsolescencia *</label>
                <textarea 
                  required
                  rows={2}
                  placeholder="Ej. Reemplazado por la nueva guía nacional de bioseguridad..."
                  value={marcarForm.motivo}
                  onChange={e => setMarcarForm({...marcarForm, motivo: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="flex items-center justify-end gap-sm pt-sm border-t border-outline-variant">
                <button 
                  type="button" 
                  onClick={() => setShowMarcarModal(false)}
                  className="px-md py-2 text-outline font-label-md text-label-md hover:bg-surface-container-high rounded transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-md py-2 bg-primary text-on-primary font-label-md text-label-md hover:bg-opacity-95 rounded shadow transition-colors"
                >
                  Marcar como Obsoleto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: METADATOS Y AUDITORÍA COMPLETA */}
      {showDetailsModal && selectedDoc && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-md w-full overflow-hidden animate-zoom-in">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">info</span>
                Metadatos e Historial del Retiro
              </h3>
              <button onClick={() => setShowDetailsModal(false)} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-md space-y-md text-body-md text-on-surface-variant">
              <div className="space-y-xs">
                <p className="text-xs uppercase tracking-wider text-outline">Código y Título</p>
                <p className="text-on-surface font-semibold">{selectedDoc.codigo} - {selectedDoc.titulo}</p>
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div className="space-y-xs">
                  <p className="text-xs uppercase tracking-wider text-outline">Versión Retirada</p>
                  <p className="text-on-surface font-code-sm">v{selectedDoc.version}</p>
                </div>
                <div className="space-y-xs">
                  <p className="text-xs uppercase tracking-wider text-outline">Fecha de Retiro</p>
                  <p className="text-on-surface">{selectedDoc.fechaRetiro}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div className="space-y-xs">
                  <p className="text-xs uppercase tracking-wider text-outline">Disposición Final</p>
                  <p className="text-on-surface">{selectedDoc.disposicion}</p>
                </div>
                <div className="space-y-xs">
                  <p className="text-xs uppercase tracking-wider text-outline">Responsable Técnico</p>
                  <p className="text-on-surface">{selectedDoc.responsable}</p>
                </div>
              </div>
              <div className="space-y-xs">
                <p className="text-xs uppercase tracking-wider text-outline">Motivo del Retiro</p>
                <p className="text-on-surface bg-surface-container-low p-2 rounded border border-outline-variant text-justify">{selectedDoc.motivoCambio}</p>
              </div>
              <div className="border-t border-outline-variant pt-md flex items-center gap-sm">
                <span className="material-symbols-outlined text-success text-[20px]">verified</span>
                <span className="text-xs text-on-surface-variant font-medium">Cumple con la norma ISO 9001 sección 7.5.3 (Control de información documentada).</span>
              </div>
              <div className="flex items-center justify-end pt-sm border-t border-outline-variant">
                <button 
                  onClick={() => setShowDetailsModal(false)}
                  className="px-md py-2 bg-primary text-on-primary font-label-md text-label-md hover:bg-opacity-95 rounded shadow transition-colors"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
