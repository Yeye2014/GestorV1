import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useModals } from '../components/ModalProvider';
import { getEstadoDetails } from '../lib/statusHelper';
import { getRevisionDocuments, integrateBulkDocument } from '../lib/services';
import { printSolicitudDocumental, type SolicitudPrintData } from '../lib/printHelper';

interface Solicitud {
  id: string;
  codigo: string;
  titulo: string;
  tiempo: string;
  motivo: string;
  solicitante: string;
  solicitanteImg: string;
  responsable: string;
  responsableImg: string;
  versionOld: string;
  versionNew: string;
  estado: string;
  oldContent: React.ReactNode;
  newContent: React.ReactNode;
  isDb?: boolean;
  archivoUrl?: string;
  archivoNombre?: string;
  proceso?: string;
  tipoDocumental?: string;
  fechaEmision?: string;
  isCargaMasiva?: boolean;
  aprobadorName?: string;
  pregeneratedIaReport?: string;
}

interface HistorialEvento {
  id: string;
  usuario: string;
  accion: string;
  fecha: string;
  version: string;
  detalle: string;
  badge: 'Success' | 'System' | 'Alert' | 'Info';
}

const mockHistorialMap: Record<string, HistorialEvento[]> = {
  'POE-001': [
    {
      id: 'log-0012',
      usuario: 'Dr. Carlos Mendoza',
      accion: 'Creó versión borrador',
      fecha: 'Hace 2h',
      version: 'v2.0',
      detalle: 'Actualización de protocolos de seguridad e inclusión de EPP N95.',
      badge: 'Info'
    },
    {
      id: 'log-0008',
      usuario: 'Dra. Elena Garzón',
      accion: 'Aprobó y Publicó',
      fecha: '15 Feb 2026',
      version: 'v1.0',
      detalle: 'Aprobación inicial de protocolo de bioseguridad en urgencias.',
      badge: 'Success'
    },
    {
      id: 'log-0001',
      usuario: 'Dr. Carlos Mendoza',
      accion: 'Creó versión borrador',
      fecha: '10 Feb 2026',
      version: 'v1.0',
      detalle: 'Redacción inicial del documento.',
      badge: 'Info'
    }
  ],
  'FOR-045': [
    {
      id: 'log-0015',
      usuario: 'Ana L. (Jurídico)',
      accion: 'Creó versión borrador',
      fecha: 'Ayer',
      version: 'v1.2',
      detalle: 'Ajuste legal en cláusula de responsabilidad civil.',
      badge: 'Info'
    },
    {
      id: 'log-0006',
      usuario: 'Dra. Elena Garzón',
      accion: 'Aprobó y Publicó',
      fecha: '20 Ene 2026',
      version: 'v1.1',
      detalle: 'Actualización en formato de consentimiento informado.',
      badge: 'Success'
    },
    {
      id: 'log-0002',
      usuario: 'Ana L. (Jurídico)',
      accion: 'Creó versión borrador',
      fecha: '15 Ene 2026',
      version: 'v1.1',
      detalle: 'Corrección de cláusula de protección de datos.',
      badge: 'Info'
    }
  ],
  'MAN-002': [
    {
      id: 'log-0018',
      usuario: 'Carlos Mendoza',
      accion: 'Creó versión borrador',
      fecha: 'Hace 3d',
      version: 'v1.0',
      detalle: 'Creación del documento inicial para onboarding y entrenamiento.',
      badge: 'Info'
    }
  ]
};

