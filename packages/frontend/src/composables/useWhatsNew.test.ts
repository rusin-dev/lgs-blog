import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CURRENT_WHATS_NEW_RELEASE } from '@/config/whats-new.ts';
import { reloadWhatsNewStateForTesting, useWhatsNew } from './useWhatsNew.ts';
import { THEME_MODE_STORAGE_KEY, WHATS_NEW_STORAGE_KEY } from '@/utils/constants.ts';

function installCookieJar() {
    const store = new Map<string, string>();
    const jar = {
        store,
        set(key: string, value: string) {
            store.set(key, value);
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

describe('useWhatsNew', () => {
    const activeTimeMs = Date.parse('2026-12-01T00:00:00.000Z');
    const expiredTimeMs = Date.parse('2027-02-01T00:00:00.000Z');

    beforeEach(() => {
        jar = installCookieJar();
    });

    afterEach(() => {
        jar.store.clear();
        reloadWhatsNewStateForTesting(null);
    });

    it('keeps brand-new visitors silent with no entry button, badges, or corner prompt', () => {
        reloadWhatsNewStateForTesting(activeTimeMs);
        const whatsNew = useWhatsNew();

        expect(whatsNew.isReleaseActive.value).toBe(true);
        expect(whatsNew.isEntryVisible.value).toBe(false);
        expect(whatsNew.hasUnreadRelease.value).toBe(false);
        expect(whatsNew.canShowCornerPill.value).toBe(false);
        expect(whatsNew.hasUnreadAreaEntry('theme')).toBe(false);
        expect(whatsNew.hasUnreadAreaEntry('settings')).toBe(false);
        expect(whatsNew.isFeatureNew('flat-surface')).toBe(false);
        expect(whatsNew.isFeatureNew('low-saturation-mode')).toBe(false);
        expect(whatsNew.isFeatureNew('auto-pangu')).toBe(false);
    });

    it('shows entry button, unread dots, inline tags, and corner pill to returning users', () => {
        jar.set(THEME_MODE_STORAGE_KEY, JSON.stringify('dark'));
        reloadWhatsNewStateForTesting(activeTimeMs);
        const whatsNew = useWhatsNew();

        expect(whatsNew.isEntryVisible.value).toBe(true);
        expect(whatsNew.hasUnreadRelease.value).toBe(true);
        expect(whatsNew.canShowCornerPill.value).toBe(true);
        expect(whatsNew.hasUnreadAreaEntry('theme')).toBe(true);
        expect(whatsNew.hasUnreadAreaEntry('settings')).toBe(true);
        expect(whatsNew.isFeatureNew('flat-surface')).toBe(true);
        expect(whatsNew.isFeatureNew('low-saturation-mode')).toBe(true);
        expect(whatsNew.isFeatureNew('auto-pangu')).toBe(true);
    });

    it('clears entry dot on 1st panel open and inline tags on 2nd panel open', () => {
        jar.set(THEME_MODE_STORAGE_KEY, JSON.stringify('light'));
        reloadWhatsNewStateForTesting(activeTimeMs);
        const whatsNew = useWhatsNew();

        whatsNew.recordAreaOpened('theme');
        expect(whatsNew.hasUnreadAreaEntry('theme')).toBe(false);
        expect(whatsNew.isFeatureNew('flat-surface')).toBe(true);
        expect(whatsNew.isFeatureNew('low-saturation-mode')).toBe(true);
        expect(whatsNew.hasUnreadAreaEntry('settings')).toBe(true);

        whatsNew.recordAreaOpened('theme');
        expect(whatsNew.isFeatureNew('flat-surface')).toBe(false);
        expect(whatsNew.isFeatureNew('low-saturation-mode')).toBe(false);
        expect(whatsNew.isFeatureNew('auto-pangu')).toBe(true);
    });

    it('clears individual feature badge when interacted with and keeps sidebar entry visible after reading', () => {
        jar.set(THEME_MODE_STORAGE_KEY, JSON.stringify('auto'));
        reloadWhatsNewStateForTesting(activeTimeMs);
        const whatsNew = useWhatsNew();

        whatsNew.markFeatureSeen('flat-surface');
        expect(whatsNew.isFeatureNew('flat-surface')).toBe(false);
        expect(whatsNew.isFeatureNew('low-saturation-mode')).toBe(true);

        whatsNew.dismissCornerPill();
        expect(whatsNew.canShowCornerPill.value).toBe(false);
        expect(whatsNew.hasUnreadRelease.value).toBe(true);

        whatsNew.markReleaseSeen();
        expect(whatsNew.hasUnreadRelease.value).toBe(false);
        expect(whatsNew.isEntryVisible.value).toBe(true);
    });

    it('hides entry button locally and via optional remote callback until the next release', () => {
        jar.set(THEME_MODE_STORAGE_KEY, JSON.stringify('dark'));
        reloadWhatsNewStateForTesting(activeTimeMs);
        const whatsNew = useWhatsNew();
        const persistRemote = vi.fn().mockResolvedValue(undefined);

        whatsNew.dismissEntryForCurrentRelease({ persistRemote });

        expect(persistRemote).toHaveBeenCalledWith(CURRENT_WHATS_NEW_RELEASE.id);
        expect(whatsNew.isEntryVisible.value).toBe(false);
        expect(whatsNew.hasUnreadRelease.value).toBe(false);
        expect(whatsNew.canShowCornerPill.value).toBe(false);
        expect(whatsNew.hasUnreadAreaEntry('theme')).toBe(false);
        expect(whatsNew.isFeatureNew('flat-surface')).toBe(false);
    });

    it('hides entry button when remote account already dismissed the current release', () => {
        jar.set(THEME_MODE_STORAGE_KEY, JSON.stringify('dark'));
        reloadWhatsNewStateForTesting(activeTimeMs);
        const whatsNew = useWhatsNew();

        whatsNew.syncRemoteDismissedReleaseId(CURRENT_WHATS_NEW_RELEASE.id);
        expect(whatsNew.isEntryVisible.value).toBe(false);
        expect(whatsNew.canShowCornerPill.value).toBe(false);

        whatsNew.syncRemoteDismissedReleaseId('2026-10-previous');
        expect(whatsNew.isEntryVisible.value).toBe(true);
    });

    it('resets tracking and reappears when a newer release id ships', () => {
        jar.set(
            WHATS_NEW_STORAGE_KEY,
            JSON.stringify({
                releaseId: '2026-10-previous',
                seenReleaseId: '2026-10-previous',
                dismissedCornerReleaseId: '2026-10-previous',
                dismissedEntryReleaseId: '2026-10-previous',
                seenFeatureIds: ['flat-surface'],
                panelOpenCounts: { theme: 2, settings: 2 }
            })
        );
        reloadWhatsNewStateForTesting(activeTimeMs);
        const whatsNew = useWhatsNew();

        expect(whatsNew.isEntryVisible.value).toBe(true);
        expect(whatsNew.hasUnreadRelease.value).toBe(true);
        expect(whatsNew.canShowCornerPill.value).toBe(true);
        expect(whatsNew.hasUnreadAreaEntry('theme')).toBe(true);
        expect(whatsNew.isFeatureNew(CURRENT_WHATS_NEW_RELEASE.features[0]!.id)).toBe(true);
    });

    it('auto-expires entry button and all indicators once past release expiresAt', () => {
        jar.set(THEME_MODE_STORAGE_KEY, JSON.stringify('dark'));
        reloadWhatsNewStateForTesting(expiredTimeMs);
        const whatsNew = useWhatsNew();

        expect(whatsNew.isReleaseActive.value).toBe(false);
        expect(whatsNew.isEntryVisible.value).toBe(false);
        expect(whatsNew.hasUnreadRelease.value).toBe(false);
        expect(whatsNew.canShowCornerPill.value).toBe(false);
        expect(whatsNew.hasUnreadAreaEntry('theme')).toBe(false);
        expect(whatsNew.isFeatureNew('flat-surface')).toBe(false);
    });
});
