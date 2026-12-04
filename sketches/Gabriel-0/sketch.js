import { createEngine } from "countdown-engine"
import { creerMoteurCircuit } from "./circuitTransitions.ts"
import { createCar, stepCar, stepTime } from "./driving.mjs"
import { installerCommandes } from "./commandes.js"
import { cadrerPiste, configurerTextePiste, limiterChiffre, taillePiste as tailleRoute } from "./cadrage-piste.js"
import { creerRespawn } from "./respawn.js"

const { renderer, run, finish } = creerMoteurCircuit(createEngine, 0, [new URL("./Piste_0.png", import.meta.url).href, new URL("./Porte_0.png", import.meta.url).href])
const { ctx, canvas } = renderer

function dessinerChiffre(ctx, canvas, pourCollisions = false) {
  const x = canvas.width / 2
  const y = canvas.height / 2

  ctx.fillStyle = "white"
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.fillStyle = "black"
  configurerTextePiste(ctx)
  ctx.fillText("0", x, y)
}

const route = document.createElement("canvas")
route.width = route.height = tailleRoute
const ctxRoute = route.getContext("2d")
dessinerChiffre(ctxRoute, route, true)
const limitesChiffre = limiterChiffre(ctxRoute, "0")
const pixels = ctxRoute.getImageData(0, 0, tailleRoute, tailleRoute).data

function surLaRoute(x, y) {
  x = Math.floor(x)
  y = Math.floor(y)
  if (x < 0 || x >= tailleRoute || y < 0 || y >= tailleRoute) return false
  return pixels[(y * tailleRoute + x) * 4] < 128
}

const centre = tailleRoute / 2

function trouverDepart() {
  let y = tailleRoute - 1
  while (y >= 0 && !surLaRoute(centre, y)) y--
  const bord = y
  while (surLaRoute(centre, y)) y--
  return { x: centre, y: (bord + y + 1) / 2 }
}

const depart = trouverDepart()

const decor = new Image()
decor.src = new URL("./Piste_0.png", import.meta.url)

const porte = new Image()
porte.src = new URL("./Porte_0.png", import.meta.url)

const voiture = new Image()
voiture.src = new URL("../Gabriel-1/asset/Voiture_vue_dessus_transparente.png", import.meta.url)

const touches = installerCommandes()
const respawn = creerRespawn(recommencer)
const commandes = ["ArrowLeft", "ArrowRight", "ArrowDown"]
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
let aPerduLeControle
let estArrivee
let anglePrecedent
let progressionTour

function recommencer() {
  touches.clear()
  respawn.effacer()
  position = { x: depart.x, y: depart.y }
  direction = Math.PI / 2
  physique = createCar(reglages.speed, 0, 0, direction)
  tempsAccumule = 0
  vitesse = reglages.speed * pixelsParMetre
  rotationSortie = 0
  aPerduLeControle = false
  estArrivee = false
  anglePrecedent = Math.atan2(depart.y - centre, depart.x - centre)
  progressionTour = 0
}

function update(dt) {
  dt = Math.min(dt, 0.1)
  const decorCharge = decor.naturalWidth > 0 && porte.naturalWidth > 0
  ctx.fillStyle = "white"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const { echelle, gauche, haut } = cadrerPiste(canvas.width, canvas.height, 0,
    decorCharge ? undefined : limitesChiffre)
  ctx.translate(gauche, haut)
  ctx.scale(echelle, echelle)
  if (decorCharge) ctx.drawImage(decor, 0, 0, tailleRoute, tailleRoute)
  else dessinerChiffre(ctx, route)

  if (!voiture.naturalWidth) return

  const freine = touches.has("ArrowDown")
  if (!estArrivee) {
    const surLeChiffre = surLaRoute(position.x, position.y)
    if (!surLeChiffre) aPerduLeControle = true

    if (!aPerduLeControle) {
      const angle = Math.atan2(position.y - centre, position.x - centre)
      const variation = angle - anglePrecedent
      progressionTour += Math.atan2(Math.sin(variation), Math.cos(variation))
      anglePrecedent = angle

      if (Math.abs(progressionTour) >= 2 * Math.PI) {
        position = { ...depart }
        estArrivee = true
      }
    }
  }

  if (aPerduLeControle) {
    vitesse = Math.min(200, vitesse + 500 * dt)
    rotationSortie += 15 * dt
  } else if (!estArrivee) {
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

  let angleImage = direction + rotationSortie

  const largeur = 40
  const hauteur = largeur * voiture.naturalHeight / voiture.naturalWidth
  respawn.dessiner(dt, ctx, voiture, largeur, hauteur)
  ctx.save()
  ctx.translate(position.x, position.y)
  ctx.rotate(angleImage)
  ctx.drawImage(voiture, -largeur / 2, -hauteur / 2, largeur, hauteur)
  ctx.restore()

  if (decorCharge) ctx.drawImage(porte, 0, 0, tailleRoute, tailleRoute)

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
