import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MaterialModule } from 'src/app/material-module';
import { SupplierPageSkeletonComponent } from '../../component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { DateInputDirective } from '../../directives/date-input.directive';
import { dateRange, PagedReport } from '../report-grid';

@Component({
  selector: 'app-invoice-detail',
  standalone: true,
    imports: [DateInputDirective, CommonModule, FormsModule, MaterialModule, SupplierPageSkeletonComponent],
  templateUrl: './invoice-detail.component.html',
  styleUrls: ['../../component/Suppliers/supplier-po-pages.shared.css', './invoice-detail.component.css'],
})
export class InvoiceDetailComponent extends PagedReport implements OnInit {
  protected readonly endpoint = 'GMFI/GetSupplierDispatchReport';
  protected readonly fileName = 'InvoiceDetail';
  Fromdt = '';
  Todt = '';
  /** ID = by invoice date, ED = by supplier entry date. */
  poType = 'ID';
  displayedColumns: string[] = [
    'sno',
    'Hsncode',
    'PoQty',
    'ItemName',
    'LocationName',
    'Pono',
    'PoDate',
    'Name',
    'InvoiceGst',
    'InvoiceNo',
    'InvoiceDate',
    'TaxableValue',
    'Basicrate',
    'Percentage',
    'InvoiceAmount',
    'ChallanNo',
    'Challandate',
    'DispatchNo',
    'DispatchDate',
    'Supplyqty',
    'EwayBillno',
    'EwayBilldt',
    'Tcsvalue'
  ];

  ngOnInit() {
    this.loadData();
  }

  protected filters() {
    const { fromDate, toDate } = dateRange(this.Fromdt, this.Todt);
    return { poType: this.poType, startDate: fromDate, endDate: toDate };
  }

  protected gridColumns() {
    return this.displayedColumns;
  }
}
