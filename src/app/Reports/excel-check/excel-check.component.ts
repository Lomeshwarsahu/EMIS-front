import { CommonModule } from '@angular/common';
import { Component, ElementRef, inject, OnDestroy, ViewChild } from '@angular/core';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { ToastrService } from 'ngx-toastr';
import * as XLSX from 'xlsx';
import { MdColumn } from '../md-dashboard/md-list.component';
import { MdMarkPipe, searchWords } from '../md-dashboard/md-mark.pipe';
import { matchText } from './excel-search';
import { columnName, EQUIPMENT_HEADING, ExcelSheet, ExcelViewComponent, headingLine, INDENT_HEADING, isHeading, plain, PLACE_KEY, YEAR } from './excel-view.component';

interface ExcelRow {
  Sheet: string;
  Row: number;
  IndentNo: string;
  Consignee: string;
  Equipment: string;
  Qty: string;
}

/** One equipment name with all its rows. */
interface ExcelGroup {
  Equipment: string;
  Times: number;
  TotalQty: number;
  ConsigneeCount: number;
  /** Names, with "× n" when a consignee has the equipment in n rows. */
  Consignees: string;
  Where: string;
  rows: ExcelRow[];
}

type FilterKey = 'Equipment' | 'Sheet' | 'Consignee' | 'IndentNo';

const noFilters = (): Record<FilterKey, string> => ({ Equipment: '', Sheet: '', Consignee: '', IndentNo: '' });

const HEADINGS: [keyof ExcelRow, RegExp][] = [
  ['Qty', /\b(qty|quantity)\b|मात्रा/],
  ['Consignee', /consignee/],
  ['IndentNo', INDENT_HEADING],
];
const TOTAL_ROW = /^(grand |sub )?total\b|^round off|^rs\b/i;
/** nameColumn of the headings that EQUIPMENT_HEADING knows. */
const EQUIPMENT = 'equipment';
const MAX_MB = 20;
/** sessionStorage: the uploaded sheets and the open view, for a page refresh. Logout clears them. */
const FILE_KEY = 'excelCheckFile';
const VIEW_KEY = 'excelCheckView';

const text = (value: unknown) => String(value ?? '').replace(/\s+/g, ' ').trim();

/** A CSV has no letter coding of its own: UTF-8 when it is valid, for Hindi. */
function readBook(data: ArrayBuffer, name: string): XLSX.WorkBook {
  if (/\.csv$/i.test(name)) {
    try {
      return XLSX.read(new TextDecoder('utf-8', { fatal: true }).decode(data), { type: 'string', raw: true });
    } catch { /* an older coding: let the library read it */ }
  }
  return XLSX.read(data);
}

/** Every sheet as text, without the empty cells and lines at the end. */
export function readSheets(book: XLSX.WorkBook): ExcelSheet[] {
  const last = <T>(list: T[], filled: (value: T) => boolean) => {
    let end = list.length;
    while (end && !filled(list[end - 1])) end--;
    return list.slice(0, end);
  };
  return book.SheetNames.filter(name => book.Sheets[name]['!ref']).map(name => {
    const start = XLSX.utils.decode_range(book.Sheets[name]['!ref']!).s;
    const lines = XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[name], { header: 1, defval: '', blankrows: true, raw: false });
    return { name, firstRow: start.r + 1, firstColumn: start.c, lines: last(lines.map(line => last(Array.from(line, text), Boolean)), line => line.length > 0) };
  });
}

/** The columns that can be checked for repeats: every heading of the file, equipment names as one. */
function nameColumns(sheets: ExcelSheet[]): { value: string; label: string; texts: number }[] {
  const found = new Map<string, { value: string; label: string; texts: number }>();
  for (const sheet of sheets) {
    const heading = headingLine(sheet.lines);
    const width = sheet.lines.reduce((max, cells) => Math.max(max, cells.length), 0);
    for (let c = 0; c < width; c++) {
      const values = sheet.lines.slice(heading + 1).map(cells => cells[c]).filter(Boolean);
      if (!values.length) continue;
      const label = columnName(sheet, c, heading);
      const value = EQUIPMENT_HEADING.test(plain(label)) ? EQUIPMENT : plain(label) || label;
      const column = found.get(value) ?? { value, label, texts: 0 };
      column.texts += new Set(values.filter(v => /[a-z\u0900-\u097f]{3}/i.test(v))).size;
      found.set(value, column);
    }
  }
  return [...found.values()];
}

