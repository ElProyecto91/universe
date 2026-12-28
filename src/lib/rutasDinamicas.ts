// src/lib/rutasDinamicas.ts
// Todas las rutas públicas que se generan a partir de datos (no están una a una en PAGINAS) con su SEO.
// Las usan el prerenderizado de cabeceras y el sitemap: una página nueva de este tipo se añade aquí.

import type { Pagina } from './seoPaginas'
import { rutasEnciclopedia } from './enciclopedia'
import { rutasAngelicales } from './numerosAngelicales'
import { rutasChino } from './horoscopoChino'
import { rutasSignos } from './compatibilidadSignos'
import { rutasMarsella } from './marsella'
import { rutasEstaciones } from './estaciones'
import { rutasEclipses } from './eclipses'
import { rutasTresGrandes } from './tresGrandes'
import { rutasCamino } from './caminoDeVida'
import { rutasArcano } from './arcanoDeNacimiento'
import { rutasSaturno } from './retornoSaturno'
import { rutasRetornos } from './retornosPlanetarios'
import { rutasSimbolos } from './simbolos'
import { rutasMitologias } from './mitologias'
import { rutasGeometria } from './geometriaSagrada'
import { rutasLunar } from './calendarioLunar'
import { rutasPiedra } from './piedraDeNacimiento'
import { rutasTestElemento } from './testElemento'
import { rutasHerbario } from './herbario'
import { rutasRezados } from './rezados'

export function rutasDinamicas(): { ruta: string; pagina: Pagina }[] {
  return [...rutasEnciclopedia(), ...rutasAngelicales(), ...rutasChino(), ...rutasSignos(), ...rutasMarsella(), ...rutasEstaciones(), ...rutasEclipses(), ...rutasTresGrandes(), ...rutasCamino(), ...rutasArcano(), ...rutasSaturno(), ...rutasRetornos(), ...rutasSimbolos(), ...rutasMitologias(), ...rutasGeometria(), ...rutasLunar(), ...rutasPiedra(), ...rutasTestElemento(), ...rutasHerbario(), ...rutasRezados()]
}
