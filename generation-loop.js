// A Blob URL also works in the standalone HTML. Only timing data goes to the worker.
function createTimerWorker() {
  if (typeof Worker !== "function") return null;
  let url;
  try {
    const source = "onmessage = ({ data: { id, ms } }) => setTimeout(() => postMessage(id), ms);";
    url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
    return new Worker(url);
  } catch {
    return null;
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}

async function holdGenerationLock(finished) {
  try {
    // Signal ongoing work to browsers that would otherwise freeze a background tab.
    // A shared lock lets separate tabs run independently.
    await navigator.locks?.request("novelai-generation", { mode: "shared", ifAvailable: true }, () => finished);
  } catch {
    // Web Locks can be unavailable in local files or restricted contexts.
  }
}

function waitForNextImage(worker, id, ms, signal) {
  return new Promise(resolve => {
    function finish() {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      if (worker) worker.onmessage = null;
      resolve();
    }
    // Keep a fallback if the worker fails to start or is throttled itself.
    const timer = setTimeout(finish, ms);
    signal.addEventListener("abort", finish, { once: true });
    if (worker) {
      worker.onmessage = event => {
        // A previous wait may already have finished via the fallback timer.
        if (event.data === id) finish();
      };
      try {
        worker.postMessage({ id, ms });
      } catch {
        // The page timer still owns this wait if the worker has shut down.
        worker.onmessage = null;
      }
    }
  });
}

export async function runGenerationLoop({ count, signal, generate, nextDelay }) {
  const worker = count === 1 ? null : createTimerWorker();
  let releaseLock;
  const finished = new Promise(resolve => { releaseLock = resolve; });
  void holdGenerationLock(finished);
  let completed = 0;
  try {
    while (!signal.aborted && (count === 0 || completed < count)) {
      const result = await generate(completed + 1);
      if (!result.ok) return { completed, failed: true };
      completed += 1;
      if (signal.aborted || completed === count) break;
      await waitForNextImage(worker, completed, nextDelay(), signal);
    }
    return { completed, failed: false };
  } finally {
    worker?.terminate();
    releaseLock();
  }
}
