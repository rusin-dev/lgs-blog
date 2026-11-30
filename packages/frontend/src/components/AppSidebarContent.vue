<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import { NIcon, NPopover, NTooltip } from 'naive-ui';
import {
    ArrowUpRight,
    ChevronRight,
    Info,
    Palette,
    PanelLeftClose,
    PanelLeftOpen,
    Settings,
    Sparkles,
    X
} from 'lucide-vue-next';
import LuoguLogo from '@/components/icons/LuoguLogo.vue';
import {
    isNavBranch,
    PRIMARY_NAV_GROUPS,
    type NavBranchItem,
    type NavLeafItem
} from '@/config/navigation.ts';
import { useWhatsNew } from '@/composables/useWhatsNew.ts';

const props = withDefaults(
    defineProps<{
        collapsed?: boolean;
        mode?: 'desktop' | 'mobile';
        activeKey: string;
        unreadNotificationCount?: number;
        canShowAdmin?: boolean;
        sidebarLogoNavEnabled?: boolean;
    }>(),
    {
        collapsed: false,
        mode: 'desktop',
        unreadNotificationCount: 0,
        canShowAdmin: false,
        sidebarLogoNavEnabled: true
    }
);

const emit = defineEmits<{
    'toggle-collapse': [];
    'close-mobile': [];
    'open-theme': [];
    'open-whats-new': [];
    'open-bookmarks': [];
    'open-notifications': [];
    'open-paintboard-dialog': [];
    navigate: [];
}>();

const { isEntryVisible, hasUnreadRelease, hasUnreadAreaEntry } = useWhatsNew();
const hasThemeUpdates = computed(() => hasUnreadAreaEntry('theme'));
const hasSettingsUpdates = computed(() => hasUnreadAreaEntry('settings'));

const openSubmenus = reactive<Record<string, boolean>>({});
const openBranchPopovers = reactive<Record<string, boolean>>({});

watch(
    () => props.collapsed,
    collapsed => {
        if (collapsed) {
            Object.keys(openBranchPopovers).forEach(key => {
                openBranchPopovers[key] = false;
            });
        }
    }
);

function isLeafActive(item: NavLeafItem) {
    return props.activeKey === item.key;
}

function isBranchActive(branch: NavBranchItem) {
    return branch.children.some(child => child.key === props.activeKey);
}

function toggleSubmenu(key: string) {
    openSubmenus[key] = !openSubmenus[key];
}

function handleLeafAction(item: NavLeafItem, parentBranchKey?: string) {
    if (parentBranchKey) openBranchPopovers[parentBranchKey] = false;
    if (item.action === 'paintboard-dialog') {
        emit('open-paintboard-dialog');
    }
    emit('navigate');
}

function handleExternalClick(parentBranchKey?: string) {
    if (parentBranchKey) openBranchPopovers[parentBranchKey] = false;
    emit('navigate');
}

function handleOpenTheme() {
    emit('open-theme');
    if (props.mode === 'mobile') emit('close-mobile');
}

function handleOpenWhatsNew() {
    emit('open-whats-new');
    if (props.mode === 'mobile') emit('close-mobile');
}
</script>

