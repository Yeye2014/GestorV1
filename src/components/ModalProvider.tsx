import React, { createContext, useContext, useState } from 'react';

interface ModalContextType {
  showAlert: (title: string, message: string) => Promise<void>;
  showConfirm: (title: string, message: string) => Promise<boolean>;
  showPrompt: (title: string, message: string, defaultValue?: string) => Promise<string | null>;
  showDocumentTypePrompt: (title: string) => Promise<{ nombre: string; prefijo: string } | null>;
  showProcessPrompt: (
    title: string,
    defaultNombre?: string,
    defaultDesc?: string
  ) => Promise<{ nombre: string; descripcion: string } | null>;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export const useModals = () => {
  const context = useContext(ModalContext);
  if (!context) throw new Error('useModals must be used within a ModalProvider');
  return context;
};

type ModalState =
  | { type: 'alert'; title: string; message: string; resolve: () => void }
  | { type: 'confirm'; title: string; message: string; resolve: (val: boolean) => void }
  | { type: 'prompt'; title: string; message: string; defaultValue?: string; resolve: (val: string | null) => void }
  | { type: 'documentType'; title: string; resolve: (val: { nombre: string; prefijo: string } | null) => void }
  | { type: 'process'; title: string; defaultNombre?: string; defaultDesc?: string; resolve: (val: { nombre: string; descripcion: string } | null) => void }
  | null;

export const ModalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeModal, setActiveModal] = useState<ModalState>(null);

  // Input states for prompt/custom modals
  const [promptVal, setPromptVal] = useState('');
  const [docName, setDocName] = useState('');
  const [docPrefix, setDocPrefix] = useState('');
  const [procName, setProcName] = useState('');
  const [procDesc, setProcDesc] = useState('');

  const showAlert = (title: string, message: string) => {
    return new Promise<void>((resolve) => {
      setActiveModal({ type: 'alert', title, message, resolve });
    });
  };

  const showConfirm = (title: string, message: string) => {
    return new Promise<boolean>((resolve) => {
      setActiveModal({ type: 'confirm', title, message, resolve });
    });
  };

  const showPrompt = (title: string, message: string, defaultValue?: string) => {
    setPromptVal(defaultValue || '');
    return new Promise<string | null>((resolve) => {
      setActiveModal({ type: 'prompt', title, message, defaultValue, resolve });
    });
  };

  const showDocumentTypePrompt = (title: string) => {
    setDocName('');
    setDocPrefix('');
    return new Promise<{ nombre: string; prefijo: string } | null>((resolve) => {
      setActiveModal({ type: 'documentType', title, resolve });
    });
  };

  const showProcessPrompt = (title: string, defaultNombre?: string, defaultDesc?: string) => {
    setProcName(defaultNombre || '');
    setProcDesc(defaultDesc || '');
    return new Promise<{ nombre: string; descripcion: string } | null>((resolve) => {
      setActiveModal({ type: 'process', title, defaultNombre, defaultDesc, resolve });
    });
  };

  const handleClose = () => {
    if (!activeModal) return;
    if (activeModal.type === 'alert') {
      activeModal.resolve();
    } else if (activeModal.type === 'confirm') {
      activeModal.resolve(false);
    } else if (activeModal.type === 'prompt') {
      activeModal.resolve(null);
    } else {
      activeModal.resolve(null);
    }
    setActiveModal(null);
  };

  const handleConfirm = () => {
    if (!activeModal) return;
    if (activeModal.type === 'alert') {
      activeModal.resolve();
    } else if (activeModal.type === 'confirm') {
      activeModal.resolve(true);
    } else if (activeModal.type === 'prompt') {
      activeModal.resolve(promptVal);
    } else if (activeModal.type === 'documentType') {
      if (!docName.trim() || !docPrefix.trim()) return;
      activeModal.resolve({ nombre: docName, prefijo: docPrefix });
    } else if (activeModal.type === 'process') {
      if (!procName.trim() || !procDesc.trim()) return;
      activeModal.resolve({ nombre: procName, descripcion: procDesc });
    }
    setActiveModal(null);
  };

  return (
    <ModalContext.Provider value={{ showAlert, showConfirm, showPrompt, showDocumentTypePrompt, showProcessPrompt }}>
      {children}

      {activeModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[999] p-md backdrop-blur-sm">
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-2xl p-lg max-w-lg w-full animate-zoom-in font-sans">
            
            {/* Header */}
            <div className="flex justify-between items-center border-b border-outline-variant pb-md mb-md">
              <h3 className="font-headline-md text-headline-md text-on-surface flex items-center gap-xs font-semibold text-lg">
                {activeModal.type === 'alert' && (
                  <span className="material-symbols-outlined text-warning">warning</span>
                )}
                {activeModal.type === 'confirm' && (
                  <span className="material-symbols-outlined text-primary font-semibold">help</span>
                )}
                {activeModal.type === 'prompt' && (
                  <span className="material-symbols-outlined text-primary">edit</span>
                )}
                {activeModal.type === 'documentType' && (
                  <span className="material-symbols-outlined text-primary">add_card</span>
                )}
                {activeModal.type === 'process' && (
                  <span className="material-symbols-outlined text-primary">schema</span>
                )}
                {activeModal.title}
              </h3>
              <button onClick={handleClose} className="text-on-surface-variant hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Content */}
            <div className="mb-lg text-sm text-on-surface">
              {activeModal.type === 'alert' && <p>{activeModal.message}</p>}
              {activeModal.type === 'confirm' && <p>{activeModal.message}</p>}
              {activeModal.type === 'prompt' && (
                <div className="flex flex-col gap-sm">
                  <p>{activeModal.message}</p>
                  <input
                    type="text"
                    value={promptVal}
                    onChange={(e) => setPromptVal(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm h-[40px] focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                    autoFocus
                    onKeyDown={(e) => e.key === 'Enter' && handleConfirm()}
                  />
                </div>
              )}
              {activeModal.type === 'documentType' && (
                <div className="space-y-md">
                  <div className="flex flex-col gap-xs">
                    <label className="text-xs font-semibold text-on-surface">Tipo de Documento *</label>
                    <input
                      type="text"
                      required
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      placeholder="Ej: Procedimiento Operativo"
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm h-[40px] focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                      autoFocus
                    />
                  </div>
                  <div className="flex flex-col gap-xs">
                    <label className="text-xs font-semibold text-on-surface">Prefijo / Iniciales (Max 5 caracteres) *</label>
                    <input
                      type="text"
                      required
                      maxLength={5}
                      value={docPrefix}
                      onChange={(e) => setDocPrefix(e.target.value)}
                      placeholder="Ej: POE"
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm h-[40px] focus:ring-1 focus:ring-primary focus:border-primary outline-none font-mono uppercase"
                    />
                  </div>
                </div>
              )}
              {activeModal.type === 'process' && (
                <div className="space-y-md">
                  <div className="flex flex-col gap-xs">
                    <label className="text-xs font-semibold text-on-surface">Nombre del Macroproceso *</label>
                    <input
                      type="text"
                      required
                      value={procName}
                      onChange={(e) => setProcName(e.target.value)}
                      placeholder="Ej: Procesos Misionales"
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm h-[40px] focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                      autoFocus
                    />
                  </div>
                  <div className="flex flex-col gap-xs">
                    <label className="text-xs font-semibold text-on-surface">Subprocesos / Descripción *</label>
                    <input
                      type="text"
                      required
                      value={procDesc}
                      onChange={(e) => setProcDesc(e.target.value)}
                      placeholder="Ej: Urgencias, UCI, Cirugía, Consulta Externa"
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-sm p-sm h-[40px] focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="flex justify-end gap-sm pt-md border-t border-outline-variant">
              {activeModal.type !== 'alert' && (
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-lg py-2 rounded-lg border border-outline text-on-surface hover:bg-surface-container-high transition-colors font-label-md text-xs font-semibold"
                >
                  Cancelar
                </button>
              )}
              <button
                type="button"
                onClick={handleConfirm}
                disabled={
                  (activeModal.type === 'documentType' && (!docName.trim() || !docPrefix.trim())) ||
                  (activeModal.type === 'process' && (!procName.trim() || !procDesc.trim()))
                }
                className="px-lg py-2 bg-primary text-on-primary hover:opacity-90 rounded-lg transition-colors font-label-md text-xs font-semibold disabled:opacity-50"
              >
                {activeModal.type === 'alert' ? 'Aceptar' : 'Confirmar'}
              </button>
            </div>

          </div>
        </div>
      )}
    </ModalContext.Provider>
  );
};
