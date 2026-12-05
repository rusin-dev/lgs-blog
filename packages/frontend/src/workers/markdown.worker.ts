import renderMarkdown, {
    prepareMarkdownRenderer
} from '@luogu-saver-next/markdown-renderer/worker';
import type { MarkdownWorkerRequest, MarkdownWorkerResponse } from './markdown.types';

type MarkdownWorkerScope = {
    addEventListener(
        type: 'message',
        listener: (event: MessageEvent<MarkdownWorkerRequest>) => void
    ): void;
    postMessage(message: MarkdownWorkerResponse): void;
};

const workerScope = self as unknown as MarkdownWorkerScope;

workerScope.addEventListener('message', async event => {
    const { id, markdown, options } = event.data;
    try {
        workerScope.postMessage({
            type: 'result',
            id,
            html: await renderMarkdown(markdown, options)
        });
    } catch (error) {
        workerScope.postMessage({
            type: 'result',
            id,
            error: error instanceof Error ? error.message : 'Markdown render failed'
        });
    }
});

// Announce readiness explicitly: loading the renderer costs roughly 1 MB of scripts, and the page
// must not charge that download to a single render request.
void prepareMarkdownRenderer().then(
    () => workerScope.postMessage({ type: 'ready' }),
    error =>
        workerScope.postMessage({
            type: 'ready',
            error:
                error instanceof Error
                    ? `Markdown renderer failed to initialize: ${error.message}`
                    : 'Markdown renderer failed to initialize'
        })
);
