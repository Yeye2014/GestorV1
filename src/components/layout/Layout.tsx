import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useModals } from '../ModalProvider';
import { searchVectorStore, generateAnswer, getIaConfig } from '../../lib/aiService';

interface NavItem {
  name: string;
  path: string;
  icon: string;
}

export const Layout: React.FC = () => {
  const location = useLocation();
  const { showConfirm, showAlert } = useModals();
  const [showChat, setShowChat] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'bot'; text: string }>>([
    { sender: 'bot', text: '¡Hola! Soy tu Asesor de Calidad virtual (Mini-RAG). Puedo responder preguntas sobre los documentos del listado maestro o normas ISO 9001. ¿En qué te puedo colaborar hoy?' }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;

    const userText = inputVal;
    setMessages(prev => [...prev, { sender: 'user', text: userText }]);
    setInputVal('');
    setIsTyping(true);

    const config = getIaConfig();
    const hasApiKey = config.apiKey && !config.apiKey.includes('****') && config.apiKey.trim().length > 0;

    // Helper function for the local fallback search
    const runFallbackSearch = async () => {
      try {
        const { data: docs } = await supabase
          .from('documentos_maestros')
          .select(`
            codigo_oficial,
            titulo,
            alcance,
            proceso:procesos (nombre),
            tipo_documental:tipos_documentales (nombre)
          `);

        const lowerText = userText.toLowerCase();
        const match = docs?.find(d => 
          d.titulo.toLowerCase().includes(lowerText) || 
          d.codigo_oficial?.toLowerCase().includes(lowerText)
        );

        setIsTyping(false);

        if (match) {
          const procName = Array.isArray(match.proceso) 
            ? (match.proceso as any)[0]?.nombre 
            : (match.proceso as any)?.nombre;
            
          const typeName = Array.isArray(match.tipo_documental) 
            ? (match.tipo_documental as any)[0]?.nombre 
            : (match.tipo_documental as any)?.nombre;

          setMessages(prev => [...prev, {
            sender: 'bot',
            text: `Encontré un documento relacionado (Búsqueda local):\n\n**${match.codigo_oficial} - ${match.titulo}**\n\n* **Proceso**: ${procName || 'General'}\n* **Tipo**: ${typeName || 'General'}\n* **Alcance**: ${match.alcance || 'No especificado'}\n\n*(Nota: El Asesor está funcionando en modo local simplificado. Configure su API Key en Configuración Global > IA para habilitar el RAG vectorial inteligente)*`
          }]);
          return;
        }

        // General fallbacks
        if (lowerText.includes('iso') || lowerText.includes('9001')) {
          setMessages(prev => [...prev, {
            sender: 'bot',
            text: 'La norma **ISO 9001:2015** exige que la organización mantenga "información documentada" (requisito 7.5). Nuestro sistema documental asegura esto mediante el Listado Maestro, el control de versiones y el registro inalterable de firmas.\n\n*(Nota: Configure su API Key en Configuración Global > IA para habilitar RAG semántico)*'
          }]);
        } else if (lowerText.includes('bper') || lowerText.includes('radiofarmacia')) {
          setMessages(prev => [...prev, {
            sender: 'bot',
            text: 'Las directrices **BPER** (Buenas Prácticas de Elaboración de Radiofármacos) exigen el registro y control riguroso de parámetros críticos. En el Módulo 11 (Radiofarmacia) puedes verificar y registrar las especificaciones de cada lote.\n\n*(Nota: Configure su API Key en Configuración Global > IA para habilitar RAG semántico)*'
          }]);
        } else if (lowerText.includes('crear') || lowerText.includes('nuevo')) {
          setMessages(prev => [...prev, {
            sender: 'bot',
            text: 'Para crear un nuevo documento controlado, haz clic en el botón "+ Nuevo documento" en la parte superior derecha de la pantalla. Podrás ingresar los metadatos y simular la carga de tu borrador.'
          }]);
        } else {
          setMessages(prev => [...prev, {
            sender: 'bot',
            text: `No encontré coincidencias para "${userText}" en los documentos de calidad. ¿Te gustaría consultar el Listado Maestro o refinar tu búsqueda?\n\n*(Nota: Para obtener respuestas inteligentes y razonadas de la IA, configure su API Key en Configuración Global > IA)*`
          }]);
        }
      } catch (err) {
        setIsTyping(false);
        setMessages(prev => [...prev, { sender: 'bot', text: 'Lo siento, ocurrió un error al consultar el sistema local.' }]);
      }
    };

    if (!hasApiKey) {
      // No API Key, run fallback search immediately
      setTimeout(runFallbackSearch, 800);
      return;
    }

    try {
      // 1. Search vector database
      const matchedSections = await searchVectorStore(userText, config, 3, 0.2);

      // 2. Build context
      let context = 'No se encontraron documentos exactos relacionados.';
      if (matchedSections.length > 0) {
        context = matchedSections.map(s => s.content).join('\n---\n');
      }

      // 3. Generate answer from LLM
      const answer = await generateAnswer(config.promptChatbox, context, userText, config);
      
      setIsTyping(false);
      setMessages(prev => [...prev, { sender: 'bot', text: answer }]);
    } catch (err: any) {
      console.warn('RAG search failed, falling back to local search:', err);
      // Fallback in case of API errors
      runFallbackSearch();
    }
  };

  const navItems: NavItem[] = [
    { name: 'Dashboard', path: '/', icon: 'dashboard' },
    { name: 'Creación Documental', path: '/creacion', icon: 'edit_document' },
    { name: 'Revisión Documental', path: '/revision', icon: 'rate_review' },
    { name: 'Listado Maestro', path: '/listado-maestro', icon: 'format_list_bulleted' },
    { name: 'Copias Controladas', path: '/copias-controladas', icon: 'file_copy' },
    { name: 'Documentos Obsoletos', path: '/documentos-obsoletos', icon: 'archive' },
    { name: 'Registros', path: '/registros', icon: 'inventory' },
    { name: 'Radiofarmacia / BPER', path: '/radiofarmacia', icon: 'medication' },
    { name: 'Auditoría y Reportes', path: '/auditoria', icon: 'analytics' },
    { name: 'Usuarios y Permisos', path: '/usuarios-permisos', icon: 'group' },
    { name: 'Alerta y Notificaciones', path: '/alertas', icon: 'notifications_active' },
    { name: 'Trazabilidad / Bitácora', path: '/trazabilidad', icon: 'history' },
    { name: 'Configuración Global', path: '/configuracion', icon: 'settings' }
  ];

  return (
    <div className="bg-background text-on-background font-body-md text-body-md overflow-x-hidden antialiased min-h-screen">
      {/* SideNavBar */}
      <nav className={`fixed left-0 top-0 h-full bg-primary dark:bg-on-primary-fixed shadow-sm flex flex-col py-md px-sm overflow-y-auto z-50 sidebar-scroll transition-all duration-300 ${
        isSidebarCollapsed ? 'w-[72px]' : 'w-[260px]'
      }`}>
        {/* Sidebar Header & Toggle */}
        <div className={`mb-xl px-md flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
          {!isSidebarCollapsed && (
            <div className="flex flex-col">
              <span className="font-headline-md text-headline-md font-extrabold text-white">SaludIPS</span>
              <span className="font-label-md text-xs text-primary-fixed-dim/80">Gestor Documental</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="p-xs text-white hover:bg-white/10 rounded-full transition-colors focus:outline-none cursor-pointer"
            title={isSidebarCollapsed ? "Expandir menú" : "Colapsar menú"}
          >
            <span className="material-symbols-outlined">
              {isSidebarCollapsed ? 'chevron_right' : 'menu_open'}
            </span>
          </button>
        </div>

        {/* Navigation List */}
        <div className="flex-grow">
          <ul className="flex flex-col gap-xs">
            {navItems.map((item) => {
              const itemPathname = item.path.split('?')[0];
              const itemSearch = item.path.split('?')[1] || '';
              
              let isActive = false;
              if (itemSearch) {
                isActive = location.pathname === itemPathname && location.search.includes(itemSearch);
              } else {
                isActive = location.pathname === itemPathname;
              }
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={`flex items-center gap-sm px-md py-sm rounded-lg transition-all duration-200 active:opacity-90 ${
                      isSidebarCollapsed ? 'justify-center' : ''
                    } ${
                      isActive
                        ? 'bg-tertiary text-tertiary-fixed-dim font-bold border-l-4 border-tertiary-fixed scale-98'
                        : 'text-on-primary-container opacity-80 hover:opacity-100 hover:bg-primary-container hover:text-on-primary-container'
                    }`}
                    title={isSidebarCollapsed ? item.name : undefined}
                  >
                    <span className="material-symbols-outlined">{item.icon}</span>
                    {!isSidebarCollapsed && (
                      <span className="font-label-md text-label-md">{item.name}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Sidebar Footer Option: Cerrar Sesión */}
        <div className="mt-auto border-t border-white/10 pt-md">
          <button
            type="button"
            onClick={async () => {
              const confirmed = await showConfirm('Cerrar Sesión', '¿Está seguro de que desea cerrar sesión?');
              if (confirmed) {
                await showAlert('Sesión Cerrada', 'Simulación de cierre de sesión.');
              }
            }}
            className={`w-full flex items-center gap-sm px-md py-sm rounded-lg text-red-300 hover:bg-red-500/10 transition-all cursor-pointer active:scale-98 ${
              isSidebarCollapsed ? 'justify-center' : ''
            }`}
            title={isSidebarCollapsed ? 'Cerrar sesión' : undefined}
          >
            <span className="material-symbols-outlined text-red-300">logout</span>
            {!isSidebarCollapsed && (
              <span className="font-label-md text-label-md text-red-300 font-semibold">Cerrar sesión</span>
            )}
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className={`transition-all duration-300 p-xl ${
        isSidebarCollapsed ? 'ml-[72px]' : 'ml-[260px]'
      }`}>
        <Outlet />
      </main>

      {/* Floating Advisor Chatbox (Mini-RAG) */}
      <div className="fixed bottom-lg right-lg z-50 flex flex-col items-end">
        {showChat && (
          <div className="w-96 h-[450px] bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl flex flex-col mb-sm overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
            {/* Header */}
            <div className="bg-primary text-white p-md flex justify-between items-center">
              <div className="flex items-center gap-xs">
                <span className="material-symbols-outlined">support_agent</span>
                <div>
                  <h4 className="font-headline-md text-sm text-white">Asesor de Calidad</h4>
                  <p className="text-[10px] text-primary-fixed-dim/80">Soporte RAG Activo</p>
                </div>
              </div>
              <button 
                onClick={() => setShowChat(false)}
                className="text-white hover:opacity-85"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Message History */}
            <div className="flex-1 overflow-y-auto p-md flex flex-col gap-sm">
              {messages.map((msg, i) => (
                <div 
                  key={i} 
                  className={`flex flex-col max-w-[80%] ${
                    msg.sender === 'user' ? 'self-end items-end' : 'self-start items-start'
                  }`}
                >
                  <div 
                    className={`p-sm rounded-lg text-xs ${
                      msg.sender === 'user' 
                        ? 'bg-primary text-white rounded-tr-none' 
                        : 'bg-surface-container-low text-on-surface border border-outline-variant/50 rounded-tl-none'
                    }`}
                    style={{ whiteSpace: 'pre-line' }}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="self-start bg-surface-container-low border border-outline-variant/50 p-sm rounded-lg rounded-tl-none text-xs text-on-surface-variant flex items-center gap-xs">
                  <span className="animate-pulse">Consultando RAG...</span>
                </div>
              )}
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendChat} className="p-sm border-t border-outline-variant bg-surface-container-lowest flex gap-xs">
              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="Pregunta sobre POEs, ISO 9001..."
                className="flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs p-2 h-[36px] focus:ring-1 focus:ring-primary focus:border-primary"
              />
              <button 
                type="submit" 
                className="bg-primary hover:bg-primary-container text-white px-md py-1 rounded-lg text-xs font-semibold flex items-center justify-center h-[36px]"
              >
                Enviar
              </button>
            </form>
          </div>
        )}

        {/* Float Button */}
        <button
          onClick={() => setShowChat(!showChat)}
          className="h-14 w-14 rounded-full bg-primary text-white shadow-xl hover:bg-primary-container transition-all flex items-center justify-center cursor-pointer active:scale-95 border border-primary-fixed/20"
        >
          <span className="material-symbols-outlined text-[28px]">
            {showChat ? 'forum' : 'support_agent'}
          </span>
        </button>
      </div>
    </div>
  );
};
