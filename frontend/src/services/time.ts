export function eventHasStarted(value: string): boolean {
  return new Date(value).getTime() <= Date.now()
}