<template>
    <div
        class="sidebar-surface"
        :class="{ 'is-collapsed': collapsed, 'is-mobile': mode === 'mobile' }"
    >
        <!-- Brand Header -->
        <div class="sidebar-header">
            <router-link
                v-if="sidebarLogoNavEnabled"
                to="/"
                class="brand-lockup brand-link"
                aria-label="返回首页"
                @click="emit('navigate')"
            >
                <n-icon class="brand-logo" :component="LuoguLogo" />
                <span v-if="!collapsed" class="brand-text">如形の博客</span>
            </router-link>
            <div v-else class="brand-lockup">
                <n-icon class="brand-logo" :component="LuoguLogo" />
                <span v-if="!collapsed" class="brand-text">如形の博客</span>
            </div>

            <n-tooltip v-if="mode === 'desktop' && !collapsed" placement="right">
                <template #trigger>
                    <button
                        type="button"
                        class="header-icon-btn"
                        aria-label="收起侧边栏"
                        @click="emit('toggle-collapse')"
                    >
                        <n-icon :size="18" :component="PanelLeftClose" />
                    </button>
                </template>
                收起侧边栏 ([)
            </n-tooltip>

            <button
                v-if="mode === 'mobile'"
                type="button"
                class="header-icon-btn mobile-close-btn"
                aria-label="关闭导航菜单"
                @click="emit('close-mobile')"
            >
                <n-icon :size="20" :component="X" />
            </button>
        </div>

        <!-- Collapsed Desktop Expand Control -->
        <div v-if="mode === 'desktop' && collapsed" class="sidebar-top-controls">
            <n-tooltip placement="right">
                <template #trigger>
                    <button
                        type="button"
                        class="rail-control-btn"
                        aria-label="展开侧边栏"
                        @click="emit('toggle-collapse')"
                    >
                        <n-icon :size="18" :component="PanelLeftOpen" />
                    </button>
                </template>
                展开侧边栏 ([)
            </n-tooltip>
        </div>

        <!-- Scrollable Primary Navigation -->
        <nav class="sidebar-nav" aria-label="主导航">
            <div
                v-for="(group, groupIndex) in PRIMARY_NAV_GROUPS"
                :key="group.key"
                class="nav-group"
            >
                <div v-if="!collapsed" class="nav-group-label">{{ group.label }}</div>
                <div
                    v-else-if="groupIndex > 0"
                    class="rail-divider"
                    role="separator"
                    aria-hidden="true"
                ></div>

                <ul class="nav-list">
                    <li v-for="item in group.items" :key="item.key" class="nav-list-item">
                        <!-- Branch Item (e.g. Paintboard) -->
                        <template v-if="isNavBranch(item)">
                            <n-popover
                                v-if="collapsed"
                                v-model:show="openBranchPopovers[item.key]"
                                trigger="click"
                                placement="right-start"
                                :show-arrow="false"
                                :style="{
                                    background: 'transparent',
                                    boxShadow: 'none',
                                    borderRadius: 'var(--ui-card-radius)'
                                }"
                                raw
                            >
                                <template #trigger>
                                    <div>
                                        <n-tooltip placement="right">
                                            <template #trigger>
                                                <button
                                                    type="button"
                                                    class="nav-link nav-branch-btn"
                                                    :class="{ 'is-active': isBranchActive(item) }"
                                                    :aria-label="item.label"
                                                    :aria-expanded="
                                                        Boolean(openBranchPopovers[item.key])
                                                    "
                                                >
                                                    <n-icon
                                                        :size="18"
                                                        :component="item.icon"
                                                        class="nav-icon"
                                                    />
                                                </button>
                                            </template>
                                            {{ item.label }}
                                        </n-tooltip>
                                    </div>
                                </template>

                                <div class="floating-submenu" role="menu">
                                    <div class="floating-submenu-title">{{ item.label }}</div>
                                    <template v-for="child in item.children" :key="child.key">
                                        <a
                                            v-if="child.href"
                                            :href="child.href"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            class="floating-submenu-item"
                                            role="menuitem"
                                            @click="handleExternalClick(item.key)"
                                        >
                                            <n-icon
                                                :size="16"
                                                :component="child.icon"
                                                class="nav-icon"
                                            />
                                            <span class="nav-label">{{ child.label }}</span>
                                            <n-icon
                                                v-if="child.external"
                                                :size="13"
                                                :component="ArrowUpRight"
                                                class="external-icon"
                                            />
                                        </a>
                                        <button
                                            v-else
                                            type="button"
                                            class="floating-submenu-item"
                                            role="menuitem"
                                            @click="handleLeafAction(child, item.key)"
                                        >
                                            <n-icon
                                                :size="16"
                                                :component="child.icon"
                                                class="nav-icon"
                                            />
                                            <span class="nav-label">{{ child.label }}</span>
                                        </button>
                                    </template>
                                </div>
                            </n-popover>

                            <template v-else>
                                <button
                                    type="button"
                                    class="nav-link nav-branch-btn"
                                    :class="{
                                        'is-active': isBranchActive(item),
                                        'is-open': Boolean(openSubmenus[item.key])
                                    }"
                                    :aria-expanded="Boolean(openSubmenus[item.key])"
                                    @click="toggleSubmenu(item.key)"
                                >
                                    <n-icon :size="18" :component="item.icon" class="nav-icon" />
                                    <span class="nav-label">{{ item.label }}</span>
                                    <n-icon
                                        :size="15"
                                        :component="ChevronRight"
                                        class="branch-chevron"
                                    />
                                </button>

                                <div
                                    class="ui-collapse"
                                    :class="{ 'is-open': Boolean(openSubmenus[item.key]) }"
                                    :aria-hidden="!openSubmenus[item.key]"
                                    :inert="!openSubmenus[item.key]"
                                >
                                    <div class="ui-collapse-inner">
                                        <ul class="nav-sublist">
                                            <li v-for="child in item.children" :key="child.key">
                                                <a
                                                    v-if="child.href"
                                                    :href="child.href"
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    class="nav-sublink"
                                                    @click="handleExternalClick()"
                                                >
                                                    <n-icon
                                                        :size="15"
                                                        :component="child.icon"
                                                        class="nav-icon"
                                                    />
                                                    <span class="nav-label">{{ child.label }}</span>
                                                    <n-icon
                                                        v-if="child.external"
                                                        :size="13"
                                                        :component="ArrowUpRight"
                                                        class="external-icon"
                                                    />
                                                </a>
                                                <button
                                                    v-else
                                                    type="button"
                                                    class="nav-sublink"
                                                    @click="handleLeafAction(child)"
                                                >
                                                    <n-icon
                                                        :size="15"
                                                        :component="child.icon"
                                                        class="nav-icon"
                                                    />
                                                    <span class="nav-label">{{ child.label }}</span>
                                                </button>
                                            </li>
                                        </ul>
                                    </div>
                                </div>
                            </template>
                        </template>

                        <!-- External Leaf -->
                        <n-tooltip v-else-if="item.href" placement="right" :disabled="!collapsed">
                            <template #trigger>
                                <a
                                    :href="item.href"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="nav-link"
                                    :aria-label="
                                        collapsed ? `${item.label}（站外链接）` : undefined
                                    "
                                    @click="handleExternalClick()"
                                >
                                    <n-icon :size="18" :component="item.icon" class="nav-icon" />
                                    <span v-if="!collapsed" class="nav-label">{{
                                        item.label
                                    }}</span>
                                    <n-icon
                                        v-if="!collapsed && item.external"
                                        :size="14"
                                        :component="ArrowUpRight"
                                        class="external-icon"
                                    />
                                </a>
                            </template>
                            {{ item.label }}（站外）
                        </n-tooltip>

                        <!-- Internal Route Leaf -->
                        <n-tooltip v-else-if="item.to" placement="right" :disabled="!collapsed">
                            <template #trigger>
                                <router-link
                                    :to="item.to"
                                    class="nav-link"
                                    :class="{ 'is-active': isLeafActive(item) }"
                                    :aria-label="collapsed ? item.label : undefined"
                                    :aria-current="isLeafActive(item) ? 'page' : undefined"
                                    @click="emit('navigate')"
                                >
                                    <n-icon :size="18" :component="item.icon" class="nav-icon" />
                                    <span v-if="!collapsed" class="nav-label">{{
                                        item.label
                                    }}</span>
                                    <kbd
                                        v-if="!collapsed && mode === 'desktop' && item.shortcut"
                                        class="shortcut-kbd"
                                        aria-hidden="true"
                                    >
                                        {{ item.shortcut }}
                                    </kbd>
                                </router-link>
                            </template>
                            {{ item.shortcut ? `${item.label} (${item.shortcut})` : item.label }}
                        </n-tooltip>
                    </li>
                </ul>
            </div>
        </nav>

        <!-- Sticky Footer: Utilities, Account -->
        <div class="sidebar-footer">
            <!-- Utility Actions -->
            <n-tooltip v-if="isEntryVisible" placement="right" :disabled="!collapsed">
                <template #trigger>
                    <button
                        type="button"
                        class="utility-btn whats-new-btn"
                        :class="{ 'is-collapsed': collapsed }"
                        :aria-label="hasUnreadRelease ? '更新速览（有新功能）' : '更新速览'"
                        @click="handleOpenWhatsNew"
                    >
                        <n-icon
                            :size="collapsed ? 17 : 15"
                            :component="Sparkles"
                            class="utility-icon"
                        />
                        <span v-if="!collapsed" class="utility-label">更新速览</span>
                        <span
                            v-if="hasUnreadRelease"
                            class="utility-new-dot"
                            aria-hidden="true"
                        ></span>
                    </button>
                </template>
                {{ hasUnreadRelease ? '更新速览（有新功能）' : '更新速览' }}
            </n-tooltip>

            <div
                class="utility-group"
                :class="{
                    'is-collapsed': collapsed,
                    'is-three-col': !collapsed
                }"
            >
                <n-tooltip placement="right" :disabled="!collapsed">
                    <template #trigger>
                        <button
                            type="button"
                            class="utility-btn"
                            :aria-label="hasThemeUpdates ? '主题编辑器（有新特性）' : '主题编辑器'"
                            @click="handleOpenTheme"
                        >
                            <n-icon
                                :size="collapsed ? 17 : 15"
                                :component="Palette"
                                class="utility-icon"
                            />
                            <span v-if="!collapsed" class="utility-label">主题</span>
                            <span
                                v-if="hasThemeUpdates"
                                class="utility-new-dot"
                                aria-hidden="true"
                            ></span>
                        </button>
                    </template>
                    {{ hasThemeUpdates ? '主题编辑器（有新特性）' : '主题编辑器' }}
                </n-tooltip>

                <n-tooltip placement="right" :disabled="!collapsed">
                    <template #trigger>
                        <router-link
                            to="/settings"
                            class="utility-btn"
                            :class="{ 'is-active': activeKey === 'settings' }"
                            :aria-label="
                                collapsed
                                    ? hasSettingsUpdates
                                        ? '设置（有新特性）'
                                        : '设置'
                                    : undefined
                            "
                            :aria-current="activeKey === 'settings' ? 'page' : undefined"
                            @click="emit('navigate')"
                        >
                            <n-icon
                                :size="collapsed ? 17 : 15"
                                :component="Settings"
                                class="utility-icon"
                            />
                            <span v-if="!collapsed" class="utility-label">设置</span>
                            <span
                                v-if="hasSettingsUpdates"
                                class="utility-new-dot"
                                aria-hidden="true"
                            ></span>
                        </router-link>
                    </template>
                    {{ hasSettingsUpdates ? '设置（有新特性）' : '设置' }}
                </n-tooltip>

                <n-tooltip placement="right" :disabled="!collapsed">
                    <template #trigger>
                        <router-link
                            to="/about"
                            class="utility-btn"
                            :class="{ 'is-active': activeKey === 'about' }"
                            :aria-label="collapsed ? '关于' : undefined"
                            :aria-current="activeKey === 'about' ? 'page' : undefined"
                            @click="emit('navigate')"
                        >
                            <n-icon
                                :size="collapsed ? 17 : 15"
                                :component="Info"
                                class="utility-icon"
                            />
                            <span v-if="!collapsed" class="utility-label">关于</span>
                        </router-link>
                    </template>
                    关于
                </n-tooltip>
            </div>
        </div>
    </div>
