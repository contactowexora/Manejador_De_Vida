const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/** «domingo 23 de noviembre» a partir de «2026-11-23». */
export function fechaLarga(dia: string): string {
  const [y, m, d] = dia.split('-').map(Number);
  const fecha = new Date(Date.UTC(y, m - 1, d));
  return `${DIAS[fecha.getUTCDay()]} ${d} de ${MESES[m - 1]}`;
}

/** «hace 5 min», «hace 3 h», «hace 2 d». */
export function haceCuanto(iso: string): string {
  const minutos = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutos < 1) {
    return 'recién';
  }
  if (minutos < 60) {
    return `hace ${minutos} min`;
  }
  const horas = Math.round(minutos / 60);
  if (horas < 24) {
    return `hace ${horas} h`;
  }
  return `hace ${Math.round(horas / 24)} d`;
}

export function mensajeError(e: unknown): string {
  const texto = e instanceof Error ? e.message : String(e);
  if (/network|fetch/i.test(texto)) {
    return 'Sin conexión. Se mostrará lo último guardado y se reintentará al volver.';
  }
  return texto;
}
