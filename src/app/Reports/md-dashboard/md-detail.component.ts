import { CommonModule, formatDate, Location } from '@angular/common';
import { Component, HostListener, inject, Input, OnChanges, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgSelectModule } from '@ng-select/ng-select';
import { ToastrService } from 'ngx-toastr';
import { Subscription } from 'rxjs';
import { ApiService } from 'src/app/service/api.service';
import { MdColumn, MdListComponent } from './md-list.component';
import { isSimilar, searchWords } from './md-mark.pipe';

export type MdTab = 'indent' | 'tender' | 'po' | 'finance' | 'warranty';

/** What was clicked in the overview. */
export interface MdStart {
  directorateId?: number;
  itemId?: number;
  pending?: 'supply' | 'install' | 'payment';
}

interface MdPopup {
  title: string;
  heading: string;
  endpoint: string;
  fileName: string;
  columns: MdColumn[];
  query: Record<string, number>;
  amount?: number;
  poValue?: number;
}

interface TabConfig {
  title: string;
  group: string;
  allGroups: string;
  rows: MdColumn[];
}

const TABS: Record<MdTab, TabConfig> = {
  indent: {
    title: 'Indent', group: 'Consignee', allGroups: 'All Consignees',
    rows: [
      { key: 'DocNo', label: 'Indent No', type: 'link' }, { key: 'DocDate', label: 'Indent Date' }, { key: 'Directorate', label: 'Directorate' },
      { key: 'District', label: 'District' }, { key: 'Consignee', label: 'Consignee' }, { key: 'ItemCode', label: 'Item Code' },
      { key: 'ItemName', label: 'Equipment', type: 'set' }, { key: 'Qty', label: 'Indent Qty', type: 'number' }, { key: 'Rate', label: 'Est. Rate', type: 'rupees' },
      { key: 'Amount', label: 'Indent Amount', type: 'rupees' }, { key: 'PoQty', label: 'PO Qty', type: 'number' }, { key: 'PoValue', label: 'PO Amount', type: 'rupees' },
      { key: 'PoNo', label: 'PO No' }, { key: 'TenderNo', label: 'Tender No' },
    ],
  },
  tender: {
    title: 'Tender', group: 'Status', allGroups: 'All Statuses',
    rows: [
      { key: 'DocNo', label: 'Tender No', type: 'link' }, { key: 'DocDate', label: 'Tender Date' }, { key: 'Year', label: 'Year' },
      { key: 'Description', label: 'Description' }, { key: 'Status', label: 'Status' }, { key: 'CoverA', label: 'Cover A' },
      { key: 'CoverB', label: 'Cover B' }, { key: 'CoverC', label: 'Cover C' }, { key: 'Items', label: 'Equipments', type: 'number' },
      { key: 'Pos', label: 'POs', type: 'number' }, { key: 'PoValue', label: 'PO Value', type: 'rupees' },
    ],
  },
  po: {
    title: 'PO', group: 'Consignee', allGroups: 'All Consignees',
    rows: [
      { key: 'DocNo', label: 'PO No' }, { key: 'DocDate', label: 'PO Date' }, { key: 'Directorate', label: 'Directorate' },
      { key: 'TenderNo', label: 'Tender No' }, { key: 'Supplier', label: 'Supplier' }, { key: 'District', label: 'District' },
      { key: 'Consignee', label: 'Consignee' }, { key: 'ItemCode', label: 'Item Code' }, { key: 'ItemName', label: 'Equipment', type: 'set' },
      { key: 'Qty', label: 'PO Qty', type: 'number' }, { key: 'Supplied', label: 'Supplied Qty', type: 'number' },
      { key: 'Received', label: 'Received Qty', type: 'number' }, { key: 'Installed', label: 'Installed Qty', type: 'number' },
      { key: 'Value', label: 'Value', type: 'rupees' },
    ],
  },
  finance: {
    title: 'Finance', group: 'Supplier', allGroups: 'All Suppliers',
    rows: [
      { key: 'PaidOn', label: 'Paid On' }, { key: 'Supplier', label: 'Supplier' }, { key: 'PoNo', label: 'PO No' },
      { key: 'Directorate', label: 'Directorate' }, { key: 'TenderNo', label: 'Tender No' }, { key: 'ItemName', label: 'Equipment' },
      { key: 'DocNo', label: 'Sanction No' }, { key: 'DocDate', label: 'Sanction Date' }, { key: 'Bills', label: 'Bills', type: 'number' },
      { key: 'Gross', label: 'Gross', type: 'rupees' }, { key: 'Deductions', label: 'Deductions', type: 'rupees' },
      { key: 'AdminCharges', label: 'Admin Charges', type: 'rupees' }, { key: 'Cheque', label: 'Cheque Amount', type: 'rupees' },
      { key: 'ChequeNo', label: 'Cheque No' }, { key: 'PoValue', label: 'PO Value', type: 'rupees' },
      { key: 'Balance', label: 'PO Balance', type: 'rupees' },
    ],
  },
  warranty: {
    title: 'Equipment Warranty', group: 'Consignee', allGroups: 'All Consignees',
    rows: [
      { key: 'ItemName', label: 'Equipment' }, { key: 'ItemCode', label: 'Item Code' }, { key: 'District', label: 'District' },
      { key: 'Consignee', label: 'Consignee' }, { key: 'Qty', label: 'Qty', type: 'number' }, { key: 'Status', label: 'Warranty Status' },
      { key: 'DocDate', label: 'Warranty Upto' }, { key: 'Installed', label: 'Installed On' }, { key: 'Make', label: 'Make' },
      { key: 'Model', label: 'Model' }, { key: 'SerialNo', label: 'Serial No' }, { key: 'Supplier', label: 'Supplier' },
      { key: 'PoNo', label: 'PO No' }, { key: 'Source', label: 'Source' },
    ],
  },
};

