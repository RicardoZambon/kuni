import { parentPort, workerData } from 'node:worker_threads'
import { play, type Job } from './play'

for (const job of workerData as Job[]) parentPort!.postMessage(play(job))
