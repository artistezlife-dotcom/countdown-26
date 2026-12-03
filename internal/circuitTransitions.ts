import "./circuitTransitions.css"
import { cadrerPiste, configurerTextePiste, limiterChiffre, taillePiste } from "../sketches/cadrage-piste.js"
import type { Sequence } from "./sequenceRunner.ts"
import piste0 from "../sketches/sample-sequence-0/Piste_0.png"
import porte0 from "../sketches/sample-sequence-0/Porte_0.png"
import piste1 from "../sketches/sample-sequence-1/Piste_1.png"
import porte1 from "../sketches/sample-sequence-1/Porte_1.png"
import piste2 from "../sketches/sample-sequence-2/Piste_2_Transparent.png"
import panneauxHaut from "../sketches/sample-sequence-2/Panneaux_Haut_Droite.png"
import panneauxBas from "../sketches/sample-sequence-2/Panneaux_Bas_Gauche.png"

const assets: Record<number, string[]> = {
  0: [piste0, porte0],
  1: [piste1, porte1],
  2: [piste2, panneauxHaut, panneauxBas],
}

const réglages = {
  fishSortie: 0.80,
  fishEntrée: 0.70,
  flou: 0.52,
}

const duréeArrivée = 850
const finRecul = 1600
const débutCoulissement = 1750
const finCoulissement = 3900
const débutPose = 4020
const finZoom = 5550

export function numéroCircuit(sequence: Sequence | undefined) {
  const correspondance = sequence?.url.match(/^sketches\/sample-sequence-([0-3])\/$/)
  return correspondance ? Number(correspondance[1]) : undefined
}

const imagesChargées = new Map<string, Promise<HTMLImageElement>>()

function chargerImage(src: string) {
  let charge = imagesChargées.get(src)
  if (!charge) {
    const image = new Image()
    image.src = src
    charge = image.decode().then(() => image)
    imagesChargées.set(src, charge)
    void charge.catch(() => imagesChargées.delete(src))
  }
  return charge
}

export function préchargerCircuit(numéro: number | undefined) {
  if (numéro === undefined) return
  for (const src of assets[numéro] ?? []) void chargerImage(src).catch(() => {})
}

interface ScèneCircuit {
  numéro: number
  élément: HTMLElement
  limites?: ReturnType<typeof limiterChiffre>
  dessiner?: (tailleCss: number) => void
}

async function créerScène(numéro: number, entrée: boolean): Promise<ScèneCircuit> {
  const scène = document.createElement("div")
  scène.className = "circuit-transition-scene"
  if (numéro === 3) {
    const chiffre = entrée ? "8" : "3"
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")!
    const limites = limiterChiffre(ctx, chiffre)
    let taillePixels = 0

    function dessiner(tailleCss: number) {
      const nouvelleTaille = Math.max(1, Math.ceil(tailleCss * window.devicePixelRatio))
      if (nouvelleTaille === taillePixels) return

      taillePixels = nouvelleTaille
      canvas.width = canvas.height = taillePixels
      const résolution = taillePixels / taillePiste
      ctx.setTransform(résolution, 0, 0, résolution, 0, 0)
      configurerTextePiste(ctx)
      ctx.fillStyle = "#242120"
      ctx.fillText(chiffre, taillePiste / 2, taillePiste / 2)
    }

    scène.append(canvas)
    return { numéro, élément: scène, limites, dessiner }
  } else {
    if (numéro === 0) scène.classList.add("circuit-transition-zero")
    const images = await Promise.all(assets[numéro].map(chargerImage))
    images.forEach((image, index) => {
      const copie = image.cloneNode() as HTMLImageElement
      copie.alt = ""
      if (index === 0) copie.className = "circuit-transition-piste"
      scène.append(copie)
    })
  }
  return { numéro, élément: scène }
}

let carteLentille: string | undefined

function créerCarteLentille() {
  if (carteLentille) return carteLentille
  const taille = 128
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = taille
  const ctx = canvas.getContext("2d")!
  const carte = ctx.createImageData(taille, taille)
  for (let y = 0; y < taille; y++) {
    for (let x = 0; x < taille; x++) {
      const dx = (x / (taille - 1) - 0.5) * 1.4
      const dy = (y / (taille - 1) - 0.5) * 1.4
      const courbure = Math.min((dx * dx + dy * dy) * 1.65, 0.72)
      const i = (y * taille + x) * 4
      carte.data[i] = 255 * (0.5 + dx * courbure)
      carte.data[i + 1] = 255 * (0.5 + dy * courbure)
      carte.data[i + 3] = 255
    }
  }
  ctx.putImageData(carte, 0, 0)
  carteLentille = canvas.toDataURL()
  return carteLentille
}