/** The column to start with: equipment, or else a name-like heading, or else the one with the most different texts. */
function likelyColumn(columns: { value: string; texts: number }[]): string {
  const best = (list: typeof columns) => list.reduce((a, b) => (b.texts > a.texts ? b : a)).value;
  for (const pattern of [/^equipment$/, /equipment|\bitems?\b|drug|medicine|product|material|particular|description/, /name/]) {
    const list = columns.filter(c => c.texts && pattern.test(c.value));
    if (list.length) return best(list);
  }
  return best(columns);
}

/** Rows of every sheet that has the chosen column. */
export function readRows(sheets: ExcelSheet[], nameColumn: string): ExcelRow[] {
  const result: ExcelRow[] = [];
  const isName = (heading: string) => (nameColumn === EQUIPMENT ? EQUIPMENT_HEADING.test(plain(heading)) : (plain(heading) || heading) === nameColumn);
  for (const sheet of sheets) {
    const { name, firstRow, lines } = sheet;
    let columns: Partial<Record<keyof ExcelRow, number>> | null = null;
    let indentNo = '';
    let consignee = '';
    const useHeadings = (headings: string[]) => {
      columns = { Equipment: headings.findIndex(isName) };
      for (const [key, pattern] of HEADINGS) {
        const index = headings.findIndex((h, i) => i !== columns!.Equipment && pattern.test(plain(h)));
        if (index >= 0) columns[key] = index;
      }
      indentNo = consignee = '';
    };
    const heading = headingLine(lines);
    if (heading < 0) {
      const names = Array.from({ length: lines.reduce((max, cells) => Math.max(max, cells.length), 0) }, (_, c) => columnName(sheet, c, heading));
      if (names.some(isName)) useHeadings(names);
    }
    lines.forEach((cells, i) => {
      if (i < heading) return;
      // Some sheets have a second heading further down, with other columns.
      if (heading >= 0 && cells.some(isName)) {
        useHeadings(cells);
        return;
      }
      if (!columns) return;
      const cell = (key: keyof ExcelRow) => (columns![key] === undefined ? '' : cells[columns![key]!] ?? '');
      // The indent number and consignee are written only on the first row of an indent.
      if (cell('IndentNo')) [indentNo, consignee] = [cell('IndentNo'), ''];
      if (cell('Consignee') && !YEAR.test(cell('Consignee'))) consignee = cell('Consignee');
      const equipment = cell('Equipment');
      if (!equipment || TOTAL_ROW.test(equipment)) return;
      result.push({ Sheet: name, Row: firstRow + i, IndentNo: indentNo, Consignee: consignee, Equipment: equipment, Qty: cell('Qty') });
    });
  }
  return result;
}

/** The same name in capital or small letters, or with other spaces and signs, is one equipment. Most repeated first. */
export function groupEquipment(rows: ExcelRow[]): ExcelGroup[] {
  const groups = new Map<string, ExcelRow[]>();
  for (const row of rows) {
    const key = plain(row.Equipment) || row.Equipment;
    const list = groups.get(key);
    if (list) list.push(row);
    else groups.set(key, [row]);
  }
  return [...groups.values()].map(list => {
    const sheets = new Map<string, number[]>();
    for (const row of list) sheets.set(row.Sheet, [...(sheets.get(row.Sheet) ?? []), row.Row]);
    const consignees = new Map<string, { name: string; times: number }>();
    for (const { Consignee: name } of list) {
      if (!name) continue;
      const known = consignees.get(plain(name));
      if (known) known.times++;
      else consignees.set(plain(name), { name, times: 1 });
    }
    return {
      Equipment: list[0].Equipment,
      Times: list.length,
      TotalQty: list.reduce((sum, row) => sum + (Number(row.Qty.replace(/,/g, '')) || 0), 0),
      ConsigneeCount: consignees.size,
      Consignees: [...consignees.values()].map(c => (c.times > 1 ? `${c.name} × ${c.times}` : c.name)).join(' | '),
      Where: [...sheets].map(([sheet, numbers]) => `${sheet}: ${numbers.join(', ')}`).join(' | '),
      rows: list,
    };
  }).sort((a, b) => b.Times - a.Times || a.Equipment.localeCompare(b.Equipment));
}

