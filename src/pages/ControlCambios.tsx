import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useModals } from '../components/ModalProvider';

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
}

export const ControlCambios: React.FC = () => {
  const { showAlert } = useModals();
  const solicitudes: Solicitud[] = [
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
          <h2 className="font-headline-md text-headline-md mb-md">3. Procedimientos Específicos</h2>
          <p>3.1 El personal que ingrese al área de triage respiratorio deberá portar mascarilla quirúrgica en todo momento.</p>
          <p className="bg-error-container/20 text-on-surface border-l-2 border-error p-sm rounded-r">
            <del className="text-error decoration-2">3.2 Los guantes de látex se cambiarán cada vez que se atienda a un nuevo paciente, depositándolos en la caneca roja de riesgo biológico.</del>
          </p>
          <p>3.3 La limpieza de superficies de alto contacto se realizará con hipoclorito al 0.5% cada 4 horas.</p>
          <p>...</p>
        </>
      ),
      newContent: (
        <>
          <h2 className="font-headline-md text-headline-md mb-md">3. Procedimientos Específicos</h2>
          <p>3.1 El personal que ingrese al área de triage respiratorio deberá portar <ins className="bg-primary-container/20 text-primary-container font-semibold no-underline px-1 rounded">respirador N95 o superior</ins> en todo momento.</p>
          <p className="bg-primary-fixed/30 border-l-2 border-primary p-sm rounded-r">
            <ins className="no-underline text-on-primary-fixed-variant">3.2 El uso de bata antifluidos es obligatorio. Los guantes de nitrilo se cambiarán entre pacientes, depositándolos en la caneca roja, seguido de higienización de manos con alcohol glicerinado.</ins>
          </p>
          <p>3.3 La limpieza de superficies de alto contacto se realizará con <ins className="bg-primary-container/20 text-primary-container font-semibold no-underline px-1 rounded">amonios cuaternarios de quinta generación</ins> cada <ins className="bg-primary-container/20 text-primary-container font-semibold no-underline px-1 rounded">2 horas</ins>.</p>
          <p>...</p>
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
    }
  ];

  const [selectedSolicitud, setSelectedSolicitud] = useState<Solicitud>(solicitudes[0]);
  const [viewMode, setViewMode] = useState<'side' | 'unified'>('side');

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

  return (
    <div className="space-y-xl">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-md">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Gestión de Control de Cambios Documentales</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">Revisión y aprobación de actualizaciones a documentos institucionales.</p>
        </div>
        <div className="flex gap-sm">
          <button
            onClick={async () => {
              await showAlert('Historial de Cambios', 'Abriendo historial completo de cambios documentales (SGC)...');
            }}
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

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
        {/* Left Column: Requests List & Details */}
        <div className="lg:col-span-6 flex flex-col gap-lg h-[700px]">
          {/* Active Requests List */}
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden flex flex-col h-[280px] shrink-0">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex justify-between items-center">
              <h3 className="font-headline-md text-headline-md text-on-surface">Solicitudes Activas</h3>
              <span className="bg-secondary-container text-on-secondary-container font-code-sm text-code-sm px-2 py-1 rounded-full">
                {solicitudes.length} Pendientes
              </span>
            </div>
            <div className="flex-1 overflow-y-auto">
              {solicitudes.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedSolicitud(item)}
                  className={`p-md border-l-4 transition-colors cursor-pointer border-b border-outline-variant ${
                    selectedSolicitud.id === item.id 
                      ? 'border-primary bg-primary-container/5' 
                      : 'border-transparent hover:bg-surface-container'
                  }`}
                >
                  <div className="flex justify-between items-start mb-sm">
                    <span className={`font-label-md text-label-md px-2 py-0.5 rounded text-xs ${
                      item.codigo.startsWith('POE') ? 'text-primary bg-primary-fixed' : 'text-secondary bg-secondary-fixed'
                    }`}>
                      {item.codigo}
                    </span>
                    <span className="font-code-sm text-code-sm text-on-surface-variant">{item.tiempo}</span>
                  </div>
                  <h4 className="font-body-md text-body-md font-semibold text-on-surface mb-xs">{item.titulo}</h4>
                  <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2 mb-sm">{item.motivo}</p>
                  <div className="flex items-center gap-xs">
                    <div className="w-6 h-6 rounded-full bg-surface-variant overflow-hidden border border-outline-variant flex items-center justify-center bg-tertiary text-on-tertiary font-code-sm text-[10px]">
                      {item.solicitanteImg ? (
                        <img alt={item.solicitante} className="w-full h-full object-cover" src={item.solicitanteImg} />
                      ) : (
                        item.solicitante.substring(0, 2)
                      )}
                    </div>
                    <span className="font-code-sm text-code-sm text-on-surface-variant">Por {item.solicitante}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Header Detail Card */}
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm p-lg flex-1 overflow-y-auto">
            <div className="flex justify-between items-start mb-md">
              <div>
                <div className="flex items-center gap-sm mb-sm">
                  <span className="bg-primary-container text-on-primary-container px-3 py-1 rounded-md font-label-md text-label-md tracking-wider">
                    {selectedSolicitud.codigo}
                  </span>
                  <span className="bg-surface-variant text-on-surface-variant px-3 py-1 rounded-full font-code-sm text-code-sm flex items-center gap-xs">
                    <span className="w-2 h-2 rounded-full bg-tertiary-container"></span>
                    {selectedSolicitud.estado}
                  </span>
                </div>
                <h3 className="font-headline-lg text-headline-lg text-on-surface">{selectedSolicitud.titulo}</h3>
              </div>
              <div className="flex gap-sm">
                <button
                  onClick={async () => {
                    await showAlert('Cambio Rechazado', `El cambio propuesto para ${selectedSolicitud.codigo} ha sido rechazado. Se notificará a ${selectedSolicitud.solicitante}.`);
                  }}
                  className="p-sm text-error hover:bg-error-container hover:text-on-error-container rounded-lg transition-colors border border-transparent hover:border-error/30"
                  title="Rechazar"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
                <button
                  onClick={async () => {
                    await showAlert('Cambio Aprobado', `El cambio propuesto para ${selectedSolicitud.codigo} ha sido aprobado con éxito.`);
                  }}
                  className="px-lg py-sm bg-secondary text-on-secondary font-label-md text-label-md rounded-lg hover:bg-secondary-container hover:text-on-secondary-container transition-colors shadow-md flex items-center gap-sm"
                >
                  <span className="material-symbols-outlined">check_circle</span>
                  Aprobar Cambio
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-lg bg-surface-container-low p-md rounded-lg border border-outline-variant/50">
              <div>
                <h5 className="font-label-md text-label-md text-on-surface-variant mb-xs flex items-center gap-xs">
                  <span className="material-symbols-outlined text-sm">info</span> Motivo del Cambio
                </h5>
                <p className="font-body-md text-body-md text-on-surface">{selectedSolicitud.motivo}</p>
              </div>
              <div className="space-y-md">
                <div className="flex items-center justify-between">
                  <span className="font-label-md text-label-md text-on-surface-variant">Solicitante:</span>
                  <div className="flex items-center gap-sm">
                    <div className="w-8 h-8 rounded-full bg-surface-variant overflow-hidden border border-outline-variant flex items-center justify-center font-bold text-xs bg-primary-container text-on-primary-container">
                      {selectedSolicitud.solicitanteImg ? (
                        <img alt={selectedSolicitud.solicitante} className="w-full h-full object-cover" src={selectedSolicitud.solicitanteImg} />
                      ) : (
                        selectedSolicitud.solicitante.substring(0, 2)
                      )}
                    </div>
                    <span className="font-body-md text-body-md text-on-surface font-medium">{selectedSolicitud.solicitante}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-label-md text-label-md text-on-surface-variant">Responsable:</span>
                  <div className="flex items-center gap-sm">
                    <div className="w-8 h-8 rounded-full bg-surface-variant overflow-hidden border border-outline-variant flex items-center justify-center font-bold text-xs bg-primary-container text-on-primary-container">
                      {selectedSolicitud.responsableImg ? (
                        <img alt={selectedSolicitud.responsable} className="w-full h-full object-cover" src={selectedSolicitud.responsableImg} />
                      ) : (
                        selectedSolicitud.responsable.substring(0, 2)
                      )}
                    </div>
                    <span className="font-body-md text-body-md text-on-surface font-medium">{selectedSolicitud.responsable}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Diff Viewer / Comparison Area */}
        <div className="lg:col-span-6 bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm flex flex-col h-[700px] overflow-hidden">
          <div className="p-sm border-b border-outline-variant bg-surface-container flex justify-between items-center">
            <h4 className="font-label-md text-label-md text-on-surface flex items-center gap-sm px-sm">
              <span className="material-symbols-outlined">compare</span>
              Comparativa de Versiones
            </h4>
            <div className="flex bg-surface-container-lowest rounded border border-outline-variant p-0.5">
              <button 
                onClick={() => setViewMode('side')}
                className={`px-md py-xs text-sm font-label-md text-label-md rounded-sm transition-all ${
                  viewMode === 'side' ? 'bg-surface-container-high text-on-surface shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Lado a Lado
              </button>
              <button 
                onClick={() => setViewMode('unified')}
                className={`px-md py-xs text-sm font-label-md text-label-md rounded-sm transition-all ${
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
                  <div className="bg-surface-container-low border-b border-outline-variant/50 p-sm text-center font-code-sm text-code-sm text-on-surface-variant sticky top-0 shadow-sm">
                    Versión Anterior ({selectedSolicitud.versionOld}) - Vigente
                  </div>
                  <div 
                    ref={leftRef}
                    onScroll={handleLeftScroll}
                    className="p-lg font-body-md text-body-md text-on-surface space-y-md overflow-y-auto flex-1 h-full"
                  >
                    {selectedSolicitud.oldContent}
                  </div>
                </div>
                {/* Version 2 (New) */}
                <div className="w-1/2 flex flex-col bg-surface-container-lowest">
                  <div className="bg-primary-container/10 border-b border-outline-variant/50 p-sm text-center font-code-sm text-code-sm text-primary font-medium sticky top-0 shadow-sm">
                    Nueva Versión Propuesta ({selectedSolicitud.versionNew})
                  </div>
                  <div 
                    ref={rightRef}
                    onScroll={handleRightScroll}
                    className="p-lg font-body-md text-body-md text-on-surface space-y-md overflow-y-auto flex-1 h-full"
                  >
                    {selectedSolicitud.newContent}
                  </div>
                </div>
              </>
            ) : (
              <div className="w-full flex flex-col bg-surface-container-lowest overflow-y-auto p-lg font-body-md text-body-md text-on-surface space-y-md">
                <div className="bg-surface-container-low border-b border-outline-variant/50 p-sm text-center font-code-sm text-code-sm text-on-surface-variant sticky top-0 shadow-sm">
                  Vista Unificada de Cambios
                </div>
                <div className="p-sm">
                  <h2 className="font-headline-md text-headline-md mb-md">3. Procedimientos Específicos</h2>
                  <p>3.1 El personal que ingrese al área de triage respiratorio deberá portar <ins className="bg-primary-container/20 text-primary-container font-semibold no-underline px-1 rounded">respirador N95 o superior</ins> en todo momento.</p>
                  <p className="bg-error-container/20 text-on-surface border-l-2 border-error p-sm rounded-r mb-sm">
                    <del className="text-error decoration-2">3.2 Los guantes de látex se cambiarán cada vez que se atienda a un nuevo paciente, depositándolos en la caneca roja de riesgo biológico.</del>
                  </p>
                  <p className="bg-primary-fixed/30 border-l-2 border-primary p-sm rounded-r">
                    <ins className="no-underline text-on-primary-fixed-variant">3.2 El uso de bata antifluidos es obligatorio. Los guantes de nitrilo se cambiarán entre pacientes, depositándolos en la caneca roja, seguido de higienización de manos con alcohol glicerinado.</ins>
                  </p>
                  <p className="mt-sm">3.3 La limpieza de superficies de alto contacto se realizará con <ins className="bg-primary-container/20 text-primary-container font-semibold no-underline px-1 rounded">amonios cuaternarios de quinta generación</ins> cada <ins className="bg-primary-container/20 text-primary-container font-semibold no-underline px-1 rounded">2 horas</ins>.</p>
                  <p>...</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
