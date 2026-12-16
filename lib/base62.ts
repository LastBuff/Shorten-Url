const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const BASE = BigInt(ALPHABET.length); // 62

export function encodeBase62(num: bigint | number): string {
  if (typeof num === 'number' && !Number.isInteger(num)) {
    throw new RangeError(`Expected an integer, received: ${num}`);
  }

  let n = BigInt(num);
  if (n < BigInt(0)) {
    throw new RangeError(`Cannot encode negative number: ${num}`);
  }
  if (n === BigInt(0)) return ALPHABET[0];

  let result = '';
  while (n > BigInt(0)) {
    const remainder = Number(n % BASE);
    result = ALPHABET[remainder] + result;
    n = n / BASE;
  }
  return result;
}

export function decodeBase62(str: string): bigint {
  if (str.length === 0) {
    throw new Error('Base62 string cannot be empty');
  }

  let result = BigInt(0);
  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    const index = ALPHABET.indexOf(char);
    if (index === -1) {
      throw new Error(`Invalid Base62 character: ${char}`);
    }
    result = result * BASE + BigInt(index);
  }
  return result;
}