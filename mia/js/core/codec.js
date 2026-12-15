const toB64 = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromB64 = (s) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

const pipe = async (bytes, stream) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

/** Chuỗi an toàn cho URL; nén gzip nếu trình duyệt hỗ trợ (tiền tố z), không thì j. */
export async function encodeText(text) {
  const bytes = new TextEncoder().encode(text);
  if (typeof CompressionStream === 'function') return 'z' + toB64(await pipe(bytes, new CompressionStream('gzip')));
  return 'j' + toB64(bytes);
}

export async function decodeText(code) {
  let bytes = fromB64(code.slice(1));
  if (code[0] === 'z') bytes = await pipe(bytes, new DecompressionStream('gzip'));
  else if (code[0] !== 'j') throw new Error('Liên kết không đúng.');
  return new TextDecoder().decode(bytes);
}
