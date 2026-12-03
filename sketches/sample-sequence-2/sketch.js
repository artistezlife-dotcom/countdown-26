import { createEngine } from "countdown-engine"
import collisions from "./Piste_2_Collisions.json"

const { renderer, run, finish } = createEngine()
const { ctx, canvas } = renderer

const voiture = new Image()
voiture.src = new URL("../sample-sequence-1/asset/Voiture_vue_dessus_transparente.png", import.meta.url)

const piste = new Image()
piste.src = new URL("./Piste_2_Transparent.png", import.meta.url)

const panneauxHaut = new Image()
panneauxHaut.src = new URL("./Panneaux_Haut_Droite.png", import.meta.url)

const panneauxBas = new Image()
panneauxBas.src = new URL("./Panneaux_Bas_Gauche.png", import.meta.url)

const taillePiste = 400
const rayonCollisionVoiture = 14
const vitesseNormale = 120
const obstacles = collisions.objets.map(function ({ polygone }) {
  const zone = new Path2D()
  const [premierPoint, ...autresPoints] = polygone
  zone.moveTo(premierPoint[0] * taillePiste, premierPoint[1] * taillePiste)
  for (const [x, y] of autresPoints) zone.lineTo(x * taillePiste, y * taillePiste)
  zone.closePath()
  return zone
})

let masquePiste
const touches = new Set()
let positionVoiture
let directionVoiture
let vitesse
let rotationSortie
let aPerduLeControle
let estArrivee

function recommencer() {
  touches.clear()
  positionVoiture = { x: 0, y: 0 }
  directionVoiture = -Math.PI / 2
  vitesse = vitesseNormale
  rotationSortie = 0
  aPerduLeControle = false
  estArrivee = false
}

const commandes = ["ArrowLeft", "ArrowRight", "ArrowDown"]
window.addEventListener("keydown", (event) => {
  if (commandes.includes(event.key)) {
    touches.add(event.key)
    event.preventDefault()
  }
})
window.addEventListener("keyup", (event) => touches.delete(event.key))
window.addEventListener("blur", () => touches.clear())
document.querySelector("#recommencer").addEventListener("click", recommencer)

function estSurLaPiste(x, y) {
  if (x < 0 || x >= taillePiste || y < 0 || y >= taillePiste) return false
  const indexAlpha = (Math.floor(y) * taillePiste + Math.floor(x)) * 4 + 3
  return masquePiste[indexAlpha] >= 128
}

function dessinerRoute(tailleAffichee) {
  if (!masquePiste) {
    const masque = document.createElement("canvas")
    masque.width = masque.height = taillePiste
    const contexteMasque = masque.getContext("2d")
    contexteMasque.drawImage(piste, 0, 0, taillePiste, taillePiste)
    masquePiste = contexteMasque.getImageData(0, 0, taillePiste, taillePiste).data
  }

  const gauche = (canvas.width - tailleAffichee) / 2
  const haut = (canvas.height - tailleAffichee) / 2
  const echelle = tailleAffichee / taillePiste
  const depart = { x: gauche + 270 * echelle, y: haut + 332 * echelle }
  const arrivee = { x: gauche + 148 * echelle, y: haut + 165 * echelle }

  ctx.drawImage(piste, gauche, haut, tailleAffichee, tailleAffichee)
  ctx.drawImage(panneauxHaut, gauche, haut, tailleAffichee, tailleAffichee)
  ctx.drawImage(panneauxBas, gauche, haut, tailleAffichee, tailleAffichee)
  return { depart, arrivee, gauche, haut, echelle }
}

function update(dt) {
  ctx.fillStyle = "white"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const tailleAffichee = Math.min(canvas.width, canvas.height)
  if (!tailleAffichee || !piste.naturalWidth || !voiture.naturalWidth ||
      !panneauxHaut.naturalWidth || !panneauxBas.naturalWidth) return
  const { depart, arrivee, gauche, haut, echelle } = dessinerRoute(tailleAffichee)

  const freine = touches.has("ArrowDown")
  if (!estArrivee) {
    if (aPerduLeControle) {
      vitesse = Math.min(200, vitesse + 500 * dt)
      rotationSortie += 15 * dt
    } else {
      if (touches.has("ArrowLeft")) directionVoiture -= 2 * dt
      if (touches.has("ArrowRight")) directionVoiture += 2 * dt
      vitesse = freine ? 100 : vitesseNormale
    }

    positionVoiture.x += Math.sin(directionVoiture) * vitesse * dt
    positionVoiture.y -= Math.cos(directionVoiture) * vitesse * dt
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
  else if (freine && !estArrivee) angleImage -= Math.PI / 12

  const largeur = 40 * echelle
  const hauteur = largeur * voiture.naturalHeight / voiture.naturalWidth
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angleImage)
  ctx.drawImage(voiture, -largeur / 2, -hauteur / 2, largeur, hauteur)
  ctx.restore()

  if (estArrivee && window.parent !== window) finish()
}

recommencer()
run(update)
