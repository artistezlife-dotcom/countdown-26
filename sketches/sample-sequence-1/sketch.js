import { createEngine } from "countdown-engine"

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
let freine = false
let tourneAGauche = false
let tourneADroite = false
let directionVoiture = 0

window.addEventListener("keydown", function (event) {
	if (event.key === "ArrowLeft") {
		tourneAGauche = true
		event.preventDefault()
	}

	if (event.key === "ArrowRight") {
		tourneADroite = true
		event.preventDefault()
	}
	if (event.key === "ArrowDown") {
 freine = true
 event.preventDefault()
}
})

window.addEventListener("keyup", function (event) {
	if (event.key === "ArrowLeft") {
		tourneAGauche = false
	}

	if (event.key === "ArrowRight") {
		tourneADroite = false
	}
	if (event.key === "ArrowDown") {
 freine = false
}
})

/// les boutons !!
const boutonRecommencer = document.querySelector("#recommencer")

boutonRecommencer.addEventListener("click", function () {
 positionVoiture = null
 estArrivee = false
 directionVoiture = 0
 vitesse = vitesseNormale
 freine = false
 estEntreeSurLaRoute = false
aPerduLeControle = false
rotationSortie = 0
})

let estEntreeSurLaRoute = false
let aPerduLeControle = false
let rotationSortie = 0

//prof
function update(dt) {
	const decorCharge = decor.naturalWidth > 0 && porte.naturalWidth > 0
	ctx.fillStyle = decorCharge ? "#000" : "white"
	ctx.fillRect(0, 0, canvas.width, canvas.height)

	ctx.fillStyle = "black"
	ctx.textBaseline = "middle"
	ctx.font = `bold ${canvas.height}px "Helvetica Neue", Helvetica, sans-serif`
	ctx.textAlign = "center"
	//ctx.fillText("1", 0, 0)

//tracé du 1

ctx.strokeStyle = "black"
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
	vitesse = Math.min(200, vitesse + 500 * dt)
	rotationSortie = rotationSortie + 15 * dt
	angleImage = angleImage + rotationSortie
} else if (freine && !estArrivee) {
	angleImage = angleImage - 15 * Math.PI / 180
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
}

}

run(update)
