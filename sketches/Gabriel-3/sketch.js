import { createEngine } from "countdown-engine"
import { creerMoteurCircuit } from "../Gabriel-0/circuitTransitions.ts"
import { createCar, stepCar, stepTime } from "../Gabriel-0/driving.mjs"
import { installerCommandes } from "../Gabriel-0/commandes.js"
import { cadrerPiste, configurerTextePiste, limiterChiffre, taillePiste as tailleRoute } from "../Gabriel-0/cadrage-piste.js"
import { creerRespawn } from "../Gabriel-0/respawn.js"

const { renderer, run, finish } = creerMoteurCircuit(createEngine, 3)
const { ctx, canvas } = renderer

function dessinerChiffre(ctx, canvas, chiffre, pourCollisions = false) {
  const x = canvas.width / 2
  const y = canvas.height / 2

  ctx.fillStyle = "white"
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.fillStyle = "black"
  configurerTextePiste(ctx)
  ctx.fillText(chiffre, x, y)
}

const route = document.createElement("canvas")
route.width = route.height = tailleRoute
const ctxRoute = route.getContext("2d")
dessinerChiffre(ctxRoute, route, "8", true)
const limites8 = limiterChiffre(ctxRoute, "8")
const limites3 = limiterChiffre(ctxRoute, "3")
const pixels = ctxRoute.getImageData(0, 0, tailleRoute, tailleRoute).data

function surLaRoute(x, y) {
  x = Math.floor(x)
  y = Math.floor(y)
  if (x < 0 || x >= tailleRoute || y < 0 || y >= tailleRoute) return false
  return pixels[(y * tailleRoute + x) * 4] < 128
}

// Les points valident le passage dans les deux boucles, sans guider la voiture.
const depart = { x: 123, y: 245 }
const croisement = { x: 200, y: 176 }
const etapes = [
  { x: 200, y: 313 },
  { x: 268, y: 232 },
  croisement,
  { x: 135, y: 120 },
  { x: 200, y: 56 },
  { x: 265, y: 120 },
  croisement,
  depart
]

function proches(point, cible, rayon) {
  return Math.hypot(point.x - cible.x, point.y - cible.y) < rayon
}

function surLaPiste(point) {
  const dansLeRaccord = Math.abs(point.y - croisement.y) < 23 &&
    Math.abs(point.x - croisement.x) < 42
  return surLaRoute(point.x, point.y) || dansLeRaccord
}

const voiture = new Image()
voiture.src = new URL("../Gabriel-1/asset/Voiture_vue_dessus_transparente.png", import.meta.url)

const touches = installerCommandes(false)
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

  ctx.fillStyle = "white"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const { echelle, gauche, haut } = cadrerPiste(canvas.width, canvas.height, 3,
    estArrivee ? limites3 : limites8)
  ctx.translate(gauche, haut)
  ctx.scale(echelle, echelle)
  dessinerChiffre(ctx, route, estArrivee ? "3" : "8")
  if (!voiture.naturalWidth) return

  const angleImage = direction + rotationSortie

  const largeur = 40 * (estArrivee ? limites3 : limites8).hauteur / 309
  const hauteur = largeur * voiture.naturalHeight / voiture.naturalWidth
  respawn.dessiner(dt, ctx, voiture, largeur, hauteur)
  ctx.save()
  ctx.translate(position.x, position.y)
  ctx.rotate(angleImage)
  ctx.drawImage(voiture, -largeur / 2, -hauteur / 2, largeur, hauteur)
  ctx.restore()

  if (estArrivee) finish()

  if (aPerduLeControle && !estArrivee) {
    const avance = vitesse * dt
    position.x += Math.sin(direction) * avance
    position.y -= Math.cos(direction) * avance
  }

  if (aPerduLeControle) respawn.actualiser(dt, position, direction, angleImage, vitesse)
}

recommencer()
run(update)
