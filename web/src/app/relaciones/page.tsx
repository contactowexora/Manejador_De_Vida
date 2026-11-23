'use client';

import { Aviso, Cargando, Encabezado, Pildora, Tarjeta, Titulo, Vacio } from '@/components/ui';
import { listarRelaciones, marcarRitual } from '@/lib/data';
import { diasHasta, fechaCorta, hoyLima, mensajeError, useCarga } from '@/lib/util';

const RELACION: Record<string, string> = { partner: 'Pareja', family: 'Familia', friend: 'Amistad', work: 'Trabajo', other: 'Otro' };

const RITUAL: Record<string, string> = {
  parting: 'Despedida',
  reunion: 'Reencuentro',
  appreciation: 'Aprecio',
  affection: 'Afecto',
  date: 'Cita',
  state_of_union: 'State of the Union',
  date_idea: 'Idea de cita',
  gift_idea: 'Idea de regalo',
};

export default function Relaciones() {
  const { datos, setError, error, cargando, recargar } = useCarga(listarRelaciones);
  const hoy = hoyLima();

  const personas = datos?.personas ?? [];
  const rituales = datos?.rituales ?? [];
  const nombre = (id: string | null) => personas.find((p) => p.id === id)?.name;

  const fechas = personas
    .flatMap((p) =>
      (p.important_dates ?? [])
        .filter((f) => f.date)
        .map((f) => ({ label: f.label ?? 'Fecha', person: p.name, date: f.date as string }))
    )
    .map((f) => ({ ...f, dias: diasHasta(f, hoy) }))
    .filter((f): f is typeof f & { dias: number } => f.dias !== null)
    .sort((a, b) => a.dias - b.dias);

  async function cambiar(id: string, status: 'done' | 'planned') {
    try {
      await marcarRitual(id, status);
      recargar();
    } catch (e) {
      setError(mensajeError(e));
    }
  }

  const pendientes = rituales.filter((r) => r.status === 'planned' || r.status === 'idea');
  const hechos = rituales.filter((r) => r.status === 'done').slice(0, 8);

  return (
    <>
      <Encabezado titulo="Relaciones" sobretitulo="Las personas que importan" />
      {error ? <Aviso>{error}</Aviso> : null}
      {cargando && !datos ? <Cargando /> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta>
          <Titulo>Fechas importantes</Titulo>
          {datos && fechas.length === 0 ? <Vacio>Sin fechas guardadas. Pídele al agente de relaciones que agregue cumpleaños y aniversarios.</Vacio> : null}
          <ul>
            {fechas.slice(0, 10).map((f) => (
              <li key={`${f.person}-${f.label}-${f.date}`} className="flex items-center justify-between gap-3 border-t border-linea py-2.5 first:border-t-0">
                <span>
                  <span className="block text-[15px] font-semibold">{f.label}</span>
                  <span className="text-[13px] text-tinta2">
                    {f.person} · {fechaCorta(f.date)}
                  </span>
                </span>
                <Pildora tono={f.dias <= 14 ? 'rosa' : 'gris'}>{f.dias === 0 ? 'Hoy' : `en ${f.dias} d`}</Pildora>
              </li>
            ))}
          </ul>
        </Tarjeta>

        <Tarjeta>
          <Titulo detalle="Gottman: 6 horas a la semana">Rituales</Titulo>
          {datos && pendientes.length === 0 ? <Vacio>No hay rituales planeados. En Claude Code pide ideas de cita o prepara el State of the Union del domingo.</Vacio> : null}
          <ul>
            {pendientes.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 border-t border-linea py-2.5 first:border-t-0">
                <span>
                  <span className="block text-[15px] font-semibold">{r.title}</span>
                  <span className="text-[13px] text-tinta2">{[RITUAL[r.kind] ?? r.kind, nombre(r.person_id)].filter(Boolean).join(' · ')}</span>
                </span>
                <span className="flex gap-2">
                  {r.status === 'idea' ? (
                    <button type="button" onClick={() => cambiar(r.id, 'planned')} className="min-h-9 cursor-pointer rounded-xl border border-linea bg-blanco px-3 text-[13px] font-semibold hover:bg-fondo">
                      Planear
                    </button>
                  ) : null}
                  <button type="button" onClick={() => cambiar(r.id, 'done')} className="min-h-9 cursor-pointer rounded-xl bg-tinta px-3 text-[13px] font-semibold text-blanco">
                    Hecho
                  </button>
                </span>
              </li>
            ))}
          </ul>
          {hechos.length ? (
            <>
              <h3 className="mt-4 mb-1 text-sm font-bold">Hechos hace poco</h3>
              <ul className="text-sm text-tinta2">
                {hechos.map((r) => (
                  <li key={r.id}>
                    {r.title} · {fechaCorta(r.happened_on)}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </Tarjeta>
      </div>

      <Tarjeta>
        <Titulo detalle={`${personas.length}`}>Personas</Titulo>
        {datos && personas.length === 0 ? <Vacio>Aún no hay personas guardadas.</Vacio> : null}
        <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {personas.map((p) => (
            <li key={p.id} className="space-y-1 rounded-xl bg-blanco p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-semibold">{p.name}</span>
                <Pildora tono={p.relation === 'partner' ? 'rosa' : 'gris'}>{RELACION[p.relation] ?? p.relation}</Pildora>
              </div>
              {p.love_language ? <p className="text-[13px] text-tinta2">Lenguaje del amor: {p.love_language}</p> : null}
              {p.likes?.length ? <p className="text-[13px] text-tinta2">Le gusta: {p.likes.join(', ')}</p> : null}
            </li>
          ))}
        </ul>
      </Tarjeta>
    </>
  );
}
