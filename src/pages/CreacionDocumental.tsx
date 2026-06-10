import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getProcesos, getTiposDocumentales, getDocumentosMaestros, createDocument, getDocumentById, createDocumentVersion, getRelatedDocuments, updateRelatedDocuments } from '../lib/services';
import type { Proceso, TipoDocumental } from '../lib/services';

export const CreacionDocumental: React.FC = () => {
  const navigate = useNavigate();
  const [procesos, setProcesos] = useState<Proceso[]>([]);
  const [tipos, setTipos] = useState<TipoDocumental[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [selectedTipo, setSelectedTipo] = useState('');
  const [selectedProceso, setSelectedProceso] = useState('');
  const [titulo, setTitulo] = useState('');
  const [version, setVersion] = useState('1.0');
  const [motivo, setMotivo] = useState('Creación inicial del documento');
  const [archivoNombre, setArchivoNombre] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Related Documents State
  interface DocumentoItem {
    id: string;
    codigo: string;
    titulo: string;
    proceso: string;
    responsable: string;
  }
  const [allDocs, setAllDocs] = useState<DocumentoItem[]>([]);
  const [relatedDocs, setRelatedDocs] = useState<DocumentoItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showResults, setShowResults] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Form Query Params & Change Request state
  const [searchParams] = useSearchParams();
  const fromId = searchParams.get('fromId');
  const [originalDoc, setOriginalDoc] = useState<any>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setArchivoNombre(e.target.files[0].name);
    }
  };

  useEffect(() => {
    async function loadFormOptions() {
      try {
        const [procList, typeList, docsList] = await Promise.all([
          getProcesos(),
          getTiposDocumentales(),
          getDocumentosMaestros()
        ]);
        setProcesos(procList);
        setTipos(typeList);
        setAllDocs(docsList);

        if (fromId) {
          const docData = await getDocumentById(fromId);
          if (docData) {
            setOriginalDoc(docData);
            setSelectedTipo(docData.tipo_documental_id);
            setSelectedProceso(docData.proceso_id);
            setTitulo(docData.titulo);

            // Suggest next version
            const versions = docData.versiones || [];
            if (versions.length > 0) {
              const latest = versions
                .map((v: any) => parseFloat(v.numero_version))
                .filter((v: number) => !isNaN(v))
                .reduce((max: number, curr: number) => Math.max(max, curr), 1.0);
              setVersion((latest + 1.0).toFixed(1));
            } else {
              setVersion('2.0');
            }
            setMotivo('Actualización de versión por solicitud de cambio');
            
            // Fetch existing relations of this original document
            const linkedIds = await getRelatedDocuments(fromId);
            const initialRelated = docsList.filter((d: any) => linkedIds.includes(d.id));
            setRelatedDocs(initialRelated);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadFormOptions();
  }, [fromId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTipo || !selectedProceso || !titulo || !archivoNombre) {
      setError('Por favor complete todos los campos marcados con asterisco (*)');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (fromId) {
        const res = await createDocumentVersion(
          fromId,
          version,
          motivo,
          archivoNombre
        );

        if (res.success) {
          // Update relations
          await updateRelatedDocuments(fromId, relatedDocs.map(d => d.id));
          navigate('/listado-maestro');
        } else {
          setError(res.error || 'Error al crear la nueva versión del documento');
        }
      } else {
        const res = await createDocument(
          titulo,
          "",
          selectedProceso,
          selectedTipo,
          version,
          motivo,
          archivoNombre,
          relatedDocs.map(d => d.id)
        );

        if (res.success) {
          navigate('/listado-maestro');
        } else {
          setError(res.error || 'Error al crear el documento');
        }
      }
    } catch (err: any) {
      setError(err.message || 'Ocurrió un error inesperado');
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
    <div className="max-w-[1000px] mx-auto flex flex-col gap-lg pb-xxl">
      {/* Page Title */}
      <div className="mb-sm">
        <h2 className="font-headline-lg text-headline-lg text-on-surface">
          {fromId ? 'Solicitud de Cambio / Nueva Versión' : 'Nueva Solicitud de Creación Documental'}
        </h2>
        <p className="font-body-md text-body-md text-on-surface-variant mt-xs">
          {fromId 
            ? 'Registre una nueva versión borrador para actualizar las directrices de calidad del documento existente.' 
            : 'Complete los detalles para iniciar el ciclo de vida de un nuevo documento controlado.'
          }
        </p>
      </div>

      {/* AI Status Panel */}
      <div className="bg-error-container border border-error/20 rounded-lg p-md flex items-start gap-md shadow-sm">
        <span className="material-symbols-outlined text-error mt-0.5">cloud_off</span>
        <div>
          <h4 className="font-label-md text-label-md text-on-error-container">Servicio de IA: Fuera de línea</h4>
          <p className="font-body-sm text-body-sm text-on-error-container/80 mt-1">Las funciones de sugerencia de metadatos y revisión automática estructural no están disponibles. El documento deberá ser revisado manualmente por un administrador de calidad.</p>
        </div>
      </div>

      {/* Banner de Solicitud de Cambio */}
      {fromId && originalDoc && (
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-md flex items-start gap-md shadow-sm animate-fade-in">
          <span className="material-symbols-outlined text-primary mt-0.5">published_with_changes</span>
          <div>
            <h4 className="font-label-md text-label-md text-primary font-bold">Solicitud de Cambio en Progreso</h4>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
              Creando una nueva versión para el documento controlado **{originalDoc.codigo_oficial} - {originalDoc.titulo}**. Los campos de tipo documental, proceso asociado y nombre del documento están heredados y se encuentran bloqueados. La nueva versión quedará inicialmente en estado **Borrador**.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-error-container border border-error text-on-error-container p-md rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-lg">
        {/* Basic Info Card */}
        <section className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/30 overflow-hidden">
          <div className="border-b border-outline-variant/30 px-lg py-md bg-surface-container-lowest flex items-center gap-sm">
            <span className="material-symbols-outlined text-primary">description</span>
            <h3 className="font-headline-md text-[18px] font-semibold text-on-surface">Información Básica</h3>
          </div>
          <div className="p-lg flex flex-col gap-lg">
            {/* Alert Banner */}
            <div className="bg-secondary-fixed/50 border border-secondary-fixed text-on-secondary-container px-md py-sm rounded-lg flex items-center gap-sm text-body-sm font-body-sm">
              <span className="material-symbols-outlined text-[18px]">info</span>
              <p>El código consecutivo oficial será asignado automáticamente al momento de la aprobación final para evitar saltos en el Listado Maestro.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
              {/* Field: Tipo Documental */}
              <div className="flex flex-col gap-xs">
                <label className="font-label-md text-label-md text-on-surface">Tipo Documental <span className="text-error">*</span></label>
                <select
                  disabled={!!fromId}
                  value={selectedTipo}
                  onChange={(e) => setSelectedTipo(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md font-body-md focus:border-primary focus:ring-1 focus:ring-primary py-2 px-3 h-[42px] shadow-sm cursor-pointer disabled:bg-surface-container-low disabled:text-outline disabled:cursor-not-allowed"
                >
                  <option value="">Seleccione el tipo de documento</option>
                  {tipos.map((t) => (
                    <option key={t.id} value={t.id}>{t.nombre} ({t.codigo_sufijo})</option>
                  ))}
                </select>
              </div>

              {/* Field: Proceso Asociado */}
              <div className="flex flex-col gap-xs">
                <label className="font-label-md text-label-md text-on-surface">Proceso Asociado <span className="text-error">*</span></label>
                <select
                  disabled={!!fromId}
                  value={selectedProceso}
                  onChange={(e) => setSelectedProceso(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md font-body-md focus:border-primary focus:ring-1 focus:ring-primary py-2 px-3 h-[42px] shadow-sm cursor-pointer disabled:bg-surface-container-low disabled:text-outline disabled:cursor-not-allowed"
                >
                  <option value="">Seleccione el macroproceso</option>
                  {procesos.map((p) => (
                    <option key={p.id} value={p.id}>{p.nombre} ({p.codigo})</option>
                  ))}
                </select>
              </div>

              {/* Field: Nombre Propuesto (Full Width) */}
              <div className="flex flex-col gap-xs md:col-span-2">
                <label className="font-label-md text-label-md text-on-surface">Nombre Propuesto del Documento <span className="text-error">*</span></label>
                <input
                  disabled={!!fromId}
                  type="text"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md font-body-md focus:border-primary focus:ring-1 focus:ring-primary py-2 px-3 h-[42px] shadow-sm disabled:bg-surface-container-low disabled:text-outline disabled:cursor-not-allowed"
                  placeholder="Ej: Procedimiento para la recepción de medicamentos de control especial"
                />
              </div>

              {/* Field: Alcance removed - extracted automatically by AI upon approval */}

              {/* Field: Version */}
              <div className="flex flex-col gap-xs">
                <label className="font-label-md text-label-md text-on-surface">Versión Inicial <span className="text-error">*</span></label>
                <input
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md font-body-md focus:border-primary focus:ring-1 focus:ring-primary py-2 px-3 h-[42px] shadow-sm"
                />
              </div>

              {/* Field: Motivo del cambio */}
              <div className="flex flex-col gap-xs">
                <label className="font-label-md text-label-md text-on-surface">Motivo de Creación / Cambio <span className="text-error">*</span></label>
                <input
                  type="text"
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md font-body-md focus:border-primary focus:ring-1 focus:ring-primary py-2 px-3 h-[42px] shadow-sm"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Related Documents Card (Optional) */}
        <section className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/30 overflow-hidden">
          <div className="border-b border-outline-variant/30 px-lg py-md bg-surface-container-lowest flex items-center justify-between">
            <div className="flex items-center gap-sm">
              <span className="material-symbols-outlined text-primary">link</span>
              <h3 className="font-headline-md text-[18px] font-semibold text-on-surface">Documentos Relacionados (Opcional)</h3>
            </div>
            <span className="text-[12px] bg-secondary-fixed text-on-secondary-fixed font-semibold px-2 py-0.5 rounded-full">
              {relatedDocs.length} asociados
            </span>
          </div>
          <div className="p-lg flex flex-col gap-md">
            <p className="font-body-sm text-xs text-on-surface-variant">
              Asocie documentos vigentes que dependan o se relacionen con este nuevo documento. Los responsables de estos documentos serán notificados automáticamente cuando este borrador sea aprobado y se publique como vigente, para que puedan evaluar el impacto en sus procesos.
            </p>

            {/* Omni Searcher Bar */}
            <div ref={searchContainerRef} className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline-variant">search</span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowResults(true);
                }}
                onFocus={() => setShowResults(true)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md font-body-md focus:border-primary focus:ring-1 focus:ring-primary py-2 pl-10 pr-4 h-[42px] shadow-sm font-sans"
                placeholder="Buscar por código o título en el Listado Maestro..."
              />

              {/* Omni Search Results Dropdown */}
              {showResults && searchQuery.trim() && (
                <div className="absolute left-0 right-0 mt-1 bg-surface-container-lowest border border-outline-variant rounded-lg shadow-xl max-h-[250px] overflow-y-auto z-50 divide-y divide-outline-variant/40">
                  {(() => {
                    const filtered = allDocs.filter(d => 
                      !relatedDocs.some(r => r.id === d.id) &&
                      (d.titulo.toLowerCase().includes(searchQuery.toLowerCase()) || 
                       d.codigo.toLowerCase().includes(searchQuery.toLowerCase()))
                    );
                    if (filtered.length === 0) {
                      return (
                        <div className="p-md text-center text-xs text-on-surface-variant font-medium">
                          No se encontraron documentos disponibles para relacionar.
                        </div>
                      );
                    }
                    return filtered.map(doc => (
                      <div
                        key={doc.id}
                        onClick={() => {
                          setRelatedDocs(prev => [...prev, doc]);
                          setSearchQuery('');
                          setShowResults(false);
                        }}
                        className="p-md hover:bg-surface-container-low transition-colors cursor-pointer flex justify-between items-center group"
                      >
                        <div>
                          <span className="font-code-sm text-xs font-bold text-primary mr-2 bg-primary/5 px-2 py-0.5 rounded">{doc.codigo}</span>
                          <span className="font-body-md text-sm text-on-surface font-medium">{doc.titulo}</span>
                          <p className="text-[11px] text-on-surface-variant mt-1">Proceso: {doc.proceso} | Responsable: {doc.responsable}</p>
                        </div>
                        <span className="material-symbols-outlined text-[20px] text-primary opacity-0 group-hover:opacity-100 transition-opacity">add_circle</span>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>

            {/* Selected Related Documents Table */}
            <div className="border border-outline-variant/50 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant/50 text-xs text-on-surface-variant font-label-md">
                    <th className="py-2.5 px-4 font-semibold">Código</th>
                    <th className="py-2.5 px-4 font-semibold">Nombre del Documento</th>
                    <th className="py-2.5 px-4 font-semibold">Proceso</th>
                    <th className="py-2.5 px-4 font-semibold">Responsable</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Acción</th>
                  </tr>
                </thead>
                <tbody className="text-xs text-on-surface divide-y divide-outline-variant/30">
                  {relatedDocs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-md px-4 text-center text-on-surface-variant italic bg-surface-bright">
                        Ningún documento relacionado seleccionado (opcional).
                      </td>
                    </tr>
                  ) : (
                    relatedDocs.map(doc => (
                      <tr key={doc.id} className="hover:bg-surface-container-low/30 transition-colors">
                        <td className="py-2.5 px-4 font-code-sm text-primary font-bold">{doc.codigo}</td>
                        <td className="py-2.5 px-4 font-medium">{doc.titulo}</td>
                        <td className="py-2.5 px-4 text-on-surface-variant">{doc.proceso}</td>
                        <td className="py-2.5 px-4 font-semibold">{doc.responsable}</td>
                        <td className="py-2.5 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => setRelatedDocs(prev => prev.filter(r => r.id !== doc.id))}
                            className="p-1 text-on-surface-variant hover:text-error hover:bg-error-container/20 rounded transition-colors"
                            title="Eliminar relación"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Upload Card */}
        <section className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/30 overflow-hidden">
          <div className="border-b border-outline-variant/30 px-lg py-md bg-surface-container-lowest flex items-center gap-sm">
            <span className="material-symbols-outlined text-primary">upload_file</span>
            <h3 className="font-headline-md text-[18px] font-semibold text-on-surface">Carga de Borrador</h3>
          </div>
          <div className="p-lg flex flex-col gap-md">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-outline-variant/50 rounded-xl bg-surface hover:bg-surface-container hover:border-primary/50 transition-all duration-200 flex flex-col items-center justify-center py-lg px-md text-center cursor-pointer min-h-[140px]"
            >
              <input 
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
              />
              <span className="material-symbols-outlined text-[32px] text-primary mb-2">cloud_upload</span>
              <h4 className="font-headline-md text-sm text-on-surface mb-1 font-semibold">Seleccionar archivo borrador</h4>
              <p className="font-body-sm text-xs text-on-surface-variant max-w-md">Haga clic aquí para examinar archivos</p>
            </div>

            <div className="flex flex-col gap-xs max-w-md">
              <label className="font-label-md text-xs font-semibold text-on-surface">Nombre del archivo cargado / borrador</label>
              {archivoNombre && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2 flex items-center gap-2 text-emerald-800 font-medium text-xs mb-1">
                  <span className="material-symbols-outlined text-[18px]">check_circle</span>
                  <span>Archivo: <strong>{archivoNombre}</strong></span>
                </div>
              )}
              <input
                type="text"
                value={archivoNombre}
                onChange={(e) => setArchivoNombre(e.target.value)}
                placeholder="Ej: borrador_procedimiento.docx"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md font-body-md focus:border-primary focus:ring-1 focus:ring-primary py-2 px-3 h-[42px] shadow-sm font-sans"
              />
            </div>
          </div>
        </section>

        {/* Sticky Footer Actions */}
        <div className="bg-surface-container-lowest border border-outline-variant/30 p-md px-xl flex justify-end items-center gap-md shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] rounded-xl">
          <button
            type="button"
            onClick={() => navigate('/listado-maestro')}
            className="px-lg py-2.5 rounded-lg border border-outline text-on-surface-variant font-label-md hover:bg-surface-container hover:text-on-surface transition-colors shadow-sm"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-lg py-2.5 rounded-lg bg-primary text-on-primary font-label-md hover:bg-primary-container transition-colors shadow-sm flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">send</span>
            {submitting ? 'Enviando...' : 'Enviar a Revisión (Bypass IA)'}
          </button>
        </div>
      </form>
    </div>
  );
};
