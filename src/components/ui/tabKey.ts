export function tabKey(id: string): string {
  return id.toLowerCase().replaceAll('&', 'and').replaceAll(' ', '-');
}
