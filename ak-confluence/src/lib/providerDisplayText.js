export function replaceCounselorWithProvider(text) {
  if (typeof text !== 'string') return text

  return text.replace(/\bcounselors?\b/gi, (word) => {
    const replacement = word.toLowerCase() === 'counselors' ? 'providers' : 'provider'
    if (word === word.toUpperCase()) return replacement.toUpperCase()
    if (word[0] === word[0].toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1)
    return replacement
  })
}
