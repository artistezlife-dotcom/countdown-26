import { createEngine } from "countdown-engine"

const { renderer, run, finish } = createEngine()
const { ctx, canvas } = renderer

const voiture = new Image()
voiture.src = new URL("../sample-sequence-1/asset/Voiture_vue_dessus_transparente.png", import.meta.url)

const vitesseNormale = 120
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

function dessinerRoute() {
  ctx.font = `${canvas.height}px Helvetica Neue, Helvetica , bold`
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  const lettre = ctx.measureText("2")
  const largeur = lettre.actualBoundingBoxLeft + lettre.actualBoundingBoxRight
  const hauteur = lettre.actualBoundingBoxAscent + lettre.actualBoundingBoxDescent
  const echelle = hauteur / 300
  const epaisseur = 55 * echelle
  const gauche = canvas.width / 2 - lettre.actualBoundingBoxLeft + epaisseur / 2
  const haut = canvas.height / 2 - lettre.actualBoundingBoxAscent + epaisseur / 2
  const x = (fraction) => gauche + fraction * (largeur - epaisseur)
  const y = (fraction) => haut + fraction * (hauteur - epaisseur)

  const depart = { x: x(1), y: y(1) }
  const arrivee = { x: x(0.03), y: y(0.24) }
  const route = new Path2D()
  route.moveTo(arrivee.x, arrivee.y)
  route.bezierCurveTo(x(0.03), y(0.08), x(0.24), y(0), x(0.52), y(0))
  route.bezierCurveTo(x(0.83), y(0), x(1), y(0.12), x(1), y(0.31))
  route.bezierCurveTo(x(1), y(0.51), x(0.52), y(0.61), x(0.18), y(0.84))
  route.bezierCurveTo(x(0), y(0.96), x(0), y(1), x(0.23), y(1))
  route.lineTo(depart.x, depart.y)

  ctx.lineWidth = epaisseur
  ctx.lineJoin = "round"
  ctx.lineCap = "round"
  ctx.strokeStyle = "black"
  ctx.stroke(route)

  return { depart, arrivee, route, echelle }
}

function update(dt) {
  ctx.fillStyle = "white"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const { depart, arrivee, route, echelle } = dessinerRoute()
  if (!voiture.naturalWidth || echelle <= 0) return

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
  const surLaRoute = ctx.isPointInStroke(route, x, y)
  if (!surLaRoute) aPerduLeControle = true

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
