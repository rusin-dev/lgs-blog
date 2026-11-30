import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';

export default {
    plugins: [vue()],
    resolve: {
        alias: {
            '@': resolve(__dirname, 'src')
        }
    },
    test: {
        environment: 'node',
        include: ['src/**/*.test.ts']
    }
};
