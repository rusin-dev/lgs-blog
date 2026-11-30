export interface SiteContent {
    title: string;
    description: string;
    content: string;
}

export interface BlogPost {
    slug: string;
    title: string;
    date: string;
    tags: string[];
    category: string;
    summary: string;
    content: string;
    wordCount: number;
    readingMinutes: number;
}

export interface BlogContent {
    site: SiteContent;
    posts: BlogPost[];
}

export interface BlogStats {
    totalPosts: number;
    totalWords: number;
    totalReadingMinutes: number;
    tagCounts: Array<{ name: string; count: number }>;
    categoryCounts: Array<{ name: string; count: number }>;
    yearCounts: Array<{ name: string; count: number }>;
    latestDate: string | null;
    earliestDate: string | null;
}
