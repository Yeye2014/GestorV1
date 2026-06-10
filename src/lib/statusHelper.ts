export type UnifiedState = 'borrador' | 'en_revision' | 'vigente' | 'obsoleto';

export interface StatusDetails {
  key: UnifiedState;
  label: string;
  classes: string;
}

/**
 * Maps any raw database or mock state string to a unified state key, label, and styling classes.
 * 
 * Standard States & Colors:
 * - Borrador: Gray (bg-slate-500/10 text-slate-700 border border-slate-500/20)
 * - En revisión: Amber (bg-amber-500/10 text-amber-700 border border-amber-500/20)
 * - Vigente: Emerald (bg-emerald-500/10 text-emerald-700 border border-emerald-500/20)
 * - Obsoleto: Rose (bg-rose-500/10 text-rose-700 border border-rose-500/20)
 */
export function getEstadoDetails(estado: string | undefined | null): StatusDetails {
  const clean = (estado || '').toLowerCase().trim().replace(/_/g, ' ');

  // 1. En revisión / En aprobación
  if (
    clean === 'en revision' ||
    clean === 'en revisión' ||
    clean === 'en aprobacion' ||
    clean === 'en aprobación' ||
    clean === 'pendiente revision' ||
    clean === 'pendiente revisión' ||
    clean === 'pendiente aprobacion' ||
    clean === 'pendiente aprobación'
  ) {
    return {
      key: 'en_revision',
      label: 'En revisión',
      classes: 'bg-amber-500/10 text-amber-700 border border-amber-500/20'
    };
  }

  // 2. Vigente / Aprobado / Activo
  if (
    clean === 'vigente' ||
    clean === 'aprobado' ||
    clean === 'activo'
  ) {
    return {
      key: 'vigente',
      label: 'Vigente',
      classes: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20'
    };
  }

  // 3. Obsoleto / Anulado / Retirado / Destruido
  if (
    clean === 'obsoleto' ||
    clean === 'anulado' ||
    clean === 'retirada' ||
    clean === 'retirado' ||
    clean === 'destruida' ||
    clean === 'destruido'
  ) {
    return {
      key: 'obsoleto',
      label: 'Obsoleto',
      classes: 'bg-rose-500/10 text-rose-700 border border-rose-500/20'
    };
  }

  // 4. Borrador (default fallback)
  return {
    key: 'borrador',
    label: 'Borrador',
    classes: 'bg-slate-500/10 text-slate-700 border border-slate-500/20'
  };
}
