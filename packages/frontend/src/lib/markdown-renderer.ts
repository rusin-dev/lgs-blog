import type { RenderMarkdownOptions } from '@luogu-saver-next/markdown-renderer';
import workerAssetUrl from '@/workers/markdown.worker.ts?worker&url';
import type {
    MarkdownWorkerRequest,
    MarkdownWorkerResponse,
    MarkdownWorkerResult
} from '@/workers/markdown.types';

type PendingRender = {
    resolve(html: string): void;
    reject(error: Error): void;
    timer: number | null;
};

/** Time a single render may take once the worker announced it is ready. */
const RENDER_TIMEOUT_MS = 10_000;
/** Time the worker gets to download and initialize the renderer before the page gives up. */
const BOOTSTRAP_TIMEOUT_MS = 30_000;

let markdownWorker: Worker | null = null;
let bootstrapUrl: string | null = null;
let bootstrapTimer: number | null = null;
let nextRequestId = 1;
const pendingRenders = new Map<number, PendingRender>();
const queuedRequests: MarkdownWorkerRequest[] = [];
/** Requests must not reach the worker before it reports readiness, otherwise their timer would also
 * cover the renderer's own script download. */
let workerReady = false;

function rejectPendingRenders(error: Error) {
    for (const pending of pendingRenders.values()) {
        if (pending.timer !== null) window.clearTimeout(pending.timer);
        pending.reject(error);
    }
    pendingRenders.clear();
    queuedRequests.length = 0;
}

function disposeWorker(error: Error) {
    markdownWorker?.terminate();
    markdownWorker = null;
    workerReady = false;
    if (bootstrapTimer !== null) {
        window.clearTimeout(bootstrapTimer);
        bootstrapTimer = null;
    }
    if (bootstrapUrl) URL.revokeObjectURL(bootstrapUrl);
    bootstrapUrl = null;
    rejectPendingRenders(error);
}

function armRenderTimer(id: number) {
    const pending = pendingRenders.get(id);
    if (!pending || pending.timer !== null) return;
    pending.timer = window.setTimeout(() => {
        const current = pendingRenders.get(id);
        if (!current) return;
        pendingRenders.delete(id);
        // The worker stays alive: one slow document must not fail every render queued behind it.
        current.reject(new Error('Markdown rendering timed out'));
    }, RENDER_TIMEOUT_MS);
}

function postRequest(request: MarkdownWorkerRequest) {
    const worker = markdownWorker;
    const pending = pendingRenders.get(request.id);
    if (!worker) {
        pendingRenders.delete(request.id);
        pending?.reject(new Error('Markdown worker is not available'));
        return;
    }
    try {
        worker.postMessage(request);
    } catch (error) {
        pendingRenders.delete(request.id);
        pending?.reject(error instanceof Error ? error : new Error('Markdown worker failed'));
        return;
    }
    armRenderTimer(request.id);
}

function handleWorkerReady(error: string | undefined) {
    if (bootstrapTimer !== null) {
        window.clearTimeout(bootstrapTimer);
        bootstrapTimer = null;
    }
    if (error) {
        disposeWorker(new Error(error));
        return;
    }

    workerReady = true;
    const queued = queuedRequests.splice(0, queuedRequests.length);
    for (const request of queued) postRequest(request);
}

function handleWorkerResult(response: MarkdownWorkerResult) {
    const pending = pendingRenders.get(response.id);
    if (!pending) return;

    if (pending.timer !== null) window.clearTimeout(pending.timer);
    pendingRenders.delete(response.id);
    if ('html' in response) pending.resolve(response.html);
    else pending.reject(new Error(response.error));
}

function handleWorkerMessage(event: MessageEvent<MarkdownWorkerResponse>) {
    const response = event.data;
    if (response.type === 'ready') {
        handleWorkerReady(response.error);
        return;
    }
    handleWorkerResult(response);
}

function getMarkdownWorker() {
    if (markdownWorker) return markdownWorker;

    const absoluteWorkerUrl = new URL(workerAssetUrl, document.baseURI).href;
    bootstrapUrl = URL.createObjectURL(
        new Blob([`import ${JSON.stringify(absoluteWorkerUrl)};`], {
            type: 'text/javascript'
        })
    );
    workerReady = false;
    markdownWorker = new Worker(bootstrapUrl, {
        name: 'markdown-renderer',
        type: 'module'
    });
    markdownWorker.addEventListener('message', handleWorkerMessage);
    markdownWorker.addEventListener('error', event => {
        disposeWorker(new Error(event.message || 'Markdown worker failed'));
    });
    markdownWorker.addEventListener('messageerror', () => {
        disposeWorker(new Error('Markdown worker returned an invalid message'));
    });
    // A worker whose module graph fails to load never reports readiness, so bootstrap gets its own
    // deadline and surfaces the real problem instead of a render timeout.
    bootstrapTimer = window.setTimeout(() => {
        disposeWorker(new Error('Markdown renderer failed to load in time'));
    }, BOOTSTRAP_TIMEOUT_MS);
    return markdownWorker;
}

/** Starts downloading and initializing the renderer without rendering anything yet. */
export function prewarmMarkdownWorker() {
    try {
        getMarkdownWorker();
    } catch {
        // A failed warm-up is not an error: the next render retries and reports the real cause.
    }
}

export function renderMarkdown(markdown: string, options?: RenderMarkdownOptions) {
    const id = nextRequestId++;
    const request: MarkdownWorkerRequest = { id, markdown, options };

    return new Promise<string>((resolve, reject) => {
        pendingRenders.set(id, { reject, resolve, timer: null });
        try {
            getMarkdownWorker();
        } catch (error) {
            pendingRenders.delete(id);
            reject(error instanceof Error ? error : new Error('Markdown worker failed to start'));
            return;
        }

        if (workerReady) postRequest(request);
        else queuedRequests.push(request);
    });
}
