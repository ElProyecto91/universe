import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { Suspense, useEffect, useRef } from 'react'
import { cargaPerezosa } from './lib/cargaPerezosa'
import { aplicarSeo } from './lib/seo'
import { aplicarVersionNuevaAlNavegar } from './lib/actualizacion'
import { EVENTO_IDIOMA_LISTO } from './i18n/motor'
import Landing from './pages/Landing'
import PuertaPlan from './components/PuertaPlan'
import CookieBanner from './components/CookieBanner'
import MedirNavegacion from './components/MedirNavegacion'
import NoEncontrada from './pages/NoEncontrada'

// Cada página se descarga al entrar en ella; solo la portada va en el primer paquete
const AuthCallback = cargaPerezosa(() => import('./pages/AuthCallback'))
const Auth = cargaPerezosa(() => import('./pages/Auth'))
const Onboarding = cargaPerezosa(() => import('./pages/Onboarding'))
const Universo = cargaPerezosa(() => import('./pages/Universo'))
const Guia = cargaPerezosa(() => import('./pages/Guia'))
const Tarot = cargaPerezosa(() => import('./pages/Tarot'))
const TarotDiario = cargaPerezosa(() => import('./pages/TarotDiario'))
const Tarot78 = cargaPerezosa(() => import('./pages/Tarot78'))
const IChing = cargaPerezosa(() => import('./pages/IChing'))
const Omikuji = cargaPerezosa(() => import('./pages/Omikuji'))
const BaZi = cargaPerezosa(() => import('./pages/BaZi'))
const Numerologia = cargaPerezosa(() => import('./pages/Numerologia'))
const NumerologiaNombre = cargaPerezosa(() => import('./pages/NumerologiaNombre'))
const NumerologiaUniversal = cargaPerezosa(() => import('./pages/NumerologiaUniversal'))
const Tradiciones = cargaPerezosa(() => import('./pages/Tradiciones'))
const Runas = cargaPerezosa(() => import('./pages/Runas'))
const LunaOracle = cargaPerezosa(() => import('./pages/LunaOracle'))
const SuenosOracle = cargaPerezosa(() => import('./pages/SuenosOracle'))
const DiceOracle = cargaPerezosa(() => import('./pages/DiceOracle'))
const Bibliomancia = cargaPerezosa(() => import('./pages/Bibliomancia'))
const OghamOracle = cargaPerezosa(() => import('./pages/OghamOracle'))
const PaganPaths = cargaPerezosa(() => import('./pages/PaganPaths'))
const Lithomancy = cargaPerezosa(() => import('./pages/Lithomancy'))
const AnimalOracle = cargaPerezosa(() => import('./pages/AnimalOracle'))
const Scrying = cargaPerezosa(() => import('./pages/Scrying'))
const ElementOracle = cargaPerezosa(() => import('./pages/ElementOracle'))
const WheelOfYear = cargaPerezosa(() => import('./pages/WheelOfYear'))
const CoinOracle = cargaPerezosa(() => import('./pages/CoinOracle'))
const OracleMix = cargaPerezosa(() => import('./pages/OracleMix'))
const OmensOracle = cargaPerezosa(() => import('./pages/OmensOracle'))
const Disclaimer = cargaPerezosa(() => import('./pages/Disclaimer'))
const PlantOracle = cargaPerezosa(() => import('./pages/PlantOracle'))
const ChakraOracle = cargaPerezosa(() => import('./pages/ChakraOracle'))
const Compatibilidad = cargaPerezosa(() => import('./pages/Compatibilidad'))
const AstroDaily = cargaPerezosa(() => import('./pages/AstroDaily'))
const ColorOracle = cargaPerezosa(() => import('./pages/ColorOracle'))
const TibetanMo = cargaPerezosa(() => import('./pages/TibetanMo'))
const AnoPersonal = cargaPerezosa(() => import('./pages/AnoPersonal'))
const MirrorOracle = cargaPerezosa(() => import('./pages/MirrorOracle'))
const Geomancia = cargaPerezosa(() => import('./pages/Geomancia'))
const Sincronicidad = cargaPerezosa(() => import('./pages/Sincronicidad'))
const Tzolkin = cargaPerezosa(() => import('./pages/Tzolkin'))
const HoroscopoCeltico = cargaPerezosa(() => import('./pages/HoroscopoCeltico'))
const ZiWei = cargaPerezosa(() => import('./pages/ZiWei'))
const Horoscopo = cargaPerezosa(() => import('./pages/Horoscopo'))
const Cristales = cargaPerezosa(() => import('./pages/Cristales'))
const Manifestacion = cargaPerezosa(() => import('./pages/Manifestacion'))
const TestArquetipo = cargaPerezosa(() => import('./pages/TestArquetipo'))
const Afirmaciones = cargaPerezosa(() => import('./pages/Afirmaciones'))
const RuedaVida = cargaPerezosa(() => import('./pages/RuedaVida'))
const Palmisteria = cargaPerezosa(() => import('./pages/Palmisteria'))
const Meditacion = cargaPerezosa(() => import('./pages/Meditacion'))
const Rituales = cargaPerezosa(() => import('./pages/Rituales'))
const CartaNatal = cargaPerezosa(() => import('./pages/CartaNatal'))
const Transitos = cargaPerezosa(() => import('./pages/Transitos'))
const Diario = cargaPerezosa(() => import('./pages/Diario'))
const VisionBoard = cargaPerezosa(() => import('./pages/VisionBoard'))
const Biorritmos = cargaPerezosa(() => import('./pages/Biorritmos'))
const Admin = cargaPerezosa(() => import('./pages/Admin'))
const Perfil = cargaPerezosa(() => import('./pages/Perfil'))
const Legal = cargaPerezosa(() => import('./pages/Legal'))
const Historial = cargaPerezosa(() => import('./pages/Historial'))
const Premium = cargaPerezosa(() => import('./pages/Premium'))
const Expertos = cargaPerezosa(() => import('./pages/Expertos'))
const ExpertoPerfil = cargaPerezosa(() => import('./pages/ExpertoPerfil'))
const ExpertoUnirse = cargaPerezosa(() => import('./pages/ExpertoUnirse'))
const PanelExperto = cargaPerezosa(() => import('./pages/PanelExperto'))
const IfaOracle = cargaPerezosa(() => import('./pages/IfaOracle'))
const FengShui = cargaPerezosa(() => import('./pages/FengShui'))
const CalendarioAstral = cargaPerezosa(() => import('./pages/CalendarioAstral'))
const MercurioRetrogrado = cargaPerezosa(() => import('./pages/MercurioRetrogrado'))
const Hoy = cargaPerezosa(() => import('./pages/Hoy'))
const SolsticiosEquinoccios = cargaPerezosa(() => import('./pages/SolsticiosEquinoccios'))
const Eclipses = cargaPerezosa(() => import('./pages/Eclipses'))
const TresGrandes = cargaPerezosa(() => import('./pages/TresGrandes'))
const Lilith = cargaPerezosa(() => import('./pages/Lilith'))
const CaminoDeVida = cargaPerezosa(() => import('./pages/CaminoDeVida'))
const ArcanoDeNacimiento = cargaPerezosa(() => import('./pages/ArcanoDeNacimiento'))
const RetornoDeSaturno = cargaPerezosa(() => import('./pages/RetornoDeSaturno'))
const RetornosPlanetarios = cargaPerezosa(() => import('./pages/RetornosPlanetarios'))
const RevolucionSolar = cargaPerezosa(() => import('./pages/RevolucionSolar'))
const Simbolos = cargaPerezosa(() => import('./pages/Simbolos'))
const Mitologias = cargaPerezosa(() => import('./pages/Mitologias'))
const GeometriaSagrada = cargaPerezosa(() => import('./pages/GeometriaSagrada'))
const MiIdentidad = cargaPerezosa(() => import('./pages/MiIdentidad'))
const Valores = cargaPerezosa(() => import('./pages/Valores'))
const Fortalezas = cargaPerezosa(() => import('./pages/Fortalezas'))
const Habitos = cargaPerezosa(() => import('./pages/Habitos'))
const PreguntaDelDia = cargaPerezosa(() => import('./pages/PreguntaDelDia'))
const Decisiones = cargaPerezosa(() => import('./pages/Decisiones'))
const MapaEmocional = cargaPerezosa(() => import('./pages/MapaEmocional'))
const Academia = cargaPerezosa(() => import('./pages/Academia'))
const Retos = cargaPerezosa(() => import('./pages/Retos'))
const Evolucion = cargaPerezosa(() => import('./pages/Evolucion'))
const Herbario = cargaPerezosa(() => import('./pages/Herbario'))
const Rezados = cargaPerezosa(() => import('./pages/Rezados'))
const CalendarioLunar = cargaPerezosa(() => import('./pages/CalendarioLunar'))
const PiedraDeNacimiento = cargaPerezosa(() => import('./pages/PiedraDeNacimiento'))
const RespiracionGuiada = cargaPerezosa(() => import('./pages/RespiracionGuiada'))
const TestElemento = cargaPerezosa(() => import('./pages/TestElemento'))
const HorasPlanetarias = cargaPerezosa(() => import('./pages/HorasPlanetarias'))
const HoroscopoChino = cargaPerezosa(() => import('./pages/HoroscopoChino'))
const CompatibilidadSignos = cargaPerezosa(() => import('./pages/CompatibilidadSignos'))
const Enciclopedia = cargaPerezosa(() => import('./pages/Enciclopedia'))
const NumerosAngelicales = cargaPerezosa(() => import('./pages/NumerosAngelicales'))
const TarotMarsella = cargaPerezosa(() => import('./pages/TarotMarsella'))
const SiONo = cargaPerezosa(() => import('./pages/SiONo'))

