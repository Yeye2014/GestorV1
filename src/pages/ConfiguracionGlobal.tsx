import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useModals } from '../components/ModalProvider';
import { generateEmbedding } from '../lib/aiService';

interface EtapaAprobacion {
  id: string;
  nombre: string;
  campos: string;
  nota?: string;
}

interface HeaderConfig {
  id: string;
  nombreIps: string;
  nit: string;
  mostrarCodigo: boolean;
  mostrarVersion: boolean;
  mostrarFechaEmision: boolean;
  mostrarFechaVigencia: boolean;
  mostrarPaginacion: boolean;
  mostrarProceso: boolean;
}

interface IaConfig {
  provider: string;
  model: string;
  apiKey: string;
  chunkSize: number;
  overlap: number;
  syncFrequency: string;
  promptChatbox: string;
  promptEvaluacion: string;
}

interface ArchivoConfig {
  retencionActivoAnios: number;
  retencionMuertoAnios: number;
  disposicionFinal: 'destruccion' | 'conservacion_permanente' | 'digitalizacion' | 'inactivacion';
  requiereActaDestruccion: boolean;
  responsableDisposicion: string;
  plazoRecoleccionCopiasDias: number;
  metodoDestruccion: string;
  observacionesIso: string;
}

export const ConfiguracionGlobal: React.FC = () => {
  const { showAlert, showConfirm, showPrompt, showDocumentTypePrompt, showProcessPrompt } = useModals();
  const [activeTab, setActiveTab] = useState<'parametros' | 'procesos' | 'enrutamiento' | 'ia' | 'archivo'>('parametros');
  const [config, setConfig] = useState<HeaderConfig>({
    id: '',
    nombreIps: 'SaludIPS S.A.S.',
    nit: '900.123.456-7',
    mostrarCodigo: true,
    mostrarVersion: true,
    mostrarFechaEmision: true,
    mostrarFechaVigencia: true,
    mostrarPaginacion: true,
    mostrarProceso: true
  });

  const [iaConfig, setIaConfig] = useState<IaConfig>({
    provider: 'google',
    model: 'gemini-1.5-pro',
    apiKey: '************************************',
    chunkSize: 500,
    overlap: 50,
    syncFrequency: 'aprobacion',
    promptChatbox: 'Eres un asesor clínico y de auditoría interna de la IPS. Tu tono debe ser riguroso y profesional. Limita tus respuestas a información documentada en nuestro listado maestro. Sigue estrictamente los estándares de la norma ISO 9001:2015.',
    promptEvaluacion: 'Evalúa la estructura formal de este borrador documental. Valida que incluya título claro, alcance definido, responsables, firmas requeridas, y terminología técnica clínica. Identifica posibles ambigüedades.'
  });

  const [archivoConfig, setArchivoConfig] = useState<ArchivoConfig>({
    retencionActivoAnios: 5,
    retencionMuertoAnios: 10,
    disposicionFinal: 'destruccion',
    requiereActaDestruccion: true,
    responsableDisposicion: 'Coordinador de Calidad',
    plazoRecoleccionCopiasDias: 5,
    metodoDestruccion: 'Incineración / Triturado seguro con certificado',
    observacionesIso: 'Políticas basadas en el requisito 7.5.3 de la norma ISO 9001:2015 para el control de la información documentada.'
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [logoNombre, setLogoNombre] = useState<string>(() => {
    return localStorage.getItem('gestor_documental_logo_nombre') || '';
  });
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [plantillaNombre, setPlantillaNombre] = useState<string>(() => {
    return localStorage.getItem('gestor_documental_plantilla_html_nombre') || '';
  });
  const plantillaInputRef = useRef<HTMLInputElement>(null);
  const [editLlmConfig, setEditLlmConfig] = useState(false);
  const [editRagConfig, setEditRagConfig] = useState(false);
  const [editPromptConfig, setEditPromptConfig] = useState(false);

  // Seed processes and prefixes lists
  const [procesos, setProcesos] = useState([
    { id: '1', nombre: 'Procesos Estratégicos', descripcion: 'Direccionamiento, Calidad, Planeación' },
    { id: '2', nombre: 'Procesos Misionales', descripcion: 'Atención Médica, Urgencias, Cirugía, Laboratorio' },
    { id: '3', nombre: 'Procesos de Apoyo', descripcion: 'Talento Humano, Financiero, TI, Mantenimiento' }
  ]);

  const [prefijos, setPrefijos] = useState<Array<{ tipo: string; prefijo: string }>>(() => {
    const stored = localStorage.getItem('gestor_documental_prefijos');
    return stored ? JSON.parse(stored) : [
      { tipo: 'Procedimiento Operativo', prefijo: 'POE' },
      { tipo: 'Manual', prefijo: 'MAN' },
      { tipo: 'Guía Clínica', prefijo: 'GUI' }
    ];
  });

  const [tiposExternos, setTiposExternos] = useState<string[]>(() => {
    const stored = localStorage.getItem('gestor_documental_tipos_externos');
    return stored ? JSON.parse(stored) : ['Resolución', 'Decreto', 'Norma Técnica', 'Manual', 'Circular', 'Ley'];
  });

  const [etapas, setEtapas] = useState<EtapaAprobacion[]>(() => {
    const stored = localStorage.getItem('gestor_documental_etapas');
    return stored ? JSON.parse(stored) : [
      { id: '1', nombre: 'Elaboró', campos: 'Nombre, Cargo, Fecha, Firma' },
      { id: '2', nombre: 'Actualizó', campos: 'Nombre, Cargo, Fecha, Firma', nota: 'No aplica en primera versión' },
      { id: '3', nombre: 'Revisó', campos: 'Nombre, Cargo, Fecha, Firma' },
      { id: '4', nombre: 'Aprobó', campos: 'Nombre, Cargo, Fecha, Firma digital (OTP / Token)' }
    ];
  });

  const [showStageModal, setShowStageModal] = useState<null | { id?: string; nombre: string; campos: string; nota: string }>(null);

  const [enrutamiento, setEnrutamiento] = useState([
    { proceso: 'Misionales > Cirugía', tipo: 'POE', elaborador: 'Jefe de Enfermería', revisor: 'Coordinador Médico', aprobador: 'Director Médico' },
    { proceso: 'Apoyo > Talento Humano', tipo: 'MAN', elaborador: 'Analista TH', revisor: 'Coordinador TH', aprobador: 'Gerente Administrativo' },
    { proceso: 'Estratégicos > Calidad', tipo: 'GUI', elaborador: 'Auditor de Calidad', revisor: 'Director de Calidad', aprobador: 'Gerencia General' }
  ]);

  // Heavy AI calls list
  const [heavyAiCalls] = useState([
    { id: 'c-1', fecha: '07/06/2026 15:20', accion: 'Evaluación Estructural POE-LAB-012', tokens: 18450, costo: '0.055 USD' },
    { id: 'c-2', fecha: '07/06/2026 11:02', accion: 'RAG Sync Vectorial - Listado Maestro', tokens: 45000, costo: '0.135 USD' },
    { id: 'c-3', fecha: '06/06/2026 09:44', accion: 'Consultas RAG Chatbox (24 preguntas)', tokens: 12500, costo: '0.037 USD' }
  ]);

  useEffect(() => {
    async function loadConfig() {
      try {
        const { data, error: dbErr } = await supabase
          .from('configuracion_encabezado')
          .select('*')
          .limit(1);

        if (dbErr) throw dbErr;

        if (data && data.length > 0) {
          const configRow = data[0];
          setConfig({
            id: configRow.id,
            nombreIps: configRow.nombre_ips,
            nit: configRow.nit || '900.123.456-7',
            mostrarCodigo: configRow.mostrar_codigo,
            mostrarVersion: configRow.mostrar_version,
            mostrarFechaEmision: configRow.mostrar_fecha_emision,
            mostrarFechaVigencia: configRow.mostrar_fecha_vigencia,
            mostrarPaginacion: configRow.mostrar_paginacion,
            mostrarProceso: configRow.mostrar_proceso
          });
        }

        // Try load IA config from local storage as backup / primary source
        const storedIa = localStorage.getItem('gestor_documental_ia_config');
        if (storedIa) {
          setIaConfig(JSON.parse(storedIa));
        }

        // Try load Archivo config from local storage
        const storedArchivo = localStorage.getItem('gestor_documental_archivo_config');
        if (storedArchivo) {
          setArchivoConfig(JSON.parse(storedArchivo));
        }
      } catch (err) {
        console.error('Error loading config:', err);
      } finally {
        setLoading(false);
      }
    }
    loadConfig();
  }, []);

  const handleSyncRag = async () => {
    if (!iaConfig.apiKey || iaConfig.apiKey.includes('****')) {
      await showAlert('Error de Configuración', 'Por favor, ingrese y guarde una API Key válida en la pestaña de IA antes de sincronizar.');
      return;
    }

    const confirmed = await showConfirm(
      'Sincronizar RAG',
      '¿Desea generar embeddings vectoriales para todos los documentos vigentes e indexarlos en Supabase?'
    );
    if (!confirmed) return;

    setIsSyncing(true);
    try {
      // 1. Obtener documentos vigentes
      const { data: docs, error: fetchErr } = await supabase
        .from('documentos_maestros')
        .select(`
          id,
          codigo_oficial,
          titulo,
          alcance,
          proceso:procesos (nombre),
          tipo_documental:tipos_documentales (nombre)
        `)
        .eq('estado', 'activo'); // Note: 'activo' is used in seed data, so we fetch 'activo' or 'vigente'. Let's check both or select all since state might vary. Let's do a select without filtering, or fetch documents that have an active version. Actually, let's fetch all documents. Or we can just select all documents! Let's select all documents in documentos_maestros to be thorough!

      if (fetchErr) throw fetchErr;

      if (!docs || docs.length === 0) {
        await showAlert('Sincronización RAG', 'No se encontraron documentos en la base de datos para indexar.');
        return;
      }

      // 2. Limpiar secciones anteriores
      const { error: deleteErr } = await supabase
        .from('documento_secciones')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); 

      if (deleteErr) throw deleteErr;

      // 3. Iterar y sincronizar cada uno
      let successCount = 0;
      for (const doc of docs) {
        const procName = Array.isArray(doc.proceso)
          ? (doc.proceso as any)[0]?.nombre
          : (doc.proceso as any)?.nombre;

        const typeName = Array.isArray(doc.tipo_documental)
          ? (doc.tipo_documental as any)[0]?.nombre
          : (doc.tipo_documental as any)?.nombre;

        const textToEmbed = `Código Oficial: ${doc.codigo_oficial || 'Sin código'}
Título: ${doc.titulo}
Alcance: ${doc.alcance || 'No especificado'}
Proceso: ${procName || 'General'}
Tipo de Documento: ${typeName || 'General'}`;

        const vector = await generateEmbedding(textToEmbed, iaConfig);

        const { error: insertErr } = await supabase
          .from('documento_secciones')
          .insert({
            documento_id: doc.id,
            content: textToEmbed,
            embedding: vector,
            metadata: {
              titulo: doc.titulo,
              codigo_oficial: doc.codigo_oficial,
              proceso: procName,
              tipo_documental: typeName
            }
          });

        if (insertErr) throw insertErr;
        successCount++;
      }

      // Agregar registro a log_auditoria
      await supabase.from('log_auditoria').insert({
        accion: 'sincronizar_rag',
        entidad_tipo: 'documento_secciones',
        detalle: { provider: iaConfig.provider, model: iaConfig.model, documentos_sincronizados: successCount }
      });

      await showAlert(
        'Sincronización Completada',
        `Se han indexado vectorialmente ${successCount} documentos de forma exitosa en Supabase.`
      );
    } catch (err: any) {
      console.error('Error in RAG sync:', err);
      await showAlert('Error de Sincronización', `Ocurrió un error al indexar los documentos: ${err.message || err}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      if (activeTab === 'parametros') {
        const { error: dbErr } = await supabase
          .from('configuracion_encabezado')
          .update({
            nombre_ips: config.nombreIps,
            nit: config.nit,
            mostrar_codigo: config.mostrarCodigo,
            mostrar_version: config.mostrarVersion,
            mostrar_fecha_emision: config.mostrarFechaEmision,
            mostrar_fecha_vigencia: config.mostrarFechaVigencia,
            mostrar_paginacion: config.mostrarPaginacion,
            mostrar_proceso: config.mostrarProceso,
            actualizado_en: new Date().toISOString()
          })
          .eq('id', config.id);

        if (dbErr) throw dbErr;

        // Log action in audit
        await supabase.from('log_auditoria').insert({
          usuario_nombre: 'Administrador de Calidad',
          accion: 'actualizó_configuracion_encabezado',
          entidad_tipo: 'configuracion_encabezado',
          detalle: { nombre_ips: config.nombreIps, nit: config.nit }
        });

        // Save doc types to local storage
        localStorage.setItem('gestor_documental_prefijos', JSON.stringify(prefijos));
        localStorage.setItem('gestor_documental_tipos_externos', JSON.stringify(tiposExternos));
        localStorage.setItem('gestor_documental_etapas', JSON.stringify(etapas));
      } else if (activeTab === 'ia') {
        // Save to local storage
        localStorage.setItem('gestor_documental_ia_config', JSON.stringify(iaConfig));

        // Log action in audit
        await supabase.from('log_auditoria').insert({
          usuario_nombre: 'Administrador de Calidad',
          accion: 'actualizó_configuracion_ia',
          entidad_tipo: 'configuracion_ia',
          detalle: { provider: iaConfig.provider, model: iaConfig.model, chunkSize: iaConfig.chunkSize }
        });
      } else if (activeTab === 'archivo') {
        // Save to local storage
        localStorage.setItem('gestor_documental_archivo_config', JSON.stringify(archivoConfig));

        // Log action in audit
        await supabase.from('log_auditoria').insert({
          usuario_nombre: 'Administrador de Calidad',
          accion: 'actualizó_configuracion_archivo',
          entidad_tipo: 'configuracion_archivo',
          detalle: archivoConfig
        });
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (err: any) {
      setError(err.message || 'Error al guardar la configuración');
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

  // Token monitor data
  const currentTokens = 750000;
  const maxTokens = 1000000;
  const percentage = (currentTokens / maxTokens) * 100;
  const usdCost = '15.42 USD';
  const copCost = '$62.350 COP';

  return (
    <div className="flex flex-col gap-lg">
      {/* Page Header */}
      <div>
        <h2 className="font-headline-lg text-headline-lg text-on-background">Configuración Global</h2>
        <p className="font-body-md text-body-md text-on-surface-variant">Gestione la identidad visual, estructuras de documentos y flujos de aprobación.</p>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-outline-variant">
        <nav aria-label="Tabs" className="flex gap-lg">
          <button
            onClick={() => setActiveTab('parametros')}
            className={`font-label-md text-label-md pb-sm border-b-2 transition-colors ${
              activeTab === 'parametros' ? 'border-primary text-primary font-bold' : 'border-transparent text-on-surface-variant hover:text-on-background'
            }`}
          >
            Parametrización Global
          </button>
          <button
            onClick={() => setActiveTab('procesos')}
            className={`font-label-md text-label-md pb-sm border-b-2 transition-colors ${
              activeTab === 'procesos' ? 'border-primary text-primary font-bold' : 'border-transparent text-on-surface-variant hover:text-on-background'
            }`}
          >
            Estructura de Procesos
          </button>
          <button
            onClick={() => setActiveTab('enrutamiento')}
            className={`font-label-md text-label-md pb-sm border-b-2 transition-colors ${
              activeTab === 'enrutamiento' ? 'border-primary text-primary font-bold' : 'border-transparent text-on-surface-variant hover:text-on-background'
            }`}
          >
            Matriz de Enrutamiento
          </button>
          <button
            onClick={() => setActiveTab('ia')}
            className={`font-label-md text-label-md pb-sm border-b-2 transition-colors flex items-center gap-1 ${
              activeTab === 'ia' ? 'border-primary text-primary font-bold' : 'border-transparent text-on-surface-variant hover:text-on-background'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">psychology</span>
            IA (Inteligencia Artificial)
          </button>
          <button
            onClick={() => setActiveTab('archivo')}
            className={`font-label-md text-label-md pb-sm border-b-2 transition-colors flex items-center gap-1 ${
              activeTab === 'archivo' ? 'border-primary text-primary font-bold' : 'border-transparent text-on-surface-variant hover:text-on-background'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">archive</span>
            Gestión de Archivo (ISO 9001)
          </button>
        </nav>
      </div>

      {/* Success/Error Alerts */}
      {success && (
        <div className="bg-tertiary-fixed text-on-tertiary-fixed p-sm rounded-lg text-sm text-center font-medium shadow-sm">
          ¡Configuración guardada correctamente!
        </div>
      )}
      {error && (
        <div className="bg-error-container text-on-error-container p-sm rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* TAB CONTENT: PARAMETROS */}
      {activeTab === 'parametros' && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-lg">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-lg">
            {/* Identidad Visual */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-lg">
              <h3 className="font-headline-md text-headline-md text-on-background mb-md flex items-center gap-2 text-base font-semibold border-b border-outline-variant pb-xs">
                <span className="material-symbols-outlined text-primary text-[20px]">branding_watermark</span>
                Identidad Visual
              </h3>
              <div className="space-y-md">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">Nombre IPS</label>
                  <input
                    type="text"
                    value={config.nombreIps}
                    onChange={(e) => setConfig({ ...config, nombreIps: e.target.value })}
                    className="w-full bg-surface border border-outline-variant rounded-md px-sm py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px]"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">NIT</label>
                  <input
                    type="text"
                    value={config.nit}
                    onChange={(e) => setConfig({ ...config, nit: e.target.value })}
                    className="w-full bg-surface border border-outline-variant rounded-md px-sm py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px]"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">Logo Institucional</label>
                  <div 
                    onClick={() => logoInputRef.current?.click()}
                    className="border-2 border-dashed border-outline-variant rounded-lg p-md text-center hover:bg-surface-container transition-colors cursor-pointer flex flex-col items-center justify-center min-h-[120px]"
                  >
                    <input 
                      type="file"
                      ref={logoInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          const name = e.target.files[0].name;
                          setLogoNombre(name);
                          localStorage.setItem('gestor_documental_logo_nombre', name);
                          showAlert('Logo Cargado', `Se ha seleccionado el logo: ${name}`);
                        }
                      }}
                    />
                    <span className="material-symbols-outlined text-4xl text-outline mb-2">
                      {logoNombre ? 'image' : 'cloud_upload'}
                    </span>
                    {logoNombre ? (
                      <div>
                        <p className="font-body-sm text-emerald-600 text-xs font-semibold">Logo cargado: {logoNombre}</p>
                        <p className="font-body-sm text-on-surface-variant text-[11px] mt-1">Haga clic para cambiar el logo</p>
                      </div>
                    ) : (
                      <>
                        <p className="font-body-sm text-body-sm text-on-surface-variant text-xs">Arrastre el archivo aquí o <span className="text-primary font-medium">explore</span></p>
                        <p className="font-code-sm text-code-sm text-outline mt-1 text-[10px]">PNG, JPG hasta 2MB</p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Constructor de Encabezado */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-lg">
              <h3 className="font-headline-md text-headline-md text-on-background mb-md flex items-center gap-2 text-base font-semibold border-b border-outline-variant pb-xs">
                <span className="material-symbols-outlined text-primary text-[20px]">view_headline</span>
                Constructor de Encabezado
              </h3>
              <div className="space-y-md">
                <button
                  type="button"
                  onClick={async () => {
                    await showAlert('Cargar Imagen', 'Cargar fondo o plantilla de encabezado...');
                  }}
                  className="flex items-center gap-2 bg-secondary-container text-on-secondary-container px-sm py-2 rounded-md font-label-md hover:bg-secondary-fixed transition-colors text-xs font-semibold"
                >
                  <span className="material-symbols-outlined text-[18px]">image</span>
                  Cargar Imagen de Encabezado
                </button>
                <div className="bg-surface p-sm rounded-md border border-outline-variant">
                  <p className="font-label-md text-label-md text-on-surface mb-sm text-xs font-semibold">Elementos Visibles en la Plantilla</p>
                  <div className="grid grid-cols-1 gap-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.mostrarCodigo}
                        onChange={(e) => setConfig({ ...config, mostrarCodigo: e.target.checked })}
                        className="text-primary rounded focus:ring-primary h-4 w-4"
                      />
                      <span className="text-xs font-medium">Código Documento</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.mostrarVersion}
                        onChange={(e) => setConfig({ ...config, mostrarVersion: e.target.checked })}
                        className="text-primary rounded focus:ring-primary h-4 w-4"
                      />
                      <span className="text-xs font-medium">Versión</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.mostrarFechaEmision}
                        onChange={(e) => setConfig({ ...config, mostrarFechaEmision: e.target.checked })}
                        className="text-primary rounded focus:ring-primary h-4 w-4"
                      />
                      <span className="text-xs font-medium">Fecha de Aprobación</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.mostrarPaginacion}
                        onChange={(e) => setConfig({ ...config, mostrarPaginacion: e.target.checked })}
                        className="text-primary rounded focus:ring-primary h-4 w-4"
                      />
                      <span className="text-xs font-medium">Paginación (1 de N)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.mostrarProceso}
                        onChange={(e) => setConfig({ ...config, mostrarProceso: e.target.checked })}
                        className="text-primary rounded focus:ring-primary h-4 w-4"
                      />
                      <span className="text-xs font-medium">Nombre del Proceso / Macroproceso</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Previsualización Encabezado */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-lg">
            <h3 className="font-headline-md text-headline-md text-on-background mb-md flex items-center gap-2 text-base font-semibold border-b border-outline-variant pb-xs">
              <span className="material-symbols-outlined text-primary text-[20px]">preview</span>
              Previsualización de Plantilla (A4)
            </h3>
            <div className="bg-surface-variant p-md rounded-lg flex justify-center overflow-x-auto">
              {/* Mockup A4 Header */}
              <div className="bg-white w-[700px] h-28 border border-outline-variant shadow-sm flex items-center p-sm shrink-0">
                <div className="w-1/4 pr-4 border-r border-outline-variant flex justify-center items-center h-full">
                  {logoNombre ? (
                    <div className="text-[10px] text-primary font-bold text-center border border-primary/20 px-2 py-1 bg-primary/5 rounded max-w-full truncate" title={logoNombre}>
                      LOGO: {logoNombre}
                    </div>
                  ) : (
                    <div className="w-20 h-10 bg-surface-container rounded border border-outline flex items-center justify-center text-outline text-[10px] font-mono">
                      {config.nombreIps.substring(0, 8).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="w-1/2 px-4 flex flex-col justify-center items-center text-center">
                  <div className="h-4 bg-surface-container-high rounded w-3/4 mb-2"></div>
                  <div className="text-[10px] text-on-surface-variant font-semibold">
                    {config.mostrarProceso ? 'PROCESO: CALIDAD / ADM' : 'IPS GESTIÓN'}
                  </div>
                  <div className="text-[9px] text-outline font-mono">NIT: {config.nit}</div>
                </div>
                <div className="w-1/4 pl-4 border-l border-outline-variant flex flex-col gap-0.5 text-[10px] text-on-surface-variant font-mono">
                  {config.mostrarCodigo && <div className="flex justify-between"><span>Código:</span> <span>POE-GEN-001</span></div>}
                  {config.mostrarVersion && <div className="flex justify-between"><span>Versión:</span> <span>v.1.0</span></div>}
                  {config.mostrarFechaEmision && <div className="flex justify-between"><span>Aprobación:</span> <span>{new Date().toLocaleDateString()}</span></div>}
                  {config.mostrarPaginacion && <div className="flex justify-between"><span>Página:</span> <span>1 de X</span></div>}
                </div>
              </div>
            </div>
          </div>

          {/* Parametrización de Tipos de Documento */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant overflow-hidden p-lg">
            <h3 className="font-headline-md text-headline-md text-on-background mb-md flex items-center gap-2 text-base font-semibold border-b border-outline-variant pb-xs">
              <span className="material-symbols-outlined text-primary text-[20px]">library_books</span>
              Parametrización de Tipos de Documento
            </h3>
            <p className="text-xs text-on-surface-variant -mt-2 mb-md">
              Configure las tipologías documentales válidas tanto para el Sistema de Gestión Documental (SGC) interno como para las normativas y documentos externos.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
              {/* Columna Izquierda: Tipos Internos SGC */}
              <div className="border border-outline-variant rounded-xl overflow-hidden flex flex-col">
                <div className="p-md border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
                  <div>
                    <h4 className="font-label-md text-xs font-bold text-on-surface">Tipos de Documento Interno (SGC)</h4>
                    <p className="text-[10px] text-on-surface-variant mt-0.5">Controla la codificación y estructura del SGC.</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await showDocumentTypePrompt('Nuevo Prefijo Documental');
                      if (res) {
                        setPrefijos(prev => {
                          const updated = [...prev, { tipo: res.nombre, prefijo: res.prefijo.toUpperCase() }];
                          localStorage.setItem('gestor_documental_prefijos', JSON.stringify(updated));
                          return updated;
                        });
                      }
                    }}
                    className="text-primary hover:bg-primary/10 rounded p-1 flex items-center transition-colors cursor-pointer"
                    title="Agregar Tipo Interno"
                  >
                    <span className="material-symbols-outlined text-[20px]">add_circle</span>
                  </button>
                </div>
                
                <div className="overflow-x-auto flex-grow max-h-[300px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-outline-variant bg-surface font-semibold">
                        <th className="p-sm text-on-surface-variant text-[11px]">Tipo de Documento</th>
                        <th className="p-sm text-on-surface-variant text-[11px]">Prefijo</th>
                        <th className="p-sm text-on-surface-variant text-right text-[11px]">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant font-body-sm text-body-sm text-on-surface">
                      {prefijos.map((p, idx) => (
                        <tr key={idx} className="hover:bg-surface-container-low/30 transition-colors">
                          <td className="p-sm text-xs font-medium">{p.tipo}</td>
                          <td className="p-sm">
                            <span className="bg-primary/5 text-primary border border-primary/15 px-2 py-0.5 rounded font-mono text-[11px] font-bold">
                              {p.prefijo}
                            </span>
                          </td>
                          <td className="p-sm text-right">
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  const newPref = await showPrompt('Modificar Prefijo', 'Ingrese el nuevo prefijo (iniciales):', p.prefijo);
                                  if (newPref) {
                                    setPrefijos(prev => {
                                      const updated = prev.map((item, i) => i === idx ? { ...item, prefijo: newPref.toUpperCase() } : item);
                                      localStorage.setItem('gestor_documental_prefijos', JSON.stringify(updated));
                                      return updated;
                                    });
                                  }
                                }}
                                className="text-on-surface-variant hover:text-primary p-1 rounded hover:bg-surface-container-high transition-colors"
                                title="Editar prefijo"
                              >
                                <span className="material-symbols-outlined text-[16px]">edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const confirmed = await showConfirm('Eliminar Prefijo', `¿Está seguro de que desea eliminar el tipo "${p.tipo}"?`);
                                  if (confirmed) {
                                    setPrefijos(prev => {
                                      const updated = prev.filter((_, i) => i !== idx);
                                      localStorage.setItem('gestor_documental_prefijos', JSON.stringify(updated));
                                      return updated;
                                    });
                                  }
                                }}
                                className="text-on-surface-variant hover:text-error p-1 rounded hover:bg-error-container/10 transition-colors"
                                title="Eliminar prefijo"
                              >
                                <span className="material-symbols-outlined text-[16px]">delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Columna Derecha: Tipos de Documento Externos */}
              <div className="border border-outline-variant rounded-xl overflow-hidden flex flex-col">
                <div className="p-md border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
                  <div>
                    <h4 className="font-label-md text-xs font-bold text-on-surface">Tipos de Documento Externo</h4>
                    <p className="text-[10px] text-on-surface-variant mt-0.5">Categorías reguladoras externas del sector.</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await showPrompt('Nuevo Tipo de Documento Externo', 'Ingrese el nombre de la categoría externa:');
                      if (res && res.trim()) {
                        setTiposExternos(prev => {
                          const updated = [...prev, res.trim()];
                          localStorage.setItem('gestor_documental_tipos_externos', JSON.stringify(updated));
                          return updated;
                        });
                      }
                    }}
                    className="text-primary hover:bg-primary/10 rounded p-1 flex items-center transition-colors cursor-pointer"
                    title="Agregar Tipo Externo"
                  >
                    <span className="material-symbols-outlined text-[20px]">add_circle</span>
                  </button>
                </div>
                
                <div className="overflow-x-auto flex-grow max-h-[300px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-outline-variant bg-surface font-semibold">
                        <th className="p-sm text-on-surface-variant text-[11px]">Tipo de Documento</th>
                        <th className="p-sm text-on-surface-variant text-right text-[11px]">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant font-body-sm text-body-sm text-on-surface">
                      {tiposExternos.map((t, idx) => (
                        <tr key={idx} className="hover:bg-surface-container-low/30 transition-colors">
                          <td className="p-sm text-xs font-medium">{t}</td>
                          <td className="p-sm text-right">
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await showPrompt('Editar Tipo de Documento Externo', 'Modifique el nombre de la categoría:', t);
                                  if (res && res.trim()) {
                                    setTiposExternos(prev => {
                                      const updated = prev.map((item, i) => i === idx ? res.trim() : item);
                                      localStorage.setItem('gestor_documental_tipos_externos', JSON.stringify(updated));
                                      return updated;
                                    });
                                  }
                                }}
                                className="text-on-surface-variant hover:text-primary p-1 rounded hover:bg-surface-container-high transition-colors"
                                title="Editar categoría"
                              >
                                <span className="material-symbols-outlined text-[16px]">edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const confirmed = await showConfirm('Eliminar Tipo Externo', `¿Está seguro de que desea eliminar la categoría "${t}"?`);
                                  if (confirmed) {
                                    setTiposExternos(prev => {
                                      const updated = prev.filter((_, i) => i !== idx);
                                      localStorage.setItem('gestor_documental_tipos_externos', JSON.stringify(updated));
                                      return updated;
                                    });
                                  }
                                }}
                                className="text-on-surface-variant hover:text-error p-1 rounded hover:bg-error-container/10 transition-colors"
                                title="Eliminar categoría"
                              >
                                <span className="material-symbols-outlined text-[16px]">delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-lg">
            {/* Campos de Aprobación */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant overflow-hidden">
              <div className="p-md border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
                <div>
                  <h3 className="font-label-md text-label-md text-on-background text-sm font-semibold">Flujo de Aprobación Base</h3>
                  <p className="text-[10px] text-on-surface-variant mt-0.5">Etapas y firmas oficiales del ciclo documental.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStageModal({ nombre: '', campos: 'Nombre, Cargo, Fecha, Firma', nota: '' })}
                  className="text-primary hover:bg-primary/10 rounded p-1 flex items-center transition-colors cursor-pointer"
                  title="Agregar Etapa"
                >
                  <span className="material-symbols-outlined text-[20px]">add_circle</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface font-semibold">
                      <th className="p-sm font-label-md text-label-md text-on-surface-variant text-xs">Etapa</th>
                      <th className="p-sm font-label-md text-label-md text-on-surface-variant text-xs">Campos Requeridos</th>
                      <th className="p-sm font-label-md text-label-md text-on-surface-variant text-right text-xs">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant font-body-sm text-body-sm text-on-surface">
                    {etapas.map((et) => (
                      <tr key={et.id} className="hover:bg-surface-container-low/30 transition-colors">
                        <td className="p-sm font-medium text-xs">
                          <div>{et.nombre}</div>
                          {et.nota && (
                            <div className="text-[10px] text-amber-700 bg-amber-50 px-1 py-0.5 rounded border border-amber-200/50 inline-block mt-0.5">
                              {et.nota}
                            </div>
                          )}
                        </td>
                        <td className="p-sm text-outline text-xs">{et.campos}</td>
                        <td className="p-sm text-right">
                          <div className="flex justify-end gap-1.5 font-normal">
                            <button
                              type="button"
                              onClick={() => setShowStageModal({ id: et.id, nombre: et.nombre, campos: et.campos, nota: et.nota || '' })}
                              className="text-on-surface-variant hover:text-primary p-1 rounded hover:bg-surface-container-high transition-colors cursor-pointer"
                              title="Editar etapa"
                            >
                              <span className="material-symbols-outlined text-[16px]">edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const confirmed = await showConfirm('Eliminar Etapa', `¿Está seguro de que desea eliminar la etapa "${et.nombre}"?`);
                                if (confirmed) {
                                  setEtapas(prev => {
                                    const updated = prev.filter(item => item.id !== et.id);
                                    localStorage.setItem('gestor_documental_etapas', JSON.stringify(updated));
                                    return updated;
                                  });
                                }
                              }}
                              className="text-on-surface-variant hover:text-error p-1 rounded hover:bg-error-container/10 transition-colors cursor-pointer"
                              title="Eliminar etapa"
                            >
                              <span className="material-symbols-outlined text-[16px]">delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Plantilla de Impresión Oficial */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant overflow-hidden flex flex-col justify-between min-h-[280px]">
              <div>
                <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
                  <div>
                    <h3 className="font-label-md text-label-md text-on-background text-sm font-semibold">Plantilla Oficial de Impresión (ISO 9001)</h3>
                    <p className="text-[10px] text-on-surface-variant mt-0.5">Formato HTML para solicitudes y actas en todo el aplicativo.</p>
                  </div>
                  <span className="material-symbols-outlined text-primary text-[20px]">print</span>
                </div>
                <div className="p-md space-y-md">
                  <p className="text-xs text-on-surface-variant">
                    Cargue una plantilla personalizada en formato <strong>.html</strong> para generar los formatos CID-FT-MC-09 autocompletados con los datos del sistema.
                  </p>
                  
                  <div 
                    onClick={() => plantillaInputRef.current?.click()}
                    className="border-2 border-dashed border-outline-variant/60 rounded-xl bg-surface hover:bg-surface-container hover:border-primary/50 transition-all duration-200 flex flex-col items-center justify-center p-lg text-center cursor-pointer min-h-[140px]"
                  >
                    <input 
                      type="file"
                      ref={plantillaInputRef}
                      accept=".html"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const text = event.target?.result as string;
                            if (text) {
                              localStorage.setItem('gestor_documental_plantilla_html', text);
                              localStorage.setItem('gestor_documental_plantilla_html_nombre', file.name);
                              setPlantillaNombre(file.name);
                              showAlert('Plantilla Cargada', `Se cargó la plantilla "${file.name}" de forma exitosa en el sistema.`);
                            }
                          };
                          reader.readAsText(file);
                        }
                      }}
                    />
                    <span className="material-symbols-outlined text-[36px] text-primary mb-2">
                      {plantillaNombre ? 'check_circle' : 'html'}
                    </span>
                    {plantillaNombre ? (
                      <div>
                        <p className="font-body-sm text-emerald-600 text-xs font-semibold">Plantilla activa: {plantillaNombre}</p>
                        <p className="font-body-sm text-on-surface-variant text-[11px] mt-1">Haga clic aquí para cambiar la plantilla</p>
                      </div>
                    ) : (
                      <>
                        <p className="font-body-sm text-body-sm text-on-surface-variant text-xs font-medium">Arrastre el archivo .html aquí o explore</p>
                        <p className="font-code-sm text-code-sm text-outline mt-1 text-[10px]">Debe contener las clases de maquetación oficial</p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {plantillaNombre && (
                <div className="p-md border-t border-outline-variant/50 bg-surface-container-low flex justify-between items-center">
                  <span className="text-[10px] text-on-surface-variant font-medium">Personalización activa</span>
                  <button
                    type="button"
                    onClick={async () => {
                      const confirmed = await showConfirm('Restaurar Defecto', '¿Está seguro de que desea eliminar la plantilla personalizada y restaurar la plantilla predeterminada del sistema?');
                      if (confirmed) {
                        localStorage.removeItem('gestor_documental_plantilla_html');
                        localStorage.removeItem('gestor_documental_plantilla_html_nombre');
                        setPlantillaNombre('');
                        showAlert('Plantilla Restaurada', 'Se ha restablecido la plantilla predeterminada del sistema.');
                      }
                    }}
                    className="text-xs text-error hover:bg-error-container/10 px-2 py-1.5 rounded transition-colors font-medium cursor-pointer"
                  >
                    Restaurar por defecto
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-md border-t border-outline-variant">
            <button
              type="submit"
              disabled={submitting}
              className="bg-primary hover:bg-primary-container text-on-primary font-label-md px-lg py-2.5 rounded-lg shadow transition-colors flex items-center gap-xs font-semibold text-xs"
            >
              <span className="material-symbols-outlined text-[18px]">save</span>
              {submitting ? 'Guardando...' : 'Guardar Configuración'}
            </button>
          </div>
        </form>
      )}

      {/* TAB CONTENT: PROCESOS */}
      {activeTab === 'procesos' && (
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-lg space-y-md">
          <div className="flex justify-between items-center mb-md border-b border-outline-variant pb-xs">
            <h3 className="font-headline-md text-headline-md text-on-background text-base font-semibold">Mapa de Macroprocesos</h3>
            <button
              onClick={async () => {
                const res = await showProcessPrompt('Nuevo Macroproceso');
                if (res) {
                  setProcesos(prev => [...prev, { id: Date.now().toString(), nombre: res.nombre, descripcion: res.descripcion }]);
                }
              }}
              className="flex items-center gap-2 bg-primary-container text-on-primary-container px-sm py-2 rounded-md font-label-md hover:bg-primary hover:text-on-primary transition-colors text-xs font-semibold"
            >
              <span className="material-symbols-outlined text-sm">add</span> Nuevo Macroproceso
            </button>
          </div>
          <div className="border border-outline-variant rounded-md divide-y divide-outline-variant">
            {procesos.map((p) => (
              <div key={p.id} className="p-sm flex justify-between items-center hover:bg-surface">
                <div>
                  <span className="font-label-md text-label-md text-on-background block text-xs font-semibold">{p.nombre}</span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant text-xs">{p.descripcion}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      const res = await showProcessPrompt('Editar Macroproceso', p.nombre, p.descripcion);
                      if (res) {
                        setProcesos(prev => prev.map(item => item.id === p.id ? { ...item, nombre: res.nombre, descripcion: res.descripcion } : item));
                      }
                    }}
                    className="text-outline hover:text-primary p-1"
                  >
                    <span className="material-symbols-outlined text-[18px]">edit</span>
                  </button>
                  <button
                    onClick={async () => {
                      const confirmed = await showConfirm('Eliminar Macroproceso', `¿Está seguro de que desea eliminar el macroproceso "${p.nombre}"?`);
                      if (confirmed) {
                        setProcesos(prev => prev.filter(item => item.id !== p.id));
                      }
                    }}
                    className="text-outline hover:text-error p-1"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: ENRUTAMIENTO */}
      {activeTab === 'enrutamiento' && (
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant overflow-hidden">
          <div className="p-md border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
            <h3 className="font-headline-md text-headline-md text-on-background text-base font-semibold">Matriz de Responsabilidades</h3>
            <button
              onClick={async () => {
                await showAlert('Filtro', 'Filtro de enrutamiento...');
              }}
              className="flex items-center gap-2 bg-secondary-container text-on-secondary-container px-sm py-2 rounded-md font-label-md hover:bg-secondary-fixed transition-colors text-xs font-semibold"
            >
              <span className="material-symbols-outlined text-sm">filter_list</span> Filtrar
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-outline-variant bg-surface">
                  <th className="p-md font-label-md text-label-md text-on-surface-variant text-xs">Macroproceso / Área</th>
                  <th className="p-md font-label-md text-label-md text-on-surface-variant text-xs">Tipo Doc.</th>
                  <th className="p-md font-label-md text-label-md text-on-surface-variant text-xs">Elaborador (Cargo)</th>
                  <th className="p-md font-label-md text-label-md text-on-surface-variant text-xs">Revisor (Cargo)</th>
                  <th className="p-md font-label-md text-label-md text-on-surface-variant text-xs">Aprobador (Cargo)</th>
                  <th className="p-md font-label-md text-label-md text-on-surface-variant text-right text-xs">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant font-body-sm text-body-sm text-on-surface">
                {enrutamiento.map((e, idx) => (
                  <tr key={idx} className="hover:bg-surface-container-lowest">
                    <td className="p-md text-xs">{e.proceso}</td>
                    <td className="p-md">
                      <span className="bg-surface-container px-2 py-0.5 rounded border border-outline-variant font-mono text-xs font-semibold">
                        {e.tipo}
                      </span>
                    </td>
                    <td className="p-md text-xs">{e.elaborador}</td>
                    <td className="p-md text-xs">{e.revisor}</td>
                    <td className="p-md font-medium text-primary text-xs">{e.aprobador}</td>
                    <td className="p-md text-right">
                      <button
                        onClick={async () => {
                          const el = await showPrompt('Modificar Elaborador', 'Cargo del elaborador:', e.elaborador);
                          if (el === null) return;
                          const rv = await showPrompt('Modificar Revisor', 'Cargo del revisor:', e.revisor);
                          if (rv === null) return;
                          const ap = await showPrompt('Modificar Aprobador', 'Cargo del aprobador:', e.aprobador);
                          if (ap === null) return;
                          setEnrutamiento(prev => prev.map((item, i) => i === idx ? { ...item, elaborador: el, revisor: rv, aprobador: ap } : item));
                        }}
                        className="text-outline hover:text-primary"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: IA CONFIG */}
      {activeTab === 'ia' && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-lg">
          {/* IA Bento Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
            
            {/* Box 1: Conexión API (LLM selection) */}
            <div className="lg:col-span-6 bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-lg flex flex-col gap-md">
              <div className="border-b border-outline-variant pb-xs flex justify-between items-center">
                <h3 className="font-headline-md text-headline-md text-on-background text-base font-semibold flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">api</span>
                  Conexión API LLM
                </h3>
                <button
                  type="button"
                  onClick={() => setEditLlmConfig(!editLlmConfig)}
                  className="text-on-surface-variant hover:text-primary transition-colors flex items-center justify-center p-1 rounded hover:bg-surface-container-high cursor-pointer"
                  title={editLlmConfig ? "Bloquear campos" : "Habilitar edición"}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {editLlmConfig ? 'lock' : 'edit'}
                  </span>
                </button>
              </div>
              <div className="space-y-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">Proveedor LLM</label>
                  <input
                    type="text"
                    disabled={!editLlmConfig}
                    placeholder="Ej: google, openai, anthropic"
                    value={iaConfig.provider}
                    onChange={(e) => setIaConfig({ ...iaConfig, provider: e.target.value })}
                    className="w-full bg-surface border border-outline-variant rounded-md px-sm py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px] disabled:bg-surface-container-low/50 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">Modelo Seleccionado</label>
                  <input
                    type="text"
                    disabled={!editLlmConfig}
                    placeholder="Ej: gemini-2.0-flash-lite, gpt-4o, claude-3-5-sonnet"
                    value={iaConfig.model}
                    onChange={(e) => setIaConfig({ ...iaConfig, model: e.target.value })}
                    className="w-full bg-surface border border-outline-variant rounded-md px-sm py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px] disabled:bg-surface-container-low/50 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">API Key</label>
                  <div className="relative">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      disabled={!editLlmConfig}
                      value={iaConfig.apiKey}
                      onChange={(e) => setIaConfig({ ...iaConfig, apiKey: e.target.value })}
                      className="w-full bg-surface border border-outline-variant rounded-md pl-sm pr-10 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px] font-mono disabled:bg-surface-container-low/50 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                    />
                    <button
                      type="button"
                      disabled={!editLlmConfig}
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant flex items-center hover:text-primary disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {showApiKey ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Box 2: Configuración RAG Vectorial */}
            <div className="lg:col-span-6 bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-lg flex flex-col gap-md">
              <div className="border-b border-outline-variant pb-xs flex justify-between items-center">
                <h3 className="font-headline-md text-headline-md text-on-background text-base font-semibold flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">database</span>
                  Configuración del Motor RAG
                </h3>
                <button
                  type="button"
                  onClick={() => setEditRagConfig(!editRagConfig)}
                  className="text-on-surface-variant hover:text-primary transition-colors flex items-center justify-center p-1 rounded hover:bg-surface-container-high cursor-pointer"
                  title={editRagConfig ? "Bloquear campos" : "Habilitar edición"}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {editRagConfig ? 'lock' : 'edit'}
                  </span>
                </button>
              </div>
              <div className="space-y-sm">
                <div className="grid grid-cols-2 gap-sm">
                  <div>
                    <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">Tamaño de Fragmento</label>
                    <input
                      type="number"
                      disabled={!editRagConfig}
                      value={iaConfig.chunkSize}
                      onChange={(e) => setIaConfig({ ...iaConfig, chunkSize: parseInt(e.target.value) || 500 })}
                      className="w-full bg-surface border border-outline-variant rounded-md px-sm py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px] disabled:bg-surface-container-low/50 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">Superposición (Overlap)</label>
                    <input
                      type="number"
                      disabled={!editRagConfig}
                      value={iaConfig.overlap}
                      onChange={(e) => setIaConfig({ ...iaConfig, overlap: parseInt(e.target.value) || 50 })}
                      className="w-full bg-surface border border-outline-variant rounded-md px-sm py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px] disabled:bg-surface-container-low/50 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">Frecuencia de Sincronización Vectorial</label>
                  <select
                    value={iaConfig.syncFrequency}
                    disabled={!editRagConfig}
                    onChange={(e) => setIaConfig({ ...iaConfig, syncFrequency: e.target.value })}
                    className="w-full bg-surface border border-outline-variant rounded-md px-sm py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px] disabled:bg-surface-container-low/50 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                  >
                    <option value="aprobacion">Al Aprobar Documento (Tiempo Real)</option>
                    <option value="diario">Diaria (Medianoche)</option>
                    <option value="semanal">Semanal (Domingos)</option>
                    <option value="manual">Sincronización Manual</option>
                  </select>
                </div>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handleSyncRag}
                  className="w-full bg-primary-container text-on-primary-container hover:bg-secondary-container hover:text-on-secondary-container rounded-lg font-label-md text-xs py-2 px-4 transition-colors font-bold mt-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSyncing ? 'Sincronizando...' : 'Sincronizar RAG Ahora'}
                </button>
              </div>
            </div>

            {/* Box 3: Personalización de Prompts de Sistema */}
            <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-lg flex flex-col gap-md">
              <div className="border-b border-outline-variant pb-xs flex justify-between items-center">
                <h3 className="font-headline-md text-headline-md text-on-background text-base font-semibold flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">psychology_alt</span>
                  Prompts del Sistema
                </h3>
                <button
                  type="button"
                  onClick={() => setEditPromptConfig(!editPromptConfig)}
                  className="text-on-surface-variant hover:text-primary transition-colors flex items-center justify-center p-1 rounded hover:bg-surface-container-high cursor-pointer"
                  title={editPromptConfig ? "Bloquear campos" : "Habilitar edición"}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {editPromptConfig ? 'lock' : 'edit'}
                  </span>
                </button>
              </div>
              <div className="space-y-md">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">Asesor RAG Chatbox (Límites clínicos e ISO 9001)</label>
                  <textarea
                    rows={4}
                    disabled={!editPromptConfig}
                    value={iaConfig.promptChatbox}
                    onChange={(e) => setIaConfig({ ...iaConfig, promptChatbox: e.target.value })}
                    className="w-full bg-surface border border-outline-variant rounded-md p-sm text-xs focus:border-primary focus:ring-1 focus:ring-primary outline-none resize-y leading-5 font-mono disabled:bg-surface-container-low/50 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">Evaluación Estructural de Borradores (Criterios de Rechazo)</label>
                  <textarea
                    rows={4}
                    disabled={!editPromptConfig}
                    value={iaConfig.promptEvaluacion}
                    onChange={(e) => setIaConfig({ ...iaConfig, promptEvaluacion: e.target.value })}
                    className="w-full bg-surface border border-outline-variant rounded-md p-sm text-xs focus:border-primary focus:ring-1 focus:ring-primary outline-none resize-y leading-5 font-mono disabled:bg-surface-container-low/50 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            {/* Box 4: Consumo y Costos Mensuales */}
            <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-lg flex flex-col gap-md">
              <h3 className="font-headline-md text-headline-md text-on-background text-base font-semibold border-b border-outline-variant pb-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">monitoring</span>
                Monitoreo de Consumo
              </h3>
              <div className="space-y-md flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-on-surface-variant mb-1">
                    <span>Límite de Tokens Mensual</span>
                    <span>{currentTokens.toLocaleString()} / {maxTokens.toLocaleString()}</span>
                  </div>
                  {/* Progress Bar */}
                  <div className="w-full bg-surface border border-outline-variant h-4 rounded-full overflow-hidden">
                    <div
                      className="bg-primary h-full transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                  <div className="text-[10px] text-outline mt-1 font-mono text-right">75% del presupuesto consumido</div>
                </div>

                <div className="grid grid-cols-2 gap-sm bg-surface p-sm rounded-lg border border-outline-variant">
                  <div>
                    <span className="text-[11px] font-semibold text-on-surface-variant block">Costo Estimado (USD)</span>
                    <span className="text-sm font-bold text-primary font-mono">{usdCost}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-on-surface-variant block">Costo en COP (Aprox)</span>
                    <span className="text-sm font-bold text-primary font-mono">{copCost}</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-label-md text-label-md text-on-surface text-xs font-semibold mb-sm">Llamadas IA más pesadas</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px] border-collapse font-mono">
                      <thead>
                        <tr className="border-b border-outline-variant">
                          <th className="py-1 text-on-surface-variant">Acción</th>
                          <th className="py-1 text-on-surface-variant text-right">Tokens</th>
                          <th className="py-1 text-on-surface-variant text-right">Costo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-variant/30 text-on-surface">
                        {heavyAiCalls.map((call) => (
                          <tr key={call.id}>
                            <td className="py-1 pr-2 truncate max-w-[120px]" title={call.accion}>{call.accion}</td>
                            <td className="py-1 text-right">{call.tokens.toLocaleString()}</td>
                            <td className="py-1 text-right text-primary font-bold">{call.costo}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

          </div>

          <div className="flex justify-end pt-md border-t border-outline-variant">
            <button
              type="submit"
              disabled={submitting}
              className="bg-primary hover:bg-primary-container text-on-primary font-label-md px-lg py-2.5 rounded-lg shadow transition-colors flex items-center gap-xs font-semibold text-xs"
            >
              <span className="material-symbols-outlined text-[18px]">save</span>
              {submitting ? 'Guardando...' : 'Guardar Parámetros IA'}
            </button>
          </div>
        </form>
      )}

      {/* TAB CONTENT: GESTIÓN DE ARCHIVO (ISO 9001) */}
      {activeTab === 'archivo' && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-lg">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-lg">
            
            {/* Tiempos de Retención */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-lg flex flex-col gap-md">
              <h3 className="font-headline-md text-headline-md text-on-background text-base font-semibold border-b border-outline-variant pb-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">calendar_today</span>
                Plazos de Retención Documental
              </h3>
              <p className="text-xs text-on-surface-variant -mt-2">
                Defina los plazos de conservación exigidos para garantizar que los documentos vigentes y obsoletos estén disponibles y legibles según auditorías.
              </p>
              <div className="space-y-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">
                    Retención en Archivo Activo / Vigente (años)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={archivoConfig.retencionActivoAnios}
                    onChange={(e) => setArchivoConfig({ ...archivoConfig, retencionActivoAnios: parseInt(e.target.value) || 0 })}
                    className="w-full bg-surface border border-outline-variant rounded-md px-sm py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px]"
                  />
                  <p className="text-[10px] text-outline mt-1">
                    Tiempo que el documento es operativo desde su fecha de vigencia.
                  </p>
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">
                    Retención en Archivo Inactivo / Muerto (años)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={archivoConfig.retencionMuertoAnios}
                    onChange={(e) => setArchivoConfig({ ...archivoConfig, retencionMuertoAnios: parseInt(e.target.value) || 0 })}
                    className="w-full bg-surface border border-outline-variant rounded-md px-sm py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px]"
                  />
                  <p className="text-[10px] text-outline mt-1">
                    Tiempo de conservación posterior a quedar obsoleto antes de su disposición final.
                  </p>
                </div>
              </div>
            </div>

            {/* Disposición Final */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-lg flex flex-col gap-md">
              <h3 className="font-headline-md text-headline-md text-on-background text-base font-semibold border-b border-outline-variant pb-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">delete_sweep</span>
                Disposición Final del Documento
              </h3>
              <p className="text-xs text-on-surface-variant -mt-2">
                Especifique el tratamiento final una vez concluidos los periodos de retención obligatorios.
              </p>
              <div className="space-y-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">
                    Método de Disposición
                  </label>
                  <select
                    value={archivoConfig.disposicionFinal}
                    onChange={(e) => setArchivoConfig({ ...archivoConfig, disposicionFinal: e.target.value as any })}
                    className="w-full bg-surface border border-outline-variant rounded-md px-sm py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px]"
                  >
                    <option value="destruccion">Destrucción Física Segura (Incineración / Triturado)</option>
                    <option value="conservacion_permanente">Conservación Permanente (Archivo de Calidad Histórico)</option>
                    <option value="digitalizacion">Digitalización Completa y Destrucción del Físico</option>
                    <option value="inactivacion">Inactivación Simple (Solo lectura digital permanente)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">
                    Método de Destrucción / Inactivación
                  </label>
                  <input
                    type="text"
                    value={archivoConfig.metodoDestruccion}
                    onChange={(e) => setArchivoConfig({ ...archivoConfig, metodoDestruccion: e.target.value })}
                    className="w-full bg-surface border border-outline-variant rounded-md px-sm py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px]"
                    placeholder="Ej. Trituración física cruzada o borrado digital criptográfico"
                  />
                </div>
                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={archivoConfig.requiereActaDestruccion}
                      onChange={(e) => setArchivoConfig({ ...archivoConfig, requiereActaDestruccion: e.target.checked })}
                      className="text-primary rounded focus:ring-primary h-4 w-4"
                    />
                    <span className="text-xs font-medium">Exigir Acta / Certificado de Destrucción Oficial</span>
                  </label>
                  <p className="text-[10px] text-outline ml-6 mt-1">
                    Requiere generar un documento de acta firmado por el Coordinador de Calidad e interventor.
                  </p>
                </div>
              </div>
            </div>

            {/* Control de Copias Controladas */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-lg flex flex-col gap-md">
              <h3 className="font-headline-md text-headline-md text-on-background text-base font-semibold border-b border-outline-variant pb-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">content_copy</span>
                Control de Copias Distribuidas
              </h3>
              <p className="text-xs text-on-surface-variant -mt-2">
                ISO 9001:2015 exige prevenir el uso no intencionado de información documentada obsoleta.
              </p>
              <div className="space-y-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">
                    Plazo de Recolección de Copias Distribuidas (días)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={archivoConfig.plazoRecoleccionCopiasDias}
                    onChange={(e) => setArchivoConfig({ ...archivoConfig, plazoRecoleccionCopiasDias: parseInt(e.target.value) || 0 })}
                    className="w-full bg-surface border border-outline-variant rounded-md px-sm py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px]"
                  />
                  <p className="text-[10px] text-outline mt-1">
                    Plazo límite para alertar, recuperar y destruir copias controladas (físicas o digitales descargadas) en posesión de los dueños de proceso una vez obsoleto.
                  </p>
                </div>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">
                    Responsable de Disposición y Auditoría de Archivo
                  </label>
                  <input
                    type="text"
                    value={archivoConfig.responsableDisposicion}
                    onChange={(e) => setArchivoConfig({ ...archivoConfig, responsableDisposicion: e.target.value })}
                    className="w-full bg-surface border border-outline-variant rounded-md px-sm py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none h-[40px]"
                    placeholder="Ej. Oficial de Control Documental / Coordinador SGC"
                  />
                </div>
              </div>
            </div>

            {/* Directrices y Políticas ISO 9001 */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-lg flex flex-col gap-md">
              <h3 className="font-headline-md text-headline-md text-on-background text-base font-semibold border-b border-outline-variant pb-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">gavel</span>
                Notas de Cumplimiento ISO 9001:2015
              </h3>
              <p className="text-xs text-on-surface-variant -mt-2">
                Directrices generales que se presentarán a auditores sobre el control y preservación de registros.
              </p>
              <div className="space-y-sm">
                <div>
                  <label className="block font-label-md text-label-md text-on-surface text-xs font-semibold mb-xs">
                    Observaciones y Políticas Generales
                  </label>
                  <textarea
                    rows={5}
                    value={archivoConfig.observacionesIso}
                    onChange={(e) => setArchivoConfig({ ...archivoConfig, observacionesIso: e.target.value })}
                    className="w-full bg-surface border border-outline-variant rounded-md p-sm text-xs focus:border-primary focus:ring-1 focus:ring-primary outline-none resize-y leading-5 font-mono"
                  />
                </div>
              </div>
            </div>

          </div>

          <div className="flex justify-end pt-md border-t border-outline-variant">
            <button
              type="submit"
              disabled={submitting}
              className="bg-primary hover:bg-primary-container text-on-primary font-label-md px-lg py-2.5 rounded-lg shadow transition-colors flex items-center gap-xs font-semibold text-xs"
            >
              <span className="material-symbols-outlined text-[18px]">save</span>
              {submitting ? 'Guardando...' : 'Guardar Parámetros de Archivo'}
            </button>
          </div>
        </form>
      )}

      {/* MODAL: AGREGAR / EDITAR ETAPA */}
      {showStageModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[999] p-md backdrop-blur-sm">
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-2xl p-lg max-w-md w-full animate-zoom-in font-sans">
            {/* Header */}
            <div className="flex justify-between items-center border-b border-outline-variant pb-md mb-md">
              <h3 className="font-headline-md text-headline-md text-on-surface flex items-center gap-xs font-semibold text-lg">
                <span className="material-symbols-outlined text-primary">edit_note</span>
                {showStageModal.id ? 'Editar Etapa de Aprobación' : 'Agregar Etapa de Aprobación'}
              </h3>
              <button 
                onClick={() => setShowStageModal(null)} 
                className="text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Content Form */}
            <div className="space-y-md">
              <div className="flex flex-col gap-xs">
                <label className="text-xs font-semibold text-on-surface">Nombre de la Etapa *</label>
                <input
                  type="text"
                  required
                  value={showStageModal.nombre}
                  onChange={(e) => setShowStageModal({ ...showStageModal, nombre: e.target.value })}
                  placeholder="Ej: Actualizó o Socializó"
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm h-[40px] focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                  autoFocus
                />
              </div>
              <div className="flex flex-col gap-xs">
                <label className="text-xs font-semibold text-on-surface">Campos Requeridos *</label>
                <input
                  type="text"
                  required
                  value={showStageModal.campos}
                  onChange={(e) => setShowStageModal({ ...showStageModal, campos: e.target.value })}
                  placeholder="Ej: Nombre, Cargo, Fecha, Firma"
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm h-[40px] focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
              <div className="flex flex-col gap-xs">
                <label className="text-xs font-semibold text-on-surface">Nota o Condición Especial (Opcional)</label>
                <input
                  type="text"
                  value={showStageModal.nota}
                  onChange={(e) => setShowStageModal({ ...showStageModal, nota: e.target.value })}
                  placeholder="Ej: No aplica en primera versión"
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm h-[40px] focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex justify-end gap-sm pt-md border-t border-outline-variant mt-lg">
              <button
                type="button"
                onClick={() => setShowStageModal(null)}
                className="px-lg py-2 rounded-lg border border-outline text-on-surface hover:bg-surface-container-high transition-colors font-label-md text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!showStageModal.nombre.trim() || !showStageModal.campos.trim()}
                onClick={() => {
                  setEtapas(prev => {
                    let updated;
                    if (showStageModal.id) {
                      // Edit mode
                      updated = prev.map(item => item.id === showStageModal.id ? { 
                        ...item, 
                        nombre: showStageModal.nombre.trim(), 
                        campos: showStageModal.campos.trim(),
                        nota: showStageModal.nota.trim() || undefined
                      } : item);
                    } else {
                      // Create mode
                      const newEtapa: EtapaAprobacion = {
                        id: Date.now().toString(),
                        nombre: showStageModal.nombre.trim(),
                        campos: showStageModal.campos.trim(),
                        nota: showStageModal.nota.trim() || undefined
                      };
                      updated = [...prev, newEtapa];
                    }
                    localStorage.setItem('gestor_documental_etapas', JSON.stringify(updated));
                    return updated;
                  });
                  setShowStageModal(null);
                }}
                className="px-lg py-2 bg-primary text-on-primary hover:opacity-90 rounded-lg transition-colors font-label-md text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                Guardar Etapa
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

