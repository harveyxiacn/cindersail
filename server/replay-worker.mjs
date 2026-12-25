import { parentPort } from 'node:worker_threads';
import { replay } from '../shared/replay.js';
parentPort.on('message', ({ id, init, log, n, seeds }) => {
  try { parentPort.postMessage({ id, res: seeds ? seeds.map((seed) => replay({ ...init, seed }, [])) : replay(init, log) }); }
  catch (e) { parentPort.postMessage({ id, err: String(e?.message || e) }); }
});
