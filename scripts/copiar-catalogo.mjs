// Copia el catálogo de planes y entrenamientos sueltos de AutomatIA desde el panel
// (app-ition/catalogo/planes-automatia.json) a src/demo/catalogo.json, con la misma
// forma que devuelve mi_app() → catalogo: { planes, sueltos }. En la demo, el id es la clave.
//   npm run catalogo            (PANEL=../app-ition por defecto)
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const panel = resolve(process.env.PANEL ?? join(import.meta.dirname, '../../app-ition'))
const rutinas = JSON.parse(readFileSync(join(panel, 'catalogo/planes-automatia.json'), 'utf8'))
const { crearDemo } = await import(pathToFileURL(join(panel, 'src/lib/datos/demo/modelo.ts')).href)
const biblioteca = new Map(crearDemo(new Date('2026-12-02T12:00:00Z')).exercises.map((e) => [e.name, e]))

const item = (r) => ({
  id: r.clave,
  clave: r.clave,
  nombre: r.nombre,
  objetivo: r.objetivo,
  nivel: r.nivel,
  minutos: r.minutos,
  notas: r.nota,
  dias_semana: r.dias.length,
  ...(r.zonas ? { zonas: r.zonas, equipo: r.equipo } : {}),
  dias: r.dias.map((d) => ({
    semana: 1,
    dia: d.dia,
    nombre: d.nombre,
    items: d.items.map((i) => {
      const e = biblioteca.get(i.ejercicio)
      if (!e) throw new Error(`No está en la biblioteca del panel: ${i.ejercicio}`)
      return { ejercicio: i.ejercicio, grupo: e.muscle_group, equipo: e.equipment, media: e.media, series: i.series, reps: i.reps, descanso: i.descanso, nota: i.nota ?? null }
    }),
  })),
})
const catalogo = {
  planes: rutinas.filter((r) => r.uso === 'plan').map(item),
  sueltos: rutinas.filter((r) => r.uso === 'suelto').map(item),
}
writeFileSync(join(import.meta.dirname, '../src/demo/catalogo.json'), JSON.stringify(catalogo, null, 1) + '\n')
console.log(`Catálogo copiado: ${catalogo.planes.length} planes y ${catalogo.sueltos.length} sueltos`)

// La biblioteca de ejercicios, con la forma de mi_app() → ejercicios (0031 del panel).
const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const ejercicios = [...biblioteca.values()]
  .map((e) => ({ id: slug(e.name), nombre: e.name, grupo: e.muscle_group, secundarios: e.secondary ?? null, equipo: e.equipment, nivel: e.level,
    tecnica: e.technique ?? null, cuidado: e.safety ?? null, media: e.media ?? null, video: null }))
  .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
writeFileSync(join(import.meta.dirname, '../src/demo/ejercicios.json'), JSON.stringify(ejercicios, null, 1) + '\n')
console.log(`Biblioteca copiada: ${ejercicios.length} ejercicios`)
