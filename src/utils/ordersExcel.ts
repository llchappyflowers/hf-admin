const columns = [
  ["Үйлчилгээний төрөл", "orderType"], ["Овог", "lastName"], ["Өөрийн нэр", "firstName"], ["Регистрийн дугаар", "register"],
  ["Утас", "phone"], ["Яаралтай үед холбогдох утас", "secondPhone"], ["Цахим шуудан", "email"],
  ["Ам бүлийн гишүүдийн тоо", "familyCount"], ["Эрхэлдэг ажил", "job"], ["Хүүхдийн нас", "childrenAge"],
  ["Гэрийн хаяг", "address"], ["Гэрийн талбайн хэмжээ /мкв/", "houseSize"],
  ["Өмнөх асрагч, гэрийн үйлчлэгчийн тухай", "beforeAbout"], ["Гэрийн эзэгтэй", "ezegteiIs"],
  ["Шүтдэг шашин", "religion"], ["Гэрийн ажилдаа туслуулах уу", "homeWorkIs"],
  ["Хоол хийлгэх үү", "cookIs"], ["Ажиллах нөхцөл", "typeIs"], ["Мэдээлэл авсан эх сурвалж", "getInfo"],
  ["Тавих шаардлага", "requires"], ["Гэр бүлийн тухай", "aboutFamily"],
  ["Төрсөн өдөр (YYYY-MM-DD)", "birthDate"], ["Гэрээ эхлэх (YYYY-MM-DD)", "contractStartDate"],
  ["Гэрээ дуусах (YYYY-MM-DD)", "contractEndDate"],
] as const;

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const xmlEscape = (value: unknown) => String(value ?? "").replace(/[<>&"']/g, (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[char]!);
const xmlUnescape = (value: string) => value.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

function concat(parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const part of parts) { out.set(part, offset); offset += part.length; }
  return out;
}

function zipStore(files: Array<[string, string]>) {
  const local: Uint8Array[] = [], central: Uint8Array[] = [];
  let offset = 0;
  for (const [name, body] of files) {
    const filename = encoder.encode(name), data = encoder.encode(body);
    const crc = crc32(data);
    const head = new Uint8Array(30 + filename.length), hv = new DataView(head.buffer);
    hv.setUint32(0, 0x04034b50, true); hv.setUint16(4, 20, true); hv.setUint32(14, crc, true);
    hv.setUint32(18, data.length, true); hv.setUint32(22, data.length, true); hv.setUint16(26, filename.length, true); head.set(filename, 30);
    local.push(head, data);
    const dir = new Uint8Array(46 + filename.length), dv = new DataView(dir.buffer);
    dv.setUint32(0, 0x02014b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 20, true); dv.setUint32(16, crc, true);
    dv.setUint32(20, data.length, true); dv.setUint32(24, data.length, true); dv.setUint16(28, filename.length, true);
    dv.setUint32(42, offset, true); dir.set(filename, 46); central.push(dir);
    offset += head.length + data.length;
  }
  const directory = concat(central), ending = new Uint8Array(22), ev = new DataView(ending.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
  ev.setUint32(12, directory.length, true); ev.setUint32(16, offset, true);
  return concat([...local, directory, ending]);
}

function crc32(bytes: Uint8Array) {
  let crc = -1;
  for (const byte of bytes) { crc ^= byte; for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (-(crc & 1) & 0xedb88320); }
  return (crc ^ -1) >>> 0;
}

function colName(index: number) { let name = ""; for (index++; index; index = Math.floor((index - 1) / 26)) name = String.fromCharCode(65 + (index - 1) % 26) + name; return name; }

export function downloadOrdersTemplate() {
  const headers = columns.map(([label]) => label);
  const rows = [headers, Array(columns.length).fill("")];
  const sheet = rows.map((row, ri) => `<row r="${ri + 1}">${row.map((value, ci) => `<c r="${colName(ci)}${ri + 1}" t="inlineStr"><is><t>${xmlEscape(value)}</t></is></c>`).join("")}</row>`).join("");
  const files: Array<[string, string]> = [
    ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`],
    ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Захиалга" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`],
    ["xl/worksheets/sheet1.xml", `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheet}</sheetData></worksheet>`],
  ];
  const blob = new Blob([zipStore(files)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob), link = document.createElement("a");
  link.href = url; link.download = "orders-import-template.xlsx"; link.click(); URL.revokeObjectURL(url);
}

async function unzip(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer), view = new DataView(buffer), files = new Map<string, string>();
  let eocd = bytes.length - 22;
  while (eocd >= 0 && view.getUint32(eocd, true) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error("Excel файлын бүтэц буруу байна.");
  const count = view.getUint16(eocd + 10, true); let offset = view.getUint32(eocd + 16, true);
  for (let i = 0; i < count; i++) {
    if (view.getUint32(offset, true) !== 0x02014b50) throw new Error("Excel файлыг уншиж чадсангүй.");
    const method = view.getUint16(offset + 10, true), size = view.getUint32(offset + 20, true), nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true), commentLen = view.getUint16(offset + 32, true), localOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(bytes.slice(offset + 46, offset + 46 + nameLen));
    const dataStart = localOffset + 30 + view.getUint16(localOffset + 26, true) + view.getUint16(localOffset + 28, true);
    let content = bytes.slice(dataStart, dataStart + size);
    if (method === 8) content = new Uint8Array(await new Response(new Blob([content]).stream().pipeThrough(new DecompressionStream("deflate-raw" as CompressionFormat))).arrayBuffer());
    else if (method !== 0) throw new Error("Энэ Excel шахалтын форматыг дэмжихгүй байна.");
    files.set(name, decoder.decode(content)); offset += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}

function excelDate(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (/^\d+(\.\d+)?$/.test(value)) {
    const date = new Date(Date.UTC(1899, 11, 30) + Number(value) * 86400000);
    return date.toISOString().slice(0, 10);
  }
  const match = value.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  return match ? `${match[1]}-${match[2].padStart(2, "0")}-${match[3].padStart(2, "0")}` : value;
}

export async function parseOrdersWorkbook(file: File) {
  const files = await unzip(await file.arrayBuffer()), sheetXml = files.get("xl/worksheets/sheet1.xml");
  if (!sheetXml) throw new Error("Эхний worksheet олдсонгүй.");
  const doc = new DOMParser().parseFromString(sheetXml, "application/xml");
  const sharedXml = files.get("xl/sharedStrings.xml"), sharedDoc = sharedXml ? new DOMParser().parseFromString(sharedXml, "application/xml") : null;
  const shared = sharedDoc ? [...sharedDoc.getElementsByTagName("si")].map((si) => [...si.getElementsByTagName("t")].map((t) => t.textContent ?? "").join("")) : [];
  const rows = [...doc.getElementsByTagName("row")].map((row) => {
    const cells = new Map<number, string>();
    for (const cell of [...row.getElementsByTagName("c")]) {
      const ref = cell.getAttribute("r") ?? "", letters = ref.match(/^[A-Z]+/)?.[0] ?? "A";
      const index = [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
      const value = cell.getElementsByTagName("v")[0]?.textContent ?? [...cell.getElementsByTagName("t")].map((t) => t.textContent ?? "").join("");
      cells.set(index, cell.getAttribute("t") === "s" ? shared[Number(value)] ?? "" : xmlUnescape(value));
    }
    return cells;
  });
  const expected = columns.map(([label]) => label);
  const header = rows[0];
  if (!header || expected.some((label, index) => (header.get(index) ?? "").trim() !== label)) throw new Error("Загварын баганын нэр таарахгүй байна. Шинэ загвар татаж ашиглана уу.");
  return rows.slice(1).flatMap((row) => {
    if ([...row.values()].every((value) => !value.trim())) return [];
    const entry: Record<string, string> = {};
    columns.forEach(([, key], index) => { entry[key] = row.get(index)?.trim() ?? ""; });
    for (const key of ["birthDate", "contractStartDate", "contractEndDate"]) entry[key] = excelDate(entry[key]);
    return [entry];
  });
}
