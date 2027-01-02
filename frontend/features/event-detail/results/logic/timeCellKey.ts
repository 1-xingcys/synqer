/** Names a cell of the page of dates on screen. */
export function timeCellKey(rowIndex: number, dateIndex: number): string {
  return `${dateIndex}:${rowIndex}`;
}
