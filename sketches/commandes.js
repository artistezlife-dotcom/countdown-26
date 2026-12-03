import "./commandes.css"

const images = import.meta.glob("./sample-sequence-2/touches/*.png", {
  eager: true,
  query: "?url",
  import: "default"
})

function creerBouton(nom, libelle) {
  const bouton = document.createElement("button")
  bouton.type = "button"
  bouton.setAttribute("aria-label", libelle)

  for (const etat of ["Repos", "Enfoncee"]) {
    const image = document.createElement("img")
    image.src = images[`./sample-sequence-2/touches/Touche_${nom}_${etat}.png`]
    image.alt = ""
    if (etat === "Enfoncee") image.className = "enfoncee"
    bouton.append(image)
  }

  return bouton
}

export function installerCommandes(recommencer) {
  const commandes = document.createElement("div")
  commandes.id = "commandes"

  const touchesClavier = new Set()
  const boutons = new Map()
  const pointeurs = new Map()
  let angleDrift = 22 * Math.PI / 180
  let freinAppuye = false

  function has(touche) {
    return touchesClavier.has(touche) || pointeurs.get(touche).size > 0
  }

  function actualiser(touche) {
    const appuye = has(touche)
    boutons.get(touche).classList.toggle("appuye", appuye)

    if (touche === "ArrowDown") {
      if (appuye && !freinAppuye) angleDrift = -angleDrift
      freinAppuye = appuye
    }
  }

  function clear() {
    touchesClavier.clear()
    for (const [touche, actifs] of pointeurs) {
      actifs.clear()
      actualiser(touche)
    }
  }

  const directions = [
    ["ArrowLeft", "Gauche", "Tourner à gauche"],
    ["ArrowDown", "Bas", "Freiner"],
    ["ArrowRight", "Droite", "Tourner à droite"]
  ]

  for (const [touche, nom, libelle] of directions) {
    const bouton = creerBouton(nom, libelle)
    const actifs = new Set()
    bouton.dataset.touche = touche
    boutons.set(touche, bouton)
    pointeurs.set(touche, actifs)
    commandes.append(bouton)

    bouton.addEventListener("pointerdown", function (event) {
      if (event.button !== 0) return
      bouton.setPointerCapture(event.pointerId)
      actifs.add(event.pointerId)
      actualiser(touche)
    })

    bouton.addEventListener("lostpointercapture", function (event) {
      actifs.delete(event.pointerId)
      actualiser(touche)
    })
  }

  const replay = creerBouton("Restart", "Recommencer")
  replay.id = "recommencer"
  replay.addEventListener("click", recommencer)
  commandes.append(replay)
  document.body.append(commandes)

  window.addEventListener("keydown", function (event) {
    if (event.key === "ArrowUp") {
      event.preventDefault()
      if (!event.repeat) {
        recommencer()
        replay.classList.add("appuye")
      }
      return
    }
    if (!boutons.has(event.key)) return
    event.preventDefault()
    touchesClavier.add(event.key)
    actualiser(event.key)
  })

  window.addEventListener("keyup", function (event) {
    if (event.key === "ArrowUp") replay.classList.remove("appuye")
    if (touchesClavier.delete(event.key)) actualiser(event.key)
  })

  window.addEventListener("blur", function () {
    clear()
    replay.classList.remove("appuye")
  })

  return {
    has,
    clear,
    get angleDrift() { return angleDrift }
  }
}
