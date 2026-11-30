export interface BlogAd {
    imageUrl: string;
    altText: string;
    targetUrl: string;
}

const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;

export const defaultAds: BlogAd[] = [
    {
        imageUrl: `${base}ads/default.svg`,
        altText: '示例广告',
        targetUrl: 'https://example.com'
    }
];
