/// <reference types="vite/client" />

declare module 'virtual:blog-content' {
    import type { BlogContent } from '@/content/types';
    const content: BlogContent;
    export default content;
}
