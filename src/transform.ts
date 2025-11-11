import { DOMParser, XMLSerializer } from "@xmldom/xmldom";
import { execFileSync } from "child_process";
import nwsapi from "nwsapi";

const ALPHABET_SIZE = 26;
const LOWERCASE_A_CODE = "a".charCodeAt(0);

export class RootSelectorNotFoundError extends Error {
  constructor(public readonly selector: string) {
    super(`No element matches selector: ${selector}`);
    this.name = "RootSelectorNotFoundError";
    Object.setPrototypeOf(this, RootSelectorNotFoundError.prototype);
  }
}

export function changeTextContent(input: string): string {
  return Array.from(input, (char) => shiftChar(char)).join("");
}

// const translateCache = new Map<string, string>();

// // ...existing code...
// export function changeTextContent(input: string): string {
// 	console.log("INPUT", input, '\n\n')
// 	if (input.trim() === '') return input;
// 	  if (translateCache.has(input)) return translateCache.get(input)!;

//   const result = execFileSync(
//     "docker",
//     ["exec", "-i", "ollama", "ollama", "run", "zongwei/gemma3-translator:4b"],
//     {
//       input: `Translate from Dutch to German: ${input}\n`,
//       encoding: "utf8",
//     }
//   );
//   console.log('result', result, "\n\n")
//   const r = result.trimEnd();
//   translateCache.set(input, r);
//   console.log("trimmed", r, "\n\n")
//   return r
// }
// ...existing code...

export function transformXmlContent(
  xml: string,
  rootSelector?: string
): string {
  const parserMessages: string[] = [];
  const parser = new DOMParser({
    errorHandler: {
      warning: (message: string) => parserMessages.push(message),
      error: (message: string) => parserMessages.push(message),
      fatalError: (message: string) => parserMessages.push(message),
    },
  } as any);
  const document = parser.parseFromString(xml, "application/xml");

  const parserErrors = document.getElementsByTagName("parsererror");
  const domParserError = document.documentElement?.nodeName === "parsererror";
  if (parserMessages.length > 0 || parserErrors.length > 0 || domParserError) {
    const message =
      parserMessages.join("; ") ||
      parserErrors.item(0)?.textContent ||
      "Unknown XML parsing error";
    throw new Error(`Failed to parse XML: ${message}`);
  }

  const target = rootSelector ? selectRoot(document, rootSelector) : document;

  walk(target);

  const serializer = new XMLSerializer();
  return serializer.serializeToString(document);
}

function selectRoot(document: Document, selector: string): Node {
  const engine = nwsapi({ document: enhanceDocumentForSelectors(document) });
  const match = engine.first(selector, document);
  if (!match) {
    throw new RootSelectorNotFoundError(selector);
  }

  return match;
}

function enhanceDocumentForSelectors(document: Document): Document {
  const docWithEvents = document as Document & {
    addEventListener?: (...args: unknown[]) => void;
    removeEventListener?: (...args: unknown[]) => void;
    defaultView?: unknown;
  };

  if (typeof docWithEvents.addEventListener !== "function") {
    docWithEvents.addEventListener = () => undefined;
  }

  if (typeof docWithEvents.removeEventListener !== "function") {
    docWithEvents.removeEventListener = () => undefined;
  }

  if (!docWithEvents.defaultView) {
    docWithEvents.defaultView = globalThis as unknown as Window &
      typeof globalThis;
  }

  return docWithEvents;
}

function walk(node: Node): void {
  //   if (node.nodeType === node.ELEMENT_NODE) {
  //     const element = node as Element;
  //     for (let index = 0; index < element.attributes.length; index += 1) {
  //       const attribute = element.attributes.item(index);
  //       if (attribute) {
  //         attribute.value = changeTextContent(attribute.value);
  //       }
  //     }
  //   }

  if (node.nodeType === node.TEXT_NODE) {
    const textNode = node as Text;
    textNode.data = changeTextContent(textNode.data);
  }

  const childNodes = node.childNodes;
  if (!childNodes) {
    return;
  }

  for (let index = 0; index < childNodes.length; index += 1) {
    const child = childNodes.item(index);
    if (child) {
      walk(child);
    }
  }
}

function shiftChar(char: string): string {
  const lower = char.toLowerCase();
  if (lower < "a" || lower > "z") {
    return char;
  }

  const offset = (lower.charCodeAt(0) - LOWERCASE_A_CODE + 1) % ALPHABET_SIZE;
  return String.fromCharCode(LOWERCASE_A_CODE + offset);
}
