import { defaultAds } from '@/config/ads';
import { getBlogStats, posts, searchPosts, site } from '@/content';
import type { ApiResponse } from '@/types/common';

const staticUser = {
    id: 1,
    name: '如形',
    color: '#185FA5',
    ccfLevel: 0,
    xcpcLevel: 0,
    badge: null,
    createdAt: 0,
    updatedAt: 0
};

function ok<T>(data: T): ApiResponse<T> {
    return { code: 200, message: 'OK', data };
}

function fail<T>(message: string): ApiResponse<T> {
    return { code: 404, message, data: null as T };
}

function isoDate(date: string): string {
    return `${date}T00:00:00.000Z`;
}

function toArticle(post: (typeof posts)[number]) {
    return {
        id: post.slug,
        title: post.title,
        content: post.content,
        authorId: staticUser.id,
        category: 2,
        upvote: 0,
        favorCount: 0,
        solutionForPid: '',
        priority: 0,
        deleted: false,
        tags: JSON.stringify(post.tags),
        createdAt: isoDate(post.date),
        updatedAt: isoDate(post.date),
        deleteReason: null,
        contentHash: post.slug,
        publishTime: new Date(isoDate(post.date)).getTime(),
        viewCount: 0,
        author: staticUser
    };
}

function toPaste(post: (typeof posts)[number]) {
    return {
        id: post.slug,
        content: post.content,
        authorId: staticUser.id,
        deleted: false,
        publishTime: new Date(isoDate(post.date)).getTime(),
        createdAt: isoDate(post.date),
        updatedAt: isoDate(post.date),
        deleteReason: '',
        author: staticUser
    };
}

function toSearchHit(post: (typeof posts)[number]) {
    return {
        id: post.slug,
        title: post.title,
        summary: post.summary,
        authorId: staticUser.id,
        authorName: staticUser.name,
        author: staticUser,
        category: 2,
        tags: post.tags,
        updatedAt: new Date(isoDate(post.date)).getTime(),
        viewCount: 0,
        priority: 0
    };
}

function handleSearch(params: URLSearchParams) {
    const q = params.get('q') ?? '';
    const tagsParam = params.get('tags');
    const tags = tagsParam ? tagsParam.split(',').filter(Boolean) : undefined;
    const page = Math.max(1, Number(params.get('page') ?? '1') || 1);
    const limit = Math.max(1, Number(params.get('limit') ?? '20') || 20);
    const sort = params.get('sort');
    let hits = searchPosts(q, tags?.[0]).map(toSearchHit);
    if (sort === 'updated_asc') hits = [...hits].reverse();
    if (sort === 'views_desc' || sort === 'priority_desc') hits = [...hits];
    const start = (page - 1) * limit;
    return ok({
        hits: hits.slice(start, start + limit),
        page,
        limit,
        total: hits.length,
        processingTimeMs: 0
    });
}

/** Static builds have no reading history, so the profile is always the empty summary. */
function emptyInterestProfile() {
    return {
        trackingEnabled: true,
        subjectKind: 'device' as const,
        viewedCount: 0,
        retentionDays: 30,
        personaTags: [],
        topicTags: [],
        categories: [],
        clusters: [],
        favoriteAuthors: [],
        readingRhythm: [],
        recentArticles: []
    };
}

function handlePlaza(params: URLSearchParams) {
    const excluded = new Set(
        (params.get('exclude') ?? '')
            .split(',')
            .map(id => id.trim())
            .filter(Boolean)
    );
    return ok(
        posts
            .filter(post => !excluded.has(post.slug))
            .map(post => ({
                id: post.slug,
                title: post.title,
                summary: post.summary,
                category: 2,
                author: staticUser,
                updatedAt: isoDate(post.date),
                tags: post.tags,
                viewCount: 0
            }))
    );
}

