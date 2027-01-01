/** English texts and what they are in another language. {0}, {1} and so on stand for what is filled in, and may change places. */
export type Words = Record<string, string>;
export type Say = (text: string, ...more: (string | number)[]) => string;

/** A text without a translation stays English. One that begins with a filled-in word still begins with a capital. */
export const speaker = (words: Words): Say => (text, ...more) => {
  const plain = words[text] ?? text, said = plain.replace(/\{(\d)\}/g, (_, n: string) => String(more[Number(n)]));
  return plain.startsWith('{') ? said.charAt(0).toUpperCase() + said.slice(1) : said;
};
export const ending = (n: number): string => (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
