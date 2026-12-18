/**
 * Returns the byte length of the given text in UTF-8 encoding.
 * @param {string} text - The text to measure.
 * @returns {number} The byte length of the text.
 */
export function utf8Bytes(text) {
  return Buffer.byteLength(text, 'utf8');
}
