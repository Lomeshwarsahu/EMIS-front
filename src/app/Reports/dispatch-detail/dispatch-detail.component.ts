import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { NgxSpinnerService } from 'ngx-spinner';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';
import { CollapseModule } from 'src/app/collapse';
import { MaterialModule } from 'src/app/material-module';
import { MatSortModule } from '@angular/material/sort';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { Router, ActivatedRoute } from '@angular/router';
import { ApiService } from 'src/app/service/api.service';
import { SupplierPageSkeletonComponent } from 'src/app/component/Suppliers/supplier-page-skeleton/supplier-page-skeleton.component';
import { PagedReport } from '../report-grid';

@Component({
  selector: 'app-dispatch-detail',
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
    CollapseModule,
    NgbCollapseModule,
    SupplierPageSkeletonComponent,
  ],
  templateUrl: './dispatch-detail.component.html',
  styleUrls: [
    '../../component/Suppliers/supplier-po-pages.shared.css',
    './dispatch-detail.component.css'
  ],
})
export class DispatchDetailComponent extends PagedReport implements OnInit {
  protected readonly endpoint = 'Reports/dispatch-detail';
  protected readonly fileName = 'DispatchDetail';
  Itemlist: any[] = [];
  Diectoratelist: any[] = [];
  Userlist: any[] = [];
  selectedItem: any;
  selectedDirectorate: any;
  selectedUser: any;
  expandedElement: any = null;

  parentColumns: string[] = [
    'sno', 'po_id', 'item_name', 'item_code', 'quantity',
    'consignee', 'location', 'unit_price', 'total_price', 'po_date'
  ];

  constructor(private api: ApiService) {
    super();
  }

  ngOnInit() {
    this.GetItems();
    this.GetDiectorate();
    this.loadData();
  }

  GetItems() {
    this.api.get(`Reports/GetItems`).subscribe({
      next: (res: any) => {
        this.Itemlist = res || [];
      },
      error: (err: any) => {
        console.error(err);
      },
    });
  }

  GetDiectorate() {
    this.api.get(`Reports/GetDiectorate`).subscribe({
      next: (res: any) => {
        this.Diectoratelist = res;
      },
      error: (err: any) => {
        console.error(err);
      },
    });
  }

  onDirectorateChange() {
    this.selectedUser = null;
    this.Userlist = [];
    if (this.selectedDirectorate) {
      this.api.get(`Reports/GetUsers?directorateId=${this.selectedDirectorate}`).subscribe({
        next: (res: any) => {
          this.Userlist = res || [];
        },
        error: (err: any) => {
          console.error(err);
        },
      });
    }
  }

  isExpanded = (_index: number, row: any) => row === this.expandedElement;

  toggleDetails(element: any) {
    this.expandedElement = this.expandedElement === element ? null : element;
    this.dataSource.data = [...this.dataSource.data]; // redraws the rows, so the detail row appears or goes
  }

  protected filters() {
    return {
      itemId: this.selectedItem || 0,
      directorateId: this.selectedDirectorate || 0,
      userId: this.selectedUser || 0,
    };
  }

  protected gridColumns() {
    return this.parentColumns;
  }

  protected override exportValue(row: any, column: string) {
    return column === 'po_id' ? row.po_no || row.po_id : row[column];
  }
}
