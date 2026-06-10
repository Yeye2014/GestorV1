import plantillaHtml from './plantilla_solicitud.html?raw';

/**
 * Helper to dynamically print and download filled-out official document request forms
 * based on the CID-FT-MC-09 template (Solicitud Elaboración, Modificación o Copia de Documento).
 */

export interface SolicitudPrintData {
  tipoSolicitud: 'Elaboración' | 'Actualización' | 'Modificación' | 'Eliminación' | 'Copia';
  fechaSolicitud: string;
  area: string;
  nombreSolicitante: string;
  cargoSolicitante: string;
  nombreDocumento: string;
  tipoDocumento: string;
  codigo?: string;
  version?: string;
  justificacion: string;
  
  // Copy Control fields (if applicable)
  tipoCopia?: 'Controlada' | 'No Controlada';
  medioEntrega?: 'Digital' | 'Físico';
  areaUso?: string;
  responsableCustodia?: string;
  numeroCopias?: number | string;
  fechaEntrega?: string;

  // Decision fields
  resultado: 'Pendiente' | 'Aprobado' | 'Rechazado';
  observacionesDecision?: string;
  fechaRespuesta?: string;

  // Signatures
  nombreRecibidoCalidad?: string;
  nombreAutorizadoPor?: string;

  // Elimination details (if applicable)
  fechaRetiro?: string;
  areaRetiro?: string;
  responsableActividad?: string;
  motivoEliminacion?: string;
}

// Helper to replace cell content dynamically based on layout classes using safe block-level styling
function replaceCell(htmlContent: string, className: string, value: string, isMultiline = false, isCheckbox = false) {
  const escapedClass = className.replace(/\s+/g, '\\s+');
  const regex = new RegExp(
    `(<div\\s+class="c\\s+${escapedClass}">)(<div\\s+class="t\\s+[^"]+">)([\\s\\S]*?)(</div></div>)`,
    'g'
  );
  
  let replacementStyle = `font-family: Arial, sans-serif; box-sizing: border-box; width: 100%; height: 100%; color: #000; overflow: hidden;`;
  
  if (isCheckbox) {
    replacementStyle += ` font-size: 11px; font-weight: bold; line-height: 1.3; text-align: center; padding: 0px;`;
  } else if (isMultiline) {
    replacementStyle += ` font-size: 8.5px; line-height: 1.2; padding: 2px 4px; white-space: normal; word-break: break-word; overflow-y: auto; text-align: left;`;
  } else {
    replacementStyle += ` font-size: 9px; line-height: 1.3; padding: 2px 4px; white-space: nowrap; text-overflow: ellipsis; text-align: left;`;
  }
  
  const replacementContent = `<div style="${replacementStyle}">${value}</div>`;
  return htmlContent.replace(regex, `$1${replacementContent}</div>`);
}

