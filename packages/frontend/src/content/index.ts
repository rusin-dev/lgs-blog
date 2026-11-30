import rawContent from 'virtual:blog-content';
import type { BlogPost, BlogStats } from '@/content/types';

export const site = rawContent.site;
export const posts: BlogPost[] = [...rawContent.posts].sort((a, b) => b.date.localeCompare(a.date));

export function getPost(slug: string): BlogPost | undefined {
    return posts.find(post => post.slug === slug);
}

export function formatDate(date: string): string {
    const parsed = new Date(`${date}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return date;
    return new Intl.DateTimeFormat('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(parsed);
}

export function searchPosts(keyword: string, tag?: string | null): BlogPost[] {
    const tokens = keyword.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const selectedTag = tag?.trim();

    return posts.filter(post => {
        if (selectedTag && !post.tags.includes(selectedTag)) return false;
        if (tokens.length === 0) return true;
        const haystack = [post.title, post.summary, post.category, ...post.tags, post.content]
            .join('\n')
            .toLowerCase();
        return tokens.every(token => haystack.includes(token));
    });
}

function countBy(values: string[]): Array<{ name: string; count: number }> {
    const counts = new Map<string, number>();
    for (const value of values) {
        counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    return [...counts.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function getBlogStats(): BlogStats {
    const dates = posts
        .map(post => post.date)
        .filter(Boolean)
        .sort();
    return {
        totalPosts: posts.length,
        totalWords: posts.reduce((sum, post) => sum + post.wordCount, 0),
        totalReadingMinutes: posts.reduce((sum, post) => sum + post.readingMinutes, 0),
        tagCounts: countBy(posts.flatMap(post => post.tags)),
        categoryCounts: countBy(posts.map(post => post.category)),
        yearCounts: countBy(posts.map(post => post.date.slice(0, 4))),
        latestDate: dates[dates.length - 1] ?? null,
        earliestDate: dates[0] ?? null
    };
}