</template>

<style scoped>
.sidebar-surface {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    color: var(--ui-text-color);
    background: var(--ui-card-color);
    user-select: none;
}

.sidebar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--ui-space-1);
    height: 56px;
    padding: 0 var(--ui-space-2);
    border-bottom: 1px solid var(--ui-border-color);
    flex-shrink: 0;
    box-sizing: border-box;
}

.sidebar-surface.is-collapsed .sidebar-header {
    justify-content: center;
    padding: 0 var(--ui-space-2);
}

.brand-lockup {
    display: flex;
    align-items: center;
    gap: var(--ui-space-2);
    height: 38px;
    padding: 0 13px;
    min-width: 0;
    color: inherit;
    text-decoration: none;
    box-sizing: border-box;
}

.brand-link {
    border-radius: var(--ui-card-radius);
    transition: background-color var(--ui-motion-fast) var(--ui-motion-ease);
}

@media (hover: hover) {
    .brand-link:hover {
        background: var(--ui-panel-color);
    }
}

.brand-link:focus-visible,
.header-icon-btn:focus-visible,
.rail-control-btn:focus-visible,
.nav-link:focus-visible,
.nav-sublink:focus-visible,
.utility-btn:focus-visible,
.account-login-btn:focus-visible,
.account-card:focus-visible,
.floating-submenu-item:focus-visible {
    outline: 2px solid var(--ui-primary-color);
    outline-offset: -2px;
}

