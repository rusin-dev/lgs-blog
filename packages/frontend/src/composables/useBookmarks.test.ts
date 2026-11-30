import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
    clearAllContentBookmarks,
    deleteContentBookmark,
    getNextBookmarkCounter,
    listAllContentBookmarks,
    useBookmarks
} from './useBookmarks';
import { CONTENT_BOOKMARK_STORAGE_PREFIX } from '@/utils/constants';

function installCookieJar() {
    const store = new Map<string, string>();
    const jar = {
        store,
        set(key: string, value: string) {
            store.set(key, value);
        },
        get(key: string) {
            return store.get(key) ?? null;
        }
    };
    Object.defineProperty(globalThis, 'document', {
        configurable: true,
        value: {
            get cookie() {
                return [...store.entries()]
                    .map(
                        ([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
                    )
                    .join('; ');
            },
            set cookie(raw: string) {
                const [pair] = raw.split(';');
                const separator = pair?.indexOf('=') ?? -1;
                if (!pair || separator < 0) return;
                const key = decodeURIComponent(pair.slice(0, separator).trim());
                const value = decodeURIComponent(pair.slice(separator + 1).trim());
                if (raw.includes('max-age=0')) store.delete(key);
                else store.set(key, value);
            }
        }
    });
    return jar;
}

let jar: ReturnType<typeof installCookieJar>;

describe('useBookmarks helpers', () => {
    beforeEach(() => {
        jar = installCookieJar();
    });

    afterEach(() => {
        jar.store.clear();
    });

    it('computes the next bookmark counter from existing ids', () => {
        expect(
            getNextBookmarkCounter('bm-article-abc-', [
                {
                    id: 'bm-article-abc-2',
                    name: '段落收藏 #2',
                    headingId: 'h2',
                    headingText: 'Two',
                    createdAt: 200
                },
                {
                    id: 'bm-article-abc-7',
                    name: '段落收藏 #7',
                    headingId: 'h7',
                    headingText: 'Seven',
                    createdAt: 300
                }
            ])
        ).toBe(7);
    });

    it('lists, deletes, and clears stored paragraph bookmark groups', () => {
        const key1 = `${CONTENT_BOOKMARK_STORAGE_PREFIX}article_a1b2c3d4`;
        const key2 = `${CONTENT_BOOKMARK_STORAGE_PREFIX}paste_p9q8r7s6`;

        jar.set(
            key1,
            JSON.stringify([
                {
                    id: 'bm-article-a1b2c3d4-1',
                    name: '段落收藏 #1',
                    headingId: 'sec-1',
                    headingText: 'DP 状态定义',
                    createdAt: 1000,
                    contentTitle: 'P1001 题解'
                },
                {
                    id: 'bm-article-a1b2c3d4-2',
                    name: '段落收藏 #2',
                    headingId: 'sec-2',
                    headingText: '复杂度分析',
                    createdAt: 2000
                }
            ])
        );
        jar.set(
            key2,
            JSON.stringify([
                {
                    id: 'bm-paste-p9q8r7s6-1',
                    name: '段落收藏 #1',
                    headingId: 'notes',
                    headingText: '注意事项',
                    createdAt: 3000,
                    contentTitle: '剪贴板 p9q8r7s6'
                }
            ])
        );
        jar.set('unrelated_key', '[]');

        const groups = listAllContentBookmarks();
        expect(groups).toHaveLength(2);
        expect(groups[0]?.type).toBe('paste');
        expect(groups[1]?.contentTitle).toBe('P1001 题解');
        expect(groups[1]?.bookmarks.map(b => b.id)).toEqual([
            'bm-article-a1b2c3d4-2',
            'bm-article-a1b2c3d4-1'
        ]);

        deleteContentBookmark('article', 'a1b2c3d4', 'bm-article-a1b2c3d4-1');
        expect(
            listAllContentBookmarks().find(g => g.contentId === 'a1b2c3d4')?.bookmarks
        ).toHaveLength(1);

        deleteContentBookmark('article', 'a1b2c3d4', 'bm-article-a1b2c3d4-2');
        expect(jar.get(key1)).toBeNull();

        expect(clearAllContentBookmarks()).toBe(1);
        expect(listAllContentBookmarks()).toEqual([]);
        expect(jar.get('unrelated_key')).toBe('[]');
    });

    it('stores contentTitle when toggling a new bookmark', () => {
        const { bookmarks, toggleBookmark } = useBookmarks('article', 'xyz', () => '树形 DP 笔记');
        expect(toggleBookmark('intro', '前置知识')).toBe('added');
        expect(bookmarks.value).toHaveLength(1);
        expect(bookmarks.value[0]?.contentTitle).toBe('树形 DP 笔记');
        expect(toggleBookmark('intro', '前置知识')).toBe('removed');
        expect(bookmarks.value).toHaveLength(0);
    });
});
