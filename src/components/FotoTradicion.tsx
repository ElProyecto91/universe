// src/components/FotoTradicion.tsx
// Foto de la herramienta en la cabecera de su página, con forma de arco: la misma que lleva su tarjeta
// en /tradiciones (lo comprueba fotos-prueba.mjs). Decorativa: por eso `alt` va vacío. Mide 176×220 px,
// así los archivos de 520×650 se ven nítidos a 3x sin descargar nada más.
export default function FotoTradicion({ foto, className = '' }: { foto: string; className?: string }) {
  return (
    <div className={`mx-auto w-44 h-[220px] shrink-0 rounded-t-[88px] rounded-b-2xl overflow-hidden border border-[#C8980A]/50 shadow-[0_0_40px_rgba(168,85,247,0.25)] ${className}`}>
      <img src={foto} alt="" width={520} height={650} decoding="async" className="w-full h-full object-cover" />
    </div>
  )
}
