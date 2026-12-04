import { createEngine } from "countdown-engine"
import { creerMoteurCircuit } from "../Gabriel-0/circuitTransitions.ts"
import { createCar, stepCar, stepTime } from "../Gabriel-0/driving.mjs"
import { installerCommandes } from "../Gabriel-0/commandes.js"
import { cadrerPiste } from "../Gabriel-0/cadrage-piste.js"
import { creerRespawn } from "../Gabriel-0/respawn.js"
import collisions from "./Piste_2_Collisions.json"

const { renderer, run, finish } = creerMoteurCircuit(createEngine, 2, [new URL("./Piste_2_Transparent.png", import.meta.url).href, new URL("./Panneaux_Haut_Droite.png", import.meta.url).href, new URL("./Panneaux_Bas_Gauche.png", import.meta.url).href])
const { ctx, canvas } = renderer

const voiture = new Image()
voiture.src = new URL("../Gabriel-1/asset/Voiture_vue_dessus_transparente.png", import.meta.url)

const piste = new Image()
piste.src = new URL("./Piste_2_Transparent.png", import.meta.url)

const panneauxHaut = new Image()
panneauxHaut.src = new URL("./Panneaux_Haut_Droite.png", import.meta.url)

const panneauxBas = new Image()
panneauxBas.src = new URL("./Panneaux_Bas_Gauche.png", import.meta.url)

const taillePiste = 400
const rayonCollisionVoiture = 14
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
const obstacles = collisions.objets.map(function ({ polygone }) {
  const zone = new Path2D()
  const [premierPoint, ...autresPoints] = polygone
  zone.moveTo(premierPoint[0] * taillePiste, premierPoint[1] * taillePiste)
  for (const [x, y] of autresPoints) zone.lineTo(x * taillePiste, y * taillePiste)
  zone.closePath()
  return zone
})

let masquePiste
const touches = installerCommandes(false)
const respawn = creerRespawn(recommencer)
let positionVoiture
let directionVoiture
let vitesse
let rotationSortie
let aPerduLeControle
let estArrivee

function recommencer() {
  touches.clear()
  respawn.effacer()
  positionVoiture = { x: 0, y: 0 }
  directionVoiture = -Math.PI / 2
  physique = createCar(reglages.speed, 0, 0, directionVoiture)
  tempsAccumule = 0
  vitesse = reglages.speed * pixelsParMetre
  rotationSortie = 0
  aPerduLeControle = false
  estArrivee = false
}

function estSurLaPiste(x, y) {
  if (x < 0 || x >= taillePiste || y < 0 || y >= taillePiste) return false
  const indexAlpha = (Math.floor(y) * taillePiste + Math.floor(x)) * 4 + 3
  return masquePiste[indexAlpha] >= 128
}

function dessinerRoute() {
  if (!masquePiste) {
    const masque = document.createElement("canvas")
    masque.width = masque.height = taillePiste
    const contexteMasque = masque.getContext("2d")
    contexteMasque.drawImage(piste, 0, 0, taillePiste, taillePiste)
    masquePiste = contexteMasque.getImageData(0, 0, taillePiste, taillePiste).data
  }

  const { gauche, haut, echelle, taille: tailleAffichee } = cadrerPiste(canvas.width, canvas.height, 2)
  const depart = { x: gauche + 270 * echelle, y: haut + 332 * echelle }
  const arrivee = { x: gauche + 148 * echelle, y: haut + 165 * echelle }

  ctx.drawImage(piste, gauche, haut, tailleAffichee, tailleAffichee)
  ctx.drawImage(panneauxHaut, gauche, haut, tailleAffichee, tailleAffichee)
  ctx.drawImage(panneauxBas, gauche, haut, tailleAffichee, tailleAffichee)
  ctx.drawImage(panneauxHaut, gauche, haut, tailleAffichee, tailleAffichee)
  ctx.drawImage(panneauxBas, gauche, haut, tailleAffichee, tailleAffichee)
  return { depart, arrivee, gauche, haut, echelle }
}

function update(dt) {
  dt = Math.min(dt, 0.1)
  ctx.fillStyle = "white"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  if (!canvas.width || !canvas.height || !piste.naturalWidth || !voiture.naturalWidth ||
      !panneauxHaut.naturalWidth || !panneauxBas.naturalWidth) return
  const { depart, arrivee, gauche, haut, echelle } = dessinerRoute()

  const freine = touches.has("ArrowDown")
  if (!estArrivee) {
    if (aPerduLeControle) {
      vitesse = Math.min(200, vitesse + 500 * dt)
      rotationSortie += 15 * dt
      positionVoiture.x += Math.sin(directionVoiture) * vitesse * dt
      positionVoiture.y -= Math.cos(directionVoiture) * vitesse * dt
    } else {
      const braquage = Number(touches.has("ArrowRight")) - Number(touches.has("ArrowLeft"))
      tempsAccumule += dt
      while (tempsAccumule >= stepTime) {
        stepCar(physique, braquage, freine, reglages)
        tempsAccumule -= stepTime
      }
      positionVoiture.x = physique.x * pixelsParMetre
      positionVoiture.y = physique.y * pixelsParMetre
      directionVoiture = physique.heading
      vitesse = Math.hypot(physique.vx, physique.vy) * pixelsParMetre
    }
  }

  let x = depart.x + positionVoiture.x * echelle
  let y = depart.y + positionVoiture.y * echelle
  if (!estArrivee && !aPerduLeControle) {
    const xPiste = (x - gauche) / echelle
    const yPiste = (y - haut) / echelle
    ctx.save()
    ctx.lineWidth = rayonCollisionVoiture * 2
    ctx.lineJoin = "round"
    const toucheUnObstacle = obstacles.some(function (zone) {
      return ctx.isPointInPath(zone, xPiste, yPiste) || ctx.isPointInStroke(zone, xPiste, yPiste)
    })
    ctx.restore()

    if (!estSurLaPiste(xPiste, yPiste) || toucheUnObstacle) aPerduLeControle = true
  }

  if (!aPerduLeControle && Math.hypot(x - arrivee.x, y - arrivee.y) < 14 * echelle) {
    estArrivee = true
    directionVoiture = Math.PI
  }
  if (estArrivee) {
    x = arrivee.x
    y = arrivee.y
  }

  let angleImage = directionVoiture
  if (aPerduLeControle) angleImage += rotationSortie

  const largeur = 40 * 268 / 309 * echelle
  const hauteur = largeur * voiture.naturalHeight / voiture.naturalWidth
  respawn.dessiner(dt, ctx, voiture, largeur, hauteur, depart.x, depart.y, echelle)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angleImage)
  ctx.drawImage(voiture, -largeur / 2, -hauteur / 2, largeur, hauteur)
  ctx.restore()

  if (aPerduLeControle) respawn.actualiser(dt, positionVoiture, directionVoiture, angleImage, vitesse)
  if (estArrivee) finish()
}

recommencer()
run(update)
