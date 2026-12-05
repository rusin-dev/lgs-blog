import type { RenderMarkdownOptions } from '@luogu-saver-next/markdown-renderer';

export type MarkdownWorkerRequest = {
    id: number;
    markdown: string;
    options?: RenderMarkdownOptions;
};

/**
 * Sent once the renderer pipeline inside the worker is initialized. Requests are only handed to
 * the worker after this message, so the page-side render timeout measures rendering instead of
 * the worker's own script download.
 */
export type MarkdownWorkerReady = {
    type: 'ready';
    error?: string;
};

export type MarkdownWorkerResult =
    | {
          type: 'result';
          id: number;
          html: string;
      }
    | {
          type: 'result';
          id: number;
          error: string;
      };

export type MarkdownWorkerResponse = MarkdownWorkerReady | MarkdownWorkerResult;
