import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { signAndAdvanceDocument } from '../lib/services';

interface AprobacionDoc {
  id: string; // versionId
  documentId: string;
  codigo: string;
  titulo: string;
  version: string;
  motivoCambio: string;
  archivoNombre: string;
  archivoUrl: string;
  fechaInicio: string;
  proceso: string;
  tipoDocumental: string;
}

export const AprobacionDocumental: React.FC = () => {
  const [items, setItems] = useState<AprobacionDoc[]>([]);
  const [selectedItem, setSelectedItem] = useState<AprobacionDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  // Signature Form State
  const [isSwornDeclared, setIsSwornDeclared] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Unification Comparative View State
  const [viewMode, setViewMode] = useState<'side' | 'unified'>('side');
  const [activeTab, setActiveTab] = useState<'details' | 'diff'>('details');

  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  const handleLeftScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const left = e.currentTarget;
    const right = rightRef.current;
    if (!right) return;
    if (right.getAttribute('data-scrolling') === 'true') return;
    left.setAttribute('data-scrolling', 'true');
    right.scrollTop = left.scrollTop;
    setTimeout(() => left.removeAttribute('data-scrolling'), 50);
  };

  const handleRightScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const right = e.currentTarget;
    const left = leftRef.current;
    if (!left) return;
    if (left.getAttribute('data-scrolling') === 'true') return;
    right.setAttribute('data-scrolling', 'true');
    left.scrollTop = right.scrollTop;
    setTimeout(() => right.removeAttribute('data-scrolling'), 50);
  };

  // Reset active tab and signature states when selected item changes
  useEffect(() => {
    setActiveTab('details');
    setIsSwornDeclared(false);
    setError(null);
  }, [selectedItem]);

  const getMockDiff = (item: AprobacionDoc) => {
    const isRadiopharmacy = item.proceso.toLowerCase().includes('radio') || item.codigo.includes('RAD');
    if (isRadiopharmacy) {
      return {
        oldContent: (
          <div className="space-y-sm">
            <h2 className="font-headline-md text-sm mb-xs">4. Control de Actividad Radioisotópica</h2>
            <p className="text-xs">4.1 El fraccionamiento del Tecnecio-99m se realizará en cabina de flujo laminar clase II tipo A, registrando la hora de elución.</p>
            <p className="bg-error-container/20 text-on-surface border-l-2 border-error p-xs rounded-r text-xs">
              <del className="text-error decoration-2">4.2 Se medirá la actividad en el activímetro calibrado una vez por turno al inicio de las operaciones de elución.</del>
            </p>
            <p className="text-xs">4.3 El residuo radiactivo se almacenará en el blindaje de plomo respectivo hasta su decaimiento.</p>
          </div>
        ),
        newContent: (
          <div className="space-y-sm">
            <h2 className="font-headline-md text-sm mb-xs">4. Control de Actividad Radioisotópica</h2>
            <p className="text-xs">4.1 El fraccionamiento del Tecnecio-99m se realizará en cabina de flujo laminar clase II tipo A, registrando la hora de elución.</p>
            <p className="bg-primary-fixed/30 border-l-2 border-primary p-xs rounded-r text-xs">
              <ins className="no-underline text-on-primary-fixed-variant">4.2 Se medirá la actividad en el activímetro antes de cada dispensación individual de dosis, registrando los datos en el sistema BPER en tiempo real, garantizando un margen de desviación menor al ±5%.</ins>
            </p>
            <p className="text-xs">4.3 El residuo radiactivo se almacenará en el blindaje de plomo respectivo hasta su decaimiento.</p>
          </div>
        )
      };
    }

    return {
      oldContent: (
        <div className="space-y-sm">
          <h2 className="font-headline-md text-sm mb-xs">Sección 2: Alcance y Responsabilidades</h2>
          <p className="text-xs">2.1 Este procedimiento aplica a todo el personal asistencial que ingrese a las salas de hospitalización.</p>
          <p className="bg-error-container/20 text-on-surface border-l-2 border-error p-xs rounded-r text-xs">
            <del className="text-error decoration-2">2.2 El coordinador de enfermería revisará la carpeta física de firmas al final de cada semana para verificar el cumplimiento.</del>
          </p>
          <p className="text-xs">2.3 Los registros se guardarán por un período mínimo de 5 años en el archivo central.</p>
        </div>
      ),
      newContent: (
        <div className="space-y-sm">
          <h2 className="font-headline-md text-sm mb-xs">Sección 2: Alcance y Responsabilidades</h2>
          <p className="text-xs">2.1 Este procedimiento aplica a todo el personal asistencial que ingrese a las salas de hospitalización.</p>
          <p className="bg-primary-fixed/30 border-l-2 border-primary p-xs rounded-r text-xs">
            <ins className="no-underline text-on-primary-fixed-variant">2.2 La verificación del cumplimiento se realizará digitalmente mediante el módulo de registros en tiempo real, y el sistema emitirá una alerta automática al Supervisor en caso de omisión.</ins>
          </p>
          <p className="text-xs">2.3 Los registros se guardarán por un período mínimo de 5 años en el archivo central.</p>
        </div>
      )
    };
  };

  async function loadAprobacionDocs() {
    setLoading(true);
    try {
      const { data, error: dbErr } = await supabase
        .from('versiones_documento')
        .select(`
          id,
          numero_version,
          motivo_cambio,
          archivo_nombre,
          archivo_url,
          creado_en,
          documento:documentos_maestros (
            id,
            codigo_oficial,
            titulo,
            proceso:procesos (nombre),
            tipo_documental:tipos_documentales (nombre)
          )
        `)
        .eq('estado_flujo', 'en_aprobacion');

      if (dbErr) throw dbErr;

      const formatted: AprobacionDoc[] = (data || []).map((v: any) => ({
        id: v.id,
        documentId: v.documento?.id || '',
        codigo: v.documento?.codigo_oficial || 'PENDIENTE',
        titulo: v.documento?.titulo || 'Sin título',
        version: v.numero_version,
        motivoCambio: v.motivo_cambio || '',
        archivoNombre: v.archivo_nombre || '',
        archivoUrl: v.archivo_url || '',
        fechaInicio: new Date(v.creado_en).toLocaleDateString(),
        proceso: v.documento?.proceso?.nombre || 'General',
        tipoDocumental: v.documento?.tipo_documental?.nombre || 'General'
      }));

      setItems(formatted);
      if (formatted.length > 0) {
        setSelectedItem(formatted[0]);
      } else {
        setSelectedItem(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAprobacionDocs();
  }, []);

  const handleSign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    if (!isSwornDeclared) {
      setError('Por favor acepte la declaración bajo fe de juramento');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await signAndAdvanceDocument(
        selectedItem.id,
        'aprobo',
        'Dra. Elena Garzón',
        'Directora de Calidad',
        'Aprobado sin observaciones'
      );

      if (res.success) {
        setSuccess(true);
        setIsSwornDeclared(false);
        setTimeout(() => {
          setSuccess(false);
          loadAprobacionDocs();
        }, 1500);
      } else {
        setError(res.error || 'Error al firmar la aprobación');
      }
    } catch (err: any) {
      setError(err.message || 'Error inesperado');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-xxl">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-lg">
      <div className="mb-sm">
        <h2 className="font-headline-lg text-headline-lg text-on-surface">Módulo de Aprobación Documental</h2>
        <p className="font-body-md text-body-md text-on-surface-variant mt-xs">Firme digitalmente la aprobación definitiva de los documentos para publicarlos como Vigentes en el Listado Maestro.</p>
      </div>

      {items.length === 0 ? (
        <div className="bg-surface-container-lowest p-xl text-center border border-outline-variant rounded-xl shadow-sm">
          No hay documentos pendientes de aprobación final en este momento.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
          {/* Left Column: List of docs */}
          <div className="lg:col-span-4 flex flex-col gap-md">
            <h3 className="font-headline-md text-[18px] text-on-surface">Solicitudes Pendientes</h3>
            <div className="flex flex-col gap-sm">
              {items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className={`w-full text-left p-md border rounded-xl transition-all shadow-sm ${
                    selectedItem?.id === item.id
                      ? 'bg-primary/5 border-primary ring-1 ring-primary'
                      : 'bg-surface-container-lowest border-outline-variant hover:bg-surface-container-low'
                  }`}
                >
                  <span className="font-code-sm text-[11px] text-primary font-bold block mb-xs">{item.codigo}</span>
                  <h4 className="font-label-md text-sm font-semibold text-on-surface truncate">{item.titulo}</h4>
                  <div className="flex justify-between items-center mt-sm text-xs text-on-surface-variant">
                    <span>Versión {item.version}</span>
                    <span>{item.fechaInicio}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right Column: Approval Details & Signature */}
          {selectedItem && (
            <div className="lg:col-span-8 flex flex-col gap-lg">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm p-lg">
                <h3 className="font-headline-md text-headline-md text-on-surface mb-xs">{selectedItem.titulo}</h3>
                <p className="text-xs text-primary font-code-sm font-bold uppercase tracking-wider mb-md">
                  Código Propuesto: {selectedItem.codigo} | Versión: {selectedItem.version}
                </p>

                {/* Tabs for Details vs Version Comparison */}
                {selectedItem.version !== '1.0' && selectedItem.version !== '1' && (
                  <div className="flex border-b border-outline-variant mb-md gap-sm">
                    <button
                      type="button"
                      onClick={() => setActiveTab('details')}
                      className={`pb-sm px-sm text-sm font-label-md transition-all border-b-2 ${
                        activeTab === 'details'
                          ? 'border-primary text-primary font-bold'
                          : 'border-transparent text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      Detalles del Borrador
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('diff')}
                      className={`pb-sm px-sm text-sm font-label-md transition-all border-b-2 ${
                        activeTab === 'diff'
                          ? 'border-primary text-primary font-bold'
                          : 'border-transparent text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      Comparativa de Versiones (Cambios)
                    </button>
                  </div>
                )}

                {activeTab === 'diff' ? (
                  <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm flex flex-col h-[400px] overflow-hidden mb-md">
                    <div className="p-xs border-b border-outline-variant bg-surface-container flex justify-between items-center">
                      <h4 className="font-label-md text-xs text-on-surface flex items-center gap-xs px-xs">
                        <span className="material-symbols-outlined text-sm">compare</span>
                        Comparativa de Versiones
                      </h4>
                      <div className="flex bg-surface-container-lowest rounded border border-outline-variant p-0.5">
                        <button 
                          type="button"
                          onClick={() => setViewMode('side')}
                          className={`px-sm py-0.5 text-xs font-label-md rounded-sm transition-all ${
                            viewMode === 'side' ? 'bg-surface-container-high text-on-surface shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                          }`}
                        >
                          Lado a Lado
                        </button>
                        <button 
                          type="button"
                          onClick={() => setViewMode('unified')}
                          className={`px-sm py-0.5 text-xs font-label-md rounded-sm transition-all ${
                            viewMode === 'unified' ? 'bg-surface-container-high text-on-surface shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                          }`}
                        >
                          Unificado
                        </button>
                      </div>
                    </div>
                    
                    <div className="flex-1 flex overflow-hidden">
                      {viewMode === 'side' ? (
                        <>
                          {/* Version 1 (Old) */}
                          <div className="w-1/2 border-r border-outline-variant flex flex-col bg-surface-bright">
                            <div className="bg-surface-container-low border-b border-outline-variant/50 p-xs text-center font-code-sm text-[10px] text-on-surface-variant sticky top-0 shadow-sm">
                              Versión Anterior (Vigente)
                            </div>
                            <div 
                              ref={leftRef}
                              onScroll={handleLeftScroll}
                              className="p-md font-body-sm text-xs text-on-surface space-y-sm overflow-y-auto flex-1 h-full"
                            >
                              {getMockDiff(selectedItem).oldContent}
                            </div>
                          </div>
                          {/* Version 2 (New) */}
                          <div className="w-1/2 flex flex-col bg-surface-container-lowest">
                            <div className="bg-primary-container/10 border-b border-outline-variant/50 p-xs text-center font-code-sm text-[10px] text-primary font-medium sticky top-0 shadow-sm">
                              Nueva Versión Propuesta
                            </div>
                            <div 
                              ref={rightRef}
                              onScroll={handleRightScroll}
                              className="p-md font-body-sm text-xs text-on-surface space-y-sm overflow-y-auto flex-1 h-full"
                            >
                              {getMockDiff(selectedItem).newContent}
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="w-full flex flex-col bg-surface-container-lowest overflow-y-auto p-md font-body-sm text-xs text-on-surface space-y-sm">
                          <div className="bg-surface-container-low border-b border-outline-variant/50 p-xs text-center font-code-sm text-[10px] text-on-surface-variant sticky top-0 shadow-sm">
                            Vista Unificada de Cambios
                          </div>
                          <div className="p-sm">
                            {getMockDiff(selectedItem).newContent}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-md border-t border-b border-outline-variant py-md mb-md">
                      <div>
                        <span className="text-xs text-on-surface-variant block uppercase font-semibold">Proceso</span>
                        <span className="text-sm font-medium">{selectedItem.proceso}</span>
                      </div>
                      <div>
                        <span className="text-xs text-on-surface-variant block uppercase font-semibold">Tipo Documental</span>
                        <span className="text-sm font-medium">{selectedItem.tipoDocumental}</span>
                      </div>
                      <div className="md:col-span-2">
                        <span className="text-xs text-on-surface-variant block uppercase font-semibold">Motivo del Cambio</span>
                        <span className="text-sm">{selectedItem.motivoCambio || 'No especificado'}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between bg-surface-container-low p-sm rounded-lg border border-outline-variant mb-md">
                      <div className="flex items-center gap-sm">
                        <span className="material-symbols-outlined text-[24px] text-primary">description</span>
                        <div>
                          <p className="text-xs font-semibold text-on-surface">Archivo de Calidad Final</p>
                          <p className="text-[11px] text-on-surface-variant">{selectedItem.archivoNombre}</p>
                        </div>
                      </div>
                      <a
                        href={selectedItem.archivoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-md py-sm bg-surface-container-highest hover:bg-surface-dim text-on-surface font-label-md text-xs rounded-lg border border-outline-variant transition-colors"
                      >
                        Visualizar Borrador
                      </a>
                    </div>
                  </>
                )}

                {/* Signature Form */}
                <div className="border-t border-outline-variant pt-lg">
                  <h4 className="font-headline-md text-[18px] text-on-surface mb-sm flex items-center gap-xs">
                    <span className="material-symbols-outlined text-primary">draw</span> Firma Digital de Aprobación
                  </h4>

                  {success && (
                    <div className="bg-tertiary-fixed text-on-tertiary-fixed p-sm rounded-lg text-sm mb-sm text-center">
                      ¡Documento aprobado, firmado y publicado como Vigente!
                    </div>
                  )}

                  {error && (
                    <div className="bg-error-container text-on-error-container p-sm rounded-lg text-sm mb-sm">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSign} className="flex flex-col gap-md">
                    {/* Visual Digital Signature Card */}
                    <div className="bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/20 rounded-xl p-md flex flex-col gap-sm relative overflow-hidden shadow-inner select-none max-w-lg">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-6 -mt-6 pointer-events-none"></div>
                      <div className="flex items-start justify-between gap-sm">
                        <div className="flex items-center gap-sm">
                          <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                            <span className="material-symbols-outlined text-[24px]">verified_user</span>
                          </div>
                          <div>
                            <p className="text-xs text-on-surface-variant font-medium">Firma Digital Autorizada</p>
                            <h4 className="font-headline-md text-base text-on-surface font-bold">Dra. Elena Garzón</h4>
                            <p className="text-xs text-on-surface-variant">Directora de Calidad</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-on-surface-variant font-semibold uppercase">Fecha de Firma</p>
                          <p className="text-xs font-bold text-primary">{new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                        </div>
                      </div>
                      
                      <div className="border-t border-dashed border-outline-variant/60 my-xs"></div>
                      
                      <div className="flex items-center justify-between text-xs text-on-surface-variant">
                        <div className="flex items-center gap-xs text-[10px] bg-green-500/10 text-green-700 px-2 py-0.5 rounded-full font-bold font-sans">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                          SESIÓN VERIFICADA
                        </div>
                        <div className="font-serif italic text-base text-primary/75 pr-md font-bold tracking-wider" style={{ fontFamily: 'Georgia, serif' }}>
                          Elena Garzón
                        </div>
                      </div>
                    </div>

                    <div className="bg-surface-container-low p-sm rounded-lg border border-outline-variant/60 text-xs text-on-surface-variant flex gap-sm items-start max-w-lg">
                      <input 
                        type="checkbox" 
                        required 
                        checked={isSwornDeclared}
                        onChange={(e) => setIsSwornDeclared(e.target.checked)}
                        className="mt-0.5 rounded text-primary" 
                        id="declareConsentAprob" 
                      />
                      <label htmlFor="declareConsentAprob" className="leading-tight cursor-pointer select-none">
                        Declaro bajo fe de juramento que he revisado el contenido de esta versión del documento y autorizo estampar mi firma digital institucional sobre el mismo.
                      </label>
                    </div>

                    <div className="flex justify-end gap-sm max-w-lg">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="bg-primary hover:bg-primary-container disabled:opacity-55 text-on-primary font-label-md px-lg py-sm rounded-lg shadow transition-colors flex items-center gap-xs"
                      >
                        <span className="material-symbols-outlined text-[18px]">verified</span>
                        {submitting ? 'Aprobando documento...' : 'Firmar y Publicar Documento'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