/** One table of the MD Dashboard: filters on top and one list. */
@Component({
  selector: 'app-md-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, NgSelectModule, MdListComponent],
  templateUrl: './md-detail.component.html',
  styleUrls: ['../../component/Suppliers/supplier-po-pages.shared.css', './md-dashboard.component.css', './md-detail.component.css'],
})
export class MdDetailComponent implements OnInit, OnChanges, OnDestroy {
  @Input({ required: true }) tab: MdTab = 'indent';
  @Input({ required: true }) yearId = 0;
  @Input() start: MdStart = {};

  private readonly api = inject(ApiService);
  private readonly toastr = inject(ToastrService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private popupSub?: Subscription;
  private monthsSub?: Subscription;
  private groupsSub?: Subscription;

  config = TABS.indent;
  readonly pendingOptions = [
    { key: 'supply', label: 'Pending Supply' }, { key: 'install', label: 'Pending Installation' }, { key: 'payment', label: 'Pending Payment' },
  ];
  readonly warrantyOptions = ['In warranty', 'Expiring soon', 'Expired', 'No date'];
  warrantyStatus: { Status: string; Qty: number; Consignees: number }[] = [];
  items: { Id: number; Label: string }[] = [];
  itemId: number | null = null;
  private statusSub?: Subscription;
  /** Dropdown search: every word may be anywhere in the name, also with a similar spelling. */
  readonly hasWords = (term: string, option: any): boolean => {
    const label = String(option.label ?? option.Label ?? option.tender_no ?? '').toLowerCase();
    return searchWords(term).every(word => label.includes(word) || isSimilar(word, label));
  };
  directorates: any[] = [];
  tenders: any[] = [];
  months: { key: string; label: string }[] = [];
  groups: { id: number; label: string }[] = [];

  directorateId: number | null = null;
  tenderId: number | null = null;
  pending: string | null = null;
  month: string | null = null;
  groupId: number | null = null;
  /** A new object only when a filter changes, so the list reloads only then. */
  query: Record<string, string | number> = {};

  /** The popup title already has the number, date and directorate. */
  private readonly indentColumns = TABS.indent.rows.filter(c => !['DocNo', 'DocDate', 'Directorate'].includes(c.key));
  private readonly tenderColumns: MdColumn[] = [
    { key: 'ItemCode', label: 'Item Code' }, { key: 'ItemName', label: 'Equipment' }, { key: 'Qty', label: 'Tender Qty', type: 'number' },
    { key: 'PoQty', label: 'PO Qty', type: 'number' }, { key: 'PoValue', label: 'PO Value', type: 'rupees' },
  ];
  private readonly partColumns: MdColumn[] = [
    { key: 'Name', label: 'Item' }, { key: 'Qty', label: 'Qty', type: 'number' }, { key: 'BasicRate', label: 'Basic Rate', type: 'rupees' },
    { key: 'Gst', label: 'GST %', type: 'number' }, { key: 'Rate', label: 'Rate with GST', type: 'rupees' },
    { key: 'Value', label: 'Value', type: 'rupees' }, { key: 'PoNo', label: 'List from PO' },
  ];
  /** The last one is visible; closing it shows the one before. */
  popups: MdPopup[] = [];

  ngOnInit(): void {
    // Back in the browser closes the last popup.
    this.popupSub = this.route.queryParamMap.subscribe(params => {
      const open = Number(params.get('popup')) || 0;
      if (open < this.popups.length) this.popups = this.popups.slice(0, open);
    });
    if (this.tab === 'warranty') {
      this.api.get('MDDashboard/warranty/items').subscribe({
        next: (rows: any) => (this.items = rows ?? []),
        error: () => this.toastr.error('Failed to load equipments.'),
      });
      return;
    }
    this.api.get('Reports/GetTenders').subscribe({
      next: (rows: any) => (this.tenders = rows ?? []),
      error: () => this.toastr.error('Failed to load tenders.'),
    });
    this.api.get('MDDashboard/summary', { params: { yearId: 0 } }).subscribe({
      next: (res: any) => (this.directorates = res?.Directorates ?? []),
      error: () => this.toastr.error('Failed to load directorates.'),
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    this.config = TABS[this.tab];
    if (changes['start']) {
      this.directorateId = this.start.directorateId ?? null;
      this.pending = this.start.pending ?? null;
      this.itemId = this.start.itemId ?? null;
    }
    this.mainFilterChanged();
  }

  ngOnDestroy(): void {
    this.monthsSub?.unsubscribe();
    this.groupsSub?.unsubscribe();
    this.statusSub?.unsubscribe();
    this.popupSub?.unsubscribe();
  }

  /** Year, directorate, tender or pending changed: the month and consignee choices are loaded again. */
  mainFilterChanged(): void {
    this.month = null;
    this.groupId = null;
    this.loadMonths();
    this.loadGroups();
    this.search();
  }

  monthChanged(): void {
    this.loadGroups();
    this.search();
  }

  groupChanged(): void {
    this.loadMonths();
    this.search();
  }

  /** The popup shows the whole indent or tender, whatever the filters of the page are. */
  openPopup(row: any): void {
    const isTender = this.tab === 'tender';
    const popup: MdPopup = {
      title: isTender ? row.DocNo : `Indent ${row.DocNo}, ${row.DocDate} (${row.Directorate})`,
      heading: isTender ? 'Equipments' : 'Consignees and equipments',
      endpoint: isTender ? 'MDDashboard/tender/items' : 'MDDashboard/indent/rows',
      fileName: `MD_${this.config.title}_${row.DocId}`,
      columns: isTender ? this.tenderColumns : this.indentColumns,
      query: { docId: row.DocId },
    };
    if (!isTender) this.loadIndentTotal(popup);
    this.addPopup(popup);
  }

  /** Contents of a set, such as a nursing college kit. */
  openParts(row: any): void {
    this.addPopup({
      title: `${row.ItemName} (${row.ItemCode})`, heading: 'Items in one set', endpoint: 'MDDashboard/item-parts',
      fileName: `MD_Items_${row.ItemCode}`, columns: this.partColumns, query: { itemId: row.ItemId },
    });
  }

  private addPopup(popup: MdPopup): void {
    this.popups = [...this.popups, popup];
    this.router.navigate([], { relativeTo: this.route, queryParams: { popup: this.popups.length }, queryParamsHandling: 'merge' });
  }

  /** Without page the API returns every row of the indent. */
  private loadIndentTotal(popup: MdPopup): void {
    this.api.get(popup.endpoint, { params: popup.query }).subscribe({
      next: (rows: any) => {
        popup.amount = rows.reduce((sum: number, r: any) => sum + (r.Amount ?? 0), 0);
        popup.poValue = rows.reduce((sum: number, r: any) => sum + r.PoValue, 0);
      },
      error: () => this.toastr.error('Failed to load the indent amount.'),
    });
  }

  @HostListener('document:keydown.escape')
  closePopup(): void {
    if (this.popups.length) this.location.back();
  }

  private search(): void {
    this.query = { ...this.base(), month: this.month ?? '', groupId: this.groupId ?? 0 };
    if (this.tab === 'warranty') this.loadWarrantyStatus();
  }

  /** How many are in warranty or expired, for the chosen equipment and consignee. */
  private loadWarrantyStatus(): void {
    this.statusSub?.unsubscribe();
    this.statusSub = this.api.get('MDDashboard/warranty/status', { params: this.query }).subscribe({
      next: (rows: any) => (this.warrantyStatus = this.warrantyOptions.flatMap(s => (rows ?? []).filter((r: any) => r.Status === s))),
      error: () => this.toastr.error('Failed to load the warranty totals.'),
    });
  }

  private loadMonths(): void {
    this.monthsSub?.unsubscribe();
    this.monthsSub = this.api.get(`MDDashboard/${this.tab}/months`, { params: { ...this.base(), groupId: this.groupId ?? 0 } }).subscribe({
      next: (rows: any) => (this.months = (rows ?? []).filter((r: any) => r.Month).map((r: any) => ({
        key: r.Month, label: `${formatDate(r.Month + '-01', 'MMM yyyy', 'en-US')} (${r.Docs})`,
      }))),
      error: () => this.toastr.error('Failed to load months.'),
    });
  }

  private loadGroups(): void {
    this.groupsSub?.unsubscribe();
    this.groupsSub = this.api.get(`MDDashboard/${this.tab}/groups`, { params: { ...this.base(), month: this.month ?? '' } }).subscribe({
      next: (rows: any) => (this.groups = (rows ?? []).filter((r: any) => r.Id).map((r: any) => ({ id: r.Id, label: `${r.Name.trim()} (${r.Docs})` }))),
      error: () => this.toastr.error(`Failed to load the ${this.config.group} filter.`),
    });
  }

  private base(): Record<string, string | number> {
    return { yearId: this.yearId, directorateId: this.directorateId ?? 0, tenderId: this.tenderId ?? 0, pending: this.pending ?? '', itemId: this.itemId ?? 0 };
  }
}