/** Upload any Excel and see how many times each equipment (or value of another column) is repeated in it. Works in the browser only: no API, no database. */
@Component({
  selector: 'app-excel-check',
  standalone: true,
  imports: [CommonModule, ExcelViewComponent, FormsModule, MatPaginatorModule, MatSortModule, MatTableModule, MdMarkPipe, NgSelectModule],
  templateUrl: './excel-check.component.html',
  styleUrls: ['../../component/Suppliers/supplier-po-pages.shared.css', '../md-dashboard/md-dashboard.component.css', '../md-dashboard/md-list.component.css', './excel-check.component.css'],
})
export class ExcelCheckComponent implements OnDestroy {
  private readonly toastr = inject(ToastrService);

  readonly groupColumns: MdColumn[] = [
    { key: 'Equipment', label: 'Equipment', type: 'link' }, { key: 'Times', label: 'Repeat Count', type: 'number' },
    { key: 'TotalQty', label: 'Total Qty', type: 'number' },
    { key: 'ConsigneeCount', label: 'Consignees', type: 'number' }, { key: 'Consignees', label: 'Consignee Names' }, { key: 'Where', label: 'Excel Rows (Sheet: Row No)' },
  ];
  readonly rowColumns: MdColumn[] = [
    { key: 'Sheet', label: 'Sheet' }, { key: 'Row', label: 'Excel Row', type: 'link' }, { key: 'IndentNo', label: 'Indent No' },
    { key: 'Consignee', label: 'Consignee' }, { key: 'Name', label: 'Equipment' }, { key: 'Qty', label: 'Qty' },
  ];
  private listShown = this.groupColumns;
  private rowsShown = this.rowColumns;
  nameLabel = 'Equipment';
  readonly dataSource = new MatTableDataSource<any>([]);
  readonly filterLabels: { key: FilterKey; label: string }[] = [
    { key: 'Equipment', label: 'All Equipments' }, { key: 'Sheet', label: 'All Sheets' }, { key: 'Consignee', label: 'All Consignees' }, { key: 'IndentNo', label: 'All Indents' },
  ];
  /** The column whose repeats are counted, and the columns to choose from. */
  nameColumn = '';
  /** The column that the page chose itself; clearing goes back to it. */
  defaultColumn = '';
  nameColumns: { value: string; label: string }[] = [];
  /** The chosen values, written as plain(); '' = all. */
  filters = noFilters();
  options: Record<FilterKey, { value: string; label: string }[]> = { Equipment: [], Sheet: [], Consignee: [], IndentNo: [] };
  /** Excel rows of the chosen filters, for the Excel view; null = no filter. */
  onlyRows: Map<string, Set<number>> | null = null;
  sheets: ExcelSheet[] = [];
  private rows: ExcelRow[] = [];
  groups: ExcelGroup[] = [];
  /** The groups that the search finds. */
  private found: ExcelGroup[] = [];
  /** 'Excel' shows the uploaded sheets, the others the list of equipments. */
  cards: { key: string; label: string; count: number; note: string; use: string }[] = [];
  card = 'Repeated';
  /** The equipment whose rows are shown; null = the list of equipments. */
  opened: ExcelGroup | null = null;
  /** The row to show in the Excel view. */
  target: ExcelRow | null = null;
  words: string[] = [];
  readonly noWords: string[] = [];
  listSearch = '';
  rowSearch = '';
  /** Typed but not searched yet; null = nothing. */
  private typed: string | null = null;
  private typing?: ReturnType<typeof setTimeout>;
  fileName = '';
  busy = false;
  private page = 0;
  private listPlace = { page: 0, scroll: 0 };

  @ViewChild(MatPaginator) set paginator(value: MatPaginator) {
    if (value) value.pageIndex = this.page;
    this.dataSource.paginator = value;
  }
  @ViewChild(MatSort) set sort(value: MatSort) {
    this.dataSource.sort = value;
  }
  @ViewChild(ExcelViewComponent) excelView?: ExcelViewComponent;
  @ViewChild('wrap') wrap?: ElementRef<HTMLElement>;

