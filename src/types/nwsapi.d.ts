declare module "nwsapi" {
  interface SelectorEngine {
    first(selector: string, context?: Node): Element | null;
  }

  interface GlobalLike {
    document: Document;
  }

  function nwsapi(globalObject: GlobalLike): SelectorEngine;

  export default nwsapi;
}
