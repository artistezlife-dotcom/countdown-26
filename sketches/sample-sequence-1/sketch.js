import { createEngine } from "countdown-engine"

const { renderer, run } = createEngine()
const { ctx, canvas } = renderer

//image Voiture !!
const voiture = new Image()
voiture.src = new URL("./asset/Voiture_vue_dessus_transparente.png", import.meta.url)

let distance = null
let virageRate = false
const vitesseNormale = 65
let vitesse = vitesseNormale
let accelere = false

/// les boutons !!
const bouton = document.querySelector("#accelerer")

bouton.addEventListener("pointerdown", function (event) {
	bouton.setPointerCapture(event.pointerId)
	accelere = true
})

bouton.addEventListener("lostpointercapture", function () {
	accelere = false
})
const boutonRecommencer = document.querySelector("#recommencer")

boutonRecommencer.addEventListener("click", function () {
	distance = null
	virageRate = false
	vitesse = vitesseNormale
	accelere = false
})
//Calculer la longueur du trajet - chercher glr
const longueurDiagonale = Math.hypot(100, 50)
// dessin
const longueurTrajet = 300 + longueurDiagonale
// drwa figma
const traceRoute = new Path2D(`
	M 171.5 157
	C 136.833 173 77 206 69.5 232
	C 61.9962 258.013 77 325.5 133.5 305.5
	C 190 285.5 376 158.5 385 145.5
	C 393.194 133.664 417 -15.5 316 19.5
	C 215 54.5 84.5 42 77 119.5
	C 69.5 197 265.5 419 316 358
	C 366.5 297 293.5 118 270.5 92.5
	C 239.574 58.2129 82.5 -0.500011 44 54.5
	C 5.49998 109.5 24.1655 307.041 50 339.5
	C 69.5 364 133.898 380.718 171.5 358
	C 195.5 343.5 225.333 215.167 211 137.5
	L 171.5 157
	Z
`)

//prof
function update(dt) {
	ctx.fillStyle = "white"
	ctx.fillRect(0, 0, canvas.width, canvas.height)

	ctx.fillStyle = "black"
	ctx.textBaseline = "middle"
	ctx.font = `bold ${canvas.height}px "Helvetica Neue", Helvetica, sans-serif`
	ctx.textAlign = "center"
	//ctx.fillText("1", 0, 0)

//tracé du 1
ctx.strokeStyle = "black"
// Garder le repère 400 × 400 au centre et laisser de la place au-dessus.
const tailleCarre = Math.min(400 * window.devicePixelRatio, canvas.width, canvas.height * 0.8)
const echelle = tailleCarre / 400
const decalageY = (canvas.height - tailleCarre) / 2
ctx.translate((canvas.width - tailleCarre) / 2, decalageY)
ctx.scale(echelle, echelle)
ctx.lineWidth = 20

ctx.beginPath()
ctx.moveTo(200, 350) // Bas du 1
ctx.lineTo(200, 50)  // Elle monte
ctx.lineTo(100, 100) // Elle suit la diagonale
ctx.stroke()

// Dessiner la courbe de Figma avec un trait de 6 pixels.
ctx.save()
ctx.lineWidth = 6

ctx.stroke(traceRoute)
ctx.beginPath()
ctx.moveTo(100, 100)
ctx.bezierCurveTo(90, 105, 78.5, 104, 77, 119.5)
ctx.stroke()
ctx.restore()

// charge png et calcul taille voiture
if (voiture.naturalWidth > 0) {
	const largeur = 40
	const hauteur = largeur * voiture.naturalHeight / voiture.naturalWidth

	// Placer la voiture au bord du canvas au premier départ et après Recommencer.
	if (distance === null) {
		const basDuCanvas = (canvas.height - decalageY) / echelle
		distance = 350 - basDuCanvas + hauteur / 2
	}

	let voitureX = 200
let voitureY = 350 - distance

if (distance >= 300 && virageRate === false) {
	const progressionDiagonale = (distance - 300) / longueurDiagonale
	voitureX = 200 - 100 * progressionDiagonale
	voitureY = 50 + 50 * progressionDiagonale
}

let angle

if (distance >= 300 && virageRate === false) {
	angle = -117 * Math.PI / 180
} else {
	angle = 0
}

if (accelere && virageRate === false) {
	angle = angle - 15 * Math.PI / 180
}

ctx.save()
ctx.translate(voitureX, voitureY)
ctx.rotate(angle)
ctx.drawImage(voiture, -largeur / 2, -hauteur / 2, largeur, hauteur)
ctx.restore()

if (accelere) {
	vitesse = 35
} else {
	vitesse = vitesseNormale
}

if (distance < 300) {
	distance = Math.min(300, distance + vitesse * dt)

	if (distance === 300 && vitesse === vitesseNormale) {
		virageRate = true
	}
} else if (virageRate) {
	distance = distance + vitesse * dt
} else {
	distance = Math.min(longueurTrajet, distance + vitesse * dt)
}

}

} 
run(update)
