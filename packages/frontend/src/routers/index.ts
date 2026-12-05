import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { initNavigationHistory } from '@/utils/navigation-history.ts';
const routes: RouteRecordRaw[] = [
    {
        path: '/',
        name: 'home',
        component: () => import('@/views/HomeView.vue'),
        meta: {
            activeMenu: 'home',
            title: '首页'
        }
    }
];

const modules = import.meta.glob('./modules/*.ts', { eager: true });

Object.keys(modules).forEach(key => {
    const mod = modules[key] as { default: RouteRecordRaw[] };
    const modList = mod.default || [];
    routes.push(...modList);
});

routes.push({
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFound.vue'),
    meta: {
        title: '页面不存在'
    }
});

const router = createRouter({
    history: createWebHistory(),
    routes
});

const DEFAULT_TITLE = '如形の博客';

/** Routes whose views render Markdown through the Web Worker. */
const MARKDOWN_ROUTE_NAMES = new Set(['article-detail', 'paste-detail']);
/** Article links are matched on the raw attribute so intent can be detected before navigation. */
const MARKDOWN_LINK_SELECTOR = 'a[href^="/article/"], a[href^="/paste/"]';

let markdownPrewarmStarted = false;

/**
 * Downloads the Markdown worker ahead of the first render. The worker plus its initialization
 * chunks are about 1 MB, so warming it during navigation keeps that cost off the render timeout.
 */
function prewarmMarkdownWorker() {
    if (markdownPrewarmStarted) return;
    // Network Information is not part of lib.dom yet, and prefetching ~1 MB on a metered or
    // data-saver connection is not worth it.
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
        .connection;
    if (connection?.saveData) return;
    markdownPrewarmStarted = true;
    void import('@/lib/markdown-renderer').then(module => module.prewarmMarkdownWorker());
}

router.beforeEach(to => {
    if (MARKDOWN_ROUTE_NAMES.has(String(to.name))) prewarmMarkdownWorker();
});

document.addEventListener(
    'pointerover',
    event => {
        const target = event.target;
        if (target instanceof Element && target.closest(MARKDOWN_LINK_SELECTOR)) {
            prewarmMarkdownWorker();
        }
    },
    { passive: true, capture: true }
);

router.afterEach((to, from) => {
    if (to.path !== from.path || from.matched.length === 0) {
        document.title = to.meta.title ? `${to.meta.title} - ${DEFAULT_TITLE}` : DEFAULT_TITLE;
    }
});
initNavigationHistory(router);

export default router;
