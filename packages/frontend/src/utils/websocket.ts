import { ref } from 'vue';

const noopSocket = {
    connected: false,
    id: 'static',
    auth: {} as Record<string, unknown>,
    on(..._args: unknown[]) {
        void _args;
        return this;
    },
    off(..._args: unknown[]) {
        void _args;
        return this;
    },
    emit(..._args: unknown[]) {
        void _args;
    },
    connect() {},
    disconnect() {}
};

export const socketConnected = ref(false);
export const socketReconnecting = ref(false);
export const socketReconnectAttempt = ref(0);
export const socketLastError = ref('');

export function joinRoom(..._args: unknown[]) {
    void _args;
}
export function leaveRoom(..._args: unknown[]) {
    void _args;
}

export default {
    getInstance() {
        return noopSocket;
    },
    joinRoom,
    leaveRoom
};