export function printSolicitudDocumental(data: SolicitudPrintData) {
  // Create hidden iframe
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) {
    console.error('No se pudo acceder al documento del iframe.');
    return;
  }

  const storedTemplate = localStorage.getItem('gestor_documental_plantilla_html');
  let html = storedTemplate || plantillaHtml;

  // Normalize request type to avoid accent/case mismatch
  const tipo = String(data.tipoSolicitud || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  // 1. Tipo de solicitud checkboxes
  html = replaceCell(html, 'xd y13 w9 h8', (tipo === 'elaboracion' || tipo.includes('elabora')) ? 'X' : '', false, true);
  html = replaceCell(html, 'xf y13 wb h8', (tipo === 'actualizacion' || tipo.includes('actualiza')) ? 'X' : '', false, true);
  html = replaceCell(html, 'x11 y13 wd h8', (tipo === 'modificacion' || tipo.includes('modifica')) ? 'X' : '', false, true);
  html = replaceCell(html, 'x13 y13 wf h8', (tipo === 'eliminacion' || tipo.includes('elimina')) ? 'X' : '', false, true);

  // 2. Main details
  html = replaceCell(html, 'xd y15 w11 hd', data.fechaSolicitud || '');
  html = replaceCell(html, 'x11 y15 w12 hd', data.area || '');
  html = replaceCell(html, 'xd y17 w13 he', data.nombreSolicitante || '');
  html = replaceCell(html, 'xd y19 w13 hf', data.cargoSolicitante || '');
  html = replaceCell(html, 'xd y1b w13 he', data.nombreDocumento || '');
  html = replaceCell(html, 'xd y1c w13 he', data.tipoDocumento || '');
  html = replaceCell(html, 'xd y1d w14 h10', data.codigo || 'N/A');
  html = replaceCell(html, 'x1a y1d w16 h10', data.version || 'N/A');
  html = replaceCell(html, 'xd y1e w13 h11', data.justificacion || '', true);

  // Normalize copy type and medium
  const tipoCopia = String(data.tipoCopia || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const medioEntrega = String(data.medioEntrega || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  // 3. Control de copias checkboxes (if applicable)
  html = replaceCell(html, 'x1e y26 w18 h13', tipoCopia === 'controlada' ? 'X' : '', false, true);
  html = replaceCell(html, 'x20 y26 w1a h13', tipoCopia === 'no controlada' ? 'X' : '', false, true);
  html = replaceCell(html, 'x1e y28 w18 h13', medioEntrega === 'digital' ? 'X' : '', false, true);
  html = replaceCell(html, 'x20 y28 w1a h13', medioEntrega === 'fisico' ? 'X' : '', false, true);

  // 4. Control de copias details
  html = replaceCell(html, 'xd y29 w13 h14', data.areaUso || 'N/A');
  html = replaceCell(html, 'xd y2a w13 h13', data.responsableCustodia || 'N/A');
  html = replaceCell(html, 'xd y2b w1b h13', data.numeroCopias ? String(data.numeroCopias) : 'N/A');
  html = replaceCell(html, 'x1a y2b w1b h13', data.fechaEntrega || 'N/A');

  // Normalize decision result
  const resultado = String(data.resultado || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  // 5. Resultado de la solicitud checkboxes
  html = replaceCell(html, 'x1e y2e w18 h13', resultado === 'pendiente' ? 'X' : '', false, true);
  html = replaceCell(html, 'x26 y2e w1d h13', resultado === 'aprobado' ? 'X' : '', false, true);
  html = replaceCell(html, 'x20 y2e w1a h13', resultado === 'rechazado' ? 'X' : '', false, true);

  // 6. Resultado details
  html = replaceCell(html, 'xd y2f w13 h15', data.observacionesDecision || 'Sin observaciones.', true);
  html = replaceCell(html, 'xd y39 w13 h16', data.fechaRespuesta || 'Pendiente');

  // 7. Firmas (utilizing standard block-level styles for absolute safety)
  const solicitanteSig = `
    <div style="font-family: Arial, sans-serif; font-size: 9px; line-height: 1.2; padding: 2px 4px; box-sizing: border-box; width: 100%; height: 100%;">
      <strong>${data.nombreSolicitante || ''}</strong>
      <div style="font-size: 7.5px; color: #555; margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Firma electrónica / IP: 192.168.1.15</div>
    </div>
  `;
  html = replaceCell(html, 'xd y3c w13 h13', solicitanteSig);

  const calidadSig = data.nombreRecibidoCalidad ? `
    <div style="font-family: Arial, sans-serif; font-size: 9px; line-height: 1.2; padding: 2px 4px; box-sizing: border-box; width: 100%; height: 100%;">
      <strong>${data.nombreRecibidoCalidad}</strong>
      <div style="font-size: 7.5px; color: #555; margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Firma digital de verificación</div>
    </div>
  ` : `
    <div style="font-family: Arial, sans-serif; font-size: 9px; color: #777; padding: 4px 6px;">N/A</div>
  `;
  html = replaceCell(html, 'xd y3d w13 h13', calidadSig);

  const autorizadorSig = data.nombreAutorizadoPor ? `
    <div style="font-family: Arial, sans-serif; font-size: 9px; line-height: 1.2; padding: 2px 4px; box-sizing: border-box; width: 100%; height: 100%;">
      <strong>${data.nombreAutorizadoPor}</strong>
      <div style="font-size: 7.5px; color: #555; margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Firma digital de autorización</div>
    </div>
  ` : `
    <div style="font-family: Arial, sans-serif; font-size: 9px; color: #777; padding: 4px 6px;">N/A</div>
  `;
  html = replaceCell(html, 'xd y3e w13 h13', autorizadorSig);

  // 8. Eliminación details
  html = replaceCell(html, 'xd y42 w1f h13', data.fechaRetiro || 'N/A');
  html = replaceCell(html, 'x1a y42 w1b h13', data.areaRetiro || 'N/A');
  html = replaceCell(html, 'xd y43 w1f h18', data.responsableActividad || 'N/A');
  html = replaceCell(html, 'x1a y43 w1b h18', data.motivoEliminacion || 'N/A');
  html = replaceCell(html, 'xd y41 w13 h13', data.tipoSolicitud === 'Eliminación' ? (data.observacionesDecision || 'N/A') : 'N/A');

  // 9. Append printing style overrides and trigger script
  // Note: We use scale(0.63) to fit the page container (1122.56pt tall) exactly inside 
  // the printable area of a standard Letter page (792pt tall - margins) without spilling.
  html = html.replace('</body>', `
    <style type="text/css">
      @media print {
        body {
          margin: 0 !important;
          padding: 0 !important;
          background: #fff !important;
        }
        @page {
          size: letter portrait;
          margin: 10mm !important;
        }
        #page-container {
          position: relative !important;
          margin: 0 !important;
          padding: 0 !important;
          background-color: transparent !important;
        }
        .pf {
          width: 793.76pt !important;
          height: 1122.56pt !important;
          transform: scale(0.63) !important;
          transform-origin: top left !important;
          margin: 0 !important;
          box-shadow: none !important;
          page-break-after: avoid !important;
          page-break-inside: avoid !important;
          border: 0 !important;
        }
      }
    </style>
    <script>
      window.onload = function() {
        window.print();
        setTimeout(function() {
          window.parent.document.body.removeChild(window.frameElement);
        }, 1000);
      };
    </script>
  </body>`);

  // Write content to iframe
  doc.open();
  doc.write(html);
  doc.close();
}
