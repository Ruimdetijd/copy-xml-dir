# copy-xml-dir 
CLI tool  that recursively copies a source directory to a new destination, shifting every XML text node's characters by one position in the alphabet.

The tool is completely written by CoPilot, because it is a very simple and non-critical tool.

## Features

- Validates the source and destination directories before copying.
- Recursively copies the full directory tree, transforming `.xml` files and copying other files verbatim.
- Converts every piece of XML text content by shifting letters forward (`A` → `b`, `b` → `c`, `z` → `a`) while leaving non-letters unchanged. Optionally restrict the transformation to the subtree matched by a CSS selector.
- Ships with TypeScript source, automated tests, and coverage reporting via Vitest.

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Run the copy script directly (skips compilation):

   ```bash
   npm run copy -- ./path/to/source ./path/to/empty-destination "body"
   ```

   The destination directory is created if it does not exist. If it exists and is not empty the command exits with an error.

3. Build the project (outputs to `dist/`):

   ```bash
   npm run build
   ```

4. Execute the compiled CLI:

   ```bash
   npm start -- ./path/to/source ./path/to/empty-destination "body"
   ```

## Development Scripts

- `npm run copy` — Execute the TypeScript CLI without compiling.
- `npm run build` — Compile the TypeScript sources into `dist/`.
- `npm test` — Run the Vitest suite once with coverage reporting.
- `npm run test:watch` — Watch mode for the Vitest suite.

## Testing

The automated tests cover the text transformation helper, XML manipulation, directory copying behaviour, and validation around the destination directory. Use `npm test` to run the suite and generate coverage output.

## Implementation Notes

- The text shifting logic lower-cases alphabetic characters before applying the shift, so uppercase input becomes lowercase output (e.g. `XML` → `yvm`). Only text nodes are transformed—attributes are preserved as-is. Pass an optional CSS selector (as you would to `document.querySelector`) to transform only that element's subtree; unmatched selectors leave the XML unchanged and emit a warning pointing to the file.
- XML parsing and serialization rely on `@xmldom/xmldom`. Invalid XML halts the copy process with a descriptive error message.
