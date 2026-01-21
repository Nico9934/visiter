/**
 * Sistema de logging centralizado
 * Solo muestra logs en desarrollo (NODE_ENV !== 'production')
 */

const IS_DEV = process.env.NODE_ENV === 'development';

const logger = {
    log: (...args) => {
        if (IS_DEV) console.log(...args);
    },

    warn: (...args) => {
        if (IS_DEV) console.warn(...args);
    },

    error: (...args) => {
        // Errores siempre se muestran (incluso en producción)
        console.error(...args);
    },

    debug: (...args) => {
        if (IS_DEV) console.log('[DEBUG]', ...args);
    },

    info: (...args) => {
        if (IS_DEV) console.log('[INFO]', ...args);
    }
};

export default logger;
