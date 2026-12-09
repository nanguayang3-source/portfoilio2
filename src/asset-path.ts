export function assetPath(path: string) {
  const local = path.replace(/^\.?\//, '')
  return './' + local
}
