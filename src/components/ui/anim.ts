/** Scroll animácie návrhu (`.rise`, `img.develop`). Engine ich oživí neskôr, dovtedy bez efektu. */
export type Anim = 'rise' | 'develop'

export const animAttr = (anim: Anim | undefined) => (anim ? { 'data-anim': anim } : {})
