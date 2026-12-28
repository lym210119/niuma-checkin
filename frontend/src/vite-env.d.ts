/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 后端 API origin；留空表示同源（使用开发代理） */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
