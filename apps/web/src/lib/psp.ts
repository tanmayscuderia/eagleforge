/**
 * Perspective runtime module URL — derived from the Vite base so the pivot
 * works at ANY mount path (deploy path is vite.config `base`, never hardcoded).
 */
export const PSP_URL = `${import.meta.env.BASE_URL}psp/standalone.js`;
