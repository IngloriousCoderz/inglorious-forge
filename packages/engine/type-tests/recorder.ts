import { createRecorder, isSession } from "../types/core/recorder"

const recorder = createRecorder({ format: "demo/recording", build: "1.0.0" })
recorder.open({ seed: 1 })
recorder.record(0, { push: 1 })
recorder.close(10, { tick: 10 })
const session = recorder.session(10, { tick: 10 })
const playable: boolean = isSession(session, "demo/recording")
void playable
