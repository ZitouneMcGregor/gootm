import assert from "node:assert/strict";
import test from "node:test";
import { crc32, zipCentralDirectory, zipLocalEntry } from "../lib/zip-stream";

test("crc32 matches the standard reference vector", () => {
  assert.equal(crc32(Buffer.from("123456789", "utf8")), 0xcbf43926);
});

test("zip entries produce valid local, central and end signatures", () => {
  const entry = zipLocalEntry({
    name: "gootm-export.json",
    data: Buffer.from('{"ok":true}', "utf8"),
    modifiedAt: new Date("2026-07-17T12:00:00.000Z"),
    offset: 0,
  });
  const central = zipCentralDirectory([entry.central], entry.byteLength);

  assert.equal(entry.chunks[0].readUInt32LE(0), 0x04034b50);
  assert.equal(central[0].readUInt32LE(0), 0x02014b50);
  assert.equal(central.at(-1)?.readUInt32LE(0), 0x06054b50);
});
