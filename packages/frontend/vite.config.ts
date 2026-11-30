import { defineConfig, loadEnv, type Plugin } from 'vite';
import vue from '@vitejs/plugin-vue';
import { realpathSync, readdirSync, readFileSync } from 'fs';
import { resolve } from 'path';

/** Strip legacy .woff and .ttf KaTeX font fallbacks before CSS bundling; modern browsers use .woff2. */
function stripLegacyKatexFonts(): Plugin {
    return {
        name: 'strip-legacy-katex-fonts',
        enforce: 'pre',
        transform(code, id) {
            const normalizedId = id.split('?', 1)[0].replace(/\\/g, '/');
            if (
                !normalizedId.endsWith('katex/dist/katex.min.css') &&
                !normalizedId.endsWith('katex/dist/katex.css')
            ) {
                return null;
            }
            return {
                code: code.replace(
                    /,\s*url\([^)]+\.(?:woff|ttf)\)\s*format\(["'](?:woff|truetype)["']\)/g,
                    ''
                ),
                map: null
            };
        }
    };
}

type Frontmatter = Record<string, string | string[]>;

function parseFrontmatter(raw: string): { meta: Frontmatter; body: string } {
    const normalized = raw.replace(/\r\n/g, '\n');
    const match = normalized.match(/^---\n([\s\S]*?)\n---\n?/);
    if (!match) return { meta: {}, body: normalized };

    const meta: Frontmatter = {};
    for (const line of match[1].split('\n')) {
        const separator = line.indexOf(':');
        if (separator <= 0) continue;
        const key = line.slice(0, separator).trim();
        let value = line.slice(separator + 1).trim();
        if (value.startsWith('[') && value.endsWith(']')) {
            meta[key] = value
                .slice(1, -1)
                .split(',')
                .map(item => item.trim().replace(/^["']|["']$/g, ''))
                .filter(Boolean);
            continue;
        }
        if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
        ) {
            value = value.slice(1, -1);
        }
        meta[key] = value;
    }
    return { meta, body: normalized.slice(match[0].length) };
}

function asString(value: string | string[] | undefined, fallback: string): string {
    return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function asStringArray(value: string | string[] | undefined): string[] {
    if (Array.isArray(value)) return value.filter(Boolean);
    if (typeof value === 'string' && value.trim()) return [value.trim()];
    return [];
}

function countWords(markdown: string): number {
    const withoutCode = markdown.replace(/```[\s\S]*?```/g, ' ');
    return withoutCode.match(/[\u4e00-\u9fff]|[A-Za-z0-9]+/g)?.length ?? 0;
}

function loadBlogContent() {
    const contentDir = resolve(__dirname, '../../content');
    const postsDir = resolve(contentDir, 'posts');
    const siteParsed = parseFrontmatter(readFileSync(resolve(contentDir, 'site.md'), 'utf8'));
    const site = {
        title: asString(siteParsed.meta.title, '如形の博客'),
        description: asString(siteParsed.meta.description, '记录技术、阅读与日常想法。'),
        content: siteParsed.body.trim()
    };

    const posts = readdirSync(postsDir)
        .filter(name => name.endsWith('.md'))
        .sort()
        .map(name => {
            const parsed = parseFrontmatter(readFileSync(resolve(postsDir, name), 'utf8'));
            const slug = name.replace(/\.md$/, '');
            const wordCount = countWords(parsed.body);
            return {
                slug,
                title: asString(parsed.meta.title, slug),
                date: asString(parsed.meta.date, '1970-01-01'),
                tags: asStringArray(parsed.meta.tags),
                category: asString(parsed.meta.category, '未分类'),
                summary: asString(
                    parsed.meta.summary,
                    parsed.body
                        .replace(/[#>*_`[\]()-]/g, ' ')
                        .trim()
                        .slice(0, 120)
                ),
                content: parsed.body.trim(),
                wordCount,
                readingMinutes: Math.max(1, Math.ceil(wordCount / 400))
            };
        });

    return { site, posts };
}

function blogContentPlugin(): Plugin {
    const virtualId = 'virtual:blog-content';
    const resolvedId = `\0${virtualId}`;
    return {
        name: 'blog-content',
        resolveId(id) {
            return id === virtualId ? resolvedId : null;
        },
        load(id) {
            if (id !== resolvedId) return null;
            return `export default ${JSON.stringify(loadBlogContent())};`;
        },
        configureServer(server) {
            const contentDir = resolve(__dirname, '../../content');
            server.watcher.add(contentDir);
            server.watcher.on('change', file => {
                if (!file.startsWith(contentDir)) return;
                const module = server.moduleGraph.getModuleById(resolvedId);
                if (module) server.moduleGraph.invalidateModule(module);
                server.ws.send({ type: 'full-reload' });
            });
        }
    };
}

export default defineConfig(({ mode }) => {
    const realCwd = realpathSync(process.cwd());
    if (realCwd !== process.cwd()) {
        process.chdir(realCwd);
    }

    const env = loadEnv(mode, process.cwd(), '');
    return {
        plugins: [stripLegacyKatexFonts(), vue(), blogContentPlugin()],
        resolve: {
            alias: {
                '@': resolve(__dirname, 'src')
            }
        },
        base: env.VITE_CDN_URL || '/',
        build: {
            rollupOptions: {
                output: {
                    manualChunks(id) {
                        const normalized = id.replace(/\\/g, '/');
                        if (!normalized.includes('/node_modules/')) return;
                        if (/\/node_modules\/(vue|@vue|vue-router)\//.test(normalized)) {
                            return 'vendor-vue';
                        }
                        if (
                            /\/node_modules\/(css-render|@css-render|vooks|seemly|evtd|vdirs|treemate)\//.test(
                                normalized
                            )
                        ) {
                            return 'vendor-ui-core';
                        }
                        if (/\/node_modules\/(naive-ui)\//.test(normalized)) {
                            return 'vendor-naive';
                        }
                        if (/\/node_modules\/(codemirror|@codemirror|@lezer)\//.test(normalized)) {
                            return 'vendor-codemirror';
                        }
                    }
                }
            }
        },
        worker: {
            format: 'es'
        }
    };
});
