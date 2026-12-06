// src/components/AvisoFalloIA.tsx
// Lo que se enseña cuando la IA no ha podido responder: un mensaje claro y tranquilo y, si
// repetir puede arreglarlo, un botón. Nunca se presenta como si fuera una lectura.

interface Props {
  /** Texto ya pensado para la persona (viene de llamarGemini). */
  mensaje: string
  /** Si se pasa, se enseña el botón de reintento. */
  onReintentar?: () => void
  textoBoton?: string
}

export default function AvisoFalloIA({ mensaje, onReintentar, textoBoton = 'Intentarlo de nuevo' }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-white/50 text-sm leading-relaxed">{mensaje}</p>
      {onReintentar && (
        <button
          onClick={onReintentar}
          className="self-start bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-semibold py-2 px-5 rounded-full hover:opacity-90 transition"
        >
          {textoBoton}
        </button>
      )}
    </div>
  )
}