function handleStats() {
    const stats = getBlogStats();
    return ok({
        generatedAt: new Date().toISOString(),
        cachedTtlSeconds: 0,
        summary: {
            articles: stats.totalPosts,
            pastes: 0,
            users: 1,
            articleRevisions: 0,
            comments: 0,
            judgements: 0,
            totalViews: 0,
            totalUpvotes: 0,
            totalFavors: 0,
            publishedTimeKnown: stats.totalPosts
        },
        categories: posts.length
            ? [
                  {
                      category: 2,
                      count: posts.length,
                      totalViews: 0,
                      totalUpvotes: 0,
                      totalFavors: 0
                  }
              ]
            : [],
        recentDailyArchives: stats.yearCounts.map(item => ({
            date: `${item.name}-01-01`,
            count: item.count
        })),
        publishHourDistribution: [],
        publishYearDistribution: stats.yearCounts.map(item => ({
            year: Number(item.name),
            count: item.count
        })),
        userColors: [{ color: staticUser.color, count: 1 }],
        ccfLevels: [],
        topProblems: [],
        topAuthors: [
            {
                ...staticUser,
                articleCount: stats.totalPosts,
                totalUpvotes: 0,
                totalViews: 0
            }
        ],
        topArticlesByUpvote: posts.map(post => ({
            id: post.slug,
            title: post.title,
            category: 2,
            upvote: 0,
            favorCount: 0,
            viewCount: 0,
            author: staticUser
        })),
        topArticlesByView: posts.map(post => ({
            id: post.slug,
            title: post.title,
            category: 2,
            upvote: 0,
            favorCount: 0,
            viewCount: 0,
            author: staticUser
        }))
    });
}

export function resolveStaticApi(rawUrl: string, config?: { params?: object; method?: string }) {
    const url = new URL(rawUrl, 'http://static.local');
    const path = url.pathname.replace(/\/+$/, '');
    const method = (config?.method ?? 'GET').toUpperCase();
    const params = new URLSearchParams(url.search);
    if (config?.params) {
        for (const [key, value] of Object.entries(config.params)) {
            if (value !== undefined && value !== null) params.set(key, String(value));
        }
    }

    if (path === '/article/count') return ok({ count: posts.length });
    if (path === '/paste/count') return ok({ count: posts.length });
    if (path === '/article/recent') {
        const count = Math.max(1, Number(params.get('count') ?? '20') || 20);
        return ok(posts.slice(0, count).map(toArticle));
    }
    if (path.startsWith('/article/relevant/')) {
        const id = decodeURIComponent(path.slice('/article/relevant/'.length));
        return ok(
            posts
                .filter(post => post.slug !== id)
                .slice(0, 8)
                .map(post => ({
                    id: post.slug,
                    title: post.title,
                    summary: post.summary,
                    category: 2,
                    author: staticUser,
                    updatedAt: isoDate(post.date),
                    tags: post.tags,
                    viewCount: 0
                }))
        );
    }
    if (path.startsWith('/article/history/')) return ok([]);
    if (path.startsWith('/article/comments/')) {
        if (path.endsWith('/refresh')) return ok({ taskId: 'static' });
        return ok({
            comments: [],
            nextCursor: null,
            commentsStale: false,
            commentsFetchedAt: null
        });
    }
    if (path.startsWith('/article/query/')) {
        const id = decodeURIComponent(path.slice('/article/query/'.length));
        const post = posts.find(item => item.slug === id);
        return post ? ok(toArticle(post)) : fail('文章不存在');
    }
    if (path.startsWith('/paste/query/')) {
        const id = decodeURIComponent(path.slice('/paste/query/'.length));
        const post = posts.find(item => item.slug === id);
        return post ? ok(toPaste(post)) : fail('剪贴板不存在');
    }
    if (path === '/announcement/current') {
        const intro = site.content
            .split(/\n\s*\n/)
            .map(paragraph => {
                const escaped = paragraph
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                    .replace(/`(.+?)`/g, '<code>$1</code>')
                    .replace(/\n/g, '<br />');
                return `<p>${escaped}</p>`;
            })
            .join('');
        return ok({
            id: 1,
            title: site.title,
            content: `<p>${site.description}</p>${intro}`,
            enabled: true,
            updatedAt: new Date().toISOString()
        });
    }
    if (path === '/advertisement/current') {
        return ok({
            advertisements: defaultAds.map((ad, index) => ({
                id: index + 1,
                imageUrl: ad.imageUrl,
                altText: ad.altText,
                targetUrl: ad.targetUrl,
                sortOrder: index
            }))
        });
    }
    if (path === '/search/articles') return handleSearch(params);
    if (path === '/plaza/get') return handlePlaza(params);
    if (path === '/plaza/profile') {
        return method === 'DELETE' ? ok({ cleared: true }) : ok(emptyInterestProfile());
    }
    if (path === '/stats/overview') return handleStats();
    if (path === '/stats/queues') {
        return ok({ generatedAt: new Date().toISOString(), queuePoolSize: 0, queues: [] });
    }
    if (path === '/archive/resolve-links') return ok({ users: {}, articles: {}, pastes: {} });
    if (path.startsWith('/auth/')) return fail('登录功能已移除');

    return ok({});
}
