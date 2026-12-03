import { createEngine } from "countdown-engine"
import { installerCommandes } from "../commandes.js"

const { renderer, run, finish } = createEngine()
const { ctx, canvas } = renderer

const decor = new Image()
decor.src = new URL("./Piste_1.png", import.meta.url)

const porte = new Image()
porte.src = new URL("./Porte_1.png", import.meta.url)

//image Voiture !!
const voiture = new Image()
voiture.src = new URL("../sample-sequence-0/Jeep_noire.png", import.meta.url)

let positionVoiture = null
const arrivee = { x: 100, y: 100 }
let estArrivee = false
const vitesseNormale = 120
let vitesse = vitesseNormale
let directionVoiture = 0
const touches = installerCommandes(recommencer)

function recommencer() {
	touches.clear()
	positionVoiture = null
	estArrivee = false
	directionVoiture = 0
	vitesse = vitesseNormale
	estEntreeSurLaRoute = false
	aPerduLeControle = false
	rotationSortie = 0
	tempsDepuisSortie = 0
	ancienneVoiture = null
}

let estEntreeSurLaRoute = false
let aPerduLeControle = false
let rotationSortie = 0
let tempsDepuisSortie = 0
let ancienneVoiture = null



function update(dt) {
	const tourneAGauche = touches.has("ArrowLeft")
	const tourneADroite = touches.has("ArrowRight")
	const freine = touches.has("ArrowDown")
	const decorCharge = decor.naturalWidth > 0 && porte.naturalWidth > 0
	ctx.fillStyle = "black"
	ctx.fillRect(0, 0, canvas.width, canvas.height)

	ctx.fillStyle = "black"
	ctx.textBaseline = "middle"
	ctx.font = `bold ${canvas.height}px "Helvetica Neue", Helvetica, sans-serif`
	ctx.textAlign = "center"
	//ctx.fillText("1", 0, 0)

//tracé du 1

ctx.strokeStyle = "white"
// Adapter le repère 400 × 400 à la fenêtre en gardant une marge verticale.
const tailleCarre = Math.min(canvas.width, canvas.height * 0.8)
const echelle = tailleCarre / 400
const decalageY = (canvas.height - tailleCarre) / 2
ctx.translate((canvas.width - tailleCarre) / 2, decalageY)
ctx.scale(echelle, echelle)

// taille route
ctx.lineWidth = 55
ctx.lineJoin = "round"
ctx.lineCap = "round"

ctx.beginPath()
ctx.moveTo(200, 350) // Bas du 1
ctx.lineTo(200, 50)  // Elle monte
ctx.lineTo(arrivee.x, arrivee.y) // Elle suit la diagonale
if (decorCharge) {
	ctx.drawImage(decor, 0, 0, 400, 400)
} else {
	ctx.stroke()
}


// Dessiner et déplacer la voiture.
if (voiture.naturalWidth > 0) {
	const largeur = 40
	const hauteur = largeur * voiture.naturalHeight / voiture.naturalWidth

	if (positionVoiture === null) {
		const basDuCanvas = (canvas.height - decalageY) / echelle
		positionVoiture = { x: 200, y: basDuCanvas - hauteur / 2 }
	}

	// Convertir la position de la voiture en coordonnées du canvas.
const centreX = (canvas.width - tailleCarre) / 2 + positionVoiture.x * echelle
const centreY = decalageY + positionVoiture.y * echelle

const surLaRoute = ctx.isPointInStroke(centreX, centreY)

	if (surLaRoute) {
	estEntreeSurLaRoute = true
} else if (estEntreeSurLaRoute) {
	aPerduLeControle = true
}

if (surLaRoute && !aPerduLeControle && !estArrivee &&
    Math.hypot(positionVoiture.x - arrivee.x, positionVoiture.y - arrivee.y) < 14) {
	positionVoiture = { ...arrivee }
	estArrivee = true
}

if (!aPerduLeControle && !estArrivee) {
	if (tourneAGauche) {
		directionVoiture = directionVoiture - 2 * dt
	}

	if (tourneADroite) {
		directionVoiture = directionVoiture + 2 * dt
	}

	if (freine) {
		vitesse = 100
	} else {
		vitesse = vitesseNormale
	}
}
let angleImage = directionVoiture

if (aPerduLeControle) {
	tempsDepuisSortie += dt
	vitesse = Math.min(200, vitesse + 500 * dt)
	rotationSortie = rotationSortie + 15 * dt
	angleImage = angleImage + rotationSortie
} else if (freine && !estArrivee) {
	angleImage += touches.angleDrift
}
if (ancienneVoiture) {
	const crash = ancienneVoiture
	crash.vitesse = Math.min(200, crash.vitesse + 500 * dt)
	crash.x += Math.sin(crash.direction) * crash.vitesse * dt
	crash.y -= Math.cos(crash.direction) * crash.vitesse * dt
	crash.angle += 15 * dt

	ctx.save()
	ctx.translate(crash.x, crash.y)
	ctx.rotate(crash.angle)
	ctx.drawImage(voiture, -largeur / 2, -hauteur / 2, largeur, hauteur)
	ctx.restore()
}
	ctx.save()
	ctx.translate(positionVoiture.x, positionVoiture.y)
	ctx.rotate(angleImage)
	ctx.drawImage(voiture, -largeur / 2, -hauteur / 2, largeur, hauteur)
	ctx.restore()

	if (decorCharge) ctx.drawImage(porte, 0, 0, 400, 400)

	if (estArrivee) {
		if (window.parent !== window) finish()
		return
	}

	// À un angle de 0, le nez de la voiture pointe vers le haut.
	const avance = vitesse * dt
	positionVoiture.x = positionVoiture.x + Math.sin(directionVoiture) * avance
	positionVoiture.y = positionVoiture.y - Math.cos(directionVoiture) * avance
	if (aPerduLeControle && tempsDepuisSortie >= 1) {
		const crash = {
			...positionVoiture,
			direction: directionVoiture,
			angle: angleImage,
			vitesse
		}

		recommencer()
		ancienneVoiture = crash
	}
}

}

run(update)
