// The look being tried out: where the words go, and the colour of the sky. Once one is chosen, this file and Prototype.svelte go.
export const PLACES = { a: 'Above', b: 'Below', c: 'In the stars' } as const
export const SKIES = { midnight: 'Midnight', aurora: 'Aurora', dusk: 'Dusk' } as const
export type Place = keyof typeof PLACES
export type SkyColour = keyof typeof SKIES
const asked = new URLSearchParams(location.search), kept = (key: string) => { try { return import.meta.env.DEV ? (asked.get(key) ?? localStorage.getItem(`try-${key}`)) : null } catch { return null } }
const [place, sky] = [kept('place'), kept('sky')]
export const look = $state<{ place: Place; sky: SkyColour }>({ place: place && place in PLACES ? (place as Place) : 'c', sky: sky && sky in SKIES ? (sky as SkyColour) : 'midnight' })
export function tryOut(change: Partial<typeof look>) { Object.assign(look, change); try { for (const [k, v] of Object.entries(change)) localStorage.setItem(`try-${k}`, v) } catch { /* private windows can't remember it */ } }
