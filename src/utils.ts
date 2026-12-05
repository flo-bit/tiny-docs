export function removeNumbersAtBeginningOfString(str?: string) {
  if (!str) return str;
  return str.replace(/^[0-9]+-/g, "");
}
