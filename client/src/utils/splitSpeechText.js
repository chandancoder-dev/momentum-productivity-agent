const MAX_SPEECH_CHARS = 2500;

/** Split speech text without losing content, preferring paragraph and sentence boundaries. */
export function splitSpeechText(text, maxChars = MAX_SPEECH_CHARS) {
  if (typeof text !== 'string') throw new TypeError('Speech text must be a string.');
  if (!Number.isInteger(maxChars) || maxChars < 1) {
    throw new RangeError('Chunk size must be a positive integer.');
  }

  const remaining = [...text.trim()];
  const chunks = [];
  while (remaining.length > 0) {
    if (remaining.length <= maxChars) {
      chunks.push(remaining.join('').trim());
      break;
    }

    let splitAt = maxChars;
    const window = remaining.slice(0, maxChars + 1).join('');
    const boundaries = [
      /\n\s*\n/g,
      /[.!?।॥]["')\]]?\s+/g,
      /\n/g,
      /\s+/g,
    ];
    for (const boundary of boundaries) {
      let match;
      let last = -1;
      while ((match = boundary.exec(window)) !== null) {
        const position = [...window.slice(0, match.index + match[0].length)].length;
        if (position <= maxChars) last = position;
      }
      if (last > 0) {
        splitAt = last;
        break;
      }
    }

    const chunk = remaining.slice(0, splitAt).join('').trim();
    if (!chunk) {
      // A single unbroken word can exceed the service limit; split it by Unicode code point.
      splitAt = maxChars;
      chunks.push(remaining.splice(0, splitAt).join(''));
    } else {
      chunks.push(chunk);
      remaining.splice(0, splitAt);
    }
    while (remaining.length && /^\s$/u.test(remaining[0])) remaining.shift();
  }

  return chunks;
}

export { MAX_SPEECH_CHARS };
