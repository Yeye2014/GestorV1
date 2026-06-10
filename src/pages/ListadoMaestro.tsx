import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  getDocumentosMaestros, 
  getProcesos, 
  getRelatedDocuments, 
  updateRelatedDocuments, 
  markDocumentObsolete,
  getTiposDocumentales,
  uploadBulkDocument
} from '../lib/services';
import { useModals } from '../components/ModalProvider';
import { getEstadoDetails } from '../lib/statusHelper';
import { DocumentosExternos } from './DocumentosExternos';

interface DocumentoRow {
  id: string;
  codigo: string;
  titulo: string;
  tipoDocumental: string;
  proceso: string;
  version: string;
  fechaEmision: string;
  estado: string;
  proximaRevision: string;
  versionId?: string;
  ubicacion: string;
  responsable: string;
}

interface ProcessOption {
  id: string;
  nombre: string;
}

export const ListadoMaestro: React.FC = () => {
  const { showAlert } = useModals();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [documents, setDocuments] = useState<DocumentoRow[]>([]);
  const [procesos, setProcesos] = useState<ProcessOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const activeTab = searchParams.get('tab') === 'externo' ? 'externo' : 'interno';

  const setActiveTab = (tab: 'interno' | 'externo') => {
    setSearchParams({ tab });
  };

  // Filtros específicos por columna
  const [columnFilters, setColumnFilters] = useState({
    codigo: '',
    titulo: '',
    tipoDocumental: '',
    proceso: '',
    version: '',
    fechaEmision: '',
    estado: '',
    ubicacion: '',
    responsable: ''
  });

  const [showFilterInput, setShowFilterInput] = useState<Record<string, boolean>>({
    codigo: false,
    titulo: false,
    tipoDocumental: false,
    proceso: false,
    version: false,
    fechaEmision: false,
    estado: false,
    ubicacion: false,
    responsable: false
  });

  // Modal states
  const [showAsociarModal, setShowAsociarModal] = useState(false);
  const [showObsoletoModal, setShowObsoletoModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocumentoRow | null>(null);

  // States for Asociar Documents Modal
  const [relatedIds, setRelatedIds] = useState<string[]>([]);
  const [modalSearch, setModalSearch] = useState('');
  const [savingRelation, setSavingRelation] = useState(false);

  // Carga Masiva States
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkCsvFile, setBulkCsvFile] = useState<File | null>(null);
  const [bulkPdfFiles, setBulkPdfFiles] = useState<File[]>([]);
  const [bulkRows, setBulkRows] = useState<any[]>([]);
  const [tiposDocumentales, setTiposDocumentales] = useState<any[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkProgress, setBulkProgress] = useState(0);
  const [bulkProgressText, setBulkProgressText] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const [docs, procList, typesList] = await Promise.all([
          getDocumentosMaestros(),
          getProcesos(),
          getTiposDocumentales()
        ]);
        setDocuments(docs);
        setProcesos(procList);
        setTiposDocumentales(typesList);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleFilter = async () => {
    setLoading(true);
    try {
      const docs = await getDocumentosMaestros({
        query: search
      });
      setDocuments(docs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleFilter();
  }, [search]);

  const handleDownloadTemplate = () => {
    const csvContent = "codigo,titulo,proceso,tipo_documental,version,fecha_emision,elaborador,revisor,aprobador,archivo_pdf,alcance\n" +
      "POE-DIR-099,Procedimiento de Gestión de Calidad Interno,Gestión de Calidad,Procedimiento Operativo Estándar,1.0,2026-05-01,Dra. Elena Garzón,Dr. Carlos Mendoza,Mauricio Restrepo,POE-DIR-099.pdf,Aplica a toda la organización\n" +
      "GUI-RAD-088,Guía Clínica de Radiofarmacia,Radiofarmacia,Guía de Práctica Clínica,2.0,2026-06-01,Dr. Carlos Mendoza,Dra. Elena Garzón,Sandra Ortiz,GUI-RAD-088.pdf,Aplica a laboratorios de medicina nuclear";
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "plantilla_carga_masiva.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleValidateBulk = async (csvFile: File, pdfFiles: File[]) => {
    try {
      const text = await csvFile.text();
      const rawRows = parseCSV(text);
      
      const validated = rawRows.map((row: any, index: number) => {
        const errors = [];
        
        const processName = (row.proceso || '').trim();
        const matchedProcess = procesos.find(p => p.nombre.toLowerCase() === processName.toLowerCase());
        
        const typeName = (row.tipo_documental || '').trim();
        const matchedType = tiposDocumentales.find(t => t.nombre.toLowerCase() === typeName.toLowerCase());
        
        const pdfName = (row.archivo_pdf || '').trim();
        const matchedPdf = pdfFiles.find(f => f.name.toLowerCase() === pdfName.toLowerCase());
        
        if (!row.titulo) errors.push('Título es requerido.');
        if (!processName) errors.push('Proceso es requerido.');
        else if (!matchedProcess) errors.push(`Proceso "${processName}" no existe.`);
        
        if (!typeName) errors.push('Tipo documental es requerido.');
        else if (!matchedType) errors.push(`Tipo documental "${typeName}" no existe.`);
        
        if (!row.version) errors.push('Versión es requerida.');
        if (!row.fecha_emision) errors.push('Fecha de emisión es requerida.');
        if (!row.elaborador) errors.push('Elaborador es requerido.');
        if (!row.revisor) errors.push('Revisor es requerido.');
        if (!row.aprobador) errors.push('Aprobador es requerido.');
        
        if (!pdfName) errors.push('Nombre de archivo PDF es requerido.');
        else if (!matchedPdf) errors.push(`Archivo PDF "${pdfName}" no encontrado en el lote.`);

        return {
          id: index,
          codigo: row.codigo || '(Autogenerado)',
          titulo: row.titulo || 'Sin título',
          proceso: processName,
          tipoDocumental: typeName,
          version: row.version,
          fechaEmision: row.fecha_emision,
          elaborador: row.elaborador,
          revisor: row.revisor,
          aprobador: row.aprobador,
          archivoPdf: pdfName,
          alcance: row.alcance || '',
          procesoId: matchedProcess?.id,
          tipoDocumentalId: matchedType?.id,
          status: errors.length === 0 ? 'valido' : 'error',
          errorMsg: errors.join(' ')
        };
      });

      setBulkRows(validated);
    } catch (err: any) {
      showAlert('Error al procesar el CSV', err.message);
    }
  };

  const parseCSV = (text: string) => {
    const lines = text.split(/\r?\n/);
    if (lines.length === 0) return [];
    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    const items: any[] = [];
    
    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      const values: string[] = [];
      let insideQuote = false;
      let currentVal = '';
      for (let charIdx = 0; charIdx < lines[i].length; charIdx++) {
        const char = lines[i][charIdx];
        if (char === '"') {
          insideQuote = !insideQuote;
        } else if (char === ',' && !insideQuote) {
          values.push(currentVal.trim().replace(/^"|"$/g, ''));
          currentVal = '';
        } else {
          currentVal += char;
        }
      }
      values.push(currentVal.trim().replace(/^"|"$/g, ''));
      
      const item: any = {};
      headers.forEach((header, idx) => {
        item[header] = values[idx] || '';
      });
      items.push(item);
    }
    return items;
  };

  const handleExecuteBulkUpload = async () => {
    const validRows = bulkRows.filter(r => r.status === 'valido');
    if (validRows.length === 0) {
      await showAlert('Sin documentos válidos', 'No hay documentos válidos para importar. Por favor corrija los errores.');
      return;
    }

    setBulkLoading(true);
    setBulkProgress(0);
    
    let successCount = 0;
    
    for (let i = 0; i < validRows.length; i++) {
      const row = validRows[i];
      setBulkProgressText(`Importando ${row.codigo === '(Autogenerado)' ? row.titulo : row.codigo} (${i + 1} de ${validRows.length})...`);
      
      try {
        const res = await uploadBulkDocument({
          codigo: row.codigo === '(Autogenerado)' ? undefined : row.codigo,
          titulo: row.titulo,
          procesoId: row.procesoId,
          tipoDocumentalId: row.tipoDocumentalId,
          version: row.version,
          fechaEmision: row.fechaEmision,
          elaborador: row.elaborador,
          revisor: row.revisor,
          aprobador: row.aprobador,
          archivoPdf: row.archivoPdf,
          alcance: row.alcance
        });
        
        if (res.success) {
          successCount++;
        } else {
          console.error(`Error loading row: ${row.titulo}`, res.error);
        }
      } catch (err) {
        console.error(err);
      }
      
      setBulkProgress(Math.round(((i + 1) / validRows.length) * 100));
    }
    
    setBulkLoading(false);
    await showAlert('Carga Masiva Finalizada', `Se importaron ${successCount} de ${validRows.length} documentos con éxito a la bandeja de revisión.`);
    
    // Reset state and close modal
    setBulkCsvFile(null);
    setBulkPdfFiles([]);
    setBulkRows([]);
    setShowBulkModal(false);
    handleFilter(); // reload documents table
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

  const filteredDocuments = documents.filter(doc => {
    return (
      (!columnFilters.codigo || doc.codigo.toLowerCase().includes(columnFilters.codigo.toLowerCase())) &&
      (!columnFilters.titulo || doc.titulo.toLowerCase().includes(columnFilters.titulo.toLowerCase())) &&
      (!columnFilters.tipoDocumental || doc.tipoDocumental.toLowerCase().includes(columnFilters.tipoDocumental.toLowerCase())) &&
      (!columnFilters.proceso || doc.proceso.toLowerCase().includes(columnFilters.proceso.toLowerCase())) &&
      (!columnFilters.version || doc.version.toLowerCase().includes(columnFilters.version.toLowerCase())) &&
      (!columnFilters.fechaEmision || doc.fechaEmision.toLowerCase().includes(columnFilters.fechaEmision.toLowerCase())) &&
      (!columnFilters.estado || getEstadoDetails(doc.estado).label.toLowerCase().includes(columnFilters.estado.toLowerCase())) &&
      (!columnFilters.ubicacion || doc.ubicacion.toLowerCase().includes(columnFilters.ubicacion.toLowerCase())) &&
      (!columnFilters.responsable || doc.responsable.toLowerCase().includes(columnFilters.responsable.toLowerCase()))
    );
  });

  return (
    <div className="flex flex-col gap-lg relative">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-md">
        <div>
          <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface">Listado Maestro de Documentos</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Gestión y control de la documentación controlada y normativa de la institución.</p>
        </div>
      </div>

      {/* Tabs Container */}
      <div className="flex border-b border-outline-variant">
        <button
          onClick={() => setActiveTab('interno')}
          className={`px-md py-sm font-label-md text-label-md border-b-2 transition-all cursor-pointer ${
            activeTab === 'interno'
              ? 'border-primary text-primary font-bold'
              : 'border-transparent text-on-surface-variant hover:text-on-surface hover:border-outline'
          }`}
        >
          Documento Interno
        </button>
        <button
          onClick={() => setActiveTab('externo')}
          className={`px-md py-sm font-label-md text-label-md border-b-2 transition-all cursor-pointer ${
            activeTab === 'externo'
              ? 'border-primary text-primary font-bold'
              : 'border-transparent text-on-surface-variant hover:text-on-surface hover:border-outline'
          }`}
        >
          Documento Externo
        </button>
      </div>

      {activeTab === 'interno' ? (
        <div className="flex flex-col gap-lg animate-fade-in">
          {/* Actions & Filters */}
          <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-sm">
            <div className="relative w-full md:w-[470px]">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">search</span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-body-sm font-body-sm shadow-sm"
                placeholder="Buscar por código o título..."
              />
            </div>

            <button
              onClick={() => setShowBulkModal(true)}
              className="bg-secondary hover:bg-secondary-container text-on-secondary font-label-md text-label-md px-4 py-2 rounded-lg hover:shadow-md transition-all flex items-center justify-center gap-xs shadow-sm cursor-pointer whitespace-nowrap self-end md:self-auto"
            >
              <span className="material-symbols-outlined text-[18px]">upload_file</span>
              Carga Masiva
            </button>
          </div>

          {/* Data Table Component */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant overflow-hidden">
            <div className="overflow-x-auto">
              {loading ? (
                <div className="flex justify-center items-center py-xxl">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
              ) : filteredDocuments.length === 0 ? (
                <div className="p-xl text-center text-on-surface-variant">
                  No se encontraron documentos maestros con los filtros seleccionados.
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline-variant">
                      {renderFilterableHeader('Código', 'codigo', '110px')}
                      {renderFilterableHeader('Nombre Documento', 'titulo', '220px')}
                      {renderFilterableHeader('Tipo Documental', 'tipoDocumental', '140px')}
                      {renderFilterableHeader('Proceso', 'proceso', '140px')}
                      {renderFilterableHeader('Versión', 'version', '90px')}
                      {renderFilterableHeader('Fecha Emisión', 'fechaEmision', '125px')}
                      {renderFilterableHeader('Estado', 'estado', '115px')}
                      {renderFilterableHeader('Ubicación', 'ubicacion', '150px')}
                      {renderFilterableHeader('Responsable', 'responsable', '145px')}
                      <th className="py-3 px-4 font-label-md text-label-md text-on-surface-variant text-center whitespace-nowrap align-top">
                        <div className="flex flex-col gap-1.5 justify-center h-full">
                          <span className="font-semibold text-on-surface">Acciones</span>
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="font-body-sm text-body-sm text-on-surface divide-y divide-outline-variant">
                    {filteredDocuments.map((doc) => (
                      <tr key={doc.id} className="hover:bg-surface-container-lowest transition-colors group">
                        <td className="py-3 px-4 font-code-sm text-code-sm text-primary font-bold">{doc.codigo}</td>
                        <td className="py-3 px-4 font-medium">{doc.titulo}</td>
                        <td className="py-3 px-4 text-on-surface-variant">{doc.tipoDocumental}</td>
                        <td className="py-3 px-4 text-on-surface-variant">{doc.proceso}</td>
                        <td className="py-3 px-4">{doc.version}</td>
                        <td className="py-3 px-4 text-on-surface-variant">{doc.fechaEmision}</td>
                        <td className="py-3 px-4">
                          {(() => {
                            const details = getEstadoDetails(doc.estado);
                            return (
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[12px] font-semibold ${details.classes}`}>
                                {details.label}
                              </span>
                            );
                          })()}
                        </td>
                        <td className="py-3 px-4 text-on-surface-variant text-xs">{doc.ubicacion}</td>
                        <td className="py-3 px-4 text-on-surface font-semibold text-xs">{doc.responsable}</td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex justify-center gap-xs">
                            {/* 1. Ver (Visible para todos) */}
                            <button
                              onClick={async () => {
                                await showAlert('Visualizar Documento', `Visualizando documento controlado:\nCódigo: ${doc.codigo}\nTítulo: ${doc.titulo}\nVersión: ${doc.version}`);
                              }}
                              className="text-on-surface-variant hover:text-primary transition-colors p-1 rounded hover:bg-surface-container-high"
                              title="Visualizar documento"
                            >
                              <span className="material-symbols-outlined text-[20px]">visibility</span>
                            </button>

                            {/* 2. Acciones del Administrador */}
                            <button
                              onClick={async () => {
                                await showAlert('Descargar PDF', `Descargando documento oficial controlado:\nCódigo: ${doc.codigo}\nTítulo: ${doc.titulo}\nFormato: PDF`);
                              }}
                              className="text-on-surface-variant hover:text-primary transition-colors p-1 rounded hover:bg-surface-container-high"
                              title="Descargar PDF"
                            >
                              <span className="material-symbols-outlined text-[20px]">download</span>
                            </button>
                            <button
                              onClick={async () => {
                                setSelectedDoc(doc);
                                setModalSearch('');
                                const linked = await getRelatedDocuments(doc.id);
                                setRelatedIds(linked);
                                setShowAsociarModal(true);
                              }}
                              className="text-on-surface-variant hover:text-primary transition-colors p-1 rounded hover:bg-surface-container-high"
                              title="Asociar documentos relacionados"
                            >
                              <span className="material-symbols-outlined text-[20px]">link</span>
                            </button>
                            <button
                              onClick={() => {
                                navigate(`/creacion?fromId=${doc.id}`);
                              }}
                              className="text-on-surface-variant hover:text-primary transition-colors p-1 rounded hover:bg-surface-container-high"
                              title="Crear cambio / Nueva versión"
                            >
                              <span className="material-symbols-outlined text-[20px]">published_with_changes</span>
                            </button>
                            <button
                              disabled={doc.estado === 'obsoleto'}
                              onClick={() => {
                                setSelectedDoc(doc);
                                setShowObsoletoModal(true);
                              }}
                              className={`p-1 rounded transition-colors ${
                                doc.estado === 'obsoleto'
                                  ? 'text-outline/30 cursor-not-allowed'
                                  : 'text-on-surface-variant hover:text-error hover:bg-error-container/20'
                              }`}
                              title={doc.estado === 'obsoleto' ? "El documento ya está obsoleto" : "Marcar como obsoleto"}
                            >
                              <span className="material-symbols-outlined text-[20px]">archive</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="animate-fade-in">
          <DocumentosExternos isTab={true} />
        </div>
      )}

      {/* MODAL: ASOCIAR DOCUMENTOS */}
      {showAsociarModal && selectedDoc && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-lg w-full overflow-hidden animate-zoom-in">
            {/* Header */}
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-xs">
                <span className="material-symbols-outlined text-primary">link</span>
                Asociar Documentos Relacionados
              </h3>
              <button 
                onClick={() => setShowAsociarModal(false)} 
                className="text-outline hover:text-on-surface transition-colors p-1 rounded-full hover:bg-surface-container-high"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            {/* Body */}
            <div className="p-md space-y-md">
              <div className="bg-surface-container-low p-sm rounded-lg border border-outline-variant/40">
                <p className="text-xs text-on-surface-variant">Documento seleccionado:</p>
                <p className="font-code-sm text-xs font-bold text-primary mt-1">{selectedDoc.codigo}</p>
                <p className="font-body-md text-sm text-on-surface font-semibold">{selectedDoc.titulo}</p>
              </div>

              {/* Omni Search bar inside modal */}
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline-variant text-[18px]">search</span>
                <input
                  type="text"
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="Buscar otros documentos para asociar..."
                />
              </div>

              {/* Search Results / Selected List */}
              <div className="max-h-[220px] overflow-y-auto border border-outline-variant/60 rounded-lg divide-y divide-outline-variant/30">
                {(() => {
                  // Filter out the selected doc itself
                  const candidates = documents.filter(d => d.id !== selectedDoc.id);
                  const filtered = candidates.filter(d => 
                    d.titulo.toLowerCase().includes(modalSearch.toLowerCase()) ||
                    d.codigo.toLowerCase().includes(modalSearch.toLowerCase())
                  );

                  if (filtered.length === 0) {
                    return (
                      <div className="p-md text-center text-xs text-on-surface-variant font-medium">
                        No se encontraron documentos maestros.
                      </div>
                    );
                  }

                  return filtered.map(doc => {
                    const isLinked = relatedIds.includes(doc.id);
                    return (
                      <div key={doc.id} className="p-sm flex justify-between items-center hover:bg-surface-container-low/45 transition-colors">
                        <div>
                          <span className="font-code-sm text-[11px] font-bold text-primary mr-2 bg-primary/5 px-2 py-0.5 rounded">{doc.codigo}</span>
                          <span className="font-body-md text-xs text-on-surface font-medium">{doc.titulo}</span>
                          <p className="text-[10px] text-on-surface-variant mt-0.5">Proceso: {doc.proceso} | Responsable: {doc.responsable}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (isLinked) {
                              setRelatedIds(prev => prev.filter(id => id !== doc.id));
                            } else {
                              setRelatedIds(prev => [...prev, doc.id]);
                            }
                          }}
                          className={`px-sm py-1 rounded-full font-label-md text-[10px] border transition-colors ${
                            isLinked 
                              ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 hover:bg-rose-500/10 hover:text-rose-700 hover:border-rose-500/20' 
                              : 'bg-primary/5 text-primary border-primary/20 hover:bg-primary hover:text-on-primary'
                          }`}
                        >
                          {isLinked ? 'Asociado' : 'Asociar'}
                        </button>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            {/* Footer */}
            <div className="p-md border-t border-outline-variant bg-surface-container-low flex justify-end gap-sm">
              <button
                type="button"
                onClick={() => setShowAsociarModal(false)}
                className="px-md py-2 border border-outline text-on-surface-variant rounded-lg font-label-md text-xs hover:bg-surface-container-high transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={savingRelation}
                onClick={async () => {
                  setSavingRelation(true);
                  try {
                    const res = await updateRelatedDocuments(selectedDoc.id, relatedIds);
                    if (res.success) {
                      await showAlert('Relaciones Guardadas', `Se han actualizado las relaciones para el documento ${selectedDoc.codigo}.`);
                      setShowAsociarModal(false);
                    } else {
                      await showAlert('Error', `Ocurrió un error al actualizar relaciones: ${res.error}`);
                    }
                  } catch (err: any) {
                    await showAlert('Error', err.message);
                  } finally {
                    setSavingRelation(false);
                  }
                }}
                className="px-md py-2 bg-primary text-on-primary rounded-lg font-label-md text-xs hover:bg-primary/90 transition-colors flex items-center gap-xs"
              >
                {savingRelation ? 'Guardando...' : 'Guardar Relaciones'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MARCAR OBSOLETO */}
      {showObsoletoModal && selectedDoc && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-md w-full overflow-hidden animate-zoom-in">
            {/* Header */}
            <div className="p-md border-b border-outline-variant bg-error-container/20 flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-error flex items-center gap-xs">
                <span className="material-symbols-outlined">warning</span>
                Confirmar Obsolescencia
              </h3>
              <button 
                onClick={() => setShowObsoletoModal(false)} 
                className="text-outline hover:text-on-surface transition-colors p-1 rounded-full hover:bg-surface-container-high"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            {/* Body */}
            <div className="p-md space-y-md">
              <p className="font-body-md text-sm text-on-surface">
                ¿Está seguro de que desea marcar este documento como <strong>Obsoleto</strong>?
              </p>
              <div className="bg-error-container/10 p-sm rounded-lg border border-error/20">
                <p className="font-code-sm text-xs font-bold text-primary">{selectedDoc.codigo}</p>
                <p className="font-body-md text-sm text-on-surface font-semibold">{selectedDoc.titulo}</p>
                <p className="text-[11px] text-on-surface-variant mt-1">Versión actual: {selectedDoc.version}</p>
              </div>
              <p className="font-body-sm text-xs text-on-surface-variant">
                <strong>Nota:</strong> Esta acción cambiará el estado del documento a obsoleto en todo el aplicativo. El documento dejará de mostrarse como vigente en los listados activos y se archivará como histórico.
              </p>
            </div>

            {/* Footer */}
            <div className="p-md border-t border-outline-variant bg-surface-container-low flex justify-end gap-sm">
              <button
                type="button"
                onClick={() => setShowObsoletoModal(false)}
                className="px-md py-2 border border-outline text-on-surface-variant rounded-lg font-label-md text-xs hover:bg-surface-container-high transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await markDocumentObsolete(selectedDoc.id);
                    if (res.success) {
                      await showAlert('Documento Obsoleto', `El documento ${selectedDoc.codigo} ha sido retirado y marcado como obsoleto.`);
                      setShowObsoletoModal(false);
                      handleFilter(); // reload documents table
                    } else {
                      await showAlert('Error', `No se pudo marcar como obsoleto: ${res.error}`);
                    }
                  } catch (err: any) {
                    await showAlert('Error', err.message);
                  }
                }}
                className="px-md py-2 bg-error text-on-error rounded-lg font-label-md text-xs hover:bg-opacity-90 transition-colors"
              >
                Marcar como Obsoleto
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 3. Modal Carga Masiva */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-md backdrop-blur-sm">
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-2xl p-lg max-w-5xl w-full max-h-[85vh] flex flex-col animate-zoom-in">
            {/* Header */}
            <div className="flex justify-between items-center border-b border-outline-variant pb-md mb-md">
              <div>
                <h3 className="font-headline-md text-headline-md text-on-surface flex items-center gap-xs">
                  <span className="material-symbols-outlined text-primary">upload_file</span>
                  Carga Masiva de Documentos Pre-aprobados
                </h3>
                <p className="text-xs text-on-surface-variant mt-1">
                  Suba un archivo CSV con metadatos y el lote de archivos PDF correspondientes. Los documentos entrarán a la cola de revisión de Control Documental.
                </p>
              </div>
              <button 
                onClick={() => {
                  setBulkCsvFile(null);
                  setBulkPdfFiles([]);
                  setBulkRows([]);
                  setShowBulkModal(false);
                }} 
                className="text-on-surface-variant hover:text-on-surface p-1.5 rounded-full hover:bg-surface-container-high flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto space-y-lg pr-xs">
              
              {/* Step 1: Upload zones */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
                {/* CSV Upload */}
                <div className="bg-surface-container-low border border-outline-variant rounded-xl p-md flex flex-col gap-sm">
                  <div className="flex justify-between items-center">
                    <h4 className="font-label-md text-xs font-bold text-on-surface flex items-center gap-xs">
                      <span className="material-symbols-outlined text-primary text-base">table_chart</span>
                      1. Archivo de Metadatos (CSV)
                    </h4>
                    <button
                      type="button"
                      onClick={handleDownloadTemplate}
                      className="text-primary hover:underline font-label-md text-[11px] font-semibold flex items-center gap-0.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-xs">download</span>
                      Plantilla CSV
                    </button>
                  </div>
                  
                  <div className="border-2 border-dashed border-outline-variant rounded-lg p-md text-center hover:bg-surface-container transition-colors relative cursor-pointer flex flex-col items-center justify-center h-32">
                    <input
                      type="file"
                      accept=".csv"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setBulkCsvFile(file);
                          if (bulkPdfFiles.length > 0) {
                            handleValidateBulk(file, bulkPdfFiles);
                          }
                        }
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <span className="material-symbols-outlined text-3xl text-outline mb-1">csv</span>
                    <p className="font-body-sm text-[11px] text-on-surface-variant">
                      {bulkCsvFile ? (
                        <span className="text-primary font-semibold">{bulkCsvFile.name}</span>
                      ) : (
                        <span>Arrastre la plantilla CSV o haga clic para buscar</span>
                      )}
                    </p>
                  </div>
                </div>

                {/* PDFs Upload */}
                <div className="bg-surface-container-low border border-outline-variant rounded-xl p-md flex flex-col gap-sm">
                  <h4 className="font-label-md text-xs font-bold text-on-surface flex items-center gap-xs">
                    <span className="material-symbols-outlined text-primary text-base">picture_as_pdf</span>
                    2. Lote de Archivos PDF
                  </h4>
                  
                  <div className="border-2 border-dashed border-outline-variant rounded-lg p-md text-center hover:bg-surface-container transition-colors relative cursor-pointer flex flex-col items-center justify-center h-32">
                    <input
                      type="file"
                      accept=".pdf"
                      multiple
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length > 0) {
                          setBulkPdfFiles(files);
                          if (bulkCsvFile) {
                            handleValidateBulk(bulkCsvFile, files);
                          }
                        }
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <span className="material-symbols-outlined text-3xl text-outline mb-1">upload</span>
                    <p className="font-body-sm text-[11px] text-on-surface-variant">
                      {bulkPdfFiles.length > 0 ? (
                        <span className="text-primary font-semibold">{bulkPdfFiles.length} archivos PDF seleccionados</span>
                      ) : (
                        <span>Arrastre los archivos PDF o haga clic para buscar</span>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Step 2: Validation results table */}
              {bulkRows.length > 0 && (
                <div className="flex flex-col gap-sm">
                  <h4 className="font-label-md text-xs font-bold text-on-surface flex items-center gap-xs">
                    <span className="material-symbols-outlined text-primary text-base">fact_check</span>
                    Resultados de la Validación
                  </h4>
                  <div className="border border-outline-variant rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-surface-container-low border-b border-outline-variant font-mono">
                          <th className="p-sm text-[10px] text-on-surface-variant font-semibold">Código</th>
                          <th className="p-sm text-[10px] text-on-surface-variant font-semibold">Título</th>
                          <th className="p-sm text-[10px] text-on-surface-variant font-semibold">Proceso</th>
                          <th className="p-sm text-[10px] text-on-surface-variant font-semibold">Tipo</th>
                          <th className="p-sm text-[10px] text-on-surface-variant font-semibold">Versión</th>
                          <th className="p-sm text-[10px] text-on-surface-variant font-semibold">Fecha Emisión</th>
                          <th className="p-sm text-[10px] text-on-surface-variant font-semibold">PDF</th>
                          <th className="p-sm text-[10px] text-on-surface-variant font-semibold text-center">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-variant font-sans">
                        {bulkRows.map((row) => (
                          <tr key={row.id} className="hover:bg-surface-container-low/30">
                            <td className="p-sm font-mono text-outline font-semibold">{row.codigo}</td>
                            <td className="p-sm font-semibold truncate max-w-[150px]" title={row.titulo}>{row.titulo}</td>
                            <td className="p-sm truncate max-w-[100px]">{row.proceso}</td>
                            <td className="p-sm truncate max-w-[100px]">{row.tipoDocumental}</td>
                            <td className="p-sm font-mono">{row.version}</td>
                            <td className="p-sm">{row.fechaEmision}</td>
                            <td className="p-sm font-mono truncate max-w-[100px]" title={row.archivoPdf}>{row.archivoPdf}</td>
                            <td className="p-sm">
                              {row.status === 'valido' ? (
                                <div className="flex justify-center text-green-600 animate-in fade-in zoom-in-50" title="Válido para cargar">
                                  <span className="material-symbols-outlined text-lg">check_circle</span>
                                </div>
                              ) : (
                                <div className="flex justify-center text-error animate-in fade-in zoom-in-50" title={row.errorMsg}>
                                  <span className="material-symbols-outlined text-lg">cancel</span>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {bulkRows.some(r => r.status === 'error') && (
                    <p className="text-[10px] text-error font-medium flex items-center gap-xs">
                      <span className="material-symbols-outlined text-xs">warning</span>
                      Se detectaron filas con errores (marcadas con X). Corrija el CSV o suba los PDFs faltantes para poder integrarlos.
                    </p>
                  )}
                </div>
              )}

              {/* Progress Indicator */}
              {bulkLoading && (
                <div className="bg-surface-container-low border border-outline-variant p-md rounded-xl space-y-xs animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="flex justify-between items-center text-xs font-semibold">
                    <span className="text-primary animate-pulse">{bulkProgressText}</span>
                    <span className="font-mono">{bulkProgress}%</span>
                  </div>
                  <div className="w-full bg-surface border border-outline-variant h-3 rounded-full overflow-hidden">
                    <div 
                      className="bg-primary h-full transition-all duration-300"
                      style={{ width: `${bulkProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-md border-t border-outline-variant bg-surface-container-low flex justify-end gap-sm mt-md">
              <button
                type="button"
                disabled={bulkLoading}
                onClick={() => {
                  setBulkCsvFile(null);
                  setBulkPdfFiles([]);
                  setBulkRows([]);
                  setShowBulkModal(false);
                }}
                className="px-lg py-sm border border-outline text-on-surface-variant hover:bg-surface-container-high rounded-lg font-label-md text-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={bulkLoading || bulkRows.length === 0 || bulkRows.some(r => r.status === 'error')}
                onClick={handleExecuteBulkUpload}
                className="px-lg py-sm bg-primary text-on-primary rounded-lg font-label-md text-sm hover:bg-opacity-95 transition-colors shadow flex items-center gap-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">cloud_sync</span>
                {bulkLoading ? 'Importando Lote...' : `Importar ${bulkRows.filter(r => r.status === 'valido').length} Documentos`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
