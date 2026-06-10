import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useModals } from '../components/ModalProvider';

interface UsuarioPerfil {
  id: string;
  nombre_completo: string;
  cargo: string;
  email: string;
  rol: string;
  activo: boolean;
  proceso_id?: string;
  proceso?: { nombre: string };
  avatar_url?: string;
  permissions?: {
    lectura: boolean;
    escritura: boolean;
    aprobacion_tecnica: boolean;
    firma_digital: boolean;
    rechazo_observacion: boolean;
    imprimir_copias: boolean;
    marcar_obsoleto: boolean;
  };
}

export const UsuariosPermisos: React.FC = () => {
  const { showAlert, showConfirm } = useModals();
  const [usuarios, setUsuarios] = useState<UsuarioPerfil[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [processFilter, setProcessFilter] = useState('');
  const [selectedUser, setSelectedUser] = useState<UsuarioPerfil | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Local drawer permissions state
  const [drawerPermissions, setDrawerPermissions] = useState({
    lectura: true,
    escritura: false,
    aprobacion_tecnica: false,
    firma_digital: false,
    rechazo_observacion: false,
    imprimir_copias: false,
    marcar_obsoleto: false
  });

  useEffect(() => {
    fetchUsuarios();
  }, []);

  const fetchUsuarios = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('usuarios_perfiles')
        .select(`
          id,
          nombre_completo,
          cargo,
          email,
          rol,
          activo,
          proceso_id,
          proceso:procesos (nombre)
        `);

      if (error) throw error;

      // Seed mock values or set database results
      let formatted: UsuarioPerfil[] = [];
      if (data && data.length > 0) {
        formatted = data.map((item: any) => ({
          id: item.id,
          nombre_completo: item.nombre_completo,
          cargo: item.cargo || 'Funcionario',
          email: item.email || '',
          rol: item.rol,
          activo: item.activo,
          proceso_id: item.proceso_id,
          proceso: item.proceso,
          avatar_url: getRandomAvatar(item.nombre_completo),
          permissions: getMockPermissionsForRole(item.rol)
        }));
      } else {
        // Fallback mock users if Supabase has no records yet
        formatted = [
          {
            id: 'mock-1',
            nombre_completo: 'Dra. Elena Rojas',
            cargo: 'Directora Médica',
            email: 'elena.rojas@saludips.com',
            rol: 'aprobador',
            activo: true,
            proceso: { nombre: 'Atención Clínica' },
            avatar_url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDCmsnAsgfIddzkosNLb2y7EfVoKhydMk5pcEQc0Gj00lyQqIIFGgHkRzorZxOEDRwxaQn8YjcKQU_LQcGx7zk2nsiwxt6TZwtzbaJHoEJNnMcx1B9DPVqRJfPQlWhxoHyQCsEBmmCYDxDbqp7OJzw9HRLhkEn6S3DBxp9dmi3vxX3r7EOOMukmwem_nfMN2DLB2m9MqUh3WMUxKdnlCXBCwTiSNsJ385muSiv8pL8GHl08PxDiMDX1-qhzsGgSoh5P96bGKdVLVvdT',
            permissions: {
              lectura: true,
              escritura: true,
              aprobacion_tecnica: true,
              firma_digital: true,
              rechazo_observacion: true,
              imprimir_copias: true,
              marcar_obsoleto: true
            }
          },
          {
            id: 'mock-2',
            nombre_completo: 'Carlos Mendoza',
            cargo: 'Jefe de Calidad',
            email: 'carlos.mendoza@saludips.com',
            rol: 'revisor',
            activo: true,
            proceso: { nombre: 'Gestión de Calidad' },
            avatar_url: '',
            permissions: {
              lectura: true,
              escritura: true,
              aprobacion_tecnica: true,
              firma_digital: false,
              rechazo_observacion: true,
              imprimir_copias: true,
              marcar_obsoleto: false
            }
          },
          {
            id: 'mock-3',
            nombre_completo: 'Ana Silva',
            cargo: 'Asistente Administrativa',
            email: 'ana.silva@saludips.com',
            rol: 'elaborador',
            activo: true,
            proceso: { nombre: 'Administración' },
            avatar_url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAq2pZ1CbJqWHjjetKqFlpmUGtBrLcNwUm5UV9XleIDxlR-YG1xUh_SKM7dfZ9ZydqlmpIQRW2tPpAbZ4wVDH4FQ4rBk3jFIxQH7GvR5sDg1VfcI50QivXeopoLBKwN8yuZXdRcPBQGVTtWyEFwMKpXG_cI1SVwZ3U06xKBWVKDiGA6sqJYWkZHdYi4hO5FHxie5sJjNx7pdiZ8TDoPiEmoUgVdqF1wMA4wC_5PxiL8hJBf5Uu_lrPbHB3wsOqBw2vvW1eKaVGkE8nR',
            permissions: {
              lectura: true,
              escritura: true,
              aprobacion_tecnica: false,
              firma_digital: false,
              rechazo_observacion: false,
              imprimir_copias: false,
              marcar_obsoleto: false
            }
          },
          {
            id: 'mock-4',
            nombre_completo: 'Javier Torres',
            cargo: 'Técnico Radiofarmacia',
            email: 'javier.torres@saludips.com',
            rol: 'lector',
            activo: false,
            proceso: { nombre: 'Radiofarmacia' },
            avatar_url: '',
            permissions: {
              lectura: true,
              escritura: false,
              aprobacion_tecnica: false,
              firma_digital: false,
              rechazo_observacion: false,
              imprimir_copias: false,
              marcar_obsoleto: false
            }
          }
        ];
      }
      setUsuarios(formatted);
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  const getRandomAvatar = (name: string) => {
    if (name.includes('Rojas')) {
      return 'https://lh3.googleusercontent.com/aida-public/AB6AXuDCmsnAsgfIddzkosNLb2y7EfVoKhydMk5pcEQc0Gj00lyQqIIFGgHkRzorZxOEDRwxaQn8YjcKQU_LQcGx7zk2nsiwxt6TZwtzbaJHoEJNnMcx1B9DPVqRJfPQlWhxoHyQCsEBmmCYDxDbqp7OJzw9HRLhkEn6S3DBxp9dmi3vxX3r7EOOMukmwem_nfMN2DLB2m9MqUh3WMUxKdnlCXBCwTiSNsJ385muSiv8pL8GHl08PxDiMDX1-qhzsGgSoh5P96bGKdVLVvdT';
    }
    if (name.includes('Silva')) {
      return 'https://lh3.googleusercontent.com/aida-public/AB6AXuAq2pZ1CbJqWHjjetKqFlpmUGtBrLcNwUm5UV9XleIDxlR-YG1xUh_SKM7dfZ9ZydqlmpIQRW2tPpAbZ4wVDH4FQ4rBk3jFIxQH7GvR5sDg1VfcI50QivXeopoLBKwN8yuZXdRcPBQGVTtWyEFwMKpXG_cI1SVwZ3U06xKBWVKDiGA6sqJYWkZHdYi4hO5FHxie5sJjNx7pdiZ8TDoPiEmoUgVdqF1wMA4wC_5PxiL8hJBf5Uu_lrPbHB3wsOqBw2vvW1eKaVGkE8nR';
    }
    return '';
  };

  const getMockPermissionsForRole = (rol: string) => {
    const isAprobador = rol === 'aprobador' || rol === 'super_admin';
    const isRevisor = rol === 'revisor' || rol === 'admin_calidad' || isAprobador;
    const isElaborador = rol === 'elaborador' || isRevisor;

    return {
      lectura: true,
      escritura: isElaborador,
      aprobacion_tecnica: isRevisor,
      firma_digital: isAprobador,
      rechazo_observacion: isRevisor,
      imprimir_copias: isRevisor,
      marcar_obsoleto: isAprobador
    };
  };

  const handleOpenDrawer = (user: UsuarioPerfil) => {
    setSelectedUser(user);
    if (user.permissions) {
      setDrawerPermissions(user.permissions);
    } else {
      setDrawerPermissions(getMockPermissionsForRole(user.rol));
    }
    setDrawerOpen(true);
  };

  const handleSavePermissions = async () => {
    if (!selectedUser) return;
    setSaving(true);
    try {
      // Find matching role name depending on selected options (simulation logic)
      let calculatedRol = 'lector';
      if (drawerPermissions.firma_digital) calculatedRol = 'aprobador';
      else if (drawerPermissions.aprobacion_tecnica) calculatedRol = 'revisor';
      else if (drawerPermissions.escritura) calculatedRol = 'elaborador';

      // Update in Supabase if not a mock user ID
      if (!selectedUser.id.startsWith('mock-')) {
        const { error } = await supabase
          .from('usuarios_perfiles')
          .update({
            rol: calculatedRol,
            actualizado_en: new Date().toISOString()
          })
          .eq('id', selectedUser.id);

        if (error) throw error;

        // Log the change
        await supabase.from('log_auditoria').insert({
          usuario_nombre: 'Administrador de Calidad',
          accion: 'actualizó_permisos_usuario',
          entidad_tipo: 'usuarios_perfiles',
          entidad_id: selectedUser.id,
          detalle: { usuario_id: selectedUser.id, nuevo_rol: calculatedRol, permisos: drawerPermissions }
        });
      }

      // Update local state
      setUsuarios(prev => prev.map(u => {
        if (u.id === selectedUser.id) {
          return {
            ...u,
            rol: calculatedRol,
            permissions: { ...drawerPermissions }
          };
        }
        return u;
      }));

      setDrawerOpen(false);
      await showAlert('Permisos Guardados', 'Permisos actualizados correctamente.');
    } catch (err: any) {
      console.error('Error saving permissions:', err);
      await showAlert('Error', 'Error al guardar permisos: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleUserStatus = async (user: UsuarioPerfil) => {
    const newStatus = !user.activo;
    const actionWord = newStatus ? 'activar' : 'bloquear';
    const confirmed = await showConfirm(newStatus ? 'Activar Usuario' : 'Bloquear Usuario', `¿Está seguro de que desea ${actionWord} al usuario ${user.nombre_completo}?`);
    if (!confirmed) return;

    try {
      if (!user.id.startsWith('mock-')) {
        const { error } = await supabase
          .from('usuarios_perfiles')
          .update({
            activo: newStatus,
            actualizado_en: new Date().toISOString()
          })
          .eq('id', user.id);

        if (error) throw error;

        await supabase.from('log_auditoria').insert({
          usuario_nombre: 'Administrador de Calidad',
          accion: newStatus ? 'activó_usuario' : 'bloqueó_usuario',
          entidad_tipo: 'usuarios_perfiles',
          entidad_id: user.id,
          detalle: { usuario_id: user.id }
        });
      }

      setUsuarios(prev => prev.map(u => {
        if (u.id === user.id) {
          return { ...u, activo: newStatus };
        }
        return u;
      }));
    } catch (err: any) {
      console.error('Error toggling status:', err);
      await showAlert('Error', 'Error: ' + err.message);
    }
  };

  // Filter list
  const filteredUsers = usuarios.filter(u => {
    const matchSearch =
      u.nombre_completo.toLowerCase().includes(search.toLowerCase()) ||
      u.cargo.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());

    const matchRole = roleFilter ? u.rol === roleFilter : true;
    const matchProcess = processFilter ? u.proceso?.nombre.toLowerCase().includes(processFilter.toLowerCase()) : true;

    return matchSearch && matchRole && matchProcess;
  });

  return (
    <div className="flex flex-col gap-lg relative">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 pb-md border-b border-outline-variant">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-background">Administración de Usuarios y Roles Documentales</h2>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1">Gestione los accesos y privilegios de los colaboradores del sistema.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={async () => {
              await showAlert('Exportar Matriz', 'Exportando matriz de permisos en formato CSV...');
            }}
            className="flex items-center gap-2 bg-surface text-primary border border-primary px-4 py-2 rounded-full font-label-md text-label-md hover:bg-primary-fixed transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            Exportar matriz de permisos
          </button>
          <button
            onClick={async () => {
              await showAlert('Crear Usuario', 'Para crear un nuevo usuario, por favor regístrelo mediante Supabase Auth o asigne su perfil en la base de datos.');
            }}
            className="flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-full font-label-md text-label-md hover:bg-on-primary-fixed-variant transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">person_add</span>
            Crear nuevo usuario
          </button>
        </div>
      </div>

      {/* Filters Section */}
      <div className="bg-surface-container-lowest border border-outline-variant shadow-sm rounded-xl p-6 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Search */}
          <div className="flex flex-col gap-2">
            <label className="font-label-md text-label-md text-on-surface-variant">Buscar Usuario</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-body-md font-body-md transition-shadow"
                placeholder="Nombre, correo o cargo..."
              />
            </div>
          </div>

          {/* Role Filter */}
          <div className="flex flex-col gap-2">
            <label className="font-label-md text-label-md text-on-surface-variant">Rol en el Sistema</label>
            <div className="relative">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full pl-4 pr-10 py-2 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-body-md font-body-md text-on-background appearance-none"
              >
                <option value="">Todos los Roles</option>
                <option value="elaborador">Elaborador</option>
                <option value="revisor">Revisor</option>
                <option value="aprobador">Aprobador</option>
                <option value="lector">Lector</option>
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">arrow_drop_down</span>
            </div>
          </div>

          {/* Process Filter */}
          <div className="flex flex-col gap-2">
            <label className="font-label-md text-label-md text-on-surface-variant">Proceso Asignado</label>
            <div className="relative">
              <select
                value={processFilter}
                onChange={(e) => setProcessFilter(e.target.value)}
                className="w-full pl-4 pr-10 py-2 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-body-md font-body-md text-on-background appearance-none"
              >
                <option value="">Todos los Procesos</option>
                <option value="calidad">Gestión de Calidad</option>
                <option value="clínica">Atención Clínica</option>
                <option value="radiofarmacia">Radiofarmacia</option>
                <option value="administración">Administración</option>
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">arrow_drop_down</span>
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex justify-center items-center py-xl">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="py-4 px-6 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider text-xs">Usuario / Cargo</th>
                  <th className="py-4 px-6 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider text-xs">Proceso</th>
                  <th className="py-4 px-6 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider text-xs">Rol en el Sistema</th>
                  <th className="py-4 px-6 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider text-xs">Estado</th>
                  <th className="py-4 px-6 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider text-xs text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/50">
                {filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="hover:bg-surface-container-low transition-colors cursor-pointer"
                    onClick={() => handleOpenDrawer(user)}
                  >
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-secondary-container overflow-hidden flex-shrink-0 flex items-center justify-center text-primary font-bold">
                          {user.avatar_url ? (
                            <img alt={user.nombre_completo} className="w-full h-full object-cover" src={user.avatar_url} />
                          ) : (
                            user.nombre_completo.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
                          )}
                        </div>
                        <div>
                          <div className="font-body-md font-semibold text-on-background">{user.nombre_completo}</div>
                          <div className="font-body-sm text-on-surface-variant text-xs">{user.cargo}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-body-md text-on-background">{user.proceso?.nombre || 'General'}</td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                        user.rol === 'aprobador'
                          ? 'bg-[#E8F5E9] text-[#1B5E20] border-[#C8E6C9]'
                          : user.rol === 'revisor'
                          ? 'bg-[#FFF8E1] text-[#F57F17] border-[#FFECB3]'
                          : user.rol === 'elaborador'
                          ? 'bg-[#E3F2FD] text-[#1565C0] border-[#BBDEFB]'
                          : 'bg-[#F5F5F5] text-[#616161] border-[#E0E0E0]'
                      }`}>
                        {user.rol.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                        user.activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${user.activo ? 'bg-green-500' : 'bg-red-500'}`}></span>
                        {user.activo ? 'Activo' : 'Bloqueado'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleOpenDrawer(user)}
                          className="p-1.5 text-primary hover:bg-primary-container hover:text-on-primary-container rounded-md transition-colors"
                          title="Asignar permisos"
                        >
                          <span className="material-symbols-outlined text-[20px]">key</span>
                        </button>
                        <button
                          onClick={async () => {
                            await showAlert('Trazabilidad de Usuario', `Cargando bitácora de auditoría inalterable para ${user.nombre_completo}...`);
                          }}
                          className="p-1.5 text-on-surface-variant hover:bg-surface-container-high rounded-md transition-colors"
                          title="Trazabilidad"
                        >
                          <span className="material-symbols-outlined text-[20px]">history</span>
                        </button>
                        <button
                          onClick={() => toggleUserStatus(user)}
                          className={`p-1.5 rounded-md transition-colors ${
                            user.activo ? 'text-error hover:bg-error-container hover:text-on-error-container' : 'text-primary hover:bg-primary-container'
                          }`}
                          title={user.activo ? 'Bloquear usuario' : 'Desbloquear usuario'}
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {user.activo ? 'block' : 'lock_open'}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Right Drawer Panel overlay */}
      {drawerOpen && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setDrawerOpen(false)}
        ></div>
      )}

      {/* Right Drawer: Permission Details */}
      <aside className={`fixed top-0 right-0 w-full max-w-md h-full bg-surface-container-lowest shadow-[-4px_0_24px_rgba(0,0,0,0.1)] z-50 transform transition-transform duration-300 ease-in-out flex flex-col border-l border-outline-variant ${
        drawerOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        {selectedUser && (
          <>
            {/* Drawer Header */}
            <div className="p-6 border-b border-outline-variant flex justify-between items-start bg-surface">
              <div>
                <h3 className="font-headline-md text-headline-md text-on-background text-lg font-bold">Detalle de Permisos</h3>
                <p className="font-body-sm text-on-surface-variant text-xs mt-1">Configuración de accesos por módulo</p>
              </div>
              <button
                className="p-2 text-on-surface-variant hover:bg-surface-container-high rounded-full transition-colors"
                onClick={() => setDrawerOpen(false)}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* User Profile Card in Drawer */}
            <div className="p-6 border-b border-outline-variant bg-surface-container-low">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-full bg-secondary-container overflow-hidden border-2 border-primary flex items-center justify-center font-bold text-lg">
                  {selectedUser.avatar_url ? (
                    <img alt={selectedUser.nombre_completo} className="w-full h-full object-cover" src={selectedUser.avatar_url} />
                  ) : (
                    selectedUser.nombre_completo.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
                  )}
                </div>
                <div>
                  <h4 className="font-headline-sm text-[18px] font-semibold text-on-background leading-tight">{selectedUser.nombre_completo}</h4>
                  <p className="font-body-md text-on-surface-variant text-xs">{selectedUser.cargo}</p>
                  <div className="mt-2 flex gap-2 flex-wrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8F5E9] text-[#1B5E20] border border-[#C8E6C9]">
                      {selectedUser.rol.toUpperCase()}
                    </span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface border border-outline-variant text-on-surface-variant">
                      ID: {selectedUser.id.substring(0, 5)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Permissions List */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                {/* Module Group 1 */}
                <div className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
                  <div className="bg-surface-container-high px-4 py-3 border-b border-outline-variant font-label-md text-label-md text-on-background font-semibold flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-primary">edit_note</span>
                    Creación y Revisión Documental
                  </div>
                  <div className="p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-body-md text-on-background font-medium text-sm">Lectura</div>
                        <div className="font-body-sm text-on-surface-variant text-xs">Ver documentos en borrador</div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={drawerPermissions.lectura}
                          onChange={(e) => setDrawerPermissions({ ...drawerPermissions, lectura: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-surface-variant peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-body-md text-on-background font-medium text-sm">Escritura</div>
                        <div className="font-body-sm text-on-surface-variant text-xs">Crear y editar borradores</div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={drawerPermissions.escritura}
                          onChange={(e) => setDrawerPermissions({ ...drawerPermissions, escritura: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-surface-variant peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-body-md text-on-background font-medium text-sm">Aprobación Técnica</div>
                        <div className="font-body-sm text-on-surface-variant text-xs">Pasar a fase de firma final</div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={drawerPermissions.aprobacion_tecnica}
                          onChange={(e) => setDrawerPermissions({ ...drawerPermissions, aprobacion_tecnica: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-surface-variant peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Module Group 2 */}
                <div className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
                  <div className="bg-surface-container-high px-4 py-3 border-b border-outline-variant font-label-md text-label-md text-on-background font-semibold flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-primary">verified</span>
                    Aprobación y Firmas
                  </div>
                  <div className="p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-body-md text-on-background font-medium text-sm">Firma Digital (Token)</div>
                        <div className="font-body-sm text-on-surface-variant text-xs">Autorizar publicación de documentos</div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={drawerPermissions.firma_digital}
                          onChange={(e) => setDrawerPermissions({ ...drawerPermissions, firma_digital: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-surface-variant peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-body-md text-on-background font-medium text-sm">Rechazo con Observación</div>
                        <div className="font-body-sm text-on-surface-variant text-xs">Devolver a revisión con notas</div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={drawerPermissions.rechazo_observacion}
                          onChange={(e) => setDrawerPermissions({ ...drawerPermissions, rechazo_observacion: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-surface-variant peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Module Group 3 */}
                <div className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
                  <div className="bg-surface-container-high px-4 py-3 border-b border-outline-variant font-label-md text-label-md text-on-background font-semibold flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-primary">inventory_2</span>
                    Gestión de Archivo Central
                  </div>
                  <div className="p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-body-md text-on-background font-medium text-sm">Imprimir Copias Controladas</div>
                        <div className="font-body-sm text-on-surface-variant text-xs">Generar PDFs con marca de agua</div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={drawerPermissions.imprimir_copias}
                          onChange={(e) => setDrawerPermissions({ ...drawerPermissions, imprimir_copias: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-surface-variant peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-body-md text-on-background font-medium text-sm">Marcar Obsoleto</div>
                        <div className="font-body-sm text-on-surface-variant text-xs">Retirar documento de circulación</div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={drawerPermissions.marcar_obsoleto}
                          onChange={(e) => setDrawerPermissions({ ...drawerPermissions, marcar_obsoleto: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-surface-variant peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-6 border-t border-outline-variant bg-surface flex justify-end gap-3 shrink-0">
              <button
                className="px-6 py-2.5 border border-outline-variant rounded-full font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-high transition-colors text-sm"
                onClick={() => setDrawerOpen(false)}
              >
                Cancelar
              </button>
              <button
                onClick={handleSavePermissions}
                disabled={saving}
                className="px-6 py-2.5 bg-primary text-on-primary rounded-full font-label-md text-label-md hover:bg-on-primary-fixed-variant transition-colors shadow-sm text-sm"
              >
                {saving ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
};
