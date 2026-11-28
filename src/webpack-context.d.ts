interface ImportMeta {
  webpackContext(dir: string, opts: { recursive?: boolean; regExp?: RegExp }): { keys(): string[]; (key: string): unknown };
}
