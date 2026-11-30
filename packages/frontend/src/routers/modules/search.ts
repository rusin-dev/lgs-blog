import type { RouteRecordRaw } from 'vue-router';

export default [
    {
        path: '/search',
        name: 'search',
        component: () => import('@/views/search/SearchView.vue'),
        meta: {
            activeMenu: 'search',
            title: '搜索博客文章'
        }
    }
] as RouteRecordRaw[];