  constructor() {
    try {
      const file = JSON.parse(sessionStorage.getItem(FILE_KEY) ?? 'null');
      if (!file) return;
      const view = JSON.parse(sessionStorage.getItem(VIEW_KEY) ?? '{}');
      this.load(file.name, file.sheets, view.nameColumn);
      this.filters = { ...this.filters, ...view.filters };
      this.applyFilters();
      this.card = view.card ?? this.card;
      this.listSearch = view.listSearch ?? '';
      this.rowSearch = view.rowSearch ?? '';
      this.listPlace.page = view.listPage ?? 0;
      this.opened = this.groups.find(g => g.Equipment === view.opened) ?? null;
      this.refresh(view.page ?? 0);
    } catch {
      sessionStorage.removeItem(FILE_KEY);
    }
  }

  get columns(): MdColumn[] {
    return this.opened ? this.rowsShown : this.listShown;
  }

  get keys(): string[] {
    return this.columns.map(c => c.key);
  }

  async upload(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // the same file can be chosen again
    if (!file) return;
    if (!/\.(xlsx|xls|xlsm|xlsb|ods|csv)$/i.test(file.name)) {
      this.toastr.error('Choose an Excel file (.xlsx, .xls, .xlsm, .xlsb, .ods or .csv).');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      this.toastr.error(`The file is larger than ${MAX_MB} MB.`);
      return;
    }
    this.busy = true;
    try {
      const sheets = readSheets(readBook(await file.arrayBuffer(), file.name));
      if (!nameColumns(sheets).length) {
        this.toastr.error('This file has no data.');
        return;
      }
      this.takeTyped();
      this.load(file.name, sheets);
      sessionStorage.removeItem(PLACE_KEY);
      this.listSearch = '';
      this.choose('Repeated');
      try {
        sessionStorage.setItem(FILE_KEY, JSON.stringify({ name: file.name, sheets }));
      } catch {
        sessionStorage.removeItem(FILE_KEY);
        this.toastr.warning('This file is too large to stay open after a page refresh.');
      }
    } catch {
      this.toastr.error('This file could not be read.');
    } finally {
      this.busy = false;
    }
  }

  clearFile(): void {
    this.takeTyped();
    for (const key of [FILE_KEY, VIEW_KEY, PLACE_KEY]) sessionStorage.removeItem(key);
    this.fileName = this.listSearch = this.rowSearch = '';
    this.sheets = [];
    this.rows = [];
    this.groups = [];
    this.found = [];
    this.words = [];
    this.dataSource.data = [];
    this.card = 'Repeated';
    this.opened = this.target = this.onlyRows = null;
    this.filters = noFilters();
    this.page = 0;
  }

  private load(name: string, sheets: ExcelSheet[], nameColumn?: string): void {
    this.sheets = sheets;
    this.fileName = name;
    const columns = nameColumns(sheets);
    this.nameColumns = columns;
    this.defaultColumn = likelyColumn(columns);
    this.countBy(columns.some(c => c.value === nameColumn) ? nameColumn! : this.defaultColumn);
  }

  onNameColumn(nameColumn: string | null): void {
    this.countBy(nameColumn ?? this.defaultColumn);
    this.refresh();
  }

  private countBy(nameColumn: string): void {
    this.nameColumn = nameColumn;
    this.rows = readRows(this.sheets, nameColumn);
    const label = this.nameColumns.find(c => c.value === nameColumn)!.label;
    this.nameLabel = nameColumn === EQUIPMENT ? 'Equipment' : label;
    // Only the columns that this file has.
    const has = (key: 'Qty' | FilterKey) => this.rows.some(row => row[key]);
    const missing = [...(has('Qty') ? [] : ['Qty', 'TotalQty']), ...(has('Consignee') ? [] : ['Consignee', 'Consignees', 'ConsigneeCount']), ...(has('IndentNo') ? [] : ['IndentNo'])];
    const pick = (list: MdColumn[]) => list.filter(c => !missing.includes(c.key)).map(c => (c.label === 'Equipment' ? { ...c, label: this.nameLabel } : c));
    this.listShown = pick(this.groupColumns);
    this.rowsShown = pick(this.rowColumns);
    this.filters = noFilters();
    this.applyFilters();
  }