.brand-logo {
    width: 22px;
    height: 22px;
    flex: 0 0 22px;
    color: var(--ui-icon-color);
    font-size: 22px;
}

.brand-text {
    color: var(--ui-card-title-color);
    font-family: var(--ui-font-family-display);
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.01em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.header-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    flex: 0 0 32px;
    padding: 0;
    border: 0;
    border-radius: var(--ui-button-radius);
    background: transparent;
    color: var(--ui-secondary-text-color);
    cursor: pointer;
    transition:
        background-color var(--ui-motion-fast) var(--ui-motion-ease),
        color var(--ui-motion-fast) var(--ui-motion-ease),
        transform var(--ui-motion-instant) var(--ui-motion-ease-out);
}

.header-icon-btn:active {
    transform: scale(0.95);
}

.mobile-close-btn {
    width: 36px;
    height: 36px;
    flex-basis: 36px;
}

@media (hover: hover) {
    .header-icon-btn:hover {
        background: var(--ui-panel-color);
        color: var(--ui-text-color);
    }
}

.sidebar-top-controls {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: var(--ui-space-3) var(--ui-space-2) 0;
    flex-shrink: 0;
}

.rail-control-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 36px;
    padding: 0;
    border: 0;
    border-radius: var(--ui-button-radius);
    background: transparent;
    color: var(--ui-secondary-text-color);
    cursor: pointer;
    transition:
        background-color var(--ui-motion-fast) var(--ui-motion-ease),
        color var(--ui-motion-fast) var(--ui-motion-ease),
        transform var(--ui-motion-instant) var(--ui-motion-ease-out);
}

