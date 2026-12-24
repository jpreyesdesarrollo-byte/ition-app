/** El video a pantalla completa: en el iPhone, el reproductor del sistema; en la compu, la pantalla entera. */
export function pantallaCompleta(v: HTMLVideoElement | null) {
  if (!v) return
  const conIos = v as HTMLVideoElement & { webkitEnterFullscreen?: () => void }
  try {
    if (v.requestFullscreen) void v.requestFullscreen().catch(() => conIos.webkitEnterFullscreen?.())
    else conIos.webkitEnterFullscreen?.()
  } catch {
    // Si el celular no deja, el video sigue en la tarjeta.
  }
}

/** Algunos videos se reproducen más lentos para que la técnica se vea con calma. */
export function aplicarVelocidad(el: HTMLVideoElement, velocidad: number | undefined) {
  if (!velocidad || velocidad === 1) return
  el.defaultPlaybackRate = velocidad
  el.playbackRate = velocidad
}