  onFilter(key: FilterKey, value: string | null): void {
    this.filters[key] = value ?? '';
    this.applyFilters();
    // An equipment that is not in the open card is shown under All.
    if (key === 'Equipment' && value && !this.groups.some(g => this.inCard(g, this.card))) this.card = 'All';
    this.refresh();
  }

  /** Every filter and the search, also the column filters of the full Excel. */
  clearFilters(): void {
    this.takeTyped();
    this.listSearch = '';
    this.target = null;
    this.countBy(this.defaultColumn); // clears the filters too
    if (this.excelView) this.excelView.clearAllColumns();
    else sessionStorage.removeItem(PLACE_KEY);
    this.refresh();
  }

  /** Search inside a dropdown: the words in any order, similar spelling too. */
  readonly hasWords = (term: string, option: { label: string }): boolean => {
    return matchText(searchWords(term), option.label) > 0;
  };

  get filtered(): boolean {
    return Object.values(this.filters).some(Boolean);
  }

  get changed(): boolean {
    return this.filtered || !!this.listSearch || this.nameColumn !== this.defaultColumn;
  }

  /** Counts only the chosen rows. Each dropdown offers what the other two leave. */
  private applyFilters(): void {
    const chosen = (row: ExcelRow, except?: FilterKey) =>
      this.filterLabels.every(({ key }) => key === except || !this.filters[key] || plain(row[key]) === this.filters[key]);
    for (const { key } of this.filterLabels) {
      const found = new Map<string, { value: string; label: string; times: number }>();
      for (const row of this.rows) {
        const value = plain(row[key]);
        if (!value || !chosen(row, key)) continue;
        const option = found.get(value);
        if (option) option.times++;
        else found.set(value, { value, label: row[key], times: 1 });
      }
      const list = [...found.values()].map(({ value, label, times }) => ({ value, label: `${label} (${times})` }));
      this.options[key] = key === 'Sheet' ? list : list.sort((a, b) => a.label.localeCompare(b.label));
    }
    const rows = this.rows.filter(row => chosen(row));
    this.groups = groupEquipment(rows);
    this.onlyRows = this.filtered ? this.rowNumbers(rows) : null;
  }

  /** Row numbers by sheet, with the heading rows of these sheets. */
  private rowNumbers(rows: ExcelRow[]): Map<string, Set<number>> {
    const result = new Map<string, Set<number>>();
    for (const row of rows) {
      if (!result.has(row.Sheet)) {
        const { firstRow, lines } = this.sheets.find(s => s.name === row.Sheet)!;
        result.set(row.Sheet, new Set(lines.flatMap((cells, i) => (isHeading(cells) ? [firstRow + i] : []))));
      }
      result.get(row.Sheet)!.add(row.Row);
    }
    return result;
  }

  private inCard(group: ExcelGroup, card: string): boolean {
    return card === 'All' || card === 'Excel' || (card === 'Repeated') === group.Times > 1;
  }

  choose(card: string): void {
    this.takeTyped();
    this.card = card;
    this.opened = null;
    this.target = null;
    this.refresh();
  }

