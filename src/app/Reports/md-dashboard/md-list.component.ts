import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { PagedReport } from '../report-grid';
import { MdMarkPipe, searchWords } from './md-mark.pipe';

export interface MdColumn {
  key: string;
  label: string;
  /** link = click picks the row; set = click shows the contents, when the row has Parts */
  type?: 'number' | 'rupees' | 'link' | 'set';
}

/** One server-paged list of the MD Dashboard with its own search and Excel export (from PagedReport). */
@Component({
  selector: 'app-md-list',
  standalone: true,
  imports: [CommonModule, MatPaginatorModule, MatSortModule, MatTableModule, MdMarkPipe],
  templateUrl: './md-list.component.html',
  styleUrls: ['../../component/Suppliers/supplier-po-pages.shared.css', './md-dashboard.component.css', './md-list.component.css'],
})
export class MdListComponent extends PagedReport implements OnChanges {
  @Input({ required: true }) endpoint = '';
  @Input({ required: true }) fileName = '';
  @Input({ required: true }) heading = '';
  @Input({ required: true }) columns: MdColumn[] = [];
  @Input({ required: true }) query: Record<string, string | number> = {};
  @Output() readonly pick = new EventEmitter<any>();
  @Output() readonly parts = new EventEmitter<any>();

  keys: string[] = [];
  words: string[] = [];

  override onSearch(event: Event): void {
    this.words = searchWords((event.target as HTMLInputElement).value);
    super.onSearch(event);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['columns']) this.keys = ['sno', ...this.columns.map(c => c.key)];
    if (changes['endpoint'] || changes['query']) this.loadData();
  }

  protected filters(): Record<string, string | number> {
    return this.query;
  }

  protected gridColumns(): string[] {
    return this.keys;
  }
}