function créerFiltres(calque: HTMLElement) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
  svg.setAttribute("width", "0")
  svg.setAttribute("height", "0")
  svg.classList.add("circuit-transition-filtres")
  svg.innerHTML = `
    <filter id="circuit-alpha">
      <feComponentTransfer><feFuncA type="linear" slope="1.17647" intercept="-0.17647"/></feComponentTransfer>
    </filter>
    ${["sortie", "entree"].map(phase => `
      <filter id="circuit-fish-${phase}" x="-.2" y="-.2" width="1.4" height="1.4"
        primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">
        <feImage x="-.2" y="-.2" width="1.4" height="1.4" preserveAspectRatio="none" result="carte"/>
        <feDisplacementMap in="SourceGraphic" in2="carte" xChannelSelector="R" yChannelSelector="G" scale="0"/>
      </filter>`).join("")}
    <filter id="circuit-flou" x="-30%" width="160%" y="-5%" height="110%">
      <feGaussianBlur stdDeviation="0 0"/>
    </filter>
  `
  for (const texture of svg.querySelectorAll("feImage")) texture.setAttribute("href", créerCarteLentille())
  calque.append(svg)
  return {
    sortie: svg.querySelector("#circuit-fish-sortie feDisplacementMap")!,
    entree: svg.querySelector("#circuit-fish-entree feDisplacementMap")!,
    flou: svg.querySelector("feGaussianBlur")!,
  }
}

function progression(début: number, fin: number, instant: number) {
  return Math.max(0, Math.min(1, (instant - début) / (fin - début)))
}

function doux(t: number) {
  return t * t * t * (t * (6 * t - 15) + 10)
}

export async function jouerTransitionCircuit(
  main: HTMLElement,
  départ: number,
  arrivée: number | undefined,
  signal: AbortSignal,
) {
  const [ancien, suivant] = await Promise.all([
    créerScène(départ, false),
    arrivée === undefined ? undefined : créerScène(arrivée, true),
  ])
  if (signal.aborted) return undefined

  const calque = document.createElement("div")
  calque.className = "circuit-transition"
  calque.setAttribute("aria-hidden", "true")
  const repère = document.createElement("span")
  repère.className = "circuit-transition-arrivee"
  repère.textContent = "Arrivée"
  const filtres = créerFiltres(calque)
  calque.append(ancien.élément)
  if (suivant) calque.append(suivant.élément)
  calque.append(repère)
  main.append(calque)

  signal.addEventListener("abort", () => calque.remove(), { once: true })

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    ancien.élément.hidden = true
    if (suivant) cadrerScène(suivant)
    repère.hidden = true
    return calque
  }

  function cadrerScène(scène: ScèneCircuit) {
    const cadrage = cadrerPiste(calque.clientWidth, calque.clientHeight, scène.numéro, scène.limites)
    const style = scène.élément.style
    style.width = `${cadrage.taille}px`
    scène.dessiner?.(cadrage.taille)
    style.left = `${cadrage.gauche}px`
    style.top = `${cadrage.haut}px`
    style.transformOrigin = `${cadrage.origineX / taillePiste * 100}% ${cadrage.origineY / taillePiste * 100}%`
  }

  function placer(
    scène: ScèneCircuit, déplacement: number, recul: number, visible: boolean,
    phase: "sortie" | "entree", fish: number, flou: number,
  ) {
    cadrerScène(scène)
    scène.élément.style.transform = `translate(${déplacement}px, ${-6 * recul}%)
      rotateX(${13 * recul}deg) scale(${1 - 0.52 * recul})`
    scène.élément.style.visibility = visible ? "visible" : "hidden"
    scène.élément.style.filter = fish > 0.001 ? `url("#circuit-fish-${phase}")`
      : flou > 0.05 ? 'url("#circuit-flou")' : ""
    if (fish > 0.001) filtres[phase].setAttribute("scale", String(fish * 1.3))
  }

  function dessiner(total: number) {
    const t = Math.max(0, total - duréeArrivée)
    const recul = progression(0, finRecul, t)
    const pose = progression(débutPose, finZoom, t)
    const glissement = progression(débutCoulissement, finCoulissement, t)
    const position = doux(glissement)
    const largeur = calque.clientWidth
    const flou = 16 * glissement ** 2 * (1 - glissement) ** 2 * réglages.flou * 12
    filtres.flou.setAttribute("stdDeviation", `${flou} 0`)
    repère.hidden = total >= duréeArrivée
    placer(ancien, -largeur * position, doux(recul), t < finCoulissement, "sortie",
      réglages.fishSortie * Math.sin(Math.PI * recul) ** 2, flou)
    if (suivant) {
      placer(suivant, largeur * (1 - position), 1 - doux(pose), t >= débutCoulissement,
        "entree", réglages.fishEntrée * Math.sin(Math.PI * pose) ** 2, flou)
    }
  }

  const durée = duréeArrivée + (suivant ? finZoom : finCoulissement)
  const départHorloge = performance.now()
  dessiner(0)
  await new Promise<void>(resolve => {
    let id = 0
    const arrêter = () => {
      cancelAnimationFrame(id)
      signal.removeEventListener("abort", arrêter)
      resolve()
    }
    const image = (maintenant: number) => {
      const t = Math.min(maintenant - départHorloge, durée)
      dessiner(t)
      if (t < durée) id = requestAnimationFrame(image)
      else arrêter()
    }
    signal.addEventListener("abort", arrêter, { once: true })
    id = requestAnimationFrame(image)
  })
  return signal.aborted ? undefined : calque
}
