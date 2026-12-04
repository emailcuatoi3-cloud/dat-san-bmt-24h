/**
 * Nhập danh sách thành viên từ nhiều định dạng file phổ biến trên trình duyệt:
 * - Word: .docx, .doc (HTML/XML & OLE2), .rtf, .odt
 * - Excel / Bảng tính: .xlsx, .csv, .tsv
 * - Văn bản / Dữ liệu: .txt, .md, .log, .json
 */

const TEXT_DECODER_UTF8 = new TextDecoder('utf-8', { fatal: false });
const TEXT_DECODER_UTF16LE = new TextDecoder('utf-16le', { fatal: false });

const HEADER_CELL_RE = /^(stt|#|no\.?|id|tên|ten|họ\s*tên|ho\s*ten|họ\s*và\s*tên|ho\s*va\s*ten|name|full\s*name|player|thành\s*viên|thanh\s*vien)$/i;
const NAME_HEADER_RE = /tên|ten|name|player|thành\s*viên|thanh\s*vien/i;
const INDEX_HEADER_RE = /^(stt|#|no\.?|id)$/i;

export function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const cp = Number.parseInt(hex, 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = Number.parseInt(dec, 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

export function cleanPlayerName(raw) {
  return String(raw || '')
    .replace(/^\uFEFF/, '')
    .replace(/^\s*[-*•]\s*\[[ xX]?\]\s+/, '')
    .replace(/^\s*(?:\d+[\.\)\-:]|[-*•+])\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function dedupeNames(rawItems) {
  const seen = new Set();
  const result = [];
  (rawItems || []).forEach((item) => {
    const name = cleanPlayerName(item);
    if (!name || name.length > 80) return;
    const key = name.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(name);
  });
  return result;
}

export function parseCsvLine(line, delimiter = ',') {
  const cells = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

export function extractNamesFromTableRows(rows) {
  const cleanRows = (rows || []).filter((r) => Array.isArray(r) && r.some((c) => String(c || '').trim() !== ''));
  if (!cleanRows.length) return [];

  const headerRow = cleanRows[0] || [];
  const hasHeader = cleanRows.length >= 2 && headerRow.some((cell) => HEADER_CELL_RE.test(String(cell || '').trim()));

  if (hasHeader) {
    let nameIdx = headerRow.findIndex((cell) => NAME_HEADER_RE.test(String(cell || '').trim()));
    if (nameIdx < 0) {
      nameIdx = INDEX_HEADER_RE.test(String(headerRow[0] || '').trim()) && headerRow.length > 1 ? 1 : 0;
    }
    return cleanRows.slice(1).map((r) => r[nameIdx] || '');
  }

  if (cleanRows.length >= 2 && cleanRows.every((r) => r.length >= 2 && /^\d{1,4}[\.\)]?$/.test(String(r[0] || '').trim()))) {
    return cleanRows.map((r) => r[1] || '');
  }

  return cleanRows.flat();
}

export function parsePlainTextNames(rawText, fileName = '') {
  const text = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (!text) return [];
  const lower = fileName.toLowerCase();
  const isDelimitedTable = lower.endsWith('.csv') || lower.endsWith('.tsv');

  if (isDelimitedTable) {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return [];
    const first = lines[0];
    const commaCount = (first.match(/,/g) || []).length;
    const semiCount = (first.match(/;/g) || []).length;
    const tabCount = (first.match(/\t/g) || []).length;
    const delimiter = lower.endsWith('.tsv') || tabCount > Math.max(commaCount, semiCount)
      ? '\t'
      : semiCount > commaCount
        ? ';'
        : ',';
    const rows = lines.map((l) => parseCsvLine(l, delimiter));
    return dedupeNames(extractNamesFromTableRows(rows));
  }

  if (lower.endsWith('.md')) {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !/^#{1,6}\s/.test(l) && !/^[-*_]{3,}$/.test(l) && !/^```/.test(l));
    return dedupeNames(lines.flatMap((l) => l.split(/[,;]+/)));
  }

  return dedupeNames(text.split(/\r?\n|[,;\t]+/));
}

function readUint16LE(bytes, offset) {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function readUint32LE(bytes, offset) {
  return (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0;
}

async function decompressDeflateRaw(compressedBytes) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Trình duyệt hiện tại chưa hỗ trợ giải nén file Office trực tiếp.');
  }
  const stream = new Blob([compressedBytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}

export async function readZipEntries(bytes, filterFn) {
  const len = bytes.length;
  const minOffset = Math.max(0, len - 65557);
  let eocdOffset = -1;
  for (let i = len - 22; i >= minOffset; i -= 1) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('File nén Office không đúng định dạng ZIP.');
  }

  const totalEntries = readUint16LE(bytes, eocdOffset + 10);
  const cdOffset = readUint32LE(bytes, eocdOffset + 16);
  const results = new Map();
  let ptr = cdOffset;

  for (let idx = 0; idx < totalEntries && ptr + 46 <= eocdOffset; idx += 1) {
    if (readUint32LE(bytes, ptr) !== 0x02014b50) break;
    const method = readUint16LE(bytes, ptr + 10);
    const compSize = readUint32LE(bytes, ptr + 20);
    const nameLen = readUint16LE(bytes, ptr + 28);
    const extraLen = readUint16LE(bytes, ptr + 30);
    const commentLen = readUint16LE(bytes, ptr + 32);
    const localOffset = readUint32LE(bytes, ptr + 42);
    const entryName = TEXT_DECODER_UTF8.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;

    if (filterFn && !filterFn(entryName)) continue;
    if (localOffset + 30 > len || readUint32LE(bytes, localOffset) !== 0x04034b50) continue;

    const localNameLen = readUint16LE(bytes, localOffset + 26);
    const localExtraLen = readUint16LE(bytes, localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = Math.min(len, dataStart + compSize);
    const slice = bytes.subarray(dataStart, dataEnd);

    if (method === 0) {
      results.set(entryName, TEXT_DECODER_UTF8.decode(slice));
    } else if (method === 8) {
      const inflated = await decompressDeflateRaw(slice);
      results.set(entryName, TEXT_DECODER_UTF8.decode(inflated));
    }
  }
  return results;
}

function extractWordXmlParagraphText(pXml) {
  const prepared = String(pXml || '')
    .replace(/<w:(?:tab|br|cr)\b[^>]*\/>/gi, '\n');
  const chunks = [];
  const textRe = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi;
  let m;
  while ((m = textRe.exec(prepared)) !== null) {
    chunks.push(decodeXmlEntities(m[1]));
  }
  return chunks.join('');
}

export function extractDocxNames(documentXml) {
  const xml = String(documentXml || '');
  if (!xml) return [];

  const rawItems = [];
  const blockRe = /<w:tbl\b[\s\S]*?<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>/gi;
  let blockMatch;

  while ((blockMatch = blockRe.exec(xml)) !== null) {
    const block = blockMatch[0];
    if (/^<w:tbl\b/i.test(block)) {
      const rows = [];
      const trRe = /<w:tr\b[\s\S]*?<\/w:tr>/gi;
      let trMatch;
      while ((trMatch = trRe.exec(block)) !== null) {
        const cells = [];
        const tcRe = /<w:tc\b[\s\S]*?<\/w:tc>/gi;
        let tcMatch;
        while ((tcMatch = tcRe.exec(trMatch[0])) !== null) {
          const pMatches = tcMatch[0].match(/<w:p\b[\s\S]*?<\/w:p>/gi) || [];
          const cellText = pMatches.map(extractWordXmlParagraphText).join(' ').replace(/\s+/g, ' ').trim();
          cells.push(cellText);
        }
        if (cells.length) rows.push(cells);
      }
      rawItems.push(...extractNamesFromTableRows(rows));
    } else {
      const line = extractWordXmlParagraphText(block).trim();
      if (!line) continue;
      rawItems.push(...line.split(/\r?\n|[,;\t]+/));
    }
  }

  return dedupeNames(rawItems);
}

export function extractOdtNames(contentXml) {
  const xml = String(contentXml || '');
  if (!xml) return [];
  const rawItems = [];

  const stripXmlTags = (fragment) =>
    decodeXmlEntities(
      String(fragment || '')
        .replace(/<text:tab\b[^>]*\/>/gi, '\t')
        .replace(/<text:line-break\b[^>]*\/>/gi, '\n')
        .replace(/<text:s\b[^>]*\/>/gi, ' ')
        .replace(/<[^>]+>/g, ''),
    );

  const blockRe = /<table:table\b[\s\S]*?<\/table:table>|<text:[ph]\b[^>]*>[\s\S]*?<\/text:[ph]>/gi;
  let blockMatch;
  while ((blockMatch = blockRe.exec(xml)) !== null) {
    const block = blockMatch[0];
    if (/^<table:table\b/i.test(block)) {
      const rows = [];
      const trRe = /<table:table-row\b[\s\S]*?<\/table:table-row>/gi;
      let trMatch;
      while ((trMatch = trRe.exec(block)) !== null) {
        const cells = [];
        const tcRe = /<table:table-cell\b[\s\S]*?<\/table:table-cell>/gi;
        let tcMatch;
        while ((tcMatch = tcRe.exec(trMatch[0])) !== null) {
          cells.push(stripXmlTags(tcMatch[0]).replace(/\s+/g, ' ').trim());
        }
        if (cells.length) rows.push(cells);
      }
      rawItems.push(...extractNamesFromTableRows(rows));
    } else {
      const line = stripXmlTags(block).trim();
      if (!line) continue;
      rawItems.push(...line.split(/\r?\n|[,;\t]+/));
    }
  }

  return dedupeNames(rawItems);
}

export function extractXlsxNames(sharedStringsXml, sheetXml) {
  const sharedStrings = [];
  if (sharedStringsXml) {
    const siRe = /<si\b[\s\S]*?<\/si>/gi;
    let siMatch;
    while ((siMatch = siRe.exec(sharedStringsXml)) !== null) {
      const parts = [];
      const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/gi;
      let tMatch;
      while ((tMatch = tRe.exec(siMatch[0])) !== null) {
        parts.push(decodeXmlEntities(tMatch[1]));
      }
      sharedStrings.push(parts.join(''));
    }
  }

  const rows = [];
  const rowRe = /<row\b[\s\S]*?<\/row>/gi;
  let rowMatch;
  while ((rowMatch = rowRe.exec(sheetXml || '')) !== null) {
    const cells = [];
    const cRe = /<c\b([^>]*)>([\s\S]*?)<\/c>/gi;
    let cMatch;
    while ((cMatch = cRe.exec(rowMatch[0])) !== null) {
      const attrs = cMatch[1] || '';
      const inner = cMatch[2] || '';
      const typeMatch = attrs.match(/\bt=["']([^"']+)["']/i);
      const cellType = typeMatch ? typeMatch[1] : '';
      let val = '';

      if (cellType === 's') {
        const vMatch = inner.match(/<v\b[^>]*>([\s\S]*?)<\/v>/i);
        const idx = vMatch ? Number.parseInt(vMatch[1], 10) : -1;
        val = idx >= 0 && sharedStrings[idx] !== undefined ? sharedStrings[idx] : '';
      } else if (cellType === 'inlineStr') {
        const parts = [];
        const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/gi;
        let tMatch;
        while ((tMatch = tRe.exec(inner)) !== null) {
          parts.push(decodeXmlEntities(tMatch[1]));
        }
        val = parts.join('');
      } else {
        const vMatch = inner.match(/<v\b[^>]*>([\s\S]*?)<\/v>/i);
        val = vMatch ? decodeXmlEntities(vMatch[1]) : '';
      }
      cells.push(val.trim());
    }
    if (cells.length) rows.push(cells);
  }

  return dedupeNames(extractNamesFromTableRows(rows));
}

function stripRtfSkipGroups(rtf) {
  const skipDestinations = new Set([
    'fonttbl', 'colortbl', 'stylesheet', 'info', 'pict', 'object',
    'header', 'footer', 'headerl', 'headerr', 'headerf', 'footerl', 'footerr', 'footerf',
    'listtable', 'listoverridetable', 'rsidtbl', 'mmathPr', 'themedata',
    'colorschememapping', 'datastore', 'latentstyles', 'xmlnstbl', 'generator',
  ]);
  let out = '';
  let i = 0;
  let skipDepth = -1;
  let depth = 0;

  while (i < rtf.length) {
    const ch = rtf[i];
    if (ch === '\\' && i + 1 < rtf.length && (rtf[i + 1] === '{' || rtf[i + 1] === '}' || rtf[i + 1] === '\\')) {
      if (skipDepth < 0) out += rtf.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (ch === '{') {
      depth += 1;
      if (skipDepth < 0) {
        const ahead = rtf.slice(i + 1, i + 40);
        const starDest = /^\\\*/.test(ahead);
        const destMatch = ahead.match(/^\\([a-zA-Z]+)/);
        if (starDest || (destMatch && skipDestinations.has(destMatch[1]))) {
          skipDepth = depth;
        } else {
          out += ch;
        }
      }
      i += 1;
      continue;
    }
    if (ch === '}') {
      if (skipDepth === depth) {
        skipDepth = -1;
        out += ' ';
      } else if (skipDepth < 0) {
        out += ch;
      }
      depth = Math.max(0, depth - 1);
      i += 1;
      continue;
    }
    if (skipDepth < 0) {
      out += ch;
    }
    i += 1;
  }
  return out;
}

export function extractRtfNames(rtfText) {
  let s = stripRtfSkipGroups(String(rtfText || ''));

  s = s
    .replace(/\\(?:par|line|row)\b\s?/gi, '\n')
    .replace(/\\(?:tab|cell)\b\s?/gi, ',')
    .replace(/\\u(-?\d+)\??/g, (_, num) => {
      let cp = Number.parseInt(num, 10);
      if (!Number.isFinite(cp)) return '';
      if (cp < 0) cp += 65536;
      return String.fromCodePoint(cp);
    })
    .replace(/\\'([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/\\[a-z]+-?\d*\s?/gi, '')
    .replace(/[{}]/g, '')
    .replace(/\\([{}\\])/g, '$1');

  return dedupeNames(s.split(/\r?\n|[,;\t]+/));
}

function extractHtmlOrXmlWordNames(text) {
  const s = String(text || '');
  if (/<tr\b/i.test(s)) {
    const rows = [];
    const trRe = /<tr\b[\s\S]*?<\/tr>/gi;
    let trMatch;
    while ((trMatch = trRe.exec(s)) !== null) {
      const cells = [];
      const tdRe = /<t[dh]\b[\s\S]*?<\/t[dh]>/gi;
      let tdMatch;
      while ((tdMatch = tdRe.exec(trMatch[0])) !== null) {
        const cleanCell = decodeXmlEntities(tdMatch[0].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
        cells.push(cleanCell);
      }
      if (cells.length) rows.push(cells);
    }
    if (rows.length) return dedupeNames(extractNamesFromTableRows(rows));
  }

  const stripped = decodeXmlEntities(
    s
      .replace(/<style\b[\s\S]*?<\/style>/gi, '')
      .replace(/<script\b[\s\S]*?<\/script>/gi, '')
      .replace(/<(?:br|\/p|\/div|\/li|\/h[1-6]|\/tr)\b[^>]*>/gi, '\n')
      .replace(/<t[dh]\b[^>]*>/gi, ',')
      .replace(/<[^>]+>/g, ''),
  );
  return dedupeNames(stripped.split(/\r?\n|[,;\t]+/));
}

function extractLegacyBinaryDocNames(bytes) {
  // Quét chuỗi UTF-16LE hoặc ASCII sạch trong file .doc OLE2 cũ (bỏ metadata hệ thống)
  const ignoreRe = /^(?:times new roman|calibri|arial|cambria|tahoma|verdana|segoe ui|normal|heading \d|default paragraph|root entry|worddocument|summaryinformation|document|microsoft|table|data|compobj|msoffice)/i;
  const utf16Text = TEXT_DECODER_UTF16LE.decode(bytes);
  const candidates = [];

  const matches = utf16Text.match(/[\p{L}\p{N} ,.\-_()\t\r\n]{2,}/gu) || [];
  matches.forEach((block) => {
    block.split(/[\r\n,;]+/).forEach((part) => {
      const cleaned = cleanPlayerName(part);
      if (cleaned.length < 2 || cleaned.length > 60) return;
      if (!/[\p{L}]/u.test(cleaned) || ignoreRe.test(cleaned)) return;
      if (/[^\p{L}\p{N} .\-_()]/u.test(cleaned)) return;
      candidates.push(cleaned);
    });
  });

  if (candidates.length >= 2) return dedupeNames(candidates);

  const latinText = TEXT_DECODER_UTF8.decode(bytes);
  const asciiMatches = latinText.match(/[A-Za-zÀ-ỹ0-9 ,.\-_()\r\n]{3,}/g) || [];
  asciiMatches.forEach((block) => {
    block.split(/[\r\n,;]+/).forEach((part) => {
      const cleaned = cleanPlayerName(part);
      if (cleaned.length < 2 || cleaned.length > 60) return;
      if (!/[A-Za-zÀ-ỹ]/.test(cleaned) || ignoreRe.test(cleaned)) return;
      candidates.push(cleaned);
    });
  });
  return dedupeNames(candidates);
}

export function extractJsonNames(rawText) {
  const data = JSON.parse(rawText);
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.players)
      ? data.players
      : Array.isArray(data?.members)
        ? data.members
        : Array.isArray(data?.data)
          ? data.data
          : [];
  const raw = list.map((item) => {
    if (typeof item === 'string') return item;
    if (item && typeof item === 'object') {
      return item.name || item.fullName || item.full_name || item.hoTen || item.ten || item.player || item.title || '';
    }
    return '';
  });
  return dedupeNames(raw);
}

export async function parseImportedFile(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const fileName = file.name || '';
  const lower = fileName.toLowerCase();
  const isZipMagic = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  const isOleMagic = bytes.length >= 4 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0;

  if (isZipMagic || lower.endsWith('.docx') || lower.endsWith('.xlsx') || lower.endsWith('.odt')) {
    const entries = await readZipEntries(bytes, (name) =>
      name === 'word/document.xml'
      || name === 'content.xml'
      || name === 'xl/sharedStrings.xml'
      || /^xl\/worksheets\/sheet\d+\.xml$/i.test(name),
    );
    if (entries.has('word/document.xml')) {
      return extractDocxNames(entries.get('word/document.xml'));
    }
    if (entries.has('content.xml')) {
      return extractOdtNames(entries.get('content.xml'));
    }
    const sheetEntry = entries.has('xl/worksheets/sheet1.xml')
      ? entries.get('xl/worksheets/sheet1.xml')
      : Array.from(entries.entries()).find(([k]) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))?.[1];
    if (sheetEntry) {
      return extractXlsxNames(entries.get('xl/sharedStrings.xml') || '', sheetEntry);
    }
  }

  if (isOleMagic || lower.endsWith('.doc')) {
    if (!isOleMagic) {
      const txt = TEXT_DECODER_UTF8.decode(bytes);
      if (/^\s*\{\\rtf/i.test(txt)) return extractRtfNames(txt);
      if (/<w:wordDocument|<html|<!doctype|<table|<p\b/i.test(txt)) return extractHtmlOrXmlWordNames(txt);
      return parsePlainTextNames(txt, fileName);
    }
    return extractLegacyBinaryDocNames(bytes);
  }

  const text = TEXT_DECODER_UTF8.decode(bytes);
  if (lower.endsWith('.rtf') || /^\s*\{\\rtf/i.test(text)) {
    return extractRtfNames(text);
  }
  if (lower.endsWith('.json')) {
    return extractJsonNames(text);
  }
  if (lower.endsWith('.html') || lower.endsWith('.htm')) {
    return extractHtmlOrXmlWordNames(text);
  }
  return parsePlainTextNames(text, fileName);
}