// Título, descripción y canónica de cada ruta (la app es de una sola página)
function SeoRuta() {
  const { pathname } = useLocation()
  useEffect(() => { aplicarSeo(pathname) }, [pathname])
  // El diccionario del idioma puede llegar después de pintar: se vuelve a poner el título traducido
  useEffect(() => {
    const alLlegar = () => aplicarSeo(window.location.pathname)
    window.addEventListener(EVENTO_IDIOMA_LISTO, alLlegar)
    return () => window.removeEventListener(EVENTO_IDIOMA_LISTO, alLlegar)
  }, [])
  return null
}

// Si hay una versión nueva de la app esperando, se aplica al cambiar de pantalla (nunca a mitad de una lectura)
function ActualizarAlNavegar() {
  const { pathname } = useLocation()
  const anterior = useRef(pathname)
  useEffect(() => {
    if (anterior.current === pathname) return
    anterior.current = pathname
    aplicarVersionNuevaAlNavegar()
  }, [pathname])
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <SeoRuta />
      <ActualizarAlNavegar />
      <MedirNavegacion />
      <CookieBanner />
      <Suspense fallback={<div className="min-h-screen" style={{ backgroundColor: '#0d0015' }} />}>
        <Routes>
          {/* Puerta de plan: decide en un solo sitio qué rutas exigen Premium (lib/planUtils) */}
          <Route element={<PuertaPlan />}>
            <Route path="/" element={<Landing />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/universo" element={<Universo />} />
            <Route path="/guia" element={<Guia />} />
            <Route path="/tarot" element={<Tarot />} />
            <Route path="/tarot-diario" element={<TarotDiario />} />
            <Route path="/tarot78" element={<Tarot78 />} />
            <Route path="/iching" element={<IChing />} />
            <Route path="/omikuji" element={<Omikuji />} />
            <Route path="/bazi" element={<BaZi />} />
            <Route path="/numerologia" element={<Numerologia />} />
            <Route path="/numerologia-nombre" element={<NumerologiaNombre />} />
            <Route path="/numerologia-universal" element={<NumerologiaUniversal />} />
            <Route path="/tradiciones" element={<Tradiciones />} />
            <Route path="/runas" element={<Runas />} />
            <Route path="/luna" element={<LunaOracle />} />
            <Route path="/suenos" element={<SuenosOracle />} />
            <Route path="/dados" element={<DiceOracle />} />
            <Route path="/bibliomancia" element={<Bibliomancia />} />
            <Route path="/ogham" element={<OghamOracle />} />
            <Route path="/pagan" element={<PaganPaths />} />
            <Route path="/litomancia" element={<Lithomancy />} />
            <Route path="/animales" element={<AnimalOracle />} />
            <Route path="/scrying" element={<Scrying />} />
            <Route path="/elementos" element={<ElementOracle />} />
            <Route path="/rueda" element={<WheelOfYear />} />
            <Route path="/monedas" element={<CoinOracle />} />
            <Route path="/oracle-mix" element={<OracleMix />} />
            <Route path="/presagios" element={<OmensOracle />} />
            <Route path="/disclaimer" element={<Disclaimer />} />
            <Route path="/plantas" element={<PlantOracle />} />
            <Route path="/chakras" element={<ChakraOracle />} />
            <Route path="/compatibilidad" element={<Compatibilidad />} />
            <Route path="/astro-daily" element={<AstroDaily />} />
            <Route path="/color" element={<ColorOracle />} />
            <Route path="/tibetan-mo" element={<TibetanMo />} />
            <Route path="/ano-personal" element={<AnoPersonal />} />
            <Route path="/mirror" element={<MirrorOracle />} />
            <Route path="/geomancia" element={<Geomancia />} />
            <Route path="/sincronicidad" element={<Sincronicidad />} />
            <Route path="/tzolkin" element={<Tzolkin />} />
            <Route path="/horoscopo-celtico" element={<HoroscopoCeltico />} />
            <Route path="/zi-wei" element={<ZiWei />} />
            <Route path="/horoscopo" element={<Horoscopo />} />
            <Route path="/cristales" element={<Cristales />} />
            <Route path="/manifestacion" element={<Manifestacion />} />
            <Route path="/arquetipo" element={<TestArquetipo />} />
            <Route path="/afirmaciones" element={<Afirmaciones />} />
            <Route path="/rueda-vida" element={<RuedaVida />} />
            <Route path="/palmisteria" element={<Palmisteria />} />
            <Route path="/meditacion" element={<Meditacion />} />
            <Route path="/rituales" element={<Rituales />} />
            <Route path="/carta-natal" element={<CartaNatal />} />
            <Route path="/transitos" element={<Transitos />} />
            <Route path="/diario" element={<Diario />} />
            <Route path="/vision-board" element={<VisionBoard />} />
            <Route path="/biorritmos" element={<Biorritmos />} />
            <Route path="/ifa" element={<IfaOracle />} />
            <Route path="/feng-shui" element={<FengShui />} />
            <Route path="/calendario-astral" element={<CalendarioAstral />} />
            <Route path="/mercurio-retrogrado" element={<MercurioRetrogrado />} />
            <Route path="/hoy" element={<Hoy />} />
            <Route path="/solsticios-equinoccios" element={<SolsticiosEquinoccios />} />
            <Route path="/solsticios-equinoccios/:anio" element={<SolsticiosEquinoccios />} />
            <Route path="/eclipses" element={<Eclipses />} />
            <Route path="/eclipses/:id" element={<Eclipses />} />
            <Route path="/lilith" element={<Lilith />} />
            <Route path="/tus-tres-grandes" element={<TresGrandes />} />
            <Route path="/tus-tres-grandes/:slug" element={<TresGrandes />} />
            <Route path="/camino-de-vida" element={<CaminoDeVida />} />
            <Route path="/camino-de-vida/:slug" element={<CaminoDeVida />} />
            <Route path="/arcano-de-nacimiento" element={<ArcanoDeNacimiento />} />
            <Route path="/arcano-de-nacimiento/:slug" element={<ArcanoDeNacimiento />} />
            <Route path="/retorno-de-saturno" element={<RetornoDeSaturno />} />
            <Route path="/retorno-de-saturno/:slug" element={<RetornoDeSaturno />} />
            <Route path="/retornos-planetarios" element={<RetornosPlanetarios />} />
            <Route path="/retornos-planetarios/:slug" element={<RetornosPlanetarios />} />
            <Route path="/revolucion-solar" element={<RevolucionSolar />} />
            <Route path="/simbolos" element={<Simbolos />} />
            <Route path="/simbolos/:slug" element={<Simbolos />} />
            <Route path="/mitologias" element={<Mitologias />} />
            <Route path="/mitologias/:slug" element={<Mitologias />} />
            <Route path="/geometria-sagrada" element={<GeometriaSagrada />} />
            <Route path="/geometria-sagrada/:slug" element={<GeometriaSagrada />} />
            <Route path="/mi-identidad" element={<MiIdentidad />} />
            <Route path="/valores" element={<Valores />} />
            <Route path="/fortalezas" element={<Fortalezas />} />
            <Route path="/habitos" element={<Habitos />} />
            <Route path="/pregunta-del-dia" element={<PreguntaDelDia />} />
            <Route path="/laboratorio-de-decisiones" element={<Decisiones />} />
            <Route path="/mapa-emocional" element={<MapaEmocional />} />
            <Route path="/academia-de-tarot" element={<Academia mazo="tarot" />} />
            <Route path="/academia-de-runas" element={<Academia mazo="runas" />} />
            <Route path="/retos" element={<Retos />} />
            <Route path="/mi-evolucion" element={<Evolucion />} />
            <Route path="/herbario" element={<Herbario />} />
            <Route path="/herbario/:slug" element={<Herbario />} />
            <Route path="/rezados-canarios" element={<Rezados />} />
            <Route path="/rezados/:region" element={<Rezados />} />
            <Route path="/calendario-lunar" element={<CalendarioLunar />} />
            <Route path="/calendario-lunar/:mes" element={<CalendarioLunar />} />
            <Route path="/piedra-de-nacimiento" element={<PiedraDeNacimiento />} />
            <Route path="/piedra-de-nacimiento/:slug" element={<PiedraDeNacimiento />} />
            <Route path="/respiracion-guiada" element={<RespiracionGuiada />} />
            <Route path="/test-del-elemento" element={<TestElemento />} />
            <Route path="/test-del-elemento/:slug" element={<TestElemento />} />
            <Route path="/horas-planetarias" element={<HorasPlanetarias />} />
            <Route path="/horoscopo-chino" element={<HoroscopoChino />} />
            <Route path="/horoscopo-chino/:animal" element={<HoroscopoChino />} />
            <Route path="/compatibilidad-signos" element={<CompatibilidadSignos />} />
            <Route path="/compatibilidad-signos/:par" element={<CompatibilidadSignos />} />
            <Route path="/enciclopedia" element={<Enciclopedia />} />
            <Route path="/enciclopedia/:categoria" element={<Enciclopedia />} />
            <Route path="/enciclopedia/:categoria/:slug" element={<Enciclopedia />} />
            <Route path="/numeros-angelicales" element={<NumerosAngelicales />} />
            <Route path="/numeros-angelicales/:numero" element={<NumerosAngelicales />} />
            <Route path="/tarot-marsella" element={<TarotMarsella />} />
            <Route path="/tarot-marsella/:carta" element={<TarotMarsella />} />
            <Route path="/tarot-si-o-no" element={<SiONo modo="tarot" />} />
            <Route path="/pendulo-si-o-no" element={<SiONo modo="pendulo" />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/perfil" element={<Perfil />} />
            <Route path="/legal" element={<Legal />} />
            <Route path="/historial" element={<Historial />} />
            <Route path="/premium" element={<Premium />} />
            <Route path="/expertos" element={<Expertos />} />
            <Route path="/expertos/unirse" element={<ExpertoUnirse />} />
            <Route path="/expertos/:slug" element={<ExpertoPerfil />} />
            <Route path="/panel-experto" element={<PanelExperto />} />
          </Route>
          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
