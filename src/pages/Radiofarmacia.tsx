import React, { useState } from 'react';

interface BperDoc {
  codigo: string;
  nombre: string;
  version: string;
  fechaEmision: string;
  estado: 'vigente' | 'vencido';
  objetivo?: string;
  responsable?: string;
}

interface BperCheck {
  id: string;
  variable: string;
  rangoEspecificacion: string;
  valorMedido: string;
  unidad: string;
  cumple: boolean;
  operario: string;
}

interface MatrizItem {
  criterio: string;
  requisito: string;
  frecuencia: string;
  estado: 'conforme' | 'no_conforme' | 'no_aplica';
}

export const Radiofarmacia: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'docs' | 'matriz' | 'lotes'>('docs');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);
  const [selectedBperDoc, setSelectedBperDoc] = useState<BperDoc | null>(null);

  const [lotes, setLotes] = useState<BperCheck[]>([
    { id: '1', variable: 'Actividad del Radioisótopo (Tc-99m)', rangoEspecificacion: '20.0 - 50.0', valorMedido: '34.5', unidad: 'mCi', cumple: true, operario: 'Ing. Ruiz' },
    { id: '2', variable: 'Pureza Radioquímica', rangoEspecificacion: '>= 95.0', valorMedido: '98.2', unidad: '%', cumple: true, operario: 'Ing. Ruiz' },
    { id: '3', variable: 'Presión Cabina Flujo Laminar', rangoEspecificacion: '-15.0 a -5.0', valorMedido: '-10.2', unidad: 'Pa', cumple: true, operario: 'Enf. Díaz' },
    { id: '4', variable: 'Recuento de partículas en el aire clase A', rangoEspecificacion: '<= 3520', valorMedido: '1200', unidad: '/m3', cumple: true, operario: 'Dra. Laura Pérez' }
  ]);

  // Form states to add a new measurement
  const [newVariable, setNewVariable] = useState('');
  const [newMinMax, setNewMinMax] = useState('');
  const [newValor, setNewValor] = useState('');
  const [newUnidad, setNewUnidad] = useState('');
  const [newOperario, setNewOperario] = useState('');

  const bperDocs: BperDoc[] = [
    { 
      codigo: 'PO-BPER-001', 
      nombre: 'Procedimiento Operativo Estándar - Preparación Radiofármacos', 
      version: 'v3.2', 
      fechaEmision: '12/05/2023', 
      estado: 'vigente',
      objetivo: 'Estandarizar el procedimiento de fraccionamiento y elución de generadores de Mo-99/Tc-99m en las áreas blindadas de radiofarmacia.',
      responsable: 'Dra. Laura Pérez'
    },
    { 
      codigo: 'MN-BPER-004', 
      nombre: 'Manual de Bioseguridad en Área Caliente', 
      version: 'v2.0', 
      fechaEmision: '10/10/2022', 
      estado: 'vencido',
      objetivo: 'Establecer lineamientos de protección radiológica y contención microbiológica para el personal ocupacionalmente expuesto (POE).',
      responsable: 'Ing. Ruiz'
    },
    { 
      codigo: 'RG-BPER-012', 
      nombre: 'Registro de Control de Calidad Tecnecio-99m', 
      version: 'v1.5', 
      fechaEmision: '05/08/2023', 
      estado: 'vigente',
      objetivo: 'Documentar el control de pureza radioquímica, pH y actividad de cada elución del radioisótopo.',
      responsable: 'Ing. Ruiz'
    },
    { 
      codigo: 'PT-BPER-008', 
      nombre: 'Protocolo de Limpieza y Desinfección Cabinas de Flujo Laminar', 
      version: 'v4.1', 
      fechaEmision: '22/11/2023', 
      estado: 'vigente',
      objetivo: 'Definir el proceso de sanitización de superficies de trabajo clase A utilizando alcohol isopropílico al 70%.',
      responsable: 'Enf. Díaz'
    }
  ];

  const matrizItems: MatrizItem[] = [
    { criterio: 'Blindaje de jeringas', requisito: 'Uso obligatorio de blindaje de plomo/tungsteno para fraccionamiento', frecuencia: 'Diario (Cada dosis)', estado: 'conforme' },
    { criterio: 'Calibrador de dosis (Activímetro)', requisito: 'Calibración de constancia e integridad de la cámara de ionización', frecuencia: 'Semestral', estado: 'conforme' },
    { criterio: 'Monitoreo de Radiación', requisito: 'Fricciones y dosimetría ambiental en zona caliente y fría', frecuencia: 'Semanal', estado: 'conforme' },
    { criterio: 'Tasa de dosis en superficie', requisito: 'Medición de radiación residual en contenedores externos de despacho', frecuencia: 'Cada despacho', estado: 'no_conforme' }
  ];

  const showToastMsg = (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleAddMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVariable || !newValor || !newOperario) return;

    const val = parseFloat(newValor);
    let ok = true;
    if (newMinMax) {
      if (newMinMax.includes('-')) {
        const parts = newMinMax.split('-').map(parseFloat);
        if (parts.length === 2) {
          ok = val >= parts[0] && val <= parts[1];
        }
      } else if (newMinMax.startsWith('>=')) {
        const limit = parseFloat(newMinMax.replace('>=', ''));
        ok = val >= limit;
      } else if (newMinMax.startsWith('<=')) {
        const limit = parseFloat(newMinMax.replace('<=', ''));
        ok = val <= limit;
      }
    }

    const item: BperCheck = {
      id: String(lotes.length + 1),
      variable: newVariable,
      rangoEspecificacion: newMinMax || 'N/A',
      valorMedido: newValor,
      unidad: newUnidad || '',
      cumple: ok,
      operario: newOperario
    };

    setLotes([...lotes, item]);
    showToastMsg(`Medición registrada con éxito para "${newVariable}". Cumplimiento: ${ok ? 'CONFORME' : 'FUERA DE ESPECIFICACIÓN'}.`, ok ? 'success' : 'warning');
    setNewVariable('');
    setNewMinMax('');
    setNewValor('');
    setNewUnidad('');
    setNewOperario('');
  };

  return (
    <div className="p-0 flex flex-col gap-lg relative">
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
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-surface rounded-xl p-lg shadow-[0px_2px_4px_rgba(0,0,0,0.05)] border border-outline-variant/30 bg-surface-container-lowest">
        <div>
          <h1 className="text-headline-lg font-headline-lg text-primary mb-1">Control de Radiofarmacia y Buenas Prácticas (Res. 560)</h1>
          <p className="text-body-md font-body-md text-on-surface-variant">Panel de control normativo y operativo BPER</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <button 
            className="flex items-center justify-center gap-2 px-6 py-3 bg-surface hover:bg-surface-container transition-colors text-primary border border-primary rounded-lg text-label-md font-label-md font-semibold w-full sm:w-auto cursor-pointer"
            onClick={() => setActiveTab('matriz')}
          >
            <span className="material-symbols-outlined text-lg">visibility</span>
            Ver Matriz 560
          </button>
          <button 
            className="flex items-center justify-center gap-2 px-6 py-3 bg-primary hover:bg-opacity-95 transition-colors text-on-primary rounded-lg text-label-md font-label-md font-semibold w-full sm:w-auto shadow-sm cursor-pointer"
            onClick={() => setActiveTab('lotes')}
          >
            <span className="material-symbols-outlined text-lg">add_circle</span>
            Registrar operación crítica
          </button>
        </div>
      </div>

      {/* Alertas BPER (Bento Grid) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Alerta 1 */}
        <div 
          onClick={() => {
            setActiveTab('docs');
            showToastMsg('Visualizando documentos vencidos BPER.', 'info');
          }}
          className="bg-surface-container-lowest cursor-pointer rounded-xl p-6 border-l-4 border-error shadow-[0px_2px_4px_rgba(0,0,0,0.05)] flex items-start gap-4 transition-transform hover:-translate-y-1 duration-200"
        >
          <div className="bg-error-container p-3 rounded-full text-on-error-container shrink-0">
            <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
          </div>
          <div>
            <h3 className="text-label-md font-label-md text-on-surface-variant uppercase tracking-wider mb-1">Documentos Vencidos</h3>
            <div className="flex items-end gap-2">
              <span className="text-headline-lg font-headline-lg text-error leading-none">1</span>
              <span className="text-body-sm font-body-sm text-error mb-1 font-medium">requiere revisión</span>
            </div>
          </div>
        </div>
        {/* Alerta 2 */}
        <div 
          onClick={() => {
            setActiveTab('lotes');
            showToastMsg('Faltan registros diarios de radiación.', 'info');
          }}
          className="bg-surface-container-lowest cursor-pointer rounded-xl p-6 border-l-4 border-[#d97706] shadow-[0px_2px_4px_rgba(0,0,0,0.05)] flex items-start gap-4 transition-transform hover:-translate-y-1 duration-200"
        >
          <div className="bg-[#fef3c7] p-3 rounded-full text-[#92400e] shrink-0">
            <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>assignment_late</span>
          </div>
          <div>
            <h3 className="text-label-md font-label-md text-on-surface-variant uppercase tracking-wider mb-1">Registros Faltantes</h3>
            <div className="flex items-end gap-2">
              <span className="text-headline-lg font-headline-lg text-[#d97706] leading-none">2</span>
              <span className="text-body-sm font-body-sm text-[#d97706] mb-1 font-medium">pendientes esta semana</span>
            </div>
          </div>
        </div>
        {/* Alerta 3 */}
        <div 
          onClick={() => {
            setActiveTab('matriz');
            showToastMsg('Hay hallazgos abiertos en la matriz de cumplimiento técnico.', 'warning');
          }}
          className="bg-surface-container-lowest cursor-pointer rounded-xl p-6 border-l-4 border-[#d97706] shadow-[0px_2px_4px_rgba(0,0,0,0.05)] flex items-start gap-4 transition-transform hover:-translate-y-1 duration-200"
        >
          <div className="bg-[#fef3c7] p-3 rounded-full text-[#92400e] shrink-0">
            <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>rule_folder</span>
          </div>
          <div>
            <h3 className="text-label-md font-label-md text-on-surface-variant tracking-wider mb-1 uppercase">Evidencias Incompletas</h3>
            <div className="flex items-end gap-2">
              <span className="text-headline-lg font-headline-lg text-[#d97706] leading-none">1</span>
              <span className="text-body-sm font-body-sm text-[#d97706] mb-1 font-medium">caso no conforme</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Tab System */}
      <div className="bg-surface rounded-xl shadow-[0px_2px_4px_rgba(0,0,0,0.05)] border border-outline-variant/30 flex flex-col flex-grow min-h-[500px] bg-surface-container-lowest overflow-hidden">
        {/* Tab Headers */}
        <div className="flex border-b border-outline-variant/50 px-2 overflow-x-auto bg-surface-container-low">
          <button
            onClick={() => setActiveTab('docs')}
            className={`px-6 py-4 text-label-md font-label-md font-semibold whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
              activeTab === 'docs'
                ? 'text-primary border-primary bg-surface-container-lowest'
                : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-low border-transparent'
            }`}
          >
            Documentos BPER
          </button>
          <button
            onClick={() => setActiveTab('matriz')}
            className={`px-6 py-4 text-label-md font-label-md font-semibold whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
              activeTab === 'matriz'
                ? 'text-primary border-primary bg-surface-container-lowest'
                : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-low border-transparent'
            }`}
          >
            Matriz Resolución 560
          </button>
          <button
            onClick={() => setActiveTab('lotes')}
            className={`px-6 py-4 text-label-md font-label-md font-semibold whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
              activeTab === 'lotes'
                ? 'text-primary border-primary bg-surface-container-lowest'
                : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-low border-transparent'
            }`}
          >
            Control de Calidad y Lotes
          </button>
        </div>

        {/* Tab Content: Documentos BPER */}
        {activeTab === 'docs' && (
          <div className="flex-grow flex flex-col">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-container-low text-on-surface-variant border-b border-outline-variant/50 sticky top-0">
                  <tr>
                    <th className="px-6 py-4 text-label-md font-label-md font-semibold uppercase tracking-wider">Código</th>
                    <th className="px-6 py-4 text-label-md font-label-md font-semibold uppercase tracking-wider">Nombre del Documento</th>
                    <th className="px-6 py-4 text-label-md font-label-md font-semibold uppercase tracking-wider">Versión</th>
                    <th className="px-6 py-4 text-label-md font-label-md font-semibold uppercase tracking-wider">Fecha Emisión</th>
                    <th className="px-6 py-4 text-label-md font-label-md font-semibold uppercase tracking-wider">Estado</th>
                    <th className="px-6 py-4 text-label-md font-label-md font-semibold uppercase tracking-wider text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20 text-body-sm font-body-sm text-on-surface">
                  {bperDocs.map((doc) => (
                    <tr key={doc.codigo} className="hover:bg-surface-container-low/30 transition-colors group">
                      <td className="px-6 py-4 font-mono text-xs font-semibold text-primary">{doc.codigo}</td>
                      <td className="px-6 py-4 font-medium">{doc.nombre}</td>
                      <td className="px-6 py-4 text-on-surface-variant font-code-sm">{doc.version}</td>
                      <td className="px-6 py-4 text-on-surface-variant">{doc.fechaEmision}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                          doc.estado === 'vigente'
                            ? 'bg-[#dcfce7] text-[#166534] border-[#bbf7d0]'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${doc.estado === 'vigente' ? 'bg-[#166534]' : 'bg-red-600'}`}></span>
                          {doc.estado === 'vigente' ? 'Vigente' : 'Vencido'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => {
                            setSelectedBperDoc(doc);
                          }}
                          className="text-primary hover:bg-primary-fixed hover:text-on-primary-fixed-variant p-1.5 rounded-md cursor-pointer transition-colors"
                          title="Visualizar documento BPER"
                        >
                          <span className="material-symbols-outlined text-lg">visibility</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-outline-variant/30 p-4 flex items-center justify-between text-body-sm font-body-sm text-on-surface-variant bg-surface-container-low/10 rounded-b-xl mt-auto">
              <div>Mostrando 1 a {bperDocs.length} de {bperDocs.length} documentos BPER</div>
              <div className="flex items-center gap-2">
                <button className="p-1 rounded hover:bg-surface-variant text-outline cursor-not-allowed" disabled>
                  <span className="material-symbols-outlined text-lg">chevron_left</span>
                </button>
                <span className="px-2 font-medium text-on-surface">1</span>
                <button className="p-1 rounded hover:bg-surface-variant text-primary cursor-not-allowed" disabled>
                  <span className="material-symbols-outlined text-lg">chevron_right</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content: Matriz Resolución 560 */}
        {activeTab === 'matriz' && (
          <div className="flex-grow flex flex-col">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-container-low text-on-surface-variant border-b border-outline-variant/50 sticky top-0">
                  <tr>
                    <th className="px-6 py-4 text-label-md font-label-md font-semibold uppercase tracking-wider">Criterio Técnico</th>
                    <th className="px-6 py-4 text-label-md font-label-md font-semibold uppercase tracking-wider">Requisito Res. 560</th>
                    <th className="px-6 py-4 text-label-md font-label-md font-semibold uppercase tracking-wider">Frecuencia</th>
                    <th className="px-6 py-4 text-label-md font-label-md font-semibold uppercase tracking-wider">Estado Cumplimiento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20 text-body-sm font-body-sm text-on-surface">
                  {matrizItems.map((item, idx) => (
                    <tr key={idx} className="hover:bg-surface-container-low/30 transition-colors">
                      <td className="px-6 py-4 font-semibold text-primary">{item.criterio}</td>
                      <td className="px-6 py-4 text-on-surface">{item.requisito}</td>
                      <td className="px-6 py-4 text-on-surface-variant font-medium">{item.frecuencia}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${
                          item.estado === 'conforme'
                            ? 'bg-[#dcfce7] text-[#166534] border-[#bbf7d0]'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}>
                          {item.estado === 'conforme' ? 'Conforme BPER' : 'Hallazgo / Ajuste'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-outline-variant/30 p-4 text-center font-body-sm text-on-surface-variant bg-surface-container-low/10 rounded-b-xl mt-auto">
              Métricas e indicadores consolidados en base a la norma de medicina nuclear e inmunorradioterapia.
            </div>
          </div>
        )}

        {/* Tab Content: Control de Calidad y Lotes */}
        {activeTab === 'lotes' && (
          <div className="flex-grow flex flex-col p-lg gap-lg">
            <div className="flex flex-col xl:flex-row gap-lg">
              {/* Measurements Table */}
              <div className="xl:w-2/3 border border-outline-variant/40 rounded-xl overflow-hidden shadow-sm flex flex-col">
                <div className="p-md border-b border-outline-variant bg-surface-container-low flex justify-between items-center">
                  <h3 className="font-headline-md text-sm text-on-surface">Inspecciones del Lote Reciente (Lote: BPER-20260607-A)</h3>
                  <span className="inline-flex items-center px-sm py-xs rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-label-md text-xs">
                    Lote Validado / Listo para Liberar
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low border-b border-outline-variant">
                        <th className="p-md font-label-md text-label-md text-on-surface-variant">Parámetro Variable</th>
                        <th className="p-md font-label-md text-label-md text-on-surface-variant">Especificación Requerida</th>
                        <th className="p-md font-label-md text-label-md text-on-surface-variant">Medición Registrada</th>
                        <th className="p-md font-label-md text-label-md text-on-surface-variant">Unidades</th>
                        <th className="p-md font-label-md text-label-md text-on-surface-variant text-center">Cumple BPER</th>
                        <th className="p-md font-label-md text-label-md text-on-surface-variant">Operador / Firma</th>
                      </tr>
                    </thead>
                    <tbody className="font-body-sm text-body-sm text-on-surface divide-y divide-outline-variant">
                      {lotes.map((c) => (
                        <tr key={c.id} className="hover:bg-surface-container-low transition-colors">
                          <td className="p-md font-semibold">{c.variable}</td>
                          <td className="p-md font-code-sm text-code-sm text-on-surface-variant">{c.rangoEspecificacion}</td>
                          <td className={`p-md font-code-sm text-code-sm font-bold ${c.cumple ? 'text-primary' : 'text-error'}`}>{c.valorMedido}</td>
                          <td className="p-md text-on-surface-variant font-medium">{c.unidad}</td>
                          <td className="p-md text-center">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                              c.cumple 
                                ? 'bg-[#dcfce7] text-[#166534] border-[#bbf7d0]' 
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}>
                              {c.cumple ? 'SI' : 'NO'}
                            </span>
                          </td>
                          <td className="p-md text-on-surface-variant font-medium">{c.operario}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Add Measurement Form */}
              <div className="xl:w-1/3 bg-surface-container-low border border-outline-variant/50 rounded-xl p-md flex flex-col gap-md">
                <h3 className="font-headline-md text-sm text-on-surface border-b border-outline-variant/50 pb-2">Registrar Variable Crítica</h3>
                <form onSubmit={handleAddMeasurement} className="flex flex-col gap-sm">
                  <div className="flex flex-col gap-xs">
                    <label className="text-xs font-semibold text-on-surface">Nombre de Variable *</label>
                    <input 
                      type="text" 
                      className="rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm h-[36px] outline-none" 
                      placeholder="Ej: pH de Solución" 
                      value={newVariable}
                      onChange={e => setNewVariable(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-xs">
                    <label className="text-xs font-semibold text-on-surface">Especificación (Ej: 4.5-6.0 o &gt;=95)</label>
                    <input 
                      type="text" 
                      className="rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm h-[36px] outline-none" 
                      placeholder="Ej: 4.5-6.0" 
                      value={newMinMax}
                      onChange={e => setNewMinMax(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-sm">
                    <div className="flex flex-col gap-xs">
                      <label className="text-xs font-semibold text-on-surface">Valor Medido *</label>
                      <input 
                        type="text" 
                        className="rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm h-[36px] outline-none" 
                        placeholder="5.2" 
                        value={newValor}
                        onChange={e => setNewValor(e.target.value)}
                        required
                      />
                    </div>
                    <div className="flex flex-col gap-xs">
                      <label className="text-xs font-semibold text-on-surface">Unidad</label>
                      <input 
                        type="text" 
                        className="rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm h-[36px] outline-none" 
                        placeholder="pH" 
                        value={newUnidad}
                        onChange={e => setNewUnidad(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-xs">
                    <label className="text-xs font-semibold text-on-surface">Operador Responsable *</label>
                    <input 
                      type="text" 
                      className="rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm h-[36px] outline-none" 
                      placeholder="Ej: Ing. Ruiz" 
                      value={newOperario}
                      onChange={e => setNewOperario(e.target.value)}
                      required
                    />
                  </div>
                  <button 
                    type="submit" 
                    className="mt-md w-full bg-primary text-on-primary font-label-md text-label-md py-sm rounded-lg shadow-sm hover:bg-opacity-95 transition-colors cursor-pointer"
                  >
                    Registrar en Lote
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: VISUALIZADOR DE DOCUMENTO BPER */}
      {selectedBperDoc && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-2xl max-w-lg w-full overflow-hidden animate-zoom-in">
            <div className="p-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h3 className="font-headline-md text-[18px] font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">description</span>
                Visor: {selectedBperDoc.codigo}
              </h3>
              <button onClick={() => setSelectedBperDoc(null)} className="text-outline hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-md space-y-md">
              <div className="space-y-xs">
                <p className="text-xs uppercase tracking-wider text-outline">Título Oficial</p>
                <p className="text-on-surface font-semibold text-lg">{selectedBperDoc.nombre}</p>
              </div>
              <div className="grid grid-cols-3 gap-sm">
                <div className="space-y-xs">
                  <p className="text-xs uppercase tracking-wider text-outline">Versión</p>
                  <p className="text-on-surface font-code-sm font-medium">{selectedBperDoc.version}</p>
                </div>
                <div className="space-y-xs">
                  <p className="text-xs uppercase tracking-wider text-outline">Fecha Emisión</p>
                  <p className="text-on-surface">{selectedBperDoc.fechaEmision}</p>
                </div>
                <div className="space-y-xs">
                  <p className="text-xs uppercase tracking-wider text-outline">Estado</p>
                  <p className="text-on-surface">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold ${
                      selectedBperDoc.estado === 'vigente' ? 'bg-[#dcfce7] text-[#166534]' : 'bg-red-50 text-red-700'
                    }`}>
                      {selectedBperDoc.estado.toUpperCase()}
                    </span>
                  </p>
                </div>
              </div>
              <div className="space-y-xs">
                <p className="text-xs uppercase tracking-wider text-outline">Objetivo del Procedimiento</p>
                <p className="text-on-surface text-sm text-justify bg-surface-container-low p-2 rounded border border-outline-variant leading-relaxed">
                  {selectedBperDoc.objetivo}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div className="space-y-xs">
                  <p className="text-xs uppercase tracking-wider text-outline">Responsable / Operario</p>
                  <p className="text-on-surface text-sm">{selectedBperDoc.responsable}</p>
                </div>
                <div className="space-y-xs">
                  <p className="text-xs uppercase tracking-wider text-outline">Vigilancia Técnica</p>
                  <p className="text-on-surface text-sm">Normativa BPER Resolución 560</p>
                </div>
              </div>
              <div className="border-t border-outline-variant pt-md flex items-center justify-between">
                <button 
                  onClick={() => {
                    showToastMsg(`Descargando copia controlada de ${selectedBperDoc.codigo}...`, 'success');
                    setSelectedBperDoc(null);
                  }}
                  className="px-md py-2 border border-outline text-primary font-label-md text-label-md hover:bg-surface-container-high rounded transition-colors flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  Descargar PDF
                </button>
                <button 
                  onClick={() => setSelectedBperDoc(null)}
                  className="px-md py-2 bg-primary text-on-primary font-label-md text-label-md hover:bg-opacity-95 rounded shadow transition-colors"
                >
                  Cerrar Visor
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
