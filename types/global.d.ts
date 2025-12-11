// Minimal ambient declarations to avoid editor/compile noise.
// These should be replaced with proper types or installed @types packages.

declare module 'react';
declare module 'react/jsx-runtime';
declare module 'lucide-react';

declare module '@/*';

declare namespace NodeJS {
  interface ProcessEnv {
    [key: string]: string | undefined;
  }
}

declare const process: {
  env: NodeJS.ProcessEnv;
};

declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}
