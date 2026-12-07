/** localStorage key holding "light" or "dark". */
export const THEME_STORAGE_KEY = "theme";

/**
 * Inline script for <head>: applies a saved "dark" choice before first paint,
 * so the page never flashes light. Light is the default; the OS setting is
 * deliberately not used. Kept out of theme-toggle.tsx because that is a
 * client module and the root layout (a server component) needs the string.
 */
export const THEME_INIT_SCRIPT = `try{if(localStorage.getItem("${THEME_STORAGE_KEY}")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;