.rail-control-btn:active {
    transform: scale(0.95);
}

@media (hover: hover) {
    .rail-control-btn:hover {
        background: var(--ui-panel-color);
        color: var(--ui-text-color);
    }
}
.shortcut-kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 4px;
    border: 1px solid var(--ui-control-border-color);
    border-radius: 4px;
    background: var(--ui-card-color);
    color: var(--ui-muted-text-color);
    font-family: var(--ui-font-family-mono);
    font-size: 11px;
    line-height: 1;
}

.sidebar-nav {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding: var(--ui-space-3) var(--ui-space-2);
}

.nav-group + .nav-group {
    margin-top: var(--ui-space-3);
    transition: margin-top var(--ui-motion-slow) var(--ui-motion-ease-out);
}

.sidebar-surface.is-collapsed .nav-group + .nav-group {
    margin-top: var(--ui-space-2);
}

.nav-group-label {
    padding: var(--ui-space-1) var(--ui-space-3);
    margin-bottom: 2px;
    color: var(--ui-muted-text-color);
    font-size: 12px;
    font-weight: 600;
    line-height: 1.4;
}

.rail-divider {
    width: 28px;
    height: 1px;
    margin: var(--ui-space-2) auto;
    background: var(--ui-border-color);
}

.nav-list,
.nav-sublist {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.nav-list-item {
    min-width: 0;
}

.nav-link {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--ui-space-3);
    width: 100%;
    height: 38px;
    padding: 0 15px;
    border: 0;
    border-radius: var(--ui-button-radius);
    background: transparent;
    color: var(--ui-secondary-text-color);
    font-size: 14px;
    font-weight: 500;
    line-height: 1.3;
    text-decoration: none;
    text-align: left;
    cursor: pointer;
    box-sizing: border-box;
    transition:
        background-color var(--ui-motion-fast) var(--ui-motion-ease),
        color var(--ui-motion-fast) var(--ui-motion-ease),
        transform var(--ui-motion-instant) var(--ui-motion-ease-out);
}

