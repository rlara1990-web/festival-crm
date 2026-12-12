import { describe, expect, it } from 'vitest';
import { inflateRawSync } from 'node:zlib';
import { crc32, generarXlsx, serialExcel } from '../src/shared/xlsx.ts';

// Lee las entradas de un zip "stored" (sin compresión) a partir del directorio central.
function leerZip(b: Uint8Array): Record<string, string> {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const fin = b.length - 22;
  expect(v.getUint32(fin, true)).toBe(0x06054b50);
  const n = v.getUint16(fin + 10, true);
  let p = v.getUint32(fin + 16, true);
  const out: Record<string, string> = {};
  for (let i = 0; i < n; i++) {
    const metodo = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), lnom = v.getUint16(p + 28, true);
    const nombre = new TextDecoder().decode(b.subarray(p + 46, p + 46 + lnom));
    const loc = v.getUint32(p + 42, true);
    const ini = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true);
    const datos = b.subarray(ini, ini + tam);
    expect(crc32(metodo ? inflateRawSync(datos) : datos)).toBe(v.getUint32(p + 16, true));
    out[nombre] = new TextDecoder().decode(datos);
    p += 46 + lnom + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}

describe('generarXlsx', () => {
  it('crc32 conocido', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('fecha a número de serie de Excel', () => {
    expect(serialExcel('1900-03-01')).toBe(61);
    expect(serialExcel('2027-07-16')).toBe(46584);
    expect(serialExcel('no')).toBeNull();
  });

  it('genera un zip con las partes de un libro y las celdas escapadas', () => {
    const b = generarXlsx('Festivals', [{ titulo: 'Festival' }, { titulo: 'Score' }, { titulo: 'Date', fecha: true }],
      [['Rock & <Roll> "São"', 72, '2027-07-16'], [null, undefined, null]]);
    const z = leerZip(b);
    expect(Object.keys(z).sort()).toEqual(['[Content_Types].xml', '_rels/.rels', 'xl/_rels/workbook.xml.rels',
      'xl/styles.xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml']);
    const hoja = z['xl/worksheets/sheet1.xml'];
    expect(hoja).toContain('Rock &amp; &lt;Roll&gt; &quot;São&quot;');
    expect(hoja).toContain('<c r="B2"><v>72</v></c>');
    expect(hoja).toContain('<c r="C2" s="1"><v>46584</v></c>');
    expect(hoja).toContain('<row r="3"></row>');
    expect(hoja).toContain('<autoFilter ref="A1:C3"/>');
  });
});
