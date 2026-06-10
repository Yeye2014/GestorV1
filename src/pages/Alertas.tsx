import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useModals } from '../components/ModalProvider';

interface AlertaItem {
  id: string;
  titulo: string;
  categoria: 'revision' | 'aprobacion' | 'copias';
  fechaLimite: string;
  responsable: string;
  estado: 'pendiente' | 'gestionado';
  tipoIcono: 'timer' | 'description' | 'history';
}

export const Alertas: React.FC = () => {
  const { showAlert, showPrompt } = useModals();
  const [activeTab, setActiveTab] = useState<'revision' | 'aprobacion' | 'copias'>('revision');
  const [alertas, setAlertas] = useState<AlertaItem[]>([
    {
      id: 'al-1',
      titulo: 'Revisión Anual: Manual de Bioseguridad',
      categoria: 'revision',
      fechaLimite: '15/11/2026',
      responsable: 'Dr. Carlos Mendoza',
      estado: 'pendiente',
      tipoIcono: 'timer'
    },
    {
      id: 'al-2',
      titulo: 'Actualización de Protocolo de Limpieza ISO 9001',
      categoria: 'revision',
      fechaLimite: '22/11/2026',
      responsable: 'Ing. Ana Silva',
      estado: 'pendiente',
      tipoIcono: 'description'
    },
    {
      id: 'al-3',
      titulo: 'Auditoría Interna de Registros de Capacitación',
      categoria: 'revision',
      fechaLimite: '30/11/2026',
      responsable: 'RRHH Central',
      estado: 'pendiente',
      tipoIcono: 'history'
    },
    {
      id: 'al-4',
      titulo: 'Aprobación Borrador: POE-LAB-012',
      categoria: 'aprobacion',
      fechaLimite: '10/06/2026',
      responsable: 'Dra. Elena Rojas',
      estado: 'pendiente',
      tipoIcono: 'timer'
    },
    {
      id: 'al-5',
      titulo: 'Retiro Físico: Copia Obsoleta M-LAB-012',
      categoria: 'copias',
      fechaLimite: '12/06/2026',
      responsable: 'Lab Técnico A',
      estado: 'pendiente',
      tipoIcono: 'history'
    }
  ]);

  useEffect(() => {
    fetchAlertas();
  }, []);

  const fetchAlertas = async () => {
    // We can pull custom notifications from Supabase
    try {
      const { data, error } = await supabase
        .from('notificaciones')
        .select('*')
        .eq('leida', false)
        .limit(10);

      if (error) throw error;
      if (data && data.length > 0) {
        const dbAlertas: AlertaItem[] = data.map((item: any) => ({
          id: item.id,
          titulo: item.titulo + ': ' + item.mensaje,
          categoria: item.tipo === 'alerta' ? 'revision' : item.tipo === 'accion_requerida' ? 'aprobacion' : 'copias',
          fechaLimite: new Date(item.creado_en).toLocaleDateString(),
          responsable: 'Asignado',
          estado: 'pendiente',
          tipoIcono: item.tipo === 'alerta' ? 'timer' : 'description'
        }));
        // Merge DB alerts with mock templates
        setAlertas(prev => {
          const merged = [...dbAlertas, ...prev];
          // Filter unique ids
          return merged.filter((v, i, a) => a.findIndex(t => t.id === v.id) === i);
        });
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  const handleSendReminder = async (alerta: AlertaItem) => {
    await showAlert('Recordatorio Enviado', `Recordatorio enviado a: ${alerta.responsable} para el pendiente "${alerta.titulo}"`);
    // Audit in db
    supabase.from('log_auditoria').insert({
      usuario_nombre: 'Administrador de Calidad',
      accion: 'envió_recordatorio',
      entidad_tipo: 'notificaciones',
      detalle: { responsable: alerta.responsable, alerta_id: alerta.id, titulo: alerta.titulo }
    }).then();
  };

  const handleMarkManaged = async (alertaId: string) => {
    try {
      // If it's a real Supabase UUID, mark it as read in the DB
      if (!alertaId.startsWith('al-')) {
        await supabase
          .from('notificaciones')
          .update({ leida: true })
          .eq('id', alertaId);
      }

      setAlertas(prev => prev.filter(al => al.id !== alertaId));
      await showAlert('Alerta Gestionada', 'Alerta marcada como gestionada.');
    } catch (err: any) {
      console.error(err);
      await showAlert('Error', 'Error al gestionar alerta: ' + err.message);
    }
  };

  const handleCreateAlert = async () => {
    const titulo = await showPrompt('Nueva Alerta', 'Ingrese el título de la nueva alerta:');
    if (!titulo) return;
    const responsable = (await showPrompt('Nueva Alerta', 'Ingrese el responsable (Nombre/Área):')) || 'General';
    const diasVal = await showPrompt('Nueva Alerta', '¿En cuántos días vence la alerta?', '5');
    const dias = parseInt(diasVal || '5');

    const limitDate = new Date();
    limitDate.setDate(limitDate.getDate() + (isNaN(dias) ? 5 : dias));

    const newAl: AlertaItem = {
      id: 'al-' + Math.floor(Math.random() * 1000),
      titulo,
      categoria: activeTab,
      fechaLimite: limitDate.toLocaleDateString(),
      responsable,
      estado: 'pendiente',
      tipoIcono: 'timer'
    };

    setAlertas(prev => [newAl, ...prev]);
    await showAlert('Alerta Configurada', 'Nueva alerta configurada para la pestaña activa.');
  };

  const filteredAlerts = alertas.filter(al => al.categoria === activeTab);

  return (
    <div className="flex flex-col gap-lg">
      {/* Header Section */}
      <div className="flex justify-between items-end mb-lg pb-md border-b border-outline-variant">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-background">Centro de Alertas y Notificaciones</h2>
          <p className="font-body-md text-body-md text-on-surface-variant mt-xs">Gestione los plazos regulatorios y revisiones pendientes.</p>
        </div>
        <button
          onClick={handleCreateAlert}
          className="bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md px-lg py-sm rounded-lg shadow-sm transition-colors flex items-center gap-sm"
        >
          <span className="material-symbols-outlined text-[20px]">add_alert</span>
          Configurar Nueva Alerta
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-outline-variant mb-lg flex gap-lg">
        <button
          onClick={() => setActiveTab('revision')}
          className={`font-label-md text-label-md pb-sm transition-colors ${
            activeTab === 'revision' ? 'text-primary border-b-2 border-primary font-bold' : 'text-on-surface-variant hover:text-primary'
          }`}
        >
          Documentos próximos a revisión
        </button>
        <button
          onClick={() => setActiveTab('aprobacion')}
          className={`font-label-md text-label-md pb-sm transition-colors ${
            activeTab === 'aprobacion' ? 'text-primary border-b-2 border-primary font-bold' : 'text-on-surface-variant hover:text-primary'
          }`}
        >
          Aprobaciones pendientes
        </button>
        <button
          onClick={() => setActiveTab('copias')}
          className={`font-label-md text-label-md pb-sm transition-colors ${
            activeTab === 'copias' ? 'text-primary border-b-2 border-primary font-bold' : 'text-on-surface-variant hover:text-primary'
          }`}
        >
          Copias por retirar / Registros faltantes
        </button>
      </div>

      {/* Alert List */}
      <div className="flex flex-col gap-md">
        {filteredAlerts.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-xl text-center text-on-surface-variant italic">
            No hay alertas activas en esta categoría.
          </div>
        ) : (
          filteredAlerts.map((al) => (
            <div
              key={al.id}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md shadow-sm flex items-center justify-between hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-md">
                <div className={`p-sm rounded-full flex items-center justify-center ${
                  al.tipoIcono === 'timer'
                    ? 'bg-error-container text-on-error-container'
                    : al.tipoIcono === 'description'
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'bg-surface-variant text-on-surface-variant'
                }`}>
                  <span className="material-symbols-outlined">
                    {al.tipoIcono === 'timer' ? 'timer' : al.tipoIcono === 'description' ? 'description' : 'history'}
                  </span>
                </div>
                <div>
                  <h3 className="font-headline-md text-body-lg text-on-background font-medium text-[16px]">{al.titulo}</h3>
                  <div className="flex items-center gap-lg mt-xs font-body-sm text-body-sm text-on-surface-variant text-xs">
                    <span className="flex items-center gap-xs">
                      <span className="material-symbols-outlined text-[16px] text-on-surface-variant">calendar_today</span> {al.fechaLimite}
                    </span>
                    <span className="flex items-center gap-xs">
                      <span className="material-symbols-outlined text-[16px] text-on-surface-variant">person</span> {al.responsable}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-sm">
                <button
                  onClick={() => handleSendReminder(al)}
                  className="text-secondary hover:bg-secondary-container/20 p-sm rounded-full transition-colors flex items-center"
                  title="Enviar recordatorio"
                >
                  <span className="material-symbols-outlined">notifications_active</span>
                </button>
                <button
                  onClick={() => handleMarkManaged(al.id)}
                  className="text-tertiary hover:bg-tertiary-container/20 p-sm rounded-full transition-colors flex items-center"
                  title="Marcar como gestionado"
                >
                  <span className="material-symbols-outlined text-green-700">check_circle</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
