import { CommonModule } from '@angular/common';
import { Component, ElementRef, inject, Input, OnChanges, SimpleChanges } from '@angular/core';
import { MatPaginatorModule } from '@angular/material/paginator';
import * as XLSX from 'xlsx';
import { searchWords } from '../md-dashboard/md-mark.pipe';
import { matchText } from './excel-search';

/** One sheet as text. */
export interface ExcelSheet {
  name: string;
  /** Excel number of the first line, and index of the first column. */
  firstRow: number;
  firstColumn: number;
  lines: string[][];
}

interface Cell {
  sheet: number;
  line: number;
  column: number;
}

interface FilterMenu {
  column: number;
  values: { value: string; count: number }[];
  /** The values that the search in the menu finds. */
  found: { value: string; count: number }[];
  search: string;
  ticked: Set<string>;
  left: number;
  top: number;
}

export const EQUIPMENT_HEADING = /^(name of )?(the )?(equipments?|items?)( name)?$/;
export const INDENT_HEADING = /^indent (no|number)/;
/** "2024-25" in the consignee column: a year heading inside an indent, the consignee stays the one above. */
export const YEAR = /^(19|20)\d\d ?- ?\d{2,4}$/;
/** Small letters, digits and Hindi letters only. */
export const plain = (value: string) => value.toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').trim();
export const isHeading = (cells: string[]) => cells.some(cell => EQUIPMENT_HEADING.test(plain(cell)));

/**
 * Line of the column headings of any sheet; -1 = the sheet has none. It is the line with an equipment heading,
 * or else the first line (of 30) that is about as full as the others and has no numbers.
 */
export function headingLine(lines: string[][]): number {
  const known = lines.findIndex(isHeading);
  if (known >= 0) return known;
  const top = lines.slice(0, 30);
  const filled = top.map(cells => cells.filter(Boolean).length);
  const line = filled.findIndex(count => count > 0 && count >= Math.max(...filled) * 0.6);
  return line >= 0 && top[line].every(cell => !/^[-\d.,/ ]+$/.test(cell)) ? line : -1;
}

/**
 * The lines with the indent's own cells (Sno., Indent No., Date, Consignee...) repeated on all its rows, for the filters:
 * the Excel has them only on the first row of an indent. They are the columns before the equipment name.
 */
function fillIndents({ lines }: ExcelSheet): string[][] {
  const heading = headingLine(lines);
  const names = (lines[heading] ?? []).map(plain);
  const indent = names.findIndex(name => INDENT_HEADING.test(name));
  const equipment = names.findIndex(name => EQUIPMENT_HEADING.test(name));
  if (indent < 0 || equipment < 0) return lines;
  let above: string[] = [];
  return lines.map((cells, line) => {
    if (line <= heading || isHeading(cells)) return cells;
    if (cells[indent]) above = [];
    const filled = [...cells];
    for (let c = 0; c < equipment; c++) {
      if (!cells[c] || YEAR.test(cells[c]) && above[c]) filled[c] = above[c] ?? cells[c] ?? '';
    }
    above = filled.slice(0, equipment);
    return filled;
  });
}

/** Name of a column: its heading, or "Column A". */
export function columnName(sheet: ExcelSheet, column: number, heading = headingLine(sheet.lines)): string {
  return sheet.lines[heading]?.[column] || `Column ${XLSX.utils.encode_col(sheet.firstColumn + column)}`;
}

/** sessionStorage: the open sheet, page and column filters, for a page refresh. */
export const PLACE_KEY = 'excelCheckPlace';

/** The uploaded Excel as it is, sheet by sheet; the searched cells are marked and can be visited one by one. */
@Component({
  selector: 'app-excel-view',
  standalone: true,
  imports: [CommonModule, MatPaginatorModule],
  templateUrl: './excel-view.component.html',
  styleUrls: ['./excel-view.component.css'],
})
export class ExcelViewComponent implements OnChanges {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  @Input() sheets: ExcelSheet[] = [];
  @Input() words: string[] = [];
  /** Excel row numbers to show, by sheet name; null = all rows. */
  @Input() only: Map<string, Set<number>> | null = null;
  /** A row to open, by sheet name and Excel row number. */
  @Input() target: { Sheet: string; Row: number } | null = null;

