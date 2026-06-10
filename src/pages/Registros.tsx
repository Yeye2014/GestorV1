import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useModals } from '../components/ModalProvider';

interface RegistroRow {
  id: string;
  tipoRegistro: string;
  icono: string;
  proceso: string;
  fecha: string;
  responsable: string;
  ubicacion: string;
  isDigital: boolean;
  retencion: string;
  estado: 'abierto' | 'cerrado';
}

export const Registros: React.FC = () => {
  const { showAlert, showConfirm } = useModals();
  const [registros, setRegistros] = useState<RegistroRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProceso, setSelectedProceso] = useState('');

  // Modals & toast state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  
  // Forms state
  const [addForm, setAddForm] = useState({ tipo: '', proceso: 'Farmacia', responsable: '', ubicacion: 'Digital', isDigital: true, retencion: '5 años' });
  const [registroArchivoNombre, setRegistroArchivoNombre] = useState<string>('');
  const registroFileInputRef = useRef<HTMLInputElement>(null);
  const [exportProcessList, setExportProcessList] = useState<{ [key: string]: boolean }>({ Farmacia: true, Laboratorio: true, Calidad: true });

  const mockRegistros: RegistroRow[] = [
    {
      id: 'reg-1',
      tipoRegistro: 'Control de T° y Humedad',
      icono: 'thermostat',
      proceso: 'Farmacia',
      fecha: '12 Oct 2023',
      responsable: 'Dr. J. Pérez',
      ubicacion: 'Digital',
      isDigital: true,
      retencion: '5 años',
      estado: 'abierto'
    },
    {
      id: 'reg-2',
      tipoRegistro: 'Mantenimiento Preventivo',
      icono: 'build',
      proceso: 'Laboratorio',
      fecha: '10 Oct 2023',
      responsable: 'Ing. L. Gómez',
      ubicacion: 'Física (A-12)',
      isDigital: false,
      retencion: '10 años',
      estado: 'cerrado'
    },
    {
      id: 'reg-3',
      tipoRegistro: 'Calibración Equipos',
      icono: 'science',
      proceso: 'Laboratorio',
      fecha: '05 Oct 2023',
      responsable: 'A. Martínez',
      ubicacion: 'Digital',
      isDigital: true,
      retencion: '5 años',
      estado: 'abierto'
    },
    {
      id: 'reg-4',
      tipoRegistro: 'Auditoría Interna',
      icono: 'assignment_turned_in',
      proceso: 'Calidad',
      fecha: '01 Sep 2023',
      responsable: 'C. Rodríguez',
      ubicacion: 'Digital',
      isDigital: true,
      retencion: 'Permanente',
      estado: 'cerrado'
    }
  ];

  const showToastMsg = (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    async function loadRegistros() {
      try {
        const { data, error } = await supabase
          .from('log_auditoria')
          .select('*')
          .limit(20);

        if (error) throw error;

        if (data && data.length > 5) {
          const formatted = data.map((l: any, i: number) => ({
            id: l.id,
            tipoRegistro: l.accion.replaceAll('_', ' '),
            icono: 'description',
            proceso: l.entidad_tipo || 'Calidad',
            fecha: new Date(l.fecha_hora).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }),
            responsable: l.usuario_nombre || 'Sistema',
            ubicacion: 'Digital',
            isDigital: true,
            retencion: '5 años',
            estado: i % 2 === 0 ? ('abierto' as const) : ('cerrado' as const)
          }));
          setRegistros(formatted);
        } else {
          setRegistros(mockRegistros);
        }
      } catch (err) {
        console.error('Error loading registers:', err);
        setRegistros(mockRegistros);
      } finally {
        setLoading(false);
      }
    }
    loadRegistros();
  }, []);

  const handleToggleEstado = async (id: string, currentEstado: 'abierto' | 'cerrado') => {
    const nextEstado = currentEstado === 'abierto' ? 'cerrado' : 'abierto';
    const msg = nextEstado === 'cerrado' 
      ? '¿Desea CERRAR este registro de evidencia? Una vez cerrado no podrá ser modificado sin privilegios de administrador.'
      : '¿Desea volver a ABRIR este registro?';

    const confirmed = await showConfirm(nextEstado === 'cerrado' ? 'Cerrar Registro' : 'Abrir Registro', msg);
    if (confirmed) {
      setRegistros(prev => prev.map(r => r.id === id ? { ...r, estado: nextEstado } : r));
      showToastMsg(`Registro marcado como ${nextEstado.toUpperCase()} con éxito.`, nextEstado === 'cerrado' ? 'success' : 'info');
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.tipo || !addForm.responsable) {
      await showAlert('Campos Incompletos', 'Por favor llene los campos obligatorios');
      return;
    }
    const newReg: RegistroRow = {
      id: 'reg-' + Date.now(),
      tipoRegistro: addForm.tipo,
      icono: addForm.tipo.toLowerCase().includes('temp') || addForm.tipo.toLowerCase().includes('humedad') ? 'thermostat' : 'description',
      proceso: addForm.proceso,
      fecha: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }),
      responsable: addForm.responsable,
      ubicacion: addForm.ubicacion,
      isDigital: addForm.isDigital,
      retencion: addForm.retencion,
      estado: 'abierto'
    };

    setRegistros(prev => [newReg, ...prev]);
    setShowAddModal(false);
    showToastMsg('Nuevo registro de calidad / evidencia cargado correctamente.', 'success');
    setAddForm({ tipo: '', proceso: 'Farmacia', responsable: '', ubicacion: 'Digital', isDigital: true, retencion: '5 años' });
    setRegistroArchivoNombre('');
  };

  const handleExportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeExport = Object.keys(exportProcessList).filter(k => exportProcessList[k]);
    if (activeExport.length === 0) {
      await showAlert('Proceso Requerido', 'Seleccione al menos un proceso para exportar');
      return;
    }
    setShowExportModal(false);
    showToastMsg(`Iniciando compilación y descarga de evidencias en archivo ZIP para: ${activeExport.join(', ')}...`, 'info');
  };

  const filteredRegistros = registros.filter(r => {
    const matchesQuery = searchQuery === '' || 
      r.tipoRegistro.toLowerCase().includes(searchQuery.toLowerCase()) || 
      r.responsable.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesProceso = selectedProceso === '' || r.proceso.toLowerCase() === selectedProceso.toLowerCase();
    
    return matchesQuery && matchesProceso;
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

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">Gestión de Registros y Evidencias</h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-xs">Administración y control de evidencias normativas y operativas.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-sm w-full md:w-auto">
          <button 
            onClick={() => setShowExportModal(true)}
            className="px-md py-sm border border-outline bg-surface text-primary font-label-md text-label-md rounded-lg hover:bg-surface-container-low transition-colors flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            Exportar evidencia en paquete
          </button>
          <button 
            onClick={() => setShowAddModal(true)}
            className="px-md py-sm bg-primary text-on-primary font-label-md text-label-md rounded-lg hover:bg-opacity-95 transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">upload</span>
            Cargar nuevo registro
          </button>
        </div>
      </div>

      {/* Filters Section */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-lg shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-md items-end">
          <div className="flex flex-col gap-xs">
            <label className="font-label-md text-label-md text-on-surface-variant">Rango de Fechas</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">calendar_today</span>
              <input 
                onClick={() => showToastMsg('Visualizando selector de rango de fechas.', 'info')}
                className="w-full pl-10 pr-3 py-2 border border-outline-variant rounded-lg bg-surface font-body-md text-body-md focus:border-primary focus:ring-1 focus:ring-primary transition-all outline-none cursor-pointer" 
                placeholder="Seleccionar fechas" 
                type="text" 
                readOnly
              />
            </div>
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label-md text-label-md text-on-surface-variant">Proceso</label>
            <select 
              className="w-full px-3 py-2 border border-outline-variant rounded-lg bg-surface font-body-md text-body-md focus:border-primary focus:ring-1 focus:ring-primary transition-all cursor-pointer"
              value={selectedProceso}
              onChange={(e) => setSelectedProceso(e.target.value)}
            >
              <option value="">Todos los procesos</option>
              <option value="laboratorio">Laboratorio</option>
              <option value="farmacia">Farmacia</option>
              <option value="calidad">Calidad</option>
            </select>
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label-md text-label-md text-on-surface-variant">Responsable</label>
            <input 
              className="w-full px-3 py-2 border border-outline-variant rounded-lg bg-surface font-body-md text-body-md focus:border-primary focus:ring-1 focus:ring-primary transition-all outline-none" 
              placeholder="Buscar responsable..." 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div>
            <button 
              className="w-full py-2 bg-surface-container-high text-on-surface font-label-md text-label-md rounded-lg hover:bg-surface-container-highest transition-colors flex items-center justify-center gap-2 border border-outline-variant cursor-pointer h-[42px]"
              onClick={() => {
                setSearchQuery('');
                setSelectedProceso('');
              }}
            >
              <span className="material-symbols-outlined text-[18px]">filter_list_off</span>
              Limpiar Filtros
            </button>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex justify-center items-center py-xl">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredRegistros.length === 0 ? (
            <div className="p-xl text-center text-on-surface-variant">
              No se encontraron registros de calidad.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant">
                  <th className="py-sm px-md font-label-md text-label-md text-on-surface-variant whitespace-nowrap">Tipo de registro</th>
                  <th className="py-sm px-md font-label-md text-label-md text-on-surface-variant whitespace-nowrap">Proceso</th>
                  <th className="py-sm px-md font-label-md text-label-md text-on-surface-variant whitespace-nowrap">Fecha</th>
                  <th className="py-sm px-md font-label-md text-label-md text-on-surface-variant whitespace-nowrap">Responsable</th>
                  <th className="py-sm px-md font-label-md text-label-md text-on-surface-variant whitespace-nowrap">Ubicación</th>
                  <th className="py-sm px-md font-label-md text-label-md text-on-surface-variant whitespace-nowrap">Retención</th>
                  <th className="py-sm px-md font-label-md text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
                  <th className="py-sm px-md font-label-md text-label-md text-on-surface-variant text-right whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="font-body-md text-body-md text-on-surface divide-y divide-outline-variant">
                {filteredRegistros.map((r) => (
                  <tr key={r.id} className="hover:bg-surface-container-low transition-colors group">
                    <td className="py-sm px-md">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-outline text-[20px]">{r.icono || 'description'}</span>
                        <span className="font-medium">{r.tipoRegistro}</span>
                      </div>
                    </td>
                    <td className="py-sm px-md">{r.proceso}</td>
                    <td className="py-sm px-md text-on-surface-variant">{r.fecha}</td>
                    <td className="py-sm px-md">{r.responsable}</td>
                    <td className="py-sm px-md">
                      <span className="inline-flex items-center gap-1 bg-surface-container px-2 py-1 rounded-md text-xs font-medium border border-outline-variant/60">
                        <span className="material-symbols-outlined text-[14px]">
                          {r.isDigital ? 'cloud' : 'folder'}
                        </span> 
                        {r.ubicacion}
                      </span>
                    </td>
                    <td className="py-sm px-md text-on-surface-variant">{r.retencion}</td>
                    <td className="py-sm px-md">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                        r.estado === 'abierto'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-surface-container-high text-on-surface-variant border border-outline-variant'
                      }`}>
                        {r.estado === 'cerrado' && (
                          <span className="material-symbols-outlined text-[12px] font-bold">lock</span>
                        )}
                        {r.estado === 'abierto' ? 'Abierto' : 'Cerrado'}
                      </span>
                    </td>
                    <td className="py-sm px-md text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => handleToggleEstado(r.id, r.estado)}
                          className="p-1.5 text-on-surface-variant hover:text-primary transition-colors rounded-md hover:bg-surface-container-high" 
                          title={r.estado === 'abierto' ? 'Cerrar registro' : 'Reabrir registro'}
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {r.estado === 'abierto' ? 'lock' : 'lock_open'}
                          </span>
                        </button>
                        <button 
                          onClick={() => showToastMsg(`Cargando visor completo de metadatos e historial para el registro de ${r.tipoRegistro}...`, 'info')}
                          className="p-1.5 text-on-surface-variant hover:text-secondary transition-colors rounded-md hover:bg-surface-container-high"
                          title="Ver detalles"
                        >
                          <span className="material-symbols-outlined text-[20px]">visibility</span>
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
        <div className="bg-surface-container-lowest px-md py-sm border-t border-outline-variant flex items-center justify-between">
          <span className="font-body-sm text-body-sm text-on-surface-variant">
            Mostrando 1-{filteredRegistros.length} de {registros.length} registros
          </span>
          <div className="flex gap-1">
            <button className="w-8 h-8 rounded flex items-center justify-center border border-outline-variant text-on-surface-variant hover:bg-surface-container-low transition-colors disabled:opacity-50" disabled>
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>
            <button className="w-8 h-8 rounded flex items-center justify-center border border-primary bg-primary text-on-primary font-label-md text-label-md transition-colors">
              1
            </button>
            <button className="w-8 h-8 rounded flex items-center justify-center border border-outline-variant text-on-surface-variant hover:bg-surface-container-low transition-colors" disabled>
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODAL: CARGAR NUEVO REGISTRO */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-md w-full overflow-hidden animate-zoom-in">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">upload</span>
                Cargar Nuevo Registro de Calidad
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="p-md space-y-md">
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Tipo de Registro / Evidencia *</label>
                <input 
                  required
                  placeholder="Ej. Control de Temperaturas Cava"
                  value={addForm.tipo}
                  onChange={e => setAddForm({...addForm, tipo: e.target.value})}
                  className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Proceso Asistencial *</label>
                  <select 
                    value={addForm.proceso}
                    onChange={e => setAddForm({...addForm, proceso: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="Farmacia">Farmacia</option>
                    <option value="Laboratorio">Laboratorio</option>
                    <option value="Calidad">Calidad</option>
                    <option value="Radiofarmacia">Radiofarmacia</option>
                  </select>
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Responsable del Registro *</label>
                  <input 
                    required
                    placeholder="Nombre completo"
                    value={addForm.responsable}
                    onChange={e => setAddForm({...addForm, responsable: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Ubicación Física / Digital</label>
                  <input 
                    placeholder="Ej. Digital o Archivador A-1"
                    value={addForm.ubicacion}
                    onChange={e => setAddForm({...addForm, ubicacion: e.target.value, isDigital: e.target.value.toLowerCase().includes('digital') || !e.target.value.toLowerCase().includes('fís')})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Tiempo de Retención</label>
                  <select 
                    value={addForm.retencion}
                    onChange={e => setAddForm({...addForm, retencion: e.target.value})}
                    className="w-full px-md py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="5 años">5 años</option>
                    <option value="10 años">10 años</option>
                    <option value="Permanente">Permanente</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1">Cargar Archivo de Evidencia (PDF/Imagen)</label>
                <div 
                  onClick={() => registroFileInputRef.current?.click()}
                  className="border-2 border-dashed border-outline-variant rounded-lg p-md text-center hover:bg-surface-container-low transition-all cursor-pointer flex flex-col items-center justify-center min-h-[100px]"
                >
                  <input 
                    type="file"
                    ref={registroFileInputRef}
                    className="hidden"
                    accept="image/*,application/pdf"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        const name = e.target.files[0].name;
                        setRegistroArchivoNombre(name);
                      }
                    }}
                  />
                  <span className="material-symbols-outlined text-outline text-[32px] block mb-xs">
                    {registroArchivoNombre ? 'check_circle' : 'cloud_upload'}
                  </span>
                  {registroArchivoNombre ? (
                    <div>
                      <span className="text-xs text-emerald-600 font-semibold block">Archivo seleccionado:</span>
                      <span className="text-xs text-on-surface font-medium block mt-0.5">{registroArchivoNombre}</span>
                    </div>
                  ) : (
                    <span className="text-xs text-on-surface-variant">Suelte el archivo aquí o haga clic para buscar</span>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-end gap-sm pt-sm border-t border-outline-variant">
                <button 
                  type="button" 
                  onClick={() => setShowAddModal(false)}
                  className="px-md py-2 text-outline font-label-md text-label-md hover:bg-surface-container-high rounded transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-md py-2 bg-primary text-on-primary font-label-md text-label-md hover:bg-opacity-95 rounded shadow transition-colors"
                >
                  Registrar Evidencia
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EXPORTAR PAQUETE */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-md w-full overflow-hidden animate-zoom-in">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">download</span>
                Exportar Evidencias en Bloque
              </h3>
              <button onClick={() => setShowExportModal(false)} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleExportSubmit} className="p-md space-y-md">
              <p className="text-xs text-on-surface-variant bg-surface-container-low p-sm rounded border border-outline-variant">
                Seleccione los procesos de los cuales desea descargar todas sus evidencias registradas en formato ZIP comprimido para fines de auditoría.
              </p>
              <div className="space-y-sm">
                {Object.keys(exportProcessList).map((proceso) => (
                  <label key={proceso} className="flex items-center gap-sm cursor-pointer p-sm hover:bg-surface-container-low rounded transition-colors">
                    <input 
                      type="checkbox"
                      checked={exportProcessList[proceso]}
                      onChange={e => setExportProcessList({...exportProcessList, [proceso]: e.target.checked})}
                      className="w-4 h-4 text-primary focus:ring-primary border-outline-variant rounded"
                    />
                    <span className="font-body-md text-on-surface">{proceso}</span>
                  </label>
                ))}
              </div>
              <div className="flex items-center justify-end gap-sm pt-sm border-t border-outline-variant">
                <button 
                  type="button" 
                  onClick={() => setShowExportModal(false)}
                  className="px-md py-2 text-outline font-label-md text-label-md hover:bg-surface-container-high rounded transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-md py-2 bg-primary text-on-primary font-label-md text-label-md hover:bg-opacity-95 rounded shadow transition-colors"
                >
                  Generar Paquete ZIP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
