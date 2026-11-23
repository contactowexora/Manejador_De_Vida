export type Mit = {
  id: string;
  title: string;
  done: boolean;
  priority: 'high' | 'medium' | 'low';
  estimate_min: number | null;
  area: string | null;
  color: string | null;
};

export type HabitoHoy = { id: string; name: string; done_today: boolean };

export type Resumen = {
  day: string;
  mits: Mit[];
  inbox_count: number;
  next_count: number;
  waiting_count: number;
  work_open: number;
  cards_due: number;
  habits: HabitoHoy[];
};

export type TrabajoAbierto = { id: string; title: string; kind: string; status: string };

export type FechaImportante = { label: string; person: string | null; date: string };

export type DatosWidgets = {
  summary: Resumen;
  week_mits_total: number;
  week_mits_done: number;
  work: TrabajoAbierto[];
  dates: FechaImportante[];
};

export type Captura = { id: string; text: string; source: string; created_at: string };

export type Solicitud = {
  id: string;
  kind: string;
  title: string;
  description: string | null;
  agent: string | null;
  status: string;
  created_at: string;
};

export type EstadoAcceso = { confiable: boolean; llave: boolean };

export type Dispositivo = { id: string; nombre: string; creado_at: string; visto_at: string | null; es_este: boolean };
