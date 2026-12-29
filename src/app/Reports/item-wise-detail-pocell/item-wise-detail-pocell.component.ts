import { CommonModule } from '@angular/common';
import { Component, ChangeDetectorRef, ViewChild } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { ToastrService } from 'ngx-toastr';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/service/api.service';
import { CollapseModule } from 'src/app/collapse';
import { MatTableExporterDirective, MatTableExporterModule } from 'mat-table-exporter';
import { MaterialModule } from 'src/app/material-module';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatRadioModule } from '@angular/material/radio';
import { Router } from '@angular/router';
import { ItemWiseDetailDTO } from 'src/app/Model/models';
import { SupplierPageSkeletonComponent } from '../../component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { Subscription } from 'rxjs';
import { connectSort, latestFirst } from '../report-grid';

@Component({
  selector: 'app-item-wise-detail-pocell',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    NgSelectModule,
    MaterialModule,
    MatSortModule,
    MatPaginatorModule,
    MatTableModule,
    MatTableExporterModule,
    MatRadioModule,
    CollapseModule,
    NgbCollapseModule,
    SupplierPageSkeletonComponent,
  ],
  templateUrl: './item-wise-detail-pocell.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './item-wise-detail-pocell.component.css'
  ],
})
export class ItemWiseDetailPOCellComponent {
  itemList: any[] = [];
  selectedItem: any = null;
  reportData: ItemWiseDetailDTO[] = [];
  dataSource = new MatTableDataSource<ItemWiseDetailDTO>([]);
  loading: boolean = false;

  // The grid is created after loading, so these connect when it appears.
  @ViewChild('paginator') set paginator(value: MatPaginator | undefined) { this.dataSource.paginator = value ?? null; }
  @ViewChild('exporter') exporter?: MatTableExporterDirective;
  @ViewChild('sort') set sort(value: MatSort | undefined) { connectSort(this.dataSource, value); }

  displayedColumns: string[] = [
    'sno',
    'tender_no',
    'year',
    'po_no',
    'po_date',
    'facility_aut_name',
    'item_code_as_per_tender',
    'item_name',
    'Supplier',
    'POQTY',
    'Supplyqty',
    'receiptQTY',
    'insqty',
    'potype',
    'balanceToDispatch',
    'BalToReceipt',
    'BalToInstall',
  ];

  constructor(
    private api: ApiService,
    public toastr: ToastrService,
    private cdr: ChangeDetectorRef,
    private router: Router,
  ) {}

  ngOnInit() {
    this.loadItems();
    this.loadData();
  }

  loadItems() {
    const directorateId = 5;
    this.api.get(`Reports/items/${directorateId}`).subscribe({
      next: (res: any) => {
        this.itemList = res || [];
      },
      error: (err: any) => console.error(err),
    });
  }

  private request?: Subscription;

  loadData() {
    this.loading = true;
    this.request?.unsubscribe(); // a newer filter replaces the running request
    this.request = this.api.get(`Reports/itemwisedetail-pocell?itemId=${this.selectedItem || 0}`).subscribe({
      next: (res: any) => {
        this.reportData = latestFirst(res, 'po_date').map(
          (item: ItemWiseDetailDTO, index: number) => ({
            ...item,
            sno: index + 1,
          }),
        );
        this.dataSource.data = this.reportData;
        this.cdr.detectChanges();
        this.loading = false;
      },
      error: (err: any) => {
        this.loading = false;
        console.error(err);
        this.toastr.error(err.error?.message || 'Failed to load data.');
      },
    });
  }

  navigateToPOQty(element: ItemWiseDetailDTO) {
    this.router.navigate(['/reports/item-wise-detail-poqty-pocell'], {
      queryParams: {
        finYrId: element.financial_year_id,
        itemCode: element.item_code_as_per_tender,
        POid: element.po_id,
      },
    });
  }

  applyTextFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  exportToExcel() {
    this.exporter?.exportTable('xlsx', {
      fileName: 'ItemWiseDetailPOCell',
      sheet: 'Data',
      Props: { Author: 'cgmsc' },
    });
  }
}
