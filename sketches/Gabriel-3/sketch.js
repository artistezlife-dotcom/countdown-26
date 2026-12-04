import { jeepUrl, dimensionsJeep } from "../Gabriel-0/jeep.js"
import { createEngine } from "countdown-engine"
import { creerMoteurCircuit } from "../Gabriel-0/circuitTransitions.ts"
import { createCar, stepCar, stepTime } from "../Gabriel-0/driving.mjs"
import { installerCommandes } from "../Gabriel-0/commandes.js"
import { cadrerPiste, configurerTextePiste, limiterChiffre, taillePiste as tailleRoute } from "../Gabriel-0/cadrage-piste.js"
import { creerRespawn } from "../Gabriel-0/respawn.js"

const pisteUrl = new URL("./Piste_8.png", import.meta.url).href
const porteUrl = new URL("./Porte_8.png", import.meta.url).href
const { renderer, run, finish } = creerMoteurCircuit(createEngine, 3, [pisteUrl, porteUrl])
const { ctx, canvas } = renderer

const piste = new Image()
piste.src = pisteUrl
const porte = new Image()
porte.src = porteUrl
const limites3 = limiterChiffre(ctx, "3")
let masquePiste

// Les points suivent les deux boucles du rendu.
const depart = { x: 117, y: 253 }
const croisement = { x: 177, y: 221 }
const etapes = [
  { x: 177, y: 337 },
  { x: 244, y: 277 },
  croisement,
  { x: 121, y: 166 },
  { x: 178, y: 120 },
  { x: 233, y: 166 },
  croisement,
  depart
]

function proches(point, cible, rayon) {
  return Math.hypot(point.x - cible.x, point.y - cible.y) < rayon
}

function surLaPiste(point) {
  const x = Math.floor(point.x)
  const y = Math.floor(point.y)
  if (x < 80 || x > 259 || y < 106 || y > 353) return false
  const pixel = (y * tailleRoute + x) * 4
  return masquePiste[pixel + 3] >= 128 && masquePiste[pixel] > masquePiste[pixel + 2] * 1.15
}

const voiture = new Image()
voiture.src = jeepUrl

const touches = installerCommandes()
const respawn = creerRespawn(recommencer)
// Réglages du 3, testés dans Driving.
const reglages = {
  speed: 6,
  brakeSpeed: 5,
  steering: 38,
  frontGrip: 4.8,
  rearGrip: 5.2,
  handbrakeGrip: 27,
  releaseTime: 0.1,
  yawDamping: 1.4,
  gravity: 16
}
const pixelsParMetre = 20
let physique
let tempsAccumule = 0
let position
let direction
let vitesse
let rotationSortie
let etape
let aPerduLeControle
let estArrivee

function recommencer() {
  touches.clear()
  respawn.effacer()
  position = { x: depart.x, y: depart.y }
  direction = Math.PI
  physique = createCar(6, 0, 0, direction)
  tempsAccumule = 0
  vitesse = 6 * pixelsParMetre
  rotationSortie = 0
  etape = 0
  aPerduLeControle = false
  estArrivee = false
}

function update(dt) {
  dt = Math.min(dt, 0.1)
  const freine = touches.has("ArrowDown")
  ctx.fillStyle = "white"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  if (!piste.naturalWidth) return

  if (!masquePiste) {
    const route = document.createElement("canvas")
    route.width = route.height = tailleRoute
    const ctxRoute = route.getContext("2d")
    ctxRoute.drawImage(piste, 0, 0, tailleRoute, tailleRoute)
    masquePiste = ctxRoute.getImageData(0, 0, tailleRoute, tailleRoute).data
  }

  if (voiture.naturalWidth && !estArrivee && !aPerduLeControle) {
    if (!surLaPiste(position)) {
      aPerduLeControle = true
    } else if (proches(position, etapes[etape], 28)) {
      etape++
      if (etape === etapes.length) {
        position = { ...depart }
        estArrivee = true
      }
    }
  }

  if (aPerduLeControle) {
    vitesse = Math.min(200, vitesse + 500 * dt)
    rotationSortie += 15 * dt
  } else if (voiture.naturalWidth && !estArrivee) {
    // Calculer le déplacement et la rotation avec la physique de Driving.
    const braquage = Number(touches.has("ArrowRight")) - Number(touches.has("ArrowLeft"))
    const xAvant = physique.x
    const yAvant = physique.y
    tempsAccumule += dt
    while (tempsAccumule >= stepTime) {
      stepCar(physique, braquage, freine, reglages)
      tempsAccumule -= stepTime
    }
    position.x += (physique.x - xAvant) * pixelsParMetre
    position.y += (physique.y - yAvant) * pixelsParMetre
    direction = physique.heading
    vitesse = Math.hypot(physique.vx, physique.vy) * pixelsParMetre
  }

  const { echelle, gauche, haut, hauteurPiste } = cadrerPiste(canvas.width, canvas.height, 3,
    estArrivee ? limites3 : undefined)
  ctx.translate(gauche, haut)
  ctx.scale(echelle, echelle)
  if (estArrivee) {
    configurerTextePiste(ctx)
    ctx.fillStyle = "black"
    ctx.fillText("3", tailleRoute / 2, tailleRoute / 2)
  } else {
    ctx.drawImage(piste, 0, 0, tailleRoute, tailleRoute)
  }
  if (!voiture.naturalWidth) return

  const angleImage = direction + rotationSortie

  const { largeur, hauteur } = dimensionsJeep(40 * hauteurPiste / 309)
  respawn.dessiner(dt, ctx, voiture, largeur, hauteur)
  ctx.save()
  ctx.translate(estArrivee ? 123 : position.x, estArrivee ? 245 : position.y)
  ctx.rotate(angleImage)
  ctx.drawImage(voiture, -largeur / 2, -hauteur / 2, largeur, hauteur)
  ctx.restore()

  if (estArrivee) finish()
  else if (porte.naturalWidth) ctx.drawImage(porte, 0, 0, tailleRoute, tailleRoute)

  if (aPerduLeControle && !estArrivee) {
    const avance = vitesse * dt
    position.x += Math.sin(direction) * avance
    position.y -= Math.cos(direction) * avance
  }

  if (aPerduLeControle) respawn.actualiser(dt, position, direction, angleImage, vitesse)
}

recommencer()
run(update)