  /** Searches the list, or the rows of the opened equipment, when the typing stops. */
  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    clearTimeout(this.typing);
    this.typed = value;
    this.typing = setTimeout(() => this.searchNow(), 300);
  }

  /** Enter: searches at once, or goes to the next found cell of the Excel view. */
  onEnter(): void {
    if (this.typed === null) this.excelView?.step(1);
    else this.searchNow();
  }

  private searchNow(): void {
    this.takeTyped();
    this.refresh();
  }

  private takeTyped(): void {
    clearTimeout(this.typing);
    if (this.typed === null) return;
    if (this.opened) this.rowSearch = this.typed;
    else this.listSearch = this.typed;
    this.typed = null;
  }

  ngOnDestroy(): void {
    clearTimeout(this.typing);
  }

  open(group: ExcelGroup): void {
    this.takeTyped();
    this.listPlace = { page: this.page, scroll: this.wrap?.nativeElement.scrollTop ?? 0 };
    this.opened = group;
    this.rowSearch = '';
    this.refresh();
  }

  /** Opens the uploaded Excel at this row. */
  showInExcel(row: ExcelRow): void {
    this.takeTyped();
    this.listSearch = '';
    this.choose('Excel');
    this.target = row;
  }

  /** Back to the same page and place of the list. */
  back(): void {
    this.takeTyped();
    this.opened = null;
    this.refresh(this.listPlace.page);
    setTimeout(() => this.wrap && (this.wrap.nativeElement.scrollTop = this.listPlace.scroll));
  }

  onPage(page: number): void {
    this.page = page;
    if (this.wrap) this.wrap.nativeElement.scrollTop = 0;
    this.saveView();
  }

  private refresh(page = 0): void {
    const listWords = searchWords(this.listSearch);
    this.found = this.searchGroups(listWords);
    const equipment = this.nameColumn === EQUIPMENT;
    const card = (key: string, label: string, use: string) => {
      const list = this.found.filter(g => this.inCard(g, key));
      const rows = list.reduce((sum, g) => sum + g.Times, 0).toLocaleString('en-IN');
      return { key, label, use, count: list.length, note: `${equipment ? 'equipments' : 'different values'} (${rows} Excel rows)` };
    };
    this.cards = [
      card('Repeated', 'Written 2 or More Times', 'To find repeated entries'),
      card('Once', 'Written Only 1 Time', 'To see entries with no repeat'),
      card('All', equipment ? 'Total Equipment List' : `Total List: ${this.nameLabel}`, 'To see every name and its repeat count'),
      { key: 'Excel', label: 'My Uploaded Excel', count: this.sheets.length, note: this.sheets.length === 1 ? 'sheet' : 'sheets', use: 'To see the original file' },
    ];
    this.words = this.opened ? searchWords(this.rowSearch) : listWords;
    if (this.dataSource.paginator) this.dataSource.paginator.pageIndex = page;
    this.dataSource.data = this.opened
      ? this.opened.rows.map(row => ({ ...row, Name: row.Equipment })).filter(row => matchText(this.words, Object.values(row).join(' ')))
      : this.found.filter(g => this.inCard(g, this.card));
    this.onPage(page);
  }

  /** The best first: the name itself, names with the words, names of similar spelling, then the consignees. */
  private searchGroups(words: string[]): ExcelGroup[] {
    if (!words.length) return this.groups;
    const typed = plain(words.join(' '));
    const search = (loose: boolean) => this.groups.map(group => {
      const name = plain(group.Equipment);
      const inName = matchText(words, group.Equipment, loose);
      if (inName > 1) return { group, rank: 10 + inName + (name === typed ? 9 : name.startsWith(typed) ? 3 : 0) };
      if (inName) return { group, rank: 5 };
      const inBoth = matchText(words, `${group.Equipment} ${group.Consignees}`, loose);
      return { group: inBoth ? this.foundConsigneesFirst(group, words) : group, rank: inBoth > 1 ? 4 : inBoth };
    }).filter(r => r.rank > 0);
    let result = search(false);
    if (!result.length) result = search(true);
    // Similar spelling in a consignee counts only when nothing better is found.
    if (result.some(r => r.rank > 1)) result = result.filter(r => r.rank > 1);
    return result.sort((a, b) => b.rank - a.rank).map(r => r.group); // equal ranks stay in the order of repeats
  }

  /** So that the found consignee is not hidden at the end of a long list. */
  private foundConsigneesFirst(group: ExcelGroup, words: string[]): ExcelGroup {
    const names = group.Consignees.split(' | ');
    const fits = (name: string) => words.filter(w => matchText([w], name)).length;
    return { ...group, Consignees: names.sort((a, b) => fits(b) - fits(a)).join(' | ') };
  }

  private saveView(): void {
    const { card, nameColumn, filters, listSearch, rowSearch, page } = this;
    try {
      sessionStorage.setItem(VIEW_KEY, JSON.stringify({ card, nameColumn, filters, listSearch, rowSearch, page, listPage: this.listPlace.page, opened: this.opened?.Equipment }));
    } catch { /* storage is full: only the refresh forgets the view */ }
  }

  exportToExcel(): void {
    const sheet = XLSX.utils.aoa_to_sheet([this.columns.map(c => c.label), ...this.dataSource.data.map(row => this.keys.map(k => row[k]))]);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'Data');
    XLSX.writeFile(book, `Excel_Check_${this.opened ? 'Rows' : this.card}.xlsx`);
  }
}