.sidebar-surface.is-mobile .nav-link {
    height: 44px;
    padding: 0 var(--ui-space-3);
}

.nav-link.is-active {
    background: var(--ui-panel-color);
    color: var(--ui-primary-color);
    font-weight: 600;
}

.nav-link.is-active::before {
    position: absolute;
    left: 0;
    top: 9px;
    bottom: 9px;
    width: 3px;
    border-radius: 0 3px 3px 0;
    content: '';
    background: var(--ui-primary-color);
    transform-origin: center;
    animation: nav-indicator-in var(--ui-motion-normal) var(--ui-motion-ease-out);
}

@keyframes nav-indicator-in {
    from {
        opacity: 0;
        transform: scaleY(0.35);
    }
    to {
        opacity: 1;
        transform: scaleY(1);
    }
}

.nav-link:active,
.nav-sublink:active {
    transform: scale(0.985);
}

.sidebar-surface.is-collapsed .nav-link.is-active::before {
    left: -8px;
}

@media (hover: hover) {
    .nav-link:hover {
        background: var(--ui-panel-color);
        color: var(--ui-text-color);
    }

    .nav-link.is-active:hover {
        color: var(--ui-primary-color);
    }
}

.nav-icon {
    flex-shrink: 0;
}

.nav-label {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.external-icon {
    flex-shrink: 0;
    color: var(--ui-muted-text-color);
}

.branch-chevron {
    flex-shrink: 0;
    color: var(--ui-muted-text-color);
    transition: transform var(--ui-motion-fast) var(--ui-motion-ease);
}

.nav-branch-btn.is-open .branch-chevron {
    transform: rotate(90deg);
}

.nav-sublist {
    margin: 2px 0 4px 20px;
    padding-left: 10px;
    border-left: 1px solid var(--ui-border-color);
}

.nav-sublink {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    height: 34px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--ui-button-radius);
    background: transparent;
    color: var(--ui-secondary-text-color);
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
    text-align: left;
    cursor: pointer;
    box-sizing: border-box;
    transition:
        background-color var(--ui-motion-fast) var(--ui-motion-ease),
        color var(--ui-motion-fast) var(--ui-motion-ease),
        transform var(--ui-motion-instant) var(--ui-motion-ease-out);
}

.sidebar-surface.is-mobile .nav-sublink {
    height: 40px;
    font-size: 14px;
}

@media (hover: hover) {
    .nav-sublink:hover {
        background: var(--ui-panel-color);
        color: var(--ui-text-color);
    }
}

/* Sticky Footer */
.sidebar-footer {
    display: flex;
    flex-direction: column;
    gap: var(--ui-space-2);
    padding: var(--ui-space-2) var(--ui-space-2)
        calc(var(--ui-space-3) + env(safe-area-inset-bottom, 0px));
    border-top: 1px solid var(--ui-border-color);
    background: var(--ui-card-color);
    flex-shrink: 0;
}

.utility-group {
    display: grid;
    gap: 6px;
}

.utility-group.is-two-col {
    grid-template-columns: repeat(2, minmax(0, 1fr));
}

.utility-group.is-three-col {
    grid-template-columns: repeat(3, minmax(0, 1fr));
}

.utility-group.is-collapsed {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
}

.utility-btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    height: 34px;
    padding: 0 6px;
    border: 1px solid var(--ui-border-color);
    border-radius: var(--ui-button-radius);
    background: transparent;
    color: var(--ui-secondary-text-color);
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
    cursor: pointer;
    min-width: 0;
    box-sizing: border-box;
    transition:
        width var(--ui-motion-slow) var(--ui-motion-ease-out),
        padding var(--ui-motion-slow) var(--ui-motion-ease-out),
        margin var(--ui-motion-slow) var(--ui-motion-ease-out),
        background-color var(--ui-motion-fast) var(--ui-motion-ease),
        border-color var(--ui-motion-fast) var(--ui-motion-ease),
        color var(--ui-motion-fast) var(--ui-motion-ease),
        transform var(--ui-motion-instant) var(--ui-motion-ease-out);
}

