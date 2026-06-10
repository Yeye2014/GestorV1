import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useModals } from '../components/ModalProvider';

interface ExternoDoc {
  id: string;
  codigo: string;
  titulo: string;
  descripcion: string;
  enteEmisor: string;
  fechaEmision: string;
  versionExterna: string;
  procesoImpactado: string;
  anexosContador: number;
  anexosList?: string[];
  estado: 'vigente' | 'por_vencer';
  responsable: string;
  ubicacion: string;
  tipo: string;
}

export const DocumentosExternos: React.FC<{ isTab?: boolean }> = ({ isTab = false }) => {
  const { showAlert } = useModals();
  const [docs, setDocs] = useState<ExternoDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Filtros específicos por columna
  const [columnFilters, setColumnFilters] = useState({
    titulo: '',
    tipo: '',
    enteEmisor: '',
    fechaVersion: '',
    procesoImpactado: '',
    responsable: '',
    ubicacion: '',
    estado: ''
  });

  const [showFilterInput, setShowFilterInput] = useState<Record<string, boolean>>({
    titulo: false,
    tipo: false,
    enteEmisor: false,
    fechaVersion: false,
    procesoImpactado: false,
    responsable: false,
    ubicacion: false,
    estado: false
  });

  // Modals & toast state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);
  const [showAddDocModal, setShowAddDocModal] = useState(false);
  const [showAddAnexoModal, setShowAddAnexoModal] = useState(false);
  const [showAnnexListModal, setShowAnnexListModal] = useState<ExternoDoc | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState<ExternoDoc | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState<ExternoDoc | null>(null);

  // Forms state
  const [docForm, setDocForm] = useState({ 
    titulo: '', 
    descripcion: '', 
    enteEmisor: 'MinSalud', 
    fechaEmision: '', 
    versionExterna: '1.0', 
    procesoImpactado: 'Gestión de Calidad',
    responsable: '',
    ubicacion: '',
    tipo: 'Resolución'
  });
  const [anexoForm, setAnexoForm] = useState({ documentoId: '', nombreAnexo: '', archivoNombre: '' });
  const anexoFileInputRef = useRef<HTMLInputElement>(null);
  const [updateForm, setUpdateForm] = useState({ version: '', fecha: '' });
  const [scheduleForm, setScheduleForm] = useState({ fechaAlerta: '', responsable: '' });

  const [tiposExternos, setTiposExternos] = useState<string[]>(['Resolución', 'Decreto', 'Norma Técnica', 'Manual', 'Circular', 'Ley']);

  useEffect(() => {
    const stored = localStorage.getItem('gestor_documental_tipos_externos');
    if (stored) {
      const parsed = JSON.parse(stored);
      setTiposExternos(parsed);
      if (parsed.length > 0) {
        setDocForm(prev => ({ ...prev, tipo: parsed[0] }));
      }
    }
  }, []);

  const mockDocs: ExternoDoc[] = [
    {
      id: 'ext-1',
      codigo: 'EXT-MIN-001',
      titulo: 'Resolución 3100 de 2019',
      descripcion: 'Habilitación de servicios de salud',
      enteEmisor: 'MinSalud',
      fechaEmision: '25/11/2019',
      versionExterna: 'V. 1.0 (Externa)',
      procesoImpactado: 'Gestión de Calidad',
      anexosContador: 3,
      anexosList: ['Anexo Técnico Capitulo I.pdf', 'Formulario Autoevaluación.xlsx', 'Circular aclaratoria Habilitación.pdf'],
      estado: 'vigente',
      responsable: 'Dra. Elena Rojas',
      ubicacion: 'Oficina de Calidad (Carpeta Digital SGC)',
      tipo: 'Resolución'
    },
    {
      id: 'ext-2',
      codigo: 'EXT-INV-002',
      titulo: 'Manual de Buenas Prácticas de Manufactura',
      descripcion: 'Gases Medicinales',
      enteEmisor: 'INVIMA',
      fechaEmision: '12/05/2021',
      versionExterna: 'V. 2.1 (Externa)',
      procesoImpactado: 'Servicio Farmacéutico',
      anexosContador: 0,
      anexosList: [],
      estado: 'por_vencer',
      responsable: 'Dr. Carlos Mendoza',
      ubicacion: 'Servicio Farmacéutico (Archivo Físico)',
      tipo: 'Manual'
    },
    {
      id: 'ext-3',
      codigo: 'EXT-DEC-003',
      titulo: 'Decreto 780 de 2016',
      descripcion: 'Único Reglamentario del Sector Salud',
      enteEmisor: 'MinSalud',
      fechaEmision: '06/05/2016',
      versionExterna: 'V. 1.0 (Externa)',
      procesoImpactado: 'Dirección General',
      anexosContador: 1,
      anexosList: ['Decreto Completo Compilado.pdf'],
      estado: 'vigente',
      responsable: 'Dra. Sandra Ortiz',
      ubicacion: 'Dirección General (Nube Corporativa)',
      tipo: 'Decreto'
    }
  ];

  const showToastMsg = (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    async function loadExternos() {
      try {
        const { data, error } = await supabase
          .from('documentos_maestros')
          .select(`
            id,
            codigo_oficial,
            titulo,
            alcance,
            tipo_externo,
            proceso:procesos (nombre),
            tipo_documental:tipos_documentales (nombre)
          `)
          .eq('estado', 'activo');

        if (error) throw error;

        const externalData = (data || []).filter(d => 
          d.codigo_oficial?.toUpperCase().includes('EXT') || 
          d.titulo.toLowerCase().includes('resolución') || 
          d.titulo.toLowerCase().includes('decreto') ||
          d.titulo.toLowerCase().includes('manual de buenas')
        );

        if (externalData.length > 0) {
          const formatted = externalData.map((d: any) => {
            const procName = d.proceso?.nombre || 'Gestión de Calidad';
            
            // Compute mock location based on process
            let ubicacion = 'Archivo Digital / Nube';
            if (procName.toLowerCase().includes('radio')) {
              ubicacion = 'Lab. de Radiofarmacia';
            } else if (procName.toLowerCase().includes('labora')) {
              ubicacion = 'Gabinete de Lab. Clínico';
            } else if (procName.toLowerCase().includes('calid')) {
              ubicacion = 'Oficina de Calidad (SGC)';
            }
            
            // Compute mock responsable
            let responsable = 'Dra. Elena Rojas';
            if (procName.toLowerCase().includes('radio') || procName.toLowerCase().includes('labora')) {
              responsable = 'Dr. Carlos Mendoza';
            }

            // Compute tipo based on tipo_externo column (Supabase) or document title
            let tipo = d.tipo_externo;
            if (!tipo) {
              if (d.titulo.toLowerCase().includes('resolución')) tipo = 'Resolución';
              else if (d.titulo.toLowerCase().includes('decreto')) tipo = 'Decreto';
              else if (d.titulo.toLowerCase().includes('manual')) tipo = 'Manual';
              else tipo = 'Norma Técnica';
            }

            return {
              id: d.id,
              codigo: d.codigo_oficial || 'EXT-GEN',
              titulo: d.titulo,
              descripcion: d.alcance || 'Manual de normativa externa',
              enteEmisor: d.titulo.toLowerCase().includes('invima') ? 'INVIMA' : 'MinSalud',
              fechaEmision: '10/10/2021',
              versionExterna: 'V. 1.0 (Externa)',
              procesoImpactado: procName,
              anexosContador: 2,
              anexosList: ['Anexo A - Lineamientos.pdf', 'Formulario 01.docx'],
              estado: 'vigente' as const,
              responsable,
              ubicacion,
              tipo
            };
          });
          setDocs(formatted);
        } else {
          setDocs(mockDocs);
        }
      } catch (err) {
        console.error('Error loading external documents:', err);
        setDocs(mockDocs);
      } finally {
        setLoading(false);
      }
    }
    loadExternos();
  }, []);

  const handleAddDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docForm.titulo || !docForm.fechaEmision || !docForm.responsable || !docForm.ubicacion || !docForm.tipo) {
      await showAlert('Campos Incompletos', 'Por favor complete los campos obligatorios (incluyendo Responsable, Ubicación y Tipo)');
      return;
    }
    const newDoc: ExternoDoc = {
      id: 'ext-' + Date.now(),
      codigo: `EXT-${docForm.enteEmisor.substring(0,3).toUpperCase()}-${Math.floor(Math.random() * 900) + 100}`,
      titulo: docForm.titulo,
      descripcion: docForm.descripcion || 'Norma externa cargada',
      enteEmisor: docForm.enteEmisor,
      fechaEmision: new Date(docForm.fechaEmision).toLocaleDateString('es-ES'),
      versionExterna: `V. ${docForm.versionExterna} (Externa)`,
      procesoImpactado: docForm.procesoImpactado,
      anexosContador: 0,
      anexosList: [],
      estado: 'vigente',
      responsable: docForm.responsable,
      ubicacion: docForm.ubicacion,
      tipo: docForm.tipo
    };
    setDocs(prev => [newDoc, ...prev]);
    setShowAddDocModal(false);
    showToastMsg(`Documento externo "${newDoc.titulo}" agregado correctamente.`, 'success');
    setDocForm({ 
      titulo: '', 
      descripcion: '', 
      enteEmisor: 'MinSalud', 
      fechaEmision: '', 
      versionExterna: '1.0', 
      procesoImpactado: 'Gestión de Calidad',
      responsable: '',
      ubicacion: '',
      tipo: tiposExternos[0] || 'Resolución'
    });
  };

  const handleAddAnexo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!anexoForm.documentoId || !anexoForm.nombreAnexo) {
      await showAlert('Campos Incompletos', 'Por favor complete todos los campos');
      return;
    }
    setDocs(prev => prev.map(d => {
      if (d.id === anexoForm.documentoId) {
        return {
          ...d,
          anexosContador: d.anexosContador + 1,
          anexosList: [...(d.anexosList || []), anexoForm.nombreAnexo]
        };
      }
      return d;
    }));
    setShowAddAnexoModal(false);
    showToastMsg(`Anexo "${anexoForm.nombreAnexo}" agregado con éxito.`, 'success');
    setAnexoForm({ documentoId: '', nombreAnexo: '', archivoNombre: '' });
  };

  const handleUpdateVersion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!showUpdateModal || !updateForm.version) return;
    setDocs(prev => prev.map(d => {
      if (d.id === showUpdateModal.id) {
        return {
          ...d,
          versionExterna: `V. ${updateForm.version} (Externa)`,
          fechaEmision: updateForm.fecha ? new Date(updateForm.fecha).toLocaleDateString('es-ES') : d.fechaEmision,
          estado: 'vigente'
        };
      }
      return d;
    }));
    showToastMsg(`Versión de ${showUpdateModal.codigo} actualizada a ${updateForm.version}.`, 'success');
    setShowUpdateModal(null);
    setUpdateForm({ version: '', fecha: '' });
  };

  const handleScheduleReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!showScheduleModal || !scheduleForm.fechaAlerta) return;
    showToastMsg(`Revisión para ${showScheduleModal.codigo} programada para el ${new Date(scheduleForm.fechaAlerta).toLocaleDateString()}.`, 'info');
    setShowScheduleModal(null);
    setScheduleForm({ fechaAlerta: '', responsable: '' });
  };

  const renderFilterableHeader = (
    label: string,
    key: keyof typeof columnFilters,
    minWidth = '120px'
  ) => {
    return (
      <th className="py-3 px-4 font-label-md text-label-md text-on-surface-variant whitespace-nowrap align-top">
        <div className="flex flex-col gap-1.5" style={{ minWidth }}>
          <div className="flex items-center justify-between gap-xs">
            <span className="font-semibold text-on-surface">{label}</span>
            <button
              type="button"
              onClick={() => setShowFilterInput(prev => ({ ...prev, [key]: !prev[key] }))}
              className={`hover:bg-surface-container-high p-0.5 rounded transition-colors flex items-center justify-center cursor-pointer ${
                columnFilters[key] ? 'text-primary bg-primary/10 font-bold' : 'text-on-surface-variant/70'
              }`}
              title={`Filtrar por ${label.toLowerCase()}`}
            >
              <span className="material-symbols-outlined text-[16px]">filter_alt</span>
            </button>
          </div>
          {showFilterInput[key] && (
            <input
              type="text"
              value={columnFilters[key]}
              onChange={(e) => setColumnFilters(prev => ({ ...prev, [key]: e.target.value }))}
              placeholder="Filtrar..."
              className="w-full bg-surface-container-lowest border border-outline-variant rounded px-2 py-1 text-[11px] font-normal text-on-surface focus:outline-none focus:ring-1 focus:ring-primary shadow-inner"
              autoFocus
            />
          )}
        </div>
      </th>
    );
  };

  const filteredDocs = docs.filter(d => {
    const query = search.toLowerCase();
    const matchesSearch = !search || 
      d.titulo.toLowerCase().includes(query) ||
      d.descripcion.toLowerCase().includes(query) ||
      d.codigo.toLowerCase().includes(query) ||
      d.enteEmisor.toLowerCase().includes(query) ||
      d.procesoImpactado.toLowerCase().includes(query) ||
      d.responsable.toLowerCase().includes(query) ||
      d.tipo.toLowerCase().includes(query) ||
      d.ubicacion.toLowerCase().includes(query);

    const matchesTitulo = !columnFilters.titulo || d.titulo.toLowerCase().includes(columnFilters.titulo.toLowerCase());
    const matchesTipo = !columnFilters.tipo || d.tipo.toLowerCase().includes(columnFilters.tipo.toLowerCase());
    const matchesEnte = !columnFilters.enteEmisor || d.enteEmisor.toLowerCase().includes(columnFilters.enteEmisor.toLowerCase());
    
    // Versión o fecha filter (checks both fields)
    const matchesFechaVersion = !columnFilters.fechaVersion || 
      d.fechaEmision.toLowerCase().includes(columnFilters.fechaVersion.toLowerCase()) || 
      d.versionExterna.toLowerCase().includes(columnFilters.fechaVersion.toLowerCase());
      
    const matchesProceso = !columnFilters.procesoImpactado || d.procesoImpactado.toLowerCase().includes(columnFilters.procesoImpactado.toLowerCase());
    const matchesResponsable = !columnFilters.responsable || d.responsable.toLowerCase().includes(columnFilters.responsable.toLowerCase());
    const matchesUbicacion = !columnFilters.ubicacion || d.ubicacion.toLowerCase().includes(columnFilters.ubicacion.toLowerCase());
    
    const matchesEstado = !columnFilters.estado || 
      (d.estado === 'vigente' ? 'vigente' : 'por vencer').includes(columnFilters.estado.toLowerCase());

    return matchesSearch && matchesTitulo && matchesTipo && matchesEnte && matchesFechaVersion && matchesProceso && matchesResponsable && matchesUbicacion && matchesEstado;
  });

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

      {/* Page Header & Actions */}
      <div className="flex flex-col gap-md">
        {!isTab && (
          <div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface">Listado Maestro de Documentos Externos</h1>
            <p className="font-body-md text-body-md text-on-surface-variant mt-xs">Gestión y control de normativas externas aplicables a la institución.</p>
          </div>
        )}
        
        <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-sm">
          {/* Left side: wide search bar */}
          <div className="relative w-full md:w-[470px]">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">search</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-body-sm font-body-sm shadow-sm"
              placeholder="Buscar por título, ente, responsable..."
            />
          </div>

          {/* Right side: Actions */}
          <div className="flex flex-wrap items-center justify-end gap-sm">
            <button 
              type="button"
              onClick={() => setShowAddAnexoModal(true)}
              className="flex items-center px-md py-sm rounded-lg bg-surface border border-outline-variant text-primary font-label-md text-label-md hover:bg-surface-container-low transition-colors shadow-sm cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined mr-xs text-[18px]">attach_file</span>
              Agregar Anexo
            </button>
            <button 
              type="button"
              onClick={() => setShowAddDocModal(true)}
              className="flex items-center px-md py-sm rounded-lg bg-primary text-on-primary font-label-md text-label-md hover:bg-opacity-95 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined mr-xs text-[18px]">add</span>
              Agregar documento externo
            </button>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-surface rounded-xl border border-outline-variant shadow-sm overflow-hidden bg-surface-container-lowest">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex justify-center items-center py-xl">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="p-xl text-center text-on-surface-variant">
              No hay documentos externos que coincidan con los filtros aplicados.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant">
                  {renderFilterableHeader('Nombre del Documento', 'titulo', '220px')}
                  {renderFilterableHeader('Tipo', 'tipo', '120px')}
                  {renderFilterableHeader('Entidad Emisora', 'enteEmisor', '120px')}
                  {renderFilterableHeader('Versión o Fecha', 'fechaVersion', '120px')}
                  {renderFilterableHeader('Proceso Aplicable', 'procesoImpactado', '140px')}
                  {renderFilterableHeader('Responsable', 'responsable', '145px')}
                  {renderFilterableHeader('Ubicación', 'ubicacion', '150px')}
                  {renderFilterableHeader('Estado', 'estado', '115px')}
                  <th className="py-3 px-4 font-label-md text-label-md text-on-surface-variant text-center whitespace-nowrap align-top">
                    <div className="flex flex-col gap-1.5 justify-center h-full">
                      <span className="font-semibold text-on-surface">Anexos</span>
                    </div>
                  </th>
                  <th className="py-3 px-4 font-label-md text-label-md text-on-surface-variant text-right whitespace-nowrap align-top">
                    <div className="flex flex-col gap-1.5 justify-center h-full">
                      <span className="font-semibold text-on-surface">Acciones</span>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant font-body-sm text-body-sm text-on-surface">
                {filteredDocs.map((d) => (
                  <tr key={d.id} className="hover:bg-surface-container-low/50 transition-colors group">
                    <td className="px-md py-md">
                      <div className="font-semibold text-primary">{d.titulo}</div>
                      <div className="text-on-surface-variant text-xs mt-0.5">{d.descripcion}</div>
                    </td>
                    <td className="px-md py-md font-medium text-on-surface">{d.tipo}</td>
                    <td className="px-md py-md font-medium text-on-surface">{d.enteEmisor}</td>
                    <td className="px-md py-md">
                      <div>{d.fechaEmision}</div>
                      <div className="text-on-surface-variant text-xs font-code-sm">{d.versionExterna}</div>
                    </td>
                    <td className="px-md py-md">
                      <span className="inline-flex items-center px-2 py-1 rounded-md bg-surface-container text-on-surface text-xs font-medium border border-outline-variant">
                        {d.procesoImpactado}
                      </span>
                    </td>
                    <td className="px-md py-md font-medium text-on-surface">{d.responsable}</td>
                    <td className="px-md py-md text-on-surface-variant text-xs">{d.ubicacion}</td>
                    <td className="px-md py-md text-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                        d.estado === 'vigente'
                          ? 'bg-[#e6f4ea] text-[#137333] border-[#ceead6]'
                          : 'bg-[#fef7e0] text-[#b06000] border-[#fde293]'
                      }`}>
                        {d.estado === 'vigente' ? 'Vigente' : 'Por Vencer'}
                      </span>
                    </td>
                    <td className="px-md py-md text-center">
                      <button 
                        onClick={() => setShowAnnexListModal(d)}
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                          d.anexosContador > 0 
                            ? 'text-primary bg-primary-fixed hover:bg-primary-fixed-dim border border-primary/20' 
                            : 'text-on-surface-variant bg-surface-container border border-outline-variant'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px] mr-1">attach_file</span>
                        {d.anexosContador}
                      </button>
                    </td>
                    <td className="px-md py-md text-right">
                      <div className="flex items-center justify-end gap-1 transition-opacity">
                        <button 
                          onClick={() => {
                            setShowUpdateModal(d);
                            setUpdateForm({ version: d.versionExterna.replace(/[^\d.]/g, ''), fecha: '' });
                          }}
                          className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors" 
                          title="Actualizar versión externa"
                        >
                          <span className="material-symbols-outlined text-[20px]">update</span>
                        </button>
                        <button 
                          onClick={() => {
                            setShowScheduleModal(d);
                            setScheduleForm({ fechaAlerta: '', responsable: d.responsable });
                          }}
                          className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-high hover:text-tertiary transition-colors" 
                          title="Programar revisión"
                        >
                          <span className="material-symbols-outlined text-[20px]">alarm_add</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {/* Pagination */}
        <div className="px-md py-sm border-t border-outline-variant bg-surface flex items-center justify-between">
          <div className="font-body-sm text-body-sm text-on-surface-variant">
            Mostrando 1 a {filteredDocs.length} de {docs.length} documentos
          </div>
          <div className="flex items-center gap-1">
            <button className="p-1 rounded text-on-surface-variant hover:bg-surface-container-high disabled:opacity-50" disabled>
              <span className="material-symbols-outlined text-[20px]">chevron_left</span>
            </button>
            <button className="px-3 py-1 rounded bg-primary text-on-primary font-code-sm text-code-sm">1</button>
            <button className="p-1 rounded text-on-surface-variant hover:bg-surface-container-high" disabled>
              <span className="material-symbols-outlined text-[20px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODAL: AGREGAR DOCUMENTO EXTERNO */}
      {showAddDocModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-md w-full overflow-hidden animate-zoom-in">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">add</span>
                Agregar Documento Externo
              </h3>
              <button onClick={() => setShowAddDocModal(false)} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleAddDoc} className="p-md space-y-md">
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Nombre / Título de la Norma *</label>
                <input 
                  required
                  placeholder="Ej. Resolución 3100 de 2019"
                  value={docForm.titulo}
                  onChange={e => setDocForm({...docForm, titulo: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Tipo de Documento *</label>
                <select 
                  value={docForm.tipo}
                  onChange={e => setDocForm({...docForm, tipo: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  {tiposExternos.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Descripción / Alcance</label>
                <input 
                  placeholder="Ej. Habilitación de servicios de salud"
                  value={docForm.descripcion}
                  onChange={e => setDocForm({...docForm, descripcion: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Ente Emisor *</label>
                  <select 
                    value={docForm.enteEmisor}
                    onChange={e => setDocForm({...docForm, enteEmisor: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="MinSalud">MinSalud</option>
                    <option value="INVIMA">INVIMA</option>
                    <option value="Secretaría de Salud">Secretaría de Salud</option>
                    <option value="SuperSalud">SuperSalud</option>
                  </select>
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Versión Externa</label>
                  <input 
                    placeholder="Ej. 1.0"
                    value={docForm.versionExterna}
                    onChange={e => setDocForm({...docForm, versionExterna: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Fecha Emisión / Publicación *</label>
                  <input 
                    required
                    type="date"
                    value={docForm.fechaEmision}
                    onChange={e => setDocForm({...docForm, fechaEmision: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Proceso Impactado</label>
                  <select 
                    value={docForm.procesoImpactado}
                    onChange={e => setDocForm({...docForm, procesoImpactado: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="Gestión de Calidad">Gestión de Calidad</option>
                    <option value="Servicio Farmacéutico">Servicio Farmacéutico</option>
                    <option value="Dirección General">Dirección General</option>
                    <option value="Radiofarmacia">Radiofarmacia</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Responsable *</label>
                  <input 
                    required
                    placeholder="Ej. Dra. Elena Rojas"
                    value={docForm.responsable}
                    onChange={e => setDocForm({...docForm, responsable: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Ubicación *</label>
                  <input 
                    required
                    placeholder="Ej. Oficina de Calidad"
                    value={docForm.ubicacion}
                    onChange={e => setDocForm({...docForm, ubicacion: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-sm pt-sm border-t border-outline-variant">
                <button 
                  type="button" 
                  onClick={() => setShowAddDocModal(false)}
                  className="px-md py-2 text-outline font-label-md text-label-md hover:bg-surface-container-high rounded transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-md py-2 bg-primary text-on-primary font-label-md text-label-md hover:bg-opacity-95 rounded shadow transition-colors"
                >
                  Registrar Documento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: AGREGAR ANEXO */}
      {showAddAnexoModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-md w-full overflow-hidden animate-zoom-in">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">attach_file</span>
                Agregar Anexo a Norma
              </h3>
              <button onClick={() => setShowAddAnexoModal(false)} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleAddAnexo} className="p-md space-y-md">
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Seleccionar Norma Destino *</label>
                <select 
                  required
                  value={anexoForm.documentoId}
                  onChange={e => setAnexoForm({...anexoForm, documentoId: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="">-- Seleccione un documento --</option>
                  {docs.map(d => (
                    <option key={d.id} value={d.id}>{d.enteEmisor} - {d.titulo}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Nombre del Anexo *</label>
                <input 
                  required
                  placeholder="Ej. Anexo Técnico 1 - Requisitos Físicos.pdf"
                  value={anexoForm.nombreAnexo}
                  onChange={e => setAnexoForm({...anexoForm, nombreAnexo: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Cargar Archivo</label>
                <div 
                  onClick={() => anexoFileInputRef.current?.click()}
                  className="border-2 border-dashed border-outline-variant rounded-lg p-md text-center hover:bg-surface-container-low transition-all cursor-pointer flex flex-col items-center justify-center min-h-[100px]"
                >
                  <input 
                    type="file"
                    ref={anexoFileInputRef}
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        const name = e.target.files[0].name;
                        setAnexoForm({
                          ...anexoForm,
                          nombreAnexo: anexoForm.nombreAnexo || name,
                          archivoNombre: name
                        });
                      }
                    }}
                  />
                  <span className="material-symbols-outlined text-outline text-[32px] block mb-xs">
                    {anexoForm.archivoNombre ? 'check_circle' : 'cloud_upload'}
                  </span>
                  {anexoForm.archivoNombre ? (
                    <div>
                      <span className="text-xs text-emerald-600 font-semibold block">Archivo seleccionado:</span>
                      <span className="text-xs text-on-surface font-medium block mt-0.5">{anexoForm.archivoNombre}</span>
                    </div>
                  ) : (
                    <span className="text-xs text-on-surface-variant">Suelte el archivo aquí o haga clic para buscar</span>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-end gap-sm pt-sm border-t border-outline-variant">
                <button 
                  type="button" 
                  onClick={() => setShowAddAnexoModal(false)}
                  className="px-md py-2 text-outline font-label-md text-label-md hover:bg-surface-container-high rounded transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-md py-2 bg-primary text-on-primary font-label-md text-label-md hover:bg-opacity-95 rounded shadow transition-colors"
                >
                  Subir Anexo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VER ANEXOS */}
      {showAnnexListModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-md w-full overflow-hidden animate-zoom-in">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">attach_file</span>
                Anexos de: {showAnnexListModal.titulo}
              </h3>
              <button onClick={() => setShowAnnexListModal(null)} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-md space-y-md">
              {(!showAnnexListModal.anexosList || showAnnexListModal.anexosList.length === 0) ? (
                <p className="text-center text-on-surface-variant text-sm py-md">Esta norma no cuenta con anexos cargados.</p>
              ) : (
                <div className="space-y-xs">
                  {showAnnexListModal.anexosList.map((anexo, idx) => (
                    <div key={idx} className="flex justify-between items-center p-sm bg-surface-container-low border border-outline-variant rounded hover:border-primary transition-colors">
                      <span className="font-body-md text-body-md text-on-surface truncate pr-xs">{anexo}</span>
                      <button 
                        onClick={() => showToastMsg(`Descargando archivo anexo "${anexo}"...`, 'info')}
                        className="p-1 text-primary hover:bg-primary-fixed rounded transition-colors"
                        title="Descargar anexo"
                      >
                        <span className="material-symbols-outlined text-[18px]">download</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-end pt-sm border-t border-outline-variant">
                <button 
                  onClick={() => setShowAnnexListModal(null)}
                  className="px-md py-2 bg-primary text-on-primary font-label-md text-label-md hover:bg-opacity-95 rounded shadow transition-colors"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ACTUALIZAR VERSIÓN EXTERNA */}
      {showUpdateModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-md w-full overflow-hidden animate-zoom-in">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">update</span>
                Actualizar Versión: {showUpdateModal.codigo}
              </h3>
              <button onClick={() => setShowUpdateModal(null)} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleUpdateVersion} className="p-md space-y-md">
              <p className="text-xs text-on-surface-variant bg-surface-container-low p-sm rounded border border-outline-variant">
                Se registrará la vigencia de una nueva actualización emitida por el ente regulador.
              </p>
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Nueva Versión *</label>
                <input 
                  required
                  placeholder="Ej. V. 2.5 (Externa)"
                  value={updateForm.version}
                  onChange={e => setUpdateForm({...updateForm, version: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Fecha de Entrada en Vigencia</label>
                <input 
                  type="date"
                  value={updateForm.fecha}
                  onChange={e => setUpdateForm({...updateForm, fecha: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="flex items-center justify-end gap-sm pt-sm border-t border-outline-variant">
                <button 
                  type="button" 
                  onClick={() => setShowUpdateModal(null)}
                  className="px-md py-2 text-outline font-label-md text-label-md hover:bg-surface-container-high rounded transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-md py-2 bg-primary text-on-primary font-label-md text-label-md hover:bg-opacity-95 rounded shadow transition-colors"
                >
                  Guardar Versión
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PROGRAMAR REVISIÓN */}
      {showScheduleModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-md w-full overflow-hidden animate-zoom-in">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">alarm_add</span>
                Programar Alerta de Revisión
              </h3>
              <button onClick={() => setShowScheduleModal(null)} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleScheduleReview} className="p-md space-y-md">
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Fecha Límite de Revisión / Cumplimiento *</label>
                <input 
                  required
                  type="date"
                  value={scheduleForm.fechaAlerta}
                  onChange={e => setScheduleForm({...scheduleForm, fechaAlerta: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Responsable del Seguimiento</label>
                <input 
                  placeholder="Ej. Dra. Elena Rojas (Directora)"
                  value={scheduleForm.responsable}
                  onChange={e => setScheduleForm({...scheduleForm, responsable: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="flex items-center justify-end gap-sm pt-sm border-t border-outline-variant">
                <button 
                  type="button" 
                  onClick={() => setShowScheduleModal(null)}
                  className="px-md py-2 text-outline font-label-md text-label-md hover:bg-surface-container-high rounded transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-md py-2 bg-primary text-on-primary font-label-md text-label-md hover:bg-opacity-95 rounded shadow transition-colors"
                >
                  Programar Alerta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
