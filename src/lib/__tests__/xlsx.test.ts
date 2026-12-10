import { columnIndex, parseSheet, parseWorkbook } from '../xlsx';

/** A zip with every file stored uncompressed. The reader skips checksums, so they are 0. */
function storedZip(files: Record<string, string>): ArrayBuffer {
  const encoder = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const data = encoder.encode(text);
    const local = new Uint8Array(30 + nameBytes.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    local.set(data, 30 + nameBytes.length);
    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    locals.push(local);
    centrals.push(central);
    offset += local.length;
  }
  const centralSize = centrals.reduce((sum, c) => sum + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, centrals.length, true);
  ev.setUint16(10, centrals.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  const out = new Uint8Array(offset + centralSize + 22);
  let at = 0;
  for (const part of [...locals, ...centrals, end]) {
    out.set(part, at);
    at += part.length;
  }
  return out.buffer;
}

describe('column letters', () => {
  it('counts from A as 0', () => {
    expect(columnIndex('A')).toBe(0);
    expect(columnIndex('C7')).toBe(2);
    expect(columnIndex('AA')).toBe(26);
  });
});

describe('reading a worksheet', () => {
  it('fills gaps between rows and cells with blanks', () => {
    const xml =
      '<sheetData><row r="1"><c r="B1" t="inlineStr"><is><t>b1</t></is></c></row>' +
      '<row r="3"><c r="A3"><v>42</v></c></row></sheetData>';
    expect(parseSheet(xml, []).rows).toEqual([['', 'b1'], [], ['42']]);
  });

  it('reads shared strings, escaped text, and HYPERLINK formulas', () => {
    const xml =
      '<row r="1"><c r="A1" t="s"><v>1</v></c>' +
      '<c r="B1" t="str"><f>HYPERLINK(&quot;https://example.com/a?x=1&amp;y=2&quot;,&quot;go&quot;)</f><v>go</v></c></row>';
    const sheet = parseSheet(xml, ['zero', 'Tom &amp; Jo']);
    expect(sheet.rows).toEqual([['Tom &amp; Jo', 'go']]);
    expect(sheet.links).toEqual({ '0,1': 'https://example.com/a?x=1&y=2' });
  });
});

describe('reading a workbook', () => {
  const workbook = storedZip({
    'xl/workbook.xml':
      '<workbook><sheets>' +
      '<sheet name="Laser &amp; Mill" sheetId="1" r:id="rId1"/>' +
      '<sheet name="Hidden" sheetId="2" state="hidden" r:id="rId2"/>' +
      '</sheets></workbook>',
    'xl/_rels/workbook.xml.rels':
      '<Relationships>' +
      '<Relationship Id="rId1" Target="worksheets/sheet1.xml"/>' +
      '<Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml"/>' +
      '</Relationships>',
    'xl/sharedStrings.xml':
      '<sst><si><t>Date</t></si><si><r><t>Mate</t></r><r><t>rials</t></r></si></sst>',
    'xl/worksheets/sheet1.xml':
      '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row></sheetData>' +
      '<hyperlinks><hyperlink ref="B1" r:id="rId9"/></hyperlinks></worksheet>',
    'xl/worksheets/_rels/sheet1.xml.rels':
      '<Relationships><Relationship Id="rId9" TargetMode="External" Target="https://example.com/m"/></Relationships>',
    'xl/worksheets/sheet2.xml': '<worksheet><sheetData/></worksheet>',
  });

  it('reads visible tabs, rich text, and typed-in links', async () => {
    expect(await parseWorkbook(workbook)).toEqual([
      {
        name: 'Laser & Mill',
        rows: [['Date', 'Materials']],
        links: { '0,1': 'https://example.com/m' },
      },
    ]);
  });

  it('says so when the file is not a zip', async () => {
    await expect(
      parseWorkbook(new TextEncoder().encode('<html>sign in</html>').buffer)
    ).rejects.toThrow('not a zip file');
  });
});
