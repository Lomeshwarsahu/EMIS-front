import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';
import { CollapseModule } from 'src/app/collapse';
import { MaterialModule } from 'src/app/material-module';
import { MatSortModule } from '@angular/material/sort';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { MatOptionModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { MatRadioModule } from '@angular/material/radio';
import { SupplierPageSkeletonComponent } from '../../component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { DateInputDirective } from '../../directives/date-input.directive';
import { dateRange, PagedReport } from '../report-grid';

@Component({
  selector: 'app-equipment-tag-report',
  standalone: true,
  imports: [DateInputDirective, 
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    NgSelectModule,
    MaterialModule,
    MatSortModule,
    MatPaginatorModule,
    MatTableModule,
    CollapseModule,
    NgbCollapseModule,
    MatSelectModule,
    MatOptionModule,
    MatRadioModule,
    SupplierPageSkeletonComponent,
  ],
  templateUrl: './equipment-tag-report.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './equipment-tag-report.component.css'
  ],
})
export class EquipmentTagReportComponent extends PagedReport implements OnInit {
  protected readonly endpoint = 'Reports/equipment-tag-report';
  protected readonly fileName = 'EquipmentTagReport';
  fromDate: string = '';
  toDate: string = '';
  poType: string = 'All';

  displayedColumns: string[] = [
    'sno', 'district', 'location', 'itemName', 'itemCode',
    'make', 'modelNo', 'receiptDate', 'installationDate',
    'warrantyUpto', 'serialNo', 'isTagged'
  ];

  ngOnInit() {
    this.loadData();
  }

  protected filters() {
    // The API filters only when both dates are given; one blank box means no limit on that side.
    const range = this.fromDate || this.toDate ? dateRange(this.fromDate, this.toDate) : { fromDate: '', toDate: '' };
    return { poType: this.poType, ...range };
  }

  protected gridColumns() {
    return this.displayedColumns;
  }
}
