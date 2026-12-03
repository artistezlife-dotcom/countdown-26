const STATE = {
    WAITING: "waiting",
    RUNNING: "running",
    FINISHED: "finished"
} as const

export type IframeState = typeof STATE[keyof typeof STATE]

export function createIframeClient() {

    const isInIframe = window.self !== window.top

    let state: IframeState = STATE.RUNNING
    if (isInIframe) {

        state = STATE.WAITING
        window.addEventListener("message", (event) => {
            if (event.data === "started") {
                if (state === STATE.WAITING)
                    state = STATE.RUNNING
            }
        }, false)
    }

    // press "n" to skip to the next sketch
    window.addEventListener("keydown", (event) => {
        if (event.key.toLowerCase() === "n" && !event.repeat &&
            !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault()
            sendFinishSignal()
        }
    }, {
        capture: true
    })

    function sendFinishSignal() {
        console.log("sketch finished, starting the next one.")
        window.parent.postMessage("finished", "*")

        state = STATE.FINISHED
    }

    return {
        sendFinishSignal,
        STATE,
        getState: (): IframeState => state
    }
}