  readonly pageSize = 100;
  sheet = 0;
  page = 0;
  hits: Cell[] = [];
  /** Position in hits; -1 = none. */
  hit = -1;
  hitsInSheet: number[] = [];
  targetLine = -1;
  letters: string[] = [];
  rows: { line: number; cells: string[] }[] = [];
  /** Lines to show of every sheet. */
  shown: number[][] = [];
  /** Column filters of every sheet: the values to show by column. */
  filters: Map<number, Set<string>>[] = [];
  /** The open filter list of a column. */
  menu: FilterMenu | null = null;
  /** The list shows at most this many values; the search finds the others. */
  readonly menuSize = 300;
  /** The lines of every sheet for the filters, see fillIndents. */
  private filled: string[][][] = [];
  /** Line of the column headings of every sheet. */
  private headings: number[] = [];
  private hitKeys = new Set<string>();

  ngOnChanges(changes: SimpleChanges): void {
    const opening = changes['sheets']?.isFirstChange();
    let place: { sheet?: number; page?: number; filters?: [number, string[]][][] } = {};
    if (changes['sheets']) {
      if (opening) {
        try {
          place = JSON.parse(sessionStorage.getItem(PLACE_KEY) ?? '{}');
        } catch { /* start at the first sheet */ }
      }
      this.filled = this.sheets.map(fillIndents);
      this.headings = this.sheets.map(s => headingLine(s.lines));
      this.filters = this.sheets.map((_, i) => new Map((this.target ? [] : place.filters?.[i] ?? []).map(([column, values]) => [column, new Set(values)])));
      this.sheet = this.sheets[place.sheet ?? 0] ? place.sheet ?? 0 : 0;
    }
    if (changes['sheets'] || changes['only']) {
      this.menu = null;
      this.shown = this.sheets.map((_, sheet) => this.linesOf(sheet));
      this.open(this.shown[this.sheet].length ? this.sheet : Math.max(0, this.shown.findIndex(l => l.length)), place.page ?? 0);
    }
    this.search();
    if (opening && this.target) {
      const sheet = this.sheets.findIndex(s => s.name === this.target!.Sheet);
      const line = this.target.Row - this.sheets[sheet].firstRow;
      this.goTo({ sheet, line, column: 0 });
      this.targetLine = line;
    }
  }

  open(sheet: number, page = 0): void {
    const { lines, firstColumn } = this.sheets[sheet];
    this.sheet = sheet;
    this.page = page * this.pageSize < this.shown[sheet].length ? page : 0;
    this.targetLine = -1;
    this.rows = this.shown[sheet].slice(this.page * this.pageSize, (this.page + 1) * this.pageSize).map(line => ({ line, cells: lines[line] }));
    const width = lines.reduce((max, line) => Math.max(max, line.length), 0);
    this.letters = Array.from({ length: width }, (_, i) => XLSX.utils.encode_col(firstColumn + i));
    try {
      const filters = this.filters.map(f => [...f].map(([column, values]) => [column, [...values]]));
      sessionStorage.setItem(PLACE_KEY, JSON.stringify({ sheet, page: this.page, filters }));
    } catch { /* storage is full: only the refresh forgets the place */ }
    const wrap = this.host.nativeElement.querySelector('.xl-wrap');
    if (wrap) wrap.scrollTop = 0;
  }

  /** The heading text of a column. */
  heading(column: number): string {
    return this.sheets[this.sheet].lines[this.headings[this.sheet]]?.[column] ?? '';
  }

  /** Lines of a sheet that pass the filters; the lines up to the heading always stay. */
  private linesOf(sheet: number, exceptColumn = -1): number[] {
    const { name, firstRow, lines } = this.sheets[sheet];
    const filters = [...this.filters[sheet]].filter(([column]) => column !== exceptColumn);
    const rows = this.only?.get(name);
    return lines.map((_, line) => line).filter(line =>
      (!this.only || rows?.has(firstRow + line)) && (line <= this.headings[sheet] || filters.every(([column, values]) => values.has(this.filled[sheet][line][column] ?? ''))));
  }

  /** The filter list of a column, as in Excel: the values that the other filters leave. */
  openMenu(column: number, button: HTMLElement): void {
    const counts = new Map<string, number>();
    for (const line of this.linesOf(this.sheet, column)) {
      if (line <= this.headings[this.sheet]) continue;
      const value = this.filled[this.sheet][line][column] ?? '';
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    const values = [...counts].map(([value, count]) => ({ value, count }))
      .sort((a, b) => Number(!a.value) - Number(!b.value) || a.value.localeCompare(b.value, undefined, { numeric: true }));
    const chosen = this.filters[this.sheet].get(column);
    const host = this.host.nativeElement.getBoundingClientRect();
    const place = button.getBoundingClientRect();
    this.menu = {
      column, values, found: values, search: '',
      ticked: new Set(values.map(v => v.value).filter(v => !chosen || chosen.has(v))),
      left: Math.max(0, Math.min(place.left - host.left, host.width - 290)), top: place.bottom - host.top + 4,
    };
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('.xl-menu input')?.focus());
  }

