/**
 * A small .xlsx reader for the shops tab. Just enough to get each visible tab's cells and links
 * out of a workbook. Ported from the shop tracker extension (extensions/shop-tracker/lib.js).
 *
 * Pure functions only. Compressed parts are inflated with the browser's DecompressionStream.
 */

/** One tab of a workbook. `links` is keyed "row,column", both counted from 0. */
export type SheetTab = {
  name: string;
  rows: string[][];
  links: Record<string, string>;
};

const unescapeXml = (text: string) =>
  text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  void writer.write(bytes as Uint8Array<ArrayBuffer>);
  void writer.close();
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

type Zip = { names: string[]; text: (name: string) => Promise<string | null> };

/** Reads a zip's central directory. Entries are stored or deflated, which is all .xlsx uses. */
export function unzip(buffer: ArrayBuffer): Zip {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder();
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip file');

  const entries = new Map<string, { method: number; size: number; offset: number }>();
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  for (let i = 0; i < count; i++) {
    const nameLength = view.getUint16(at + 28, true);
    entries.set(decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength)), {
      method: view.getUint16(at + 10, true),
      size: view.getUint32(at + 20, true),
      offset: view.getUint32(at + 42, true),
    });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }

  return {
    names: [...entries.keys()],
    text: async (name) => {
      const entry = entries.get(name);
      if (!entry) return null;
      const start =
        entry.offset +
        30 +
        view.getUint16(entry.offset + 26, true) +
        view.getUint16(entry.offset + 28, true);
      const data = bytes.subarray(start, start + entry.size);
      return decoder.decode(entry.method === 0 ? data : await inflateRaw(data));
    },
  };
}

/** "C" to 2, "AA" to 26. Digits are ignored, so "C7" works too. */
export function columnIndex(ref: string): number {
  let n = 0;
  for (const ch of ref.replace(/\d/g, '')) n = n * 26 + ch.charCodeAt(0) - 64;
  return n - 1;
}

/** One worksheet's XML to rows of cell text, plus links from HYPERLINK() formulas. */
export function parseSheet(xml: string, strings: string[]): Omit<SheetTab, 'name'> {
  const rows: string[][] = [];
  const links: Record<string, string> = {};
  for (const rowMatch of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const number = Number((/r="(\d+)"/.exec(rowMatch[1]) ?? [])[1]) - 1;
    const r = Number.isNaN(number) ? rows.length : number;
    const row: string[] = [];
    for (const cell of (rowMatch[2] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /r="([A-Z]+\d+)"/.exec(cell[1]);
      if (!ref) continue;
      const type = (/t="(\w+)"/.exec(cell[1]) ?? [])[1];
      const body = cell[2] ?? '';
      const value = (/<v>([\s\S]*?)<\/v>/.exec(body) ?? [])[1];
      let text = '';
      if (type === 's') text = strings[Number(value)] ?? '';
      else if (type === 'inlineStr')
        text = unescapeXml(
          [...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join('')
        );
      else if (value !== undefined) text = unescapeXml(value);
      const formula = /<f[^>]*>([\s\S]*?)<\/f>/.exec(body);
      const link = formula && /HYPERLINK\(\s*"([^"]+)"/i.exec(unescapeXml(formula[1]));
      if (link) links[`${r},${columnIndex(ref[1])}`] = link[1];
      row[columnIndex(ref[1])] = text.trim();
    }
    rows[r] = Array.from(row, (text) => text ?? '');
  }
  return { rows: Array.from(rows, (row) => row ?? []), links };
}

function relationships(xml: string, externalOnly: boolean): Record<string, string> {
  const out: Record<string, string> = {};
  for (const match of xml.matchAll(/<Relationship\b([^>]*?)\/?>/g)) {
    const id = /\bId="([^"]+)"/.exec(match[1]);
    const target = /Target="([^"]+)"/.exec(match[1]);
    if (!id || !target || (externalOnly && !/External/i.test(match[1]))) continue;
    out[id[1]] = externalOnly ? unescapeXml(target[1]) : target[1].replace(/^\/?(xl\/)?/, 'xl/');
  }
  return out;
}

/** Every visible tab of an .xlsx file, in workbook order. */
export async function parseWorkbook(buffer: ArrayBuffer): Promise<SheetTab[]> {
  const zip = unzip(buffer);
  const shared = await zip.text('xl/sharedStrings.xml');
  const strings = shared
    ? [...shared.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((si) =>
        unescapeXml([...si[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join(''))
      )
    : [];
  const workbook = (await zip.text('xl/workbook.xml')) ?? '';
  const targets = relationships((await zip.text('xl/_rels/workbook.xml.rels')) ?? '', false);

  const tabs: SheetTab[] = [];
  for (const sheet of workbook.matchAll(/<sheet\b([^>]*?)\/?>/g)) {
    const name = /name="([^"]*)"/.exec(sheet[1]);
    const id = /r:id="([^"]+)"/.exec(sheet[1]);
    if (!name || !id || /state="(hidden|veryHidden)"/.test(sheet[1])) continue;
    const path = targets[id[1]];
    const xml = path ? await zip.text(path) : null;
    if (!xml) continue;
    const tab = { name: unescapeXml(name[1]), ...parseSheet(xml, strings) };
    // Links typed into a cell live in the sheet's own relationships.
    const external = relationships(
      (await zip.text(path.replace(/([^/]+)$/, '_rels/$1.rels'))) ?? '',
      true
    );
    for (const link of xml.matchAll(/<hyperlink\b([^>]*?)\/?>/g)) {
      const ref = /ref="([A-Z]+)(\d+)/.exec(link[1]);
      const rid = /r:id="([^"]+)"/.exec(link[1]);
      if (ref && rid && external[rid[1]])
        tab.links[`${Number(ref[2]) - 1},${columnIndex(ref[1])}`] = external[rid[1]];
    }
    tabs.push(tab);
  }

  if (tabs.length === 0) {
    const first = zip.names.filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort()[0];
    const xml = first ? await zip.text(first) : null;
    if (xml) tabs.push({ name: 'Sheet1', ...parseSheet(xml, strings) });
  }
  return tabs;
}