.whats-new-btn {
    width: 100%;
    height: 32px;
}

.whats-new-btn.is-collapsed {
    width: 40px;
    height: 36px;
    margin: 0 auto;
    padding: 0;
    border-color: transparent;
}

.utility-new-dot {
    position: absolute;
    top: 5px;
    right: 5px;
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--ui-primary-color);
    pointer-events: none;
}

.utility-btn:active {
    transform: scale(0.96);
}

.sidebar-surface.is-mobile .utility-btn {
    height: 40px;
    font-size: 14px;
}

.utility-group.is-collapsed .utility-btn {
    width: 40px;
    height: 36px;
    padding: 0;
    border-color: transparent;
}

.utility-btn.is-active {
    background: var(--ui-panel-color);
    border-color: var(--ui-control-border-hover-color);
    color: var(--ui-primary-color);
    font-weight: 600;
}

@media (hover: hover) {
    .utility-btn:hover {
        background: var(--ui-panel-color);
        color: var(--ui-text-color);
    }

    .utility-btn.is-active:hover {
        color: var(--ui-primary-color);
    }
}

.utility-icon {
    flex-shrink: 0;
}

.utility-label {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.utility-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: var(--ui-pill-radius);
    background: var(--ui-error-color);
    color: #ffffff;
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
    font-variant-numeric: tabular-nums;
}

.account-section {
    padding-top: 2px;
}

.account-login-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--ui-space-2);
    width: 100%;
    height: 38px;
    padding: 0 var(--ui-space-3);
    border: 1px solid var(--ui-control-border-color);
    border-radius: var(--ui-button-radius);
    background: var(--ui-panel-color);
    color: var(--ui-primary-color);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    box-sizing: border-box;
    transition:
        width var(--ui-motion-slow) var(--ui-motion-ease-out),
        padding var(--ui-motion-slow) var(--ui-motion-ease-out),
        margin var(--ui-motion-slow) var(--ui-motion-ease-out),
        background-color var(--ui-motion-fast) var(--ui-motion-ease),
        border-color var(--ui-motion-fast) var(--ui-motion-ease),
        color var(--ui-motion-fast) var(--ui-motion-ease),
        transform var(--ui-motion-instant) var(--ui-motion-ease-out);
}

.account-login-btn:active {
    transform: scale(0.98);
}

.sidebar-surface.is-mobile .account-login-btn {
    height: 44px;
    font-size: 14px;
}

.sidebar-surface.is-collapsed .account-login-btn {
    width: 40px;
    height: 38px;
    margin: 0 auto;
    padding: 0;
}

@media (hover: hover) {
    .account-login-btn:hover {
        border-color: var(--ui-primary-color);
        color: var(--ui-primary-color-hover);
    }
}

.account-card {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 44px;
    padding: 6px 8px;
    border: 1px solid var(--ui-border-color);
    border-radius: var(--ui-button-radius);
    background: transparent;
    color: var(--ui-text-color);
    text-decoration: none;
    text-align: left;
    cursor: pointer;
    box-sizing: border-box;
    transition:
        width var(--ui-motion-slow) var(--ui-motion-ease-out),
        padding var(--ui-motion-slow) var(--ui-motion-ease-out),
        margin var(--ui-motion-slow) var(--ui-motion-ease-out),
        background-color var(--ui-motion-fast) var(--ui-motion-ease),
        border-color var(--ui-motion-fast) var(--ui-motion-ease);
}

.sidebar-surface.is-collapsed .account-card {
    justify-content: center;
    width: 40px;
    min-height: 40px;
    margin: 0 auto;
    padding: 0;
    border-color: transparent;
}

.account-card.is-loading {
    cursor: default;
}

.account-card.is-warning {
    border-color: var(--ui-warning-color);
    background: var(--ui-alert-warning-background-color);
}

@media (hover: hover) {
    .account-card:not(.is-loading):hover {
        background: var(--ui-panel-color);
        border-color: var(--ui-control-border-hover-color);
    }
}

.account-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    flex: 0 0 28px;
    border-radius: var(--ui-pill-radius);
    background: var(--ui-panel-color);
    color: var(--ui-primary-color);
    font-size: 12px;
    font-weight: 700;
    overflow: hidden;
}

