(() => {
  'use strict';

  const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
    for (let bit = 0; bit < 8; bit++) {
      value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
    }
    return value;
  });

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 255];
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  // PNGs are already compressed. Store each page directly in a ZIP32 archive.
  window.DSPromoZip = files => {
    const encoder = new TextEncoder();
    const entries = [], directory = [], names = new Set();
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    let offset = 0, dirSize = 0;
    if (files.length >= 0xffff) throw new RangeError('이미지 수를 줄여 주세요.');

    for (const { name, data } of files) {
      const filename = encoder.encode(name);
      if (!name || /[\\/\0]/.test(name) || name === '.' || name === '..' ||
          names.has(name) || filename.length > 65535 || !(data instanceof Uint8Array)) {
        throw new TypeError('이미지 파일 이름이나 내용을 확인해 주세요.');
      }
      names.add(name);
      const size = data.byteLength;
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true); // UTF-8 filenames
      local.setUint16(10, time, true);
      local.setUint16(12, date, true);
      local.setUint32(14, crc32(data), true);
      local.setUint32(18, size, true);
      local.setUint32(22, size, true);
      local.setUint16(26, filename.length, true);
      entries.push(local, filename, data);

      const central = new DataView(new ArrayBuffer(46));
      central.setUint32(0, 0x02014b50, true);
      central.setUint16(4, 20, true);
      new Uint8Array(central.buffer, 6).set(new Uint8Array(local.buffer, 4));
      central.setUint32(42, offset, true);
      directory.push(central, filename);
      offset += local.byteLength + filename.length + size;
      dirSize += central.byteLength + filename.length;
      if (offset + dirSize + 22 >= 0xffffffff) throw new RangeError('파일이 너무 큽니다. 이미지 수를 줄여 주세요.');
    }

    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, dirSize, true);
    end.setUint32(16, offset, true);
    return new Blob([...entries, ...directory, end], { type: 'application/zip' });
  };
})();
