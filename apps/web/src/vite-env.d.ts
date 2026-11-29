/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_GOOGLE_CLIENT_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  google?: {
    accounts: {
      id: {
        initialize: (cfg: { client_id: string; callback: (res: { credential: string }) => void }) => void;
        renderButton: (el: HTMLElement, cfg: Record<string, unknown>) => void;
      };
    };
  };
}
