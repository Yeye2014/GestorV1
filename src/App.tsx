import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { CreacionDocumental } from './pages/CreacionDocumental';
import { RevisionDocumental } from './pages/RevisionDocumental';
import { AprobacionDocumental } from './pages/AprobacionDocumental';
import { ListadoMaestro } from './pages/ListadoMaestro';
import { CopiasControladas } from './pages/CopiasControladas';
import { DocumentosObsoletos } from './pages/DocumentosObsoletos';

import { Registros } from './pages/Registros';
import { Radiofarmacia } from './pages/Radiofarmacia';
import { Auditoria } from './pages/Auditoria';
import { UsuariosPermisos } from './pages/UsuariosPermisos';
import { Alertas } from './pages/Alertas';
import { Trazabilidad } from './pages/Trazabilidad';
import { ConfiguracionGlobal } from './pages/ConfiguracionGlobal';
import { ModalProvider } from './components/ModalProvider';

function App() {
  return (
    <ModalProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="creacion" element={<CreacionDocumental />} />
            <Route path="revision" element={<RevisionDocumental />} />
            <Route path="aprobacion" element={<AprobacionDocumental />} />
            <Route path="listado-maestro" element={<ListadoMaestro />} />
            <Route path="copias-controladas" element={<CopiasControladas />} />
            <Route path="documentos-obsoletos" element={<DocumentosObsoletos />} />
            <Route path="documentos-externos" element={<Navigate to="/listado-maestro?tab=externo" replace />} />
            <Route path="registros" element={<Registros />} />
            <Route path="radiofarmacia" element={<Radiofarmacia />} />
            <Route path="auditoria" element={<Auditoria />} />
            <Route path="usuarios-permisos" element={<UsuariosPermisos />} />
            <Route path="alertas" element={<Alertas />} />
            <Route path="trazabilidad" element={<Trazabilidad />} />
            <Route path="configuracion" element={<ConfiguracionGlobal />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Router>
    </ModalProvider>
  );
}

export default App;
