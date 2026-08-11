import { deflateSync } from "zlib";
import { writeFileSync } from "fs";

/**
 * Minimal dependency-free PNG writer. Used to generate gradient posters/
 * thumbnails in mock mode (and as a fallback when ffmpeg is unavailable).
 * Renders a vertical brand gradient — caption text is overlaid by the client.
 */
function crc32(buf: Buffer): number {
  let crc = ~0;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return ~crc >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export function writeGradientPng(path: string, w: number, h: number): void {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1);
    // Purple -> teal vertical gradient with a subtle dark base.
    const r = Math.round(40 + t * 80 + (1 - t) * 60);
    const g = Math.round(20 + t * 40 + (1 - t) * 30);
    const b = Math.round(70 + t * 60 + (1 - t) * 120);
    let off = y * (w * 3 + 1);
    raw[off++] = 0; // filter: none
    for (let x = 0; x < w; x++) {
      raw[off++] = r;
      raw[off++] = g;
      raw[off++] = b;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = deflateSync(raw);
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  writeFileSync(path, png);
}
