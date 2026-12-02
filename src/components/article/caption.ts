import type { ImageRefValue } from '@/components/ui/Img'

/** Popiska fotky: kontextová z `imageRef`, inak z Médií. Prázdna = bez `<figcaption>`. */
export const captionOf = (ref: ImageRefValue | null | undefined): string | null => {
  const media = typeof ref?.image === 'object' ? ref.image : null
  return ref?.caption?.trim() || media?.caption?.trim() || null
}