.account-avatar.is-warning {
    color: var(--ui-warning-color);
}

.account-avatar-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.account-meta {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
}

.account-name {
    color: var(--ui-text-color);
    font-size: 13px;
    font-weight: 600;
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.account-sub {
    color: var(--ui-muted-text-color);
    font-size: 12px;
    line-height: 1.3;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.account-chevron {
    flex-shrink: 0;
    color: var(--ui-muted-text-color);
}

/* Floating Popover Menus (Collapsed Branch & Account) */
.floating-submenu,
.account-popover {
    min-width: 184px;
    padding: 6px;
    border: 1px solid var(--ui-border-color);
    border-radius: var(--ui-card-radius);
    background: var(--ui-card-color);
    box-shadow: var(--ui-elevated-shadow);
    color: var(--ui-text-color);
}

.floating-submenu-title {
    padding: 6px 10px 4px;
    color: var(--ui-muted-text-color);
    font-size: 12px;
    font-weight: 600;
}

.account-popover-header {
    padding: 6px 10px 8px;
    margin-bottom: 4px;
    border-bottom: 1px solid var(--ui-border-color);
}

.account-popover-name {
    color: var(--ui-card-title-color);
    font-size: 14px;
    font-weight: 600;
    line-height: 1.3;
}

.account-popover-uid {
    margin-top: 2px;
    color: var(--ui-muted-text-color);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
}

.account-theme-switcher {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
    padding: 3px;
    margin-bottom: 6px;
    border-radius: var(--ui-button-radius);
    background: var(--ui-panel-color);
}

.theme-mode-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 28px;
    padding: 0 6px;
    border: 0;
    border-radius: calc(var(--ui-button-radius) - 2px);
    background: transparent;
    color: var(--ui-secondary-text-color);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition:
        background-color var(--ui-motion-fast) var(--ui-motion-ease),
        color var(--ui-motion-fast) var(--ui-motion-ease),
        box-shadow var(--ui-motion-fast) var(--ui-motion-ease);
}

.theme-mode-pill:hover {
    color: var(--ui-text-color);
}

.theme-mode-pill.is-active {
    background: var(--ui-card-color);
    color: var(--ui-primary-color);
    box-shadow: var(--ui-card-shadow);
}

.is-spinning {
    animation: ui-spin 0.9s linear infinite;
}

@keyframes ui-spin {
    from {
        transform: rotate(0deg);
    }
    to {
        transform: rotate(360deg);
    }
}

.floating-submenu-item {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    height: 36px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--ui-button-radius);
    background: transparent;
    color: var(--ui-text-color);
    font-size: 14px;
    font-weight: 500;
    text-decoration: none;
    text-align: left;
    cursor: pointer;
    box-sizing: border-box;
    transition: background-color var(--ui-motion-fast) var(--ui-motion-ease);
}

@media (hover: hover) {
    .floating-submenu-item:hover {
        background: var(--ui-panel-color);
    }
}

.floating-submenu-item.is-active {
    background: var(--ui-panel-color);
    color: var(--ui-primary-color);
    font-weight: 600;
}

.floating-submenu-item.is-danger {
    color: var(--ui-error-color);
}

.popover-divider {
    height: 1px;
    margin: 4px 0;
    background: var(--ui-border-color);
}

.sidebar-surface:not(.is-mobile) .brand-text,
.sidebar-surface:not(.is-mobile) .nav-group-label,
.sidebar-surface:not(.is-mobile) .nav-label,
.sidebar-surface:not(.is-mobile) .shortcut-kbd,
.sidebar-surface:not(.is-mobile) .branch-chevron,
.sidebar-surface:not(.is-mobile) .utility-label,
.sidebar-surface:not(.is-mobile) .account-meta,
.sidebar-surface:not(.is-mobile) .account-chevron {
    animation: sidebar-label-in var(--ui-motion-slow) var(--ui-motion-ease-out) both;
}

@keyframes sidebar-label-in {
    from {
        opacity: 0;
        transform: translateX(-6px);
    }
    to {
        opacity: 1;
        transform: translateX(0);
    }
}
</style>
