/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_OFBIZ_REST_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
