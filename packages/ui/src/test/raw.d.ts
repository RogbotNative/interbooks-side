// Vitest (Vite) can import any file as text with the `?raw` suffix; used by the theme sync test.
declare module '*?raw' {
  const content: string;
  export default content;
}
