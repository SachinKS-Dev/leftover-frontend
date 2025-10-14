const subscribers = new Set();
let buffer = [];

export function subscribeLogs(listener) {
  subscribers.add(listener);
  // Send current buffer to new subscriber
  listener(buffer);
  return () => subscribers.delete(listener);
}

export function appendLog(entry) {
  buffer = [...buffer, entry].slice(-200); // keep last 200 lines
  subscribers.forEach((cb) => cb(buffer));
}

export function clearLogs() {
  buffer = [];
  subscribers.forEach((cb) => cb(buffer));
}


