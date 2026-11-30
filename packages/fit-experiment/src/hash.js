/**
 * 문자열을 0~99 버킷으로 나누는 결정적 해시.
 * 같은 입력은 언제나 같은 버킷이 되므로 사용자 할당이 일관된다.
 */

/**
 * FNV-1a 32비트 해시
 * @param {string} text
 * @returns {number} 0 이상 2^32 미만의 정수
 */
export function fnv1a32(text) {
  let hash = 0x811c9dc5;
  for (const char of String(text)) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * 문자열을 0~99 사이 버킷으로 바꾼다.
 * @param {string} text
 * @returns {number}
 */
export function bucketOf(text) {
  return fnv1a32(text) % 100;
}
