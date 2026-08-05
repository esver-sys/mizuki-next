import pako from "pako";

const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";

function encode6(value: number) {
  return alphabet.charAt(value & 0x3f);
}

function append3(a: number, b: number, c: number) {
  return (
    encode6(a >> 2) +
    encode6(((a & 3) << 4) | (b >> 4)) +
    encode6(((b & 15) << 2) | (c >> 6)) +
    encode6(c)
  );
}

export function encodePlantUml(source: string) {
  const bytes = pako.deflateRaw(new TextEncoder().encode(source), { level: 9 });
  let result = "";
  for (let index = 0; index < bytes.length; index += 3) {
    result += append3(bytes[index], bytes[index + 1] ?? 0, bytes[index + 2] ?? 0);
  }
  return result;
}

export function injectPlantUmlTheme(source: string, theme: string) {
  const normalizedTheme = theme.trim();
  if (!normalizedTheme || /^\s*!theme\s+/m.test(source)) return source;
  return `!theme ${normalizedTheme}\n${source}`;
}

export function plantUmlUrl(source: string, server: string) {
  return `${server.replace(/\/+$/, "")}/svg/${encodePlantUml(source)}`;
}