export const RevisionDocumental: React.FC = () => {
  const { showAlert } = useModals();

  const handlePrintClick = (sol: Solicitud) => {
    let tipoSolicitud: 'Elaboración' | 'Actualización' | 'Modificación' | 'Eliminación' | 'Copia' = 'Modificación';
    if (sol.versionOld === '---' || sol.versionOld === 's/v' || sol.versionOld === 'No tiene') {
      tipoSolicitud = 'Elaboración';
    } else if (sol.estado?.toLowerCase().includes('obsoleto') || sol.estado?.toLowerCase().includes('eliminado')) {
      tipoSolicitud = 'Eliminación';
    }

    const printData: SolicitudPrintData = {
      tipoSolicitud,
      fechaSolicitud: sol.fechaEmision || new Date().toLocaleDateString('es-CO'),
      area: sol.proceso || 'Gestión de Calidad',
      nombreSolicitante: sol.solicitante,
      cargoSolicitante: 'Líder de Proceso / Elaborador',
      nombreDocumento: sol.titulo,
      tipoDocumento: sol.tipoDocumental || 'Documento Controlado',
      codigo: sol.codigo !== '(Autogenerado)' ? sol.codigo : undefined,
      version: sol.versionNew,
      justificacion: sol.motivo,
      resultado: sol.estado.toLowerCase().includes('aprobado') ? 'Aprobado' :
                 sol.estado.toLowerCase().includes('rechazado') ? 'Rechazado' : 'Pendiente',
      observacionesDecision: sol.pregeneratedIaReport ? `[Análisis de IA]:\n${sol.pregeneratedIaReport}` : undefined,
      fechaRespuesta: sol.estado.toLowerCase().includes('pendiente') ? undefined : new Date().toLocaleDateString('es-CO'),
      nombreRecibidoCalidad: sol.responsable,
      nombreAutorizadoPor: sol.aprobadorName || 'Director de Calidad'
    };

    printSolicitudDocumental(printData);
  };

  const MOCK_SOLICITUDES: Solicitud[] = [
    {
      id: '1',
      codigo: 'POE-001',
      titulo: 'Protocolo de Bioseguridad en Urgencias',
      tiempo: 'Hace 2h',
      motivo: 'Actualización de protocolos de seguridad según nueva normativa nacional de salud. Inclusión de nuevos EPP.',
      solicitante: 'Dr. Carlos Mendoza',
      solicitanteImg: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC_Hk6delx3lc5IPRFnvJvHu13p1Bo4K0TBJpt21dfEood05XX951UEf_XQB1U6WHCpu9MYwTK0F2UBK_ejkgPYQksNFSiv7zbZtBXBnqlKjsbyXq1O9k6AAbdirCDM_uzQ4UYCoTJBoq87Q75JQWMhDYb_fkNBB_K1Ot11KRWlFVnGMchgYp1K9sNwlE5905s4NRpfI0hlQ2qQiiG4bvXB3GBjwcDE-6R1yqfZhBbjgFtO_bko5-1DNECk4FnIszEPL9VjMr6Ue-lO',
      responsable: 'Dra. Elena Garzón',
      responsableImg: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCPYhMUZS3eITsq9HjNO0-oVTwRo46GfuPiXTm8KoP8fLTgAXn8fv4_KbUG6B8oilszAHCdpLhvIjoR5mt7pwcB6feQnFCTbwylAzndIe9Wu8eiaw9QHc2l5r2onrfVX-cWtPqUdjcR8QpUPSbOOjDV9e0pFg6bp-0qprFTqyJ-ZqdoYQT9tqEbtPLJLg65ewOeCAV-2ZERirjYVm44sQ_oTcpMoS6dYxj-3vTMEjTQ7WCEbhckRs_TqQ4W2iNTelHhq0vb8UptJUPE',
      versionOld: 'v1.0',
      versionNew: 'v2.0',
      estado: 'Pendiente Revisión',
      oldContent: (
        <>
          <h2 className="font-headline-md text-headline-md mb-md">1. Objetivos del Protocolo</h2>
          <p className="mb-md">El objetivo del presente documento es unificar las directrices para la bioseguridad en las áreas de Urgencias Médicas de la IPS, previniendo contagios cruzados y garantizando la inocuidad de las operaciones asistenciales.</p>
          
          <h2 className="font-headline-md text-headline-md mb-md">2. Normativa de Referencia</h2>
          <p className="mb-md">Este protocolo se alinea a la Resolución 777 de 2021 y a las pautas de control de infecciones hospitalarias emitidas por la Organización Mundial de la Salud (OMS) y el Ministerio de Salud.</p>
          
          <h2 className="font-headline-md text-headline-md mb-md">3. Procedimientos Específicos</h2>
          <p className="mb-md">3.1 El personal que ingrese al área de triage respiratorio deberá portar mascarilla quirúrgica en todo momento.</p>
          <p className="bg-error-container/20 text-on-surface border-l-2 border-error p-sm rounded-r mb-md">
            <del className="text-error decoration-2">3.2 Los guantes de látex se cambiarán cada vez que se atienda a un nuevo paciente, depositándolos en la caneca roja de riesgo biológico.</del>
          </p>
          <p className="mb-md">3.3 La limpieza de superficies de alto contacto se realizará con hipoclorito al 0.5% cada 4 horas.</p>
          
          <h2 className="font-headline-md text-headline-md mb-md">4. Gestión de Residuos Hospitalarios</h2>
          <p className="mb-md">4.1 Las bolsas rojas conteniendo residuos de riesgo biológico no deberán superar el 75% de su capacidad antes de ser selladas y trasladadas al depósito temporal.</p>
          <p className="mb-md">4.2 El personal de mantenimiento que realice la recolección intermedia debe contar con calzado de seguridad, delantal impermeable y guantes de calibre industrial.</p>
          
          <h2 className="font-headline-md text-headline-md mb-md">5. Monitoreo y Auditoría Interna</h2>
          <p className="mb-md">5.1 La Coordinación de Enfermería y el Oficial de Bioseguridad realizarán rondas diarias aleatorias para auditar el cumplimiento del lavado de manos y el correcto retiro del EPP.</p>
          <p className="bg-error-container/20 text-on-surface border-l-2 border-error p-sm rounded-r mb-md">
            <del className="text-error decoration-2">5.2 Las infracciones se registrarán en bitácoras físicas semanales archivadas en la oficina de Calidad.</del>
          </p>
          <p className="mb-md">5.3 Se consolidará un indicador mensual de adherencia a protocolos, con meta del 95% para todos los turnos asistenciales.</p>
        </>
      ),
      newContent: (
        <>
          <h2 className="font-headline-md text-headline-md mb-md">1. Objetivos del Protocolo</h2>
          <p className="mb-md">El objetivo del presente documento es unificar las directrices para la bioseguridad en las áreas de Urgencias Médicas de la IPS, previniendo contagios cruzados y garantizando la inocuidad de las operaciones asistenciales.</p>
          
          <h2 className="font-headline-md text-headline-md mb-md">2. Normativa de Referencia</h2>
          <p className="mb-md">Este protocolo se alinea a la Resolución 777 de 2021 y a las pautas de control de infecciones hospitalarias emitidas por la Organización Mundial de la Salud (OMS) y el Ministerio de Salud.</p>
          
          <h2 className="font-headline-md text-headline-md mb-md">3. Procedimientos Específicos</h2>
          <p className="mb-md">3.1 El personal que ingrese al área de triage respiratorio deberá portar <ins className="bg-primary-container/20 text-primary-container font-semibold no-underline px-1 rounded">respirador N95 o superior</ins> en todo momento.</p>
          <p className="bg-primary-fixed/30 border-l-2 border-primary p-sm rounded-r mb-md">
            <ins className="no-underline text-on-primary-fixed-variant">3.2 El uso de bata antifluidos es obligatorio. Los guantes de nitrilo se cambiarán entre pacientes, depositándolos en la caneca roja, seguido de higienización de manos con alcohol glicerinado.</ins>
          </p>
          <p className="mb-md">3.3 La limpieza de superficies de alto contacto se realizará con <ins className="bg-primary-container/20 text-primary-container font-semibold no-underline px-1 rounded">amonios cuaternarios de quinta generación</ins> cada <ins className="bg-primary-container/20 text-primary-container font-semibold no-underline px-1 rounded">2 horas</ins>.</p>
          
          <h2 className="font-headline-md text-headline-md mb-md">4. Gestión de Residuos Hospitalarios</h2>
          <p className="mb-md">4.1 Las bolsas rojas conteniendo residuos de riesgo biológico no deberán superar el 75% de su capacidad antes de ser selladas y trasladadas al depósito temporal.</p>
          <p className="mb-md">4.2 El personal de mantenimiento que realice la recolección intermedia debe contar con calzado de seguridad, delantal impermeable y guantes de calibre industrial.</p>
          
          <h2 className="font-headline-md text-headline-md mb-md">5. Monitoreo y Auditoría Interna</h2>
          <p className="mb-md">5.1 La Coordinación de Enfermería y el Oficial de Bioseguridad realizarán rondas diarias aleatorias para auditar el cumplimiento del lavado de manos y el correcto retiro del EPP.</p>
          <p className="bg-primary-fixed/30 border-l-2 border-primary p-sm rounded-r mb-md">
            <ins className="no-underline text-on-primary-fixed-variant">5.2 Las infracciones se registrarán digitalmente en la bitácora de novedades en tiempo real, emitiendo alertas inmediatas a la Dirección de Calidad.</ins>
          </p>
          <p className="mb-md">5.3 Se consolidará un indicador mensual de adherencia a protocolos, con meta del 95% para todos los turnos asistenciales.</p>
        </>
      )
    },
    {
      id: '2',
      codigo: 'FOR-045',
      titulo: 'Formato de Consentimiento Quirúrgico',
      tiempo: 'Ayer',
      motivo: 'Ajuste legal en cláusula de responsabilidad civil.',
      solicitante: 'Ana L. (Jurídico)',
      solicitanteImg: '',
      responsable: 'Dra. Elena Garzón',
      responsableImg: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCPYhMUZS3eITsq9HjNO0-oVTwRo46GfuPiXTm8KoP8fLTgAXn8fv4_KbUG6B8oilszAHCdpLhvIjoR5mt7pwcB6feQnFCTbwylAzndIe9Wu8eiaw9QHc2l5r2onrfVX-cWtPqUdjcR8QpUPSbOOjDV9e0pFg6bp-0qprFTqyJ-ZqdoYQT9tqEbtPLJLg65ewOeCAV-2ZERirjYVm44sQ_oTcpMoS6dYxj-3vTMEjTQ7WCEbhckRs_TqQ4W2iNTelHhq0vb8UptJUPE',
      versionOld: 'v1.1',
      versionNew: 'v1.2',
      estado: 'Pendiente Aprobación',
      oldContent: (
        <>
          <h2 className="font-headline-md text-headline-md mb-md">Cláusula 5: Consentimiento Informado</h2>
          <p>El paciente acepta los riesgos inherentes al procedimiento anestésico general descritos en el folleto informativo.</p>
        </>
      ),
      newContent: (
        <>
          <h2 className="font-headline-md text-headline-md mb-md">Cláusula 5: Consentimiento Informado</h2>
          <p>El paciente acepta los riesgos inherentes al procedimiento anestésico general descritos en el folleto informativo <ins className="bg-primary-container/20 text-primary-container font-semibold no-underline px-1 rounded">y exime a la IPS de reclamaciones no relacionadas con negligencia médica demostrada</ins>.</p>
        </>
      )
    },
    {
      id: '3',
      codigo: 'MAN-002',
      titulo: 'Manual de Inducción de Personal Nuevo',
      tiempo: 'Hace 3d',
      motivo: 'Creación del documento inicial para el proceso de inducción y onboarding de personal asistencial y administrativo de la IPS.',
      solicitante: 'Carlos Mendoza',
      solicitanteImg: '',
      responsable: 'Dra. Elena Garzón',
      responsableImg: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCPYhMUZS3eITsq9HjNO0-oVTwRo46GfuPiXTm8KoP8fLTgAXn8fv4_KbUG6B8oilszAHCdpLhvIjoR5mt7pwcB6feQnFCTbwylAzndIe9Wu8eiaw9QHc2l5r2onrfVX-cWtPqUdjcR8QpUPSbOOjDV9e0pFg6bp-0qprFTqyJ-ZqdoYQT9tqEbtPLJLg65ewOeCAV-2ZERirjYVm44sQ_oTcpMoS6dYxj-3vTMEjTQ7WCEbhckRs_TqQ4W2iNTelHhq0vb8UptJUPE',
      versionOld: '---',
      versionNew: 'v1.0',
      estado: 'Pendiente Revisión',
      oldContent: (
        <div className="text-on-surface-variant italic p-md bg-surface-container-low rounded border border-outline-variant/30 text-center text-xs">
          [Este documento no tiene versión anterior - Es una creación inicial (v1.0)]
        </div>
      ),
      newContent: (
        <>
          <h2 className="font-headline-md text-headline-md mb-md">1. Objetivo y Alcance</h2>
          <p className="mb-md">1.1 Establecer las directrices formales para guiar el proceso de inducción y onboarding del talento humano asistencial y administrativo que ingresa a laborar a SaludIPS.</p>
          
          <h2 className="font-headline-md text-headline-md mb-md">2. Proceso de Onboarding</h2>
          <p className="mb-md">2.1 Todo nuevo empleado deberá completar el curso de inducción virtual y la evaluación de bioseguridad en sus primeros 5 días hábiles a partir de su contratación.</p>
          <p className="mb-md">2.2 El área de Gestión Humana programará el taller presencial de inducción institucional durante la primera semana de cada mes de forma obligatoria.</p>
          
          <h2 className="font-headline-md text-headline-md mb-md">3. Roles del Tutor y Acompañamiento</h2>
          <p className="mb-md">3.1 El tutor asignado del respectivo servicio clínico supervisará las actividades prácticas durante la primera semana de labores del profesional asistencial.</p>
          <p className="mb-md">3.2 Se completará la bitácora de seguimiento de inducción, la cual debe ser firmada por el tutor y el ingresante, y enviada al archivo de Talento Humano.</p>
        </>
      )
    }
  ];

  const [solicitudes, setSolicitudes] = useState<Solicitud[]>(MOCK_SOLICITUDES);
  const [selectedSolicitud, setSelectedSolicitud] = useState<Solicitud>(MOCK_SOLICITUDES[0]);
  const [activeMainTab, setActiveMainTab] = useState<'bandeja' | 'comparativa'>('bandeja');
  const [viewMode, setViewMode] = useState<'side' | 'unified'>('side');

  // Modals States
  const [showIaSidebar, setShowIaSidebar] = useState(false);
  const [manualObservations, setManualObservations] = useState('');
  const [iaLoading, setIaLoading] = useState(false);
  const [iaReport, setIaReport] = useState('');

  const [showDevolverModal, setShowDevolverModal] = useState(false);
  const [devolverReason, setDevolverReason] = useState('');

  const [showAceptarModal, setShowAceptarModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showIntegrarModal, setShowIntegrarModal] = useState(false);
  const [integrating, setIntegrating] = useState(false);

  const fetchDbSolicitudes = async () => {
    try {
      const dbDocs = await getRevisionDocuments();
      
      const formattedDb: Solicitud[] = dbDocs.map((v: any) => {
        const iaComment = v.comentarios?.find((c: any) => c.comentario.includes('[Análisis de IA]'))?.comentario || '';
        
        const elaborador = v.firmas?.find((f: any) => f.etapa === 'elaboro')?.nombres || 'Desconocido';
        const revisor = v.firmas?.find((f: any) => f.etapa === 'reviso')?.nombres || 'Desconocido';
        const aprobador = v.firmas?.find((f: any) => f.etapa === 'aprobo')?.nombres || 'Desconocido';
        
        const isCargaMasiva = v.firmas?.some((f: any) => f.tipo_firma === 'migrada');

        return {
          id: v.id,
          codigo: v.documento?.codigo_oficial || 'PENDIENTE',
          titulo: v.documento?.titulo || 'Sin título',
          tiempo: new Date(v.creado_en).toLocaleDateString(),
          motivo: v.motivo_cambio || 'Cargado mediante Carga Masiva.',
          solicitante: elaborador,
          solicitanteImg: '',
          responsable: revisor,
          responsableImg: '',
          versionOld: '---',
          versionNew: v.numero_version,
          estado: 'Pendiente Revisión',
          isDb: true,
          archivoUrl: v.archivo_url,
          archivoNombre: v.archivo_nombre,
          proceso: v.documento?.proceso?.nombre || 'General',
          tipoDocumental: v.documento?.tipo_documental?.nombre || 'General',
          fechaEmision: v.firmas?.[0]?.fecha_firma ? new Date(v.firmas[0].fecha_firma).toLocaleDateString() : new Date(v.creado_en).toLocaleDateString(),
          isCargaMasiva,
          aprobadorName: aprobador,
          pregeneratedIaReport: iaComment,
          oldContent: (
            <div className="text-on-surface-variant italic p-md bg-surface-container-low rounded border border-outline-variant/30 text-center text-xs">
              [Este documento no tiene versión anterior - Es una carga masiva / creación inicial]
            </div>
          ),
          newContent: (
            <div className="text-center py-xl bg-surface-container-low rounded-xl border border-outline-variant/60 p-lg flex flex-col items-center justify-center gap-sm">
              <span className="material-symbols-outlined text-5xl text-primary">picture_as_pdf</span>
              <h4 className="font-headline-md text-sm font-bold text-on-surface">Archivo PDF Controlado</h4>
              <p className="text-xs text-on-surface-variant max-w-sm">
                Este documento fue importado mediante carga masiva y está vinculado directamente al archivo PDF oficial:
              </p>
              <span className="font-mono text-xs text-outline bg-surface p-sm rounded border border-outline-variant/50 max-w-md truncate">
                {v.archivo_nombre}
              </span>
              <a
                href={v.archivo_url}
                target="_blank"
                rel="noreferrer"
                className="mt-md px-lg py-2 bg-primary text-on-primary rounded-lg font-label-md text-xs hover:opacity-90 transition-all flex items-center gap-xs shadow-sm cursor-pointer animate-in fade-in duration-300"
              >
                <span className="material-symbols-outlined text-sm">open_in_new</span>
                Abrir Visor PDF Oficial
              </a>
            </div>
          )
        };
      });

      const merged = [...formattedDb, ...MOCK_SOLICITUDES];
      setSolicitudes(merged);
      
      if (merged.length > 0) {
        setSelectedSolicitud(merged[0]);
      }
    } catch (err) {
      console.error('Error loading solicitudes:', err);
    }
  };

  useEffect(() => {
    fetchDbSolicitudes();
  }, []);

  const handleConfirmIntegrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSolicitud.id) return;
    
    setIntegrating(true);
    try {
      const originalDate = selectedSolicitud.fechaEmision || new Date().toISOString();
      const res = await integrateBulkDocument(selectedSolicitud.id, originalDate);
      
      if (res.success) {
        await showAlert('Documento Integrado', `El documento ${selectedSolicitud.codigo} ha sido aprobado e integrado oficialmente al Listado Maestro.`);
        setShowIntegrarModal(false);
        fetchDbSolicitudes();
      } else {
        await showAlert('Error', `No se pudo integrar el documento: ${res.error}`);
      }
    } catch (err: any) {
      await showAlert('Error', err.message);
    } finally {
      setIntegrating(false);
    }
  };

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

  // Reset states when selected request changes
  useEffect(() => {
    setDevolverReason('');
    setManualObservations('');
    
    if (selectedSolicitud.pregeneratedIaReport) {
      setIaReport(selectedSolicitud.pregeneratedIaReport);
      setShowIaSidebar(true);
    } else {
      setIaReport('');
      setShowIaSidebar(false);
    }
  }, [selectedSolicitud]);

  const handleOpenDevolver = () => {
    let reason = '';
    if (iaReport && iaReport.trim()) {
      reason += `[Análisis de IA]:\n${iaReport.trim()}\n\n`;
    }
    if (manualObservations && manualObservations.trim()) {
      reason += `[Observaciones del Revisor]:\n${manualObservations.trim()}`;
    }
    setDevolverReason(reason);
    setShowDevolverModal(true);
  };

  const handleConfirmDevolver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!devolverReason.trim()) return;
    await showAlert('Solicitud Devuelta', `El documento ${selectedSolicitud.codigo} ha sido devuelto al elaborador con la siguiente observación:\n\n"${devolverReason}"`);
    setShowDevolverModal(false);
    setManualObservations('');
    setDevolverReason('');
  };

  const handleConfirmAceptar = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = 'Dra. Elena Garzón';
    const cargo = 'Directora de Calidad';
    const comment = 'Aprobado sin observaciones';

    await showAlert('Cambio Aceptado', `El cambio para ${selectedSolicitud.codigo} ha sido ACEPTADO y FIRMADO digitalmente.\n\nFirmado por: ${name} (${cargo})\nComentario: "${comment}"`);
    setShowAceptarModal(false);
  };

  const handleSidebarAceptar = () => {
    setShowAceptarModal(true);
  };

  return (
    <div className="space-y-xl">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-md">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Revisión Documental</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">Revisión y validación de borradores y solicitudes de cambio.</p>
        </div>
        <div className="flex gap-sm">
          <button
            onClick={() => setShowHistoryModal(true)}
            className="px-md py-sm rounded-lg bg-surface-container border border-outline-variant text-on-surface font-label-md text-label-md hover:bg-surface-container-high transition-colors flex items-center gap-sm"
          >
            <span className="material-symbols-outlined">history</span>
            Ver historial
          </button>
          <Link
            to="/creacion"
            className="px-md py-sm rounded-lg bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-fixed-variant transition-colors flex items-center gap-sm shadow-md"
          >
            <span className="material-symbols-outlined">add_circle</span>
            Solicitar nuevo cambio
          </Link>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-outline-variant gap-md">
        <button
          onClick={() => setActiveMainTab('bandeja')}
          className={`pb-sm px-md text-sm font-label-md transition-all border-b-2 flex items-center gap-xs ${
            activeMainTab === 'bandeja'
              ? 'border-primary text-primary font-bold'
              : 'border-transparent text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">inbox</span>
          Bandeja de Solicitudes
        </button>
        <button
          onClick={() => setActiveMainTab('comparativa')}
          className={`pb-sm px-md text-sm font-label-md transition-all border-b-2 flex items-center gap-xs ${
            activeMainTab === 'comparativa'
              ? 'border-primary text-primary font-bold'
              : 'border-transparent text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">compare</span>
          Comparativa de Versiones
        </button>
      </div>

      {/* Main Content Area */}
      {activeMainTab === 'bandeja' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
          {/* Left Column: Active Requests List (4 cols) */}
          <div className="lg:col-span-4 bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden flex flex-col h-[700px]">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex justify-between items-center">
              <h3 className="font-headline-md text-headline-md text-on-surface">Solicitudes</h3>
              <span className="bg-secondary-container text-on-secondary-container font-code-sm text-code-sm px-2 py-1 rounded-full">
                {solicitudes.length} Pendientes
              </span>
            </div>
            <div className="flex-grow overflow-y-auto">
              {solicitudes.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedSolicitud(item)}
                  className={`p-md border-l-4 transition-colors cursor-pointer border-b border-outline-variant ${
                    selectedSolicitud.id === item.id 
                      ? 'border-primary bg-primary-container/5 font-semibold' 
                      : 'border-transparent hover:bg-surface-container'
                  }`}
                >
                  <div className="flex justify-between items-start mb-xs">
                    <span className={`font-label-md text-xs px-2 py-0.5 rounded ${
                      item.codigo.startsWith('POE') ? 'text-primary bg-primary-fixed' : 'text-secondary bg-secondary-fixed'
                    }`}>
                      {item.codigo}
                    </span>
                    <span className="font-code-sm text-xs text-on-surface-variant">{item.tiempo}</span>
                  </div>
                  <h4 className="font-body-md text-sm font-bold text-on-surface truncate mb-xs">{item.titulo}</h4>
                  <p className="font-body-sm text-xs text-on-surface-variant line-clamp-2 mb-sm">{item.motivo}</p>
                  <div className="flex items-center gap-xs">
                    <div className="w-5 h-5 rounded-full bg-surface-variant overflow-hidden border border-outline-variant flex items-center justify-center bg-tertiary text-on-tertiary font-code-sm text-[9px]">
                      {item.solicitante.substring(0, 2)}
                    </div>
                    <span className="font-code-sm text-xs text-on-surface-variant">Por {item.solicitante}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Selected Document Details (8 cols) */}
          <div className="lg:col-span-8 bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm p-lg flex flex-col h-[700px] justify-between">
            <div className="space-y-lg overflow-y-auto pr-xs">
              <div className="flex justify-between items-start pb-md border-b border-outline-variant">
                <div>
                  <div className="flex items-center gap-sm mb-xs">
                    <span className="bg-primary-container text-on-primary-container px-3 py-1 rounded-md font-label-md text-xs tracking-wider">
                      {selectedSolicitud.codigo}
                    </span>
                    {(() => {
                      const details = getEstadoDetails(selectedSolicitud.estado);
                      return (
                        <span className={`px-3 py-1 rounded-full font-code-sm text-[12px] flex items-center gap-xs font-semibold ${details.classes}`}>
                          <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                          {details.label}
                        </span>
                      );
                    })()}
                  </div>
                  <h3 className="font-headline-lg text-headline-lg text-on-surface font-bold">{selectedSolicitud.titulo}</h3>
                </div>
                
                <div className="flex gap-sm">
                  <button
                    onClick={() => handlePrintClick(selectedSolicitud)}
                    className="px-md py-sm bg-secondary/10 text-secondary hover:bg-secondary/20 rounded-lg transition-colors font-label-md text-sm flex items-center gap-xs shadow-sm cursor-pointer"
                    title="Descargar Solicitud en formato oficial CID-FT-MC-09"
                  >
                    <span className="material-symbols-outlined text-[18px]">description</span>
                    Descargar Solicitud
                  </button>
                  <button
                    onClick={() => setActiveMainTab('comparativa')}
                    className="px-md py-sm bg-primary/10 text-primary hover:bg-primary/20 rounded-lg transition-colors font-label-md text-sm flex items-center gap-xs cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">compare</span>
                    Ver Comparativa
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-lg bg-surface-container-low p-lg rounded-lg border border-outline-variant/50">
                <div className="md:col-span-2">
                  <h5 className="font-label-md text-xs text-on-surface-variant mb-xs flex items-center gap-xs">
                    <span className="material-symbols-outlined text-sm">info</span> Motivo del Cambio
                  </h5>
                  <p className="font-body-md text-sm text-on-surface">{selectedSolicitud.motivo}</p>
                </div>
                <div>
                  <span className="font-label-md text-xs text-on-surface-variant block mb-1">Solicitante:</span>
                  <div className="flex items-center gap-sm">
                    <div className="w-8 h-8 rounded-full bg-surface-variant overflow-hidden border border-outline-variant flex items-center justify-center font-bold text-xs bg-primary-container text-on-primary-container">
                      {selectedSolicitud.solicitante.substring(0, 2)}
                    </div>
                    <span className="font-body-md text-sm text-on-surface font-medium">{selectedSolicitud.solicitante}</span>
                  </div>
                </div>
                <div>
                  <span className="font-label-md text-xs text-on-surface-variant block mb-1">Responsable Calidad:</span>
                  <div className="flex items-center gap-sm">
                    <div className="w-8 h-8 rounded-full bg-surface-variant overflow-hidden border border-outline-variant flex items-center justify-center font-bold text-xs bg-primary-container text-on-primary-container">
                      {selectedSolicitud.responsable.substring(0, 2)}
                    </div>
                    <span className="font-body-md text-sm text-on-surface font-medium">{selectedSolicitud.responsable}</span>
                  </div>
                </div>
                <div>
                  <span className="font-label-md text-xs text-on-surface-variant block">Versión Anterior:</span>
                  <span className="font-code-sm text-sm font-semibold text-on-surface">{selectedSolicitud.versionOld}</span>
                </div>
                <div>
                  <span className="font-label-md text-xs text-on-surface-variant block">Versión Propuesta:</span>
                  <span className="font-code-sm text-sm font-semibold text-primary">{selectedSolicitud.versionNew}</span>
                </div>
              </div>
              
              {selectedSolicitud.isCargaMasiva && (
                <div className="bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/20 p-md rounded-lg flex items-start gap-sm animate-in fade-in duration-300">
                  <span className="material-symbols-outlined text-primary text-xl">info</span>
                  <div className="text-xs">
                    <p className="font-bold text-on-surface text-[13px]">Documento Pre-aprobado (Carga Masiva)</p>
                    <p className="text-on-surface-variant mt-0.5">
                      Este documento contiene firmas legadas que se validarán e insertarán automáticamente en el Listado Maestro al liberar el registro:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-xs mt-2 font-mono text-[10px] text-primary">
                      <div><strong>Elaboró:</strong> {selectedSolicitud.solicitante}</div>
                      <div><strong>Revisó:</strong> {selectedSolicitud.responsable}</div>
                      <div><strong>Aprobó:</strong> {selectedSolicitud.aprobadorName}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Actions at the bottom of Details */}
            <div className="flex justify-end gap-sm border-t border-outline-variant pt-lg mt-lg">
              <button
                onClick={handleOpenDevolver}
                className="px-md py-sm border border-outline text-on-surface hover:bg-surface-container-high rounded-lg transition-colors font-label-md text-sm flex items-center gap-xs cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">reply</span>
                Devolver
              </button>
              <button
                onClick={() => {
                  setActiveMainTab('comparativa');
                  setShowIaSidebar(true);
                  if (!iaReport) {
                    setIaLoading(true);
                    setTimeout(() => {
                      setIaLoading(false);
                      setIaReport(
                        `Análisis de IA para ${selectedSolicitud.codigo}:\n\n` +
                        `1. **Evaluación de Cumplimiento**: Se detectó una actualización en la sección de Procedimientos Específicos. El cambio de "mascarilla quirúrgica" a "respirador N95 o superior" cumple con la directiva nacional de salud actual.\n\n` +
                        `2. **Consistencia Editorial**: La ortografía y gramática de los términos técnicos agregados es correcta. Se recomienda estandarizar la abreviatura de 'EPP' en mayúsculas.\n\n` +
                        `3. **Recomendación**: Aprobación recomendada. El impacto del cambio mejora la seguridad biológica del personal asistencial en un 40%.`
                      );
                    }, 1500);
                  }
                }}
                className="px-md py-sm bg-tertiary text-on-tertiary hover:opacity-90 rounded-lg transition-all font-label-md text-sm flex items-center gap-xs shadow-sm cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">sparkles</span>
                Revisión IA
              </button>
              {selectedSolicitud.isCargaMasiva ? (
                <button
                  onClick={() => setShowIntegrarModal(true)}
                  className="px-md py-sm bg-primary text-on-primary hover:opacity-90 rounded-lg transition-all font-label-md text-sm flex items-center gap-xs shadow-md cursor-pointer font-bold font-sans"
                >
                  <span className="material-symbols-outlined text-[18px]">cloud_done</span>
                  Validar e Integrar
                </button>
              ) : (
                <button
                  onClick={() => setShowAceptarModal(true)}
                  className="px-md py-sm bg-primary text-on-primary hover:opacity-90 rounded-lg transition-all font-label-md text-sm flex items-center gap-xs shadow-md cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">check_circle</span>
                  Aceptar Cambio
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Full Width Comparison Tab (activeMainTab === 'comparativa') */
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm flex flex-col h-[700px] overflow-hidden">
          {/* Top Bar inside comparative */}
          <div className="p-md border-b border-outline-variant bg-surface-container flex flex-col sm:flex-row justify-between items-center gap-md">
            <div className="flex items-center gap-sm">
              <h4 className="font-label-md text-sm text-on-surface flex items-center gap-sm">
                <span className="material-symbols-outlined text-primary">compare</span>
                Comparativa: {selectedSolicitud.codigo} ({selectedSolicitud.versionOld} ➔ {selectedSolicitud.versionNew})
              </h4>
              <div className="flex bg-surface-container-lowest rounded border border-outline-variant p-0.5">
                <button 
                  onClick={() => setViewMode('side')}
                  className={`px-sm py-0.5 text-xs font-label-md rounded-sm transition-all ${
                    viewMode === 'side' ? 'bg-surface-container-high text-on-surface shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Lado a Lado
                </button>
                <button 
                  onClick={() => setViewMode('unified')}
                  className={`px-sm py-0.5 text-xs font-label-md rounded-sm transition-all ${
                    viewMode === 'unified' ? 'bg-surface-container-high text-on-surface shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Unificado
                </button>
              </div>
            </div>

            {/* Main Action Buttons */}
            <div className="flex gap-sm">
              <button
                onClick={handleOpenDevolver}
                className="px-md py-sm border border-outline text-on-surface hover:bg-surface-container-high rounded-lg transition-colors font-label-md text-sm flex items-center gap-xs cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">reply</span>
                Devolver
              </button>
              <button
                onClick={() => {
                  const nextState = !showIaSidebar;
                  setShowIaSidebar(nextState);
                  if (nextState && !iaReport) {
                    setIaLoading(true);
                    setTimeout(() => {
                      setIaLoading(false);
                      setIaReport(
                        `Análisis de IA para ${selectedSolicitud.codigo}:\n\n` +
                        `1. **Evaluación de Cumplimiento**: Se detectó una actualización en la sección de Procedimientos Específicos. El cambio de "mascarilla quirúrgica" a "respirador N95 o superior" cumple con la directiva nacional de salud actual.\n\n` +
                        `2. **Consistencia Editorial**: La ortografía y gramática de los términos técnicos agregados es correcta. Se recomienda estandarizar la abreviatura de 'EPP' en mayúsculas.\n\n` +
                        `3. **Recomendación**: Aprobación recomendada. El impacto del cambio mejora la seguridad biológica del personal asistencial en un 40%.`
                      );
                    }, 1500);
                  }
                }}
                className={`px-md py-sm bg-tertiary text-on-tertiary hover:opacity-90 rounded-lg transition-all font-label-md text-sm flex items-center gap-xs shadow-sm cursor-pointer ${
                  showIaSidebar ? 'ring-2 ring-tertiary ring-offset-2' : ''
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">sparkles</span>
                Revisión IA
              </button>
              {selectedSolicitud.isCargaMasiva ? (
                <button
                  onClick={() => setShowIntegrarModal(true)}
                  className="px-md py-sm bg-primary text-on-primary hover:opacity-90 rounded-lg transition-all font-label-md text-sm flex items-center gap-xs shadow-md cursor-pointer font-bold font-sans"
                >
                  <span className="material-symbols-outlined text-[18px]">cloud_done</span>
                  Validar e Integrar
                </button>
              ) : (
                <button
                  onClick={() => setShowAceptarModal(true)}
                  className="px-md py-sm bg-primary text-on-primary hover:opacity-90 rounded-lg transition-all font-label-md text-sm flex items-center gap-xs shadow-md cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">check_circle</span>
                  Aceptar Cambio
                </button>
              )}
            </div>
          </div>

          {/* Panels Area */}
          <div className="flex-grow flex overflow-hidden relative">
            <div className={`flex flex-col md:flex-row flex-grow overflow-hidden transition-all duration-300 ${showIaSidebar ? 'lg:w-2/3 border-r border-outline-variant' : 'w-full'}`}>
              {viewMode === 'side' ? (
                <>
                  {/* Version 1 (Old) */}
                  <div className="w-full md:w-1/2 border-r border-outline-variant flex flex-col bg-surface-bright">
                    <div className="bg-surface-container-low border-b border-outline-variant/50 p-sm text-center font-code-sm text-xs text-on-surface-variant sticky top-0 shadow-sm font-semibold">
                      Versión Anterior ({selectedSolicitud.versionOld}) - Vigente
                    </div>
                    <div 
                      ref={leftRef}
                      onScroll={handleLeftScroll}
                      className="p-lg font-body-md text-sm text-on-surface space-y-md overflow-y-scroll flex-grow h-[580px]"
                    >
                      {selectedSolicitud.oldContent}
                    </div>
                  </div>
                  {/* Version 2 (New) */}
                  <div className="w-full md:w-1/2 flex flex-col bg-surface-container-lowest">
                    <div className="bg-primary-container/10 border-b border-outline-variant/50 p-sm text-center font-code-sm text-xs text-primary font-bold sticky top-0 shadow-sm">
                      Nueva Versión Propuesta ({selectedSolicitud.versionNew})
                    </div>
                    <div 
                      ref={rightRef}
                      onScroll={handleRightScroll}
                      className="p-lg font-body-md text-sm text-on-surface space-y-md overflow-y-scroll flex-grow h-[580px]"
                    >
                      {selectedSolicitud.newContent}
                    </div>
                  </div>
                </>
              ) : (
                /* Unified View */
                <div className="w-full flex flex-col bg-surface-container-lowest overflow-y-scroll p-lg font-body-md text-sm text-on-surface space-y-md h-[580px]">
                  <div className="bg-surface-container-low border-b border-outline-variant/50 p-sm text-center font-code-sm text-xs text-on-surface-variant sticky top-0 shadow-sm font-semibold">
                    Vista Unificada de Cambios
                  </div>
                  {selectedSolicitud.versionOld === '---' || selectedSolicitud.versionNew === 'v1.0' ? (
                    <div className="p-sm bg-primary-container/10 border-l-4 border-primary rounded-r space-y-md">
                      <div className="bg-primary/10 text-primary font-code-sm text-xs px-2 py-1 rounded inline-block mb-md font-bold">
                        [DOCUMENTO NUEVO - TODA LA REDACCIÓN ES NUEVA]
                      </div>
                      {selectedSolicitud.newContent}
                    </div>
                  ) : (
                    <div className="p-sm">
                      {selectedSolicitud.newContent}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Third Column: IA Analysis & Manual Observations */}
            {showIaSidebar && (
              <div className="w-full lg:w-1/3 flex flex-col bg-surface-container-low h-[580px] overflow-hidden border-l border-outline-variant">
                
                {/* Upper Half: IA Report */}
                <div className="h-1/2 flex flex-col border-b border-outline-variant overflow-hidden bg-surface-container-lowest">
                  <div className="bg-surface-container-low px-md py-sm border-b border-outline-variant flex justify-between items-center text-xs font-bold text-on-surface-variant select-none">
                    <span className="flex items-center gap-xs text-tertiary">
                      <span className="material-symbols-outlined text-[16px]">sparkles</span>
                      ANÁLISIS DE IA
                    </span>
                    <button onClick={() => setShowIaSidebar(false)} className="text-on-surface-variant hover:text-on-surface">
                      <span className="material-symbols-outlined text-sm">close</span>
                    </button>
                  </div>
                  <div className="p-md text-xs text-on-surface leading-relaxed overflow-y-auto flex-grow" style={{ whiteSpace: 'pre-line' }}>
                    {iaLoading ? (
                      <div className="py-xl flex flex-col items-center justify-center gap-sm">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-tertiary"></div>
                        <p className="text-[10px] text-on-surface-variant animate-pulse">Analizando documento con LLM...</p>
                      </div>
                    ) : (
                      iaReport || "Iniciando análisis automático..."
                    )}
                  </div>
                </div>

                {/* Lower Half: Manual Observations */}
                <div className="h-1/2 flex flex-col overflow-hidden bg-surface-container-lowest">
                  <div className="bg-surface-container-low px-md py-sm border-b border-outline-variant flex items-center gap-xs text-xs font-bold text-on-surface-variant select-none">
                    <span className="material-symbols-outlined text-primary text-[16px]">edit_note</span>
                    OBSERVACIONES MANUALES
                  </div>
                  <div className="p-md flex flex-col gap-sm flex-grow overflow-hidden">
                    <textarea
                      value={manualObservations}
                      onChange={(e) => setManualObservations(e.target.value)}
                      placeholder="Escriba aquí sus observaciones y correcciones técnicas..."
                      className="w-full flex-grow rounded-lg border border-outline-variant bg-surface-container-lowest text-xs p-sm min-h-[60px] focus:ring-1 focus:ring-primary focus:border-primary resize-none outline-none leading-relaxed"
                    />
                    <div className="flex gap-sm justify-end">
                      <button
                        onClick={handleOpenDevolver}
                        className="px-md py-1.5 border border-outline text-on-surface hover:bg-surface-container-high rounded-lg transition-colors font-label-md text-xs flex items-center gap-xs font-semibold"
                      >
                        <span className="material-symbols-outlined text-xs">reply</span>
                        Devolver
                      </button>
                      <button
                        onClick={handleSidebarAceptar}
                        className="px-md py-1.5 bg-primary text-on-primary hover:opacity-90 rounded-lg transition-all font-label-md text-xs flex items-center gap-xs shadow-sm font-semibold"
                      >
                        <span className="material-symbols-outlined text-xs">check_circle</span>
                        Aceptar
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* SECCIÓN MODALES */}
      {/* ============================================================ */}

      {/* 2. Modal Devolver */}
      {showDevolverModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-md backdrop-blur-sm">
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-2xl p-lg max-w-lg w-full animate-zoom-in">
            <div className="flex justify-between items-center border-b border-outline-variant pb-md mb-md">
              <h3 className="font-headline-md text-headline-md text-on-surface flex items-center gap-xs">
                <span className="material-symbols-outlined text-error">reply</span>
                Devolver Solicitud de Cambio
              </h3>
              <button onClick={() => setShowDevolverModal(false)} className="text-on-surface-variant hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <form onSubmit={handleConfirmDevolver} className="space-y-md">
              <div className="flex flex-col gap-xs">
                <label className="text-xs font-semibold text-on-surface">Motivo de la Devolución (Observaciones técnicas) *</label>
                <textarea
                  required
                  value={devolverReason}
                  onChange={(e) => setDevolverReason(e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm min-h-[120px] focus:ring-1 focus:ring-primary focus:border-primary"
                  placeholder="Explique al elaborador por qué se devuelve el borrador y qué correcciones requiere..."
                />
              </div>
              <div className="flex justify-end gap-sm pt-md border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => setShowDevolverModal(false)}
                  className="px-lg py-sm border border-outline text-on-surface hover:bg-surface-container-high rounded-lg transition-colors font-label-md text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-lg py-sm bg-error text-on-error hover:opacity-90 rounded-lg transition-colors font-label-md text-sm"
                >
                  Confirmar Devolución
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Modal Aceptar / Firma */}
      {showAceptarModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-md backdrop-blur-sm">
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-2xl p-lg max-w-lg w-full animate-zoom-in">
            <div className="flex justify-between items-center border-b border-outline-variant pb-md mb-md">
              <h3 className="font-headline-md text-headline-md text-on-surface flex items-center gap-xs">
                <span className="material-symbols-outlined text-primary">draw</span>
                Firma Digital de Aprobación
              </h3>
              <button onClick={() => setShowAceptarModal(false)} className="text-on-surface-variant hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <form onSubmit={handleConfirmAceptar} className="space-y-md">
              {/* Visual Digital Signature Card */}
              <div className="bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/20 rounded-xl p-md flex flex-col gap-sm relative overflow-hidden shadow-inner select-none">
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

              <div className="bg-surface-container-low p-sm rounded-lg border border-outline-variant/60 text-xs text-on-surface-variant flex gap-sm items-start">
                <input type="checkbox" required className="mt-0.5 rounded text-primary" id="declareConsent" />
                <label htmlFor="declareConsent" className="leading-tight cursor-pointer select-none">
                  Declaro bajo fe de juramento que he revisado el contenido de esta versión del documento y autorizo estampar mi firma digital institucional sobre el mismo.
                </label>
              </div>

              <div className="flex justify-end gap-sm pt-md border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => setShowAceptarModal(false)}
                  className="px-lg py-sm border border-outline text-on-surface hover:bg-surface-container-high rounded-lg transition-colors font-label-md text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-lg py-sm bg-primary text-on-primary hover:opacity-90 rounded-lg transition-colors font-label-md text-sm flex items-center gap-xs"
                >
                  <span className="material-symbols-outlined text-sm">verified</span>
                  Registrar Firma y Aceptar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Modal Historial Documental */}
      {showHistoryModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-md backdrop-blur-sm">
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-2xl p-lg max-w-4xl w-full animate-zoom-in max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-center border-b border-outline-variant pb-md mb-md">
              <div>
                <h3 className="font-headline-md text-headline-md text-on-surface flex items-center gap-xs">
                  <span className="material-symbols-outlined text-primary">history</span>
                  Historial de Cambios y Trazabilidad
                </h3>
                <p className="text-xs text-on-surface-variant mt-1">
                  Documento: <strong className="text-primary">{selectedSolicitud.codigo}</strong> — {selectedSolicitud.titulo}
                </p>
              </div>
              <button onClick={() => setShowHistoryModal(false)} className="text-on-surface-variant hover:text-on-surface p-1.5 rounded-full hover:bg-surface-container-high flex items-center justify-center">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="overflow-y-auto flex-1 pr-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant">
                    <th className="p-3 font-label-md text-xs uppercase tracking-wider text-on-surface-variant">ID Evento</th>
                    <th className="p-3 font-label-md text-xs uppercase tracking-wider text-on-surface-variant">Usuario</th>
                    <th className="p-3 font-label-md text-xs uppercase tracking-wider text-on-surface-variant">Acción</th>
                    <th className="p-3 font-label-md text-xs uppercase tracking-wider text-on-surface-variant">Versión</th>
                    <th className="p-3 font-label-md text-xs uppercase tracking-wider text-on-surface-variant">Fecha / Hora</th>
                    <th className="p-3 font-label-md text-xs uppercase tracking-wider text-on-surface-variant">Estado</th>
                    <th className="p-3 font-label-md text-xs uppercase tracking-wider text-on-surface-variant">Detalle del Cambio</th>
                  </tr>
                </thead>
                <tbody className="font-body-sm text-xs divide-y divide-outline-variant/50">
                  {(mockHistorialMap[selectedSolicitud.codigo] || []).map((evt) => (
                    <tr key={evt.id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="p-3 font-mono text-xs text-outline">{evt.id}</td>
                      <td className="p-3 font-semibold text-on-surface">{evt.usuario}</td>
                      <td className="p-3 text-on-surface-variant">{evt.accion}</td>
                      <td className="p-3 font-mono font-bold text-primary">{evt.version}</td>
                      <td className="p-3 text-on-surface">{evt.fecha}</td>
                      <td className="p-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          evt.badge === 'Success'
                            ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                            : evt.badge === 'Alert'
                            ? 'bg-error-container text-on-error-container'
                            : evt.badge === 'System'
                            ? 'bg-surface-variant text-on-surface-variant border border-outline-variant'
                            : 'bg-primary-container text-on-primary-container'
                        }`}>
                          {evt.badge}
                        </span>
                      </td>
                      <td className="p-3 text-on-surface-variant max-w-[300px]" title={evt.detalle}>
                        {evt.detalle}
                      </td>
                    </tr>
                  ))}
                  {(!mockHistorialMap[selectedSolicitud.codigo] || mockHistorialMap[selectedSolicitud.codigo].length === 0) && (
                    <tr>
                      <td colSpan={7} className="p-4 text-center text-on-surface-variant italic">
                        No se registran eventos previos para este documento.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-md border-t border-outline-variant mt-md">
              <button
                onClick={() => setShowHistoryModal(false)}
                className="px-lg py-sm bg-primary text-on-primary hover:opacity-90 rounded-lg transition-colors font-label-md text-sm font-semibold shadow-sm cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Modal Validar e Integrar Carga Masiva */}
      {showIntegrarModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-md backdrop-blur-sm">
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-2xl p-lg max-w-lg w-full animate-zoom-in">
            <div className="flex justify-between items-center border-b border-outline-variant pb-md mb-md">
              <h3 className="font-headline-md text-headline-md text-on-surface flex items-center gap-xs">
                <span className="material-symbols-outlined text-primary">cloud_done</span>
                Integrar Documento Migrado
              </h3>
              <button onClick={() => setShowIntegrarModal(false)} className="text-on-surface-variant hover:text-on-surface p-1 rounded-full hover:bg-surface-container-high cursor-pointer">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <form onSubmit={handleConfirmIntegrar} className="space-y-md">
              {/* Visual Digital Signature Card */}
              <div className="bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/20 rounded-xl p-md flex flex-col gap-sm relative overflow-hidden shadow-inner select-none">
                <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-6 -mt-6 pointer-events-none"></div>
                
                <h4 className="text-xs font-bold text-on-surface-variant flex items-center gap-xs mb-1">
                  <span className="material-symbols-outlined text-sm">assignment_ind</span>
                  Firmas Originales a Registrar (CSV)
                </h4>
                
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between bg-surface/50 p-2 rounded border border-outline-variant/30 font-sans">
                    <div>
                      <p className="font-semibold text-on-surface">{selectedSolicitud.solicitante}</p>
                      <p className="text-[10px] text-on-surface-variant">Elaborador Original</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-green-700 font-bold bg-green-500/10 px-2 py-0.5 rounded-full font-sans">Firma Migrada</p>
                    </div>
                  </div>
                  <div className="flex justify-between bg-surface/50 p-2 rounded border border-outline-variant/30 font-sans">
                    <div>
                      <p className="font-semibold text-on-surface">{selectedSolicitud.responsable}</p>
                      <p className="text-[10px] text-on-surface-variant">Revisor Original</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-green-700 font-bold bg-green-500/10 px-2 py-0.5 rounded-full font-sans">Firma Migrada</p>
                    </div>
                  </div>
                  <div className="flex justify-between bg-surface/50 p-2 rounded border border-outline-variant/30 font-sans">
                    <div>
                      <p className="font-semibold text-on-surface">{selectedSolicitud.aprobadorName}</p>
                      <p className="text-[10px] text-on-surface-variant">Aprobador Original</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-green-700 font-bold bg-green-500/10 px-2 py-0.5 rounded-full font-sans">Firma Migrada</p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-dashed border-outline-variant/60 my-xs"></div>
                
                <div className="flex justify-between items-center text-xs text-on-surface-variant font-medium font-sans">
                  <span>Fecha de Aprobación Original:</span>
                  <span className="font-bold text-primary font-mono">{selectedSolicitud.fechaEmision}</span>
                </div>
              </div>

              <div className="bg-surface-container-low p-sm rounded-lg border border-outline-variant/60 text-xs text-on-surface-variant leading-relaxed font-sans">
                <p>
                  Esta acción integrará oficialmente el documento <strong>{selectedSolicitud.codigo}</strong> en el Listado Maestro de Documentos. Se estamparán las firmas originales registradas y quedará catalogado directamente como <strong>Vigente</strong>.
                </p>
              </div>

              <div className="flex justify-end gap-sm pt-md border-t border-outline-variant">
                <button
                  type="button"
                  disabled={integrating}
                  onClick={() => setShowIntegrarModal(false)}
                  className="px-lg py-sm border border-outline text-on-surface hover:bg-surface-container-high rounded-lg font-label-md text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={integrating}
                  className="px-lg py-sm bg-primary text-on-primary rounded-lg font-label-md text-sm hover:opacity-90 transition-colors shadow flex items-center gap-xs cursor-pointer font-bold"
                >
                  <span className="material-symbols-outlined text-sm">cloud_done</span>
                  {integrating ? 'Integrando...' : 'Confirmar e Integrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