  searchMenu(event: Event): void {
    const menu = this.menu!;
    menu.search = (event.target as HTMLInputElement).value;
    const words = searchWords(menu.search);
    menu.found = menu.values.filter(({ value }) => matchText(words, value));
    // As in Excel: a search ticks what it finds.
    menu.ticked = new Set(menu.found.map(v => v.value));
  }

  tick(value: string): void {
    const { ticked } = this.menu!;
    if (!ticked.delete(value)) ticked.add(value);
  }

  tickAll(): void {
    const menu = this.menu!;
    menu.ticked = new Set(menu.ticked.size === menu.found.length ? [] : menu.found.map(v => v.value));
  }

  applyMenu(): void {
    const { column, values, ticked } = this.menu!;
    if (!ticked.size) return;
    if (ticked.size === values.length) this.filters[this.sheet].delete(column);
    else this.filters[this.sheet].set(column, ticked);
    this.filtersChanged();
  }

  clearColumn(column: number): void {
    this.filters[this.sheet].delete(column);
    this.filtersChanged();
  }

  clearColumns(): void {
    this.filters[this.sheet].clear();
    this.filtersChanged();
  }

  /** The filters of all sheets. */
  clearAllColumns(): void {
    this.filters.forEach(f => f.clear());
    this.shown = this.sheets.map((_, sheet) => this.linesOf(sheet));
    this.filtersChanged();
  }

  private filtersChanged(): void {
    this.menu = null;
    this.shown[this.sheet] = this.linesOf(this.sheet);
    this.open(this.sheet);
    this.search();
  }

  isHit(line: number, column: number): boolean {
    return this.hitKeys.has(`${this.sheet}:${line}:${column}`);
  }

  isCurrent(line: number, column: number): boolean {
    const cell = this.hits[this.hit];
    return !!cell && cell.sheet === this.sheet && cell.line === line && cell.column === column;
  }

  /** The next (1) or previous (-1) searched cell, through all sheets. */
  step(by: number): void {
    if (!this.hits.length) return;
    this.hit = (this.hit + by + this.hits.length) % this.hits.length;
    this.goTo(this.hits[this.hit]);
  }

  /** Opens a sheet at its first searched cell. */
  openSheet(sheet: number): void {
    const hit = this.hits.findIndex(h => h.sheet === sheet);
    if (hit < 0) {
      this.open(sheet);
      return;
    }
    this.hit = hit;
    this.goTo(this.hits[hit]);
  }

  private search(): void {
    this.hit = -1;
    this.hits = [];
    if (this.words.length) {
      const inCell = (loose: boolean) => {
        const known = new Map<string, boolean>(); // the same text is in many cells
        return this.findCells(value => {
          if (!known.has(value)) known.set(value, matchText(this.words, value, loose) > 0);
          return known.get(value)!;
        });
      };
      // All words in one cell; or else in different cells of one row; or else with a wrong letter in a short word.
      this.hits = inCell(false);
      if (!this.hits.length && this.words.length > 1) {
        this.hits = this.findCells(value => this.words.some(w => matchText([w], value) > 0), cells => matchText(this.words, cells.join(' ')) > 0);
      }
      if (!this.hits.length) this.hits = inCell(true);
    }
    this.hitKeys = new Set(this.hits.map(h => `${h.sheet}:${h.line}:${h.column}`));
    this.hitsInSheet = this.sheets.map((_, i) => this.hits.filter(h => h.sheet === i).length);
    if (this.hits.length) this.openSheet(this.hitsInSheet[this.sheet] ? this.sheet : this.hits[0].sheet);
  }

  private findCells(cellFits: (value: string) => boolean, rowFits: (cells: string[]) => boolean = () => true): Cell[] {
    const found: Cell[] = [];
    this.sheets.forEach((s, sheet) => this.shown[sheet].forEach(line => {
      if (!rowFits(this.filled[sheet][line])) return;
      s.lines[line].forEach((value, column) => {
        if (value && cellFits(value)) found.push({ sheet, line, column });
      });
    }));
    return found;
  }

  private goTo(cell: Cell): void {
    const page = Math.floor(this.shown[cell.sheet].indexOf(cell.line) / this.pageSize);
    if (cell.sheet !== this.sheet || page !== this.page) this.open(cell.sheet, page);
    this.targetLine = -1;
    setTimeout(() => {
      const row = this.host.nativeElement.querySelectorAll('tbody tr')[this.rows.findIndex(r => r.line === cell.line)];
      row?.children[cell.column + 1]?.scrollIntoView({ block: 'center', inline: 'center' });
    });
  }
}
