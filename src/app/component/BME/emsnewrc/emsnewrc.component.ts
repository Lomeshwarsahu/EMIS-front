import { CommonModule, formatDate } from '@angular/common';
import { Component } from '@angular/core';
import { ChangeDetectorRef, OnDestroy, TemplateRef, ViewChild } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { NgSelectComponent, NgSelectModule } from '@ng-select/ng-select';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/service/api.service';
import { CollapseModule } from 'src/app/collapse';
import { NgForm } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MaterialModule } from 'src/app/material-module';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
declare var bootstrap: any;
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { MatOptionModule } from '@angular/material/core';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import Swal from 'sweetalert2';
import * as XLSX from 'xlsx';
import { showSuccess } from '../../../helper/success-popup';
import { DateInputDirective } from '../../../directives/date-input.directive';

@Component({
  selector: 'app-emsnewrc',
  standalone: true,
  imports: [DateInputDirective, 
    RouterLink,
    NgSelectModule,
    CommonModule,
    FormsModule,
    CollapseModule,
    NgbCollapseModule,
    ReactiveFormsModule,
    MatTabsModule,
    MaterialModule,
    MatSortModule,
    MatTableModule,
    MatDialogModule,
    MatSelectModule,
    MatOptionModule,
  ],
  templateUrl: './emsnewrc.component.html',
  styleUrl: './emsnewrc.component.css',
})
export class EMSNEWRCComponent implements OnDestroy {
  mappingForm!: FormGroup;
  showForm: boolean = true;
  showtable: boolean = true;
TenderItem:any;
Taxlist:any;
  yearlist: any[] = [];
  Tenderlist: any[] = [];
  Supplierrlist: any[] = [];
  yearId: any;
  statusvalue: any;
  suppId: any;
  Tenderno:any;
  dispatchData: any[] = [];
  dataSource!: MatTableDataSource<any>;
  @ViewChild('sort') sort!: MatSort;
  @ViewChild('itemDialog') itemDialog!: TemplateRef<unknown>;
  private itemDialogRef?: MatDialogRef<unknown>;
displayedColumns: string[] = [
  'sno',
  'ItemName',
  'NoOfDaysForSupply',
  'BasicRate',
  'TaxTypeName',
  'Percentage',
  'SingleUnitPrice',
  'LicenceNumber',
  'Make',
  'Model',
  'SupplyCategory',
  'actions' 
];
  selectedItems: number[] = [];
  status = [
    { value: 0, name: 'Domestic' },
    // { value: 'C', name: 'Completed' },
    { value: 'I', name: 'Imported' },
  ];
  supplierId:any;
  sName:any;
itemData: any = {
  AwardOfContractId: null, 
  ItemId: null,
  NoOfDaysForSupply: null,
  BasicRate: null,
  TaxTypeId: null,
  Percentage: null,
  SingleUnitPrice: null,
  LicenceNumber: '',
  Make: '',
  Model: '',
  DomesticImported: '0' 
};

  contractData: any = {
  FinancialYearId: null,
  TenderId: null,
  SupplierId: null,
  ContractDate: ''
};
isEditMode: boolean = false;
year:any;
  tenderId: any;
  awardOfContractId: any;
  contractNumber: any;
  constructor(
    private spinner: NgxSpinnerService,
    private api: ApiService,
    public toastr: ToastrService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute,
    private dialog: MatDialog,
  ) {
    this.dataSource = new MatTableDataSource<any>([]);
  }
  statusView = false;
  readOnly = false;
  statusError = '';
  /** Contract date shown in the summary card (dd/MM/yyyy). */
  summaryContractDate = '';

  ngOnInit() {
    const award = this.route.snapshot.paramMap.get('awardId');
    if (award === null) {
      this.Getyear();
      return;
    }

    this.statusView = true;
    const id = Number(award);
    if (!Number.isSafeInteger(id) || id <= 0) {
      this.statusError = 'Invalid contract ID.';
      return;
    }
    this.api.get('BME/GetRCreports', { params: { awardOfContractId: id } }).subscribe({
      next: (rows: any) => {
        const row = rows.find((r: any) => r.AwardOfContractId === id);
        if (!row?.ContractNumber || !['I', 'C'].includes(row.Status)) {
          this.statusError = 'Contract unavailable.';
          return;
        }
        this.readOnly = row.Status === 'C';
        this.awardOfContractId = id;
        this.contractNumber = row.ContractNumber;
        this.contractData = { ...row, ContractDate: row.ContractDate?.split('/').reverse().join('-') };
        this.summaryContractDate = row.ContractDate || '';
        // Same defaults as legacy EMSNEWRC: sign date, else contract date; duration, else 24 months.
        const startDate = row.ContractSignDate || row.ContractDate || '';
        this.finalizeData = {
          ContractSignDate: startDate ? startDate.split('/').reverse().join('-') : '',
          ContractDuration: Number(row.ContractDuration) > 0 ? Number(row.ContractDuration) : 24,
        };
        this.calculateEndDate();
        this.year = row.Year;
        this.Tenderno = row.TenderNo;
        this.sName = row.SupplierName;
        this.tenderId = row.TenderId;
        this.suppId = row.SupplierId;
        if (this.readOnly) {
          this.displayedColumns = this.displayedColumns.filter(key => key !== 'actions');
        } else {
          this.GetTaxlist();
          this.GetTenderItemDetails(this.tenderId, this.suppId, 0);
        }
        this.getContractItems();
      },
      error: () => this.statusError = 'Unable to load this contract.',
    });
  }
  // Suppliers with an accepted rate and items still without a contract (legacy SupplierNameTender).
  GetSuppliersByTenderId(event: any) {
    this.contractData.SupplierId = null;
    this.Supplierrlist = [];
    this.tenderId = event?.Tenderid;
    this.Tenderno = event?.Tenderno;
    if (!event) return;

    const tenderId = event.Tenderid;
    this.api.get(`BME/GetAcceptedSuppliersByTenderId/${tenderId}`).subscribe({
      next: (res: any) => {
        if (this.tenderId === tenderId) this.Supplierrlist = res;
      },
      error: () => this.toastr.error('Failed to load suppliers.', 'Error'),
    });
  }

  Getyear() {
    this.api.get('GenerateNasti/Getyear').subscribe({
      next: (res: any) => {
        // The API returns the latest year first; keep that order.
        this.yearlist = res.filter((y: any) => y.financial_year_id >= 14);
        this.selectCurrentYear();
      },
      error: () => this.toastr.error('Failed to load financial years.', 'Error'),
    });
  }

  /** Current financial year is selected on open, as in legacy EMSNEWRC. */
  private selectCurrentYear() {
    this.api.get('GenerateNasti/GetCurrentYear').subscribe({
      next: (res: any) => {
        const current = this.yearlist.find(y => y.financial_year_id === res?.financial_year_id);
        if (!current || this.contractData.FinancialYearId) return;
        this.contractData.FinancialYearId = current.financial_year_id;
        this.GetTenderlist(current);
      },
      error: () => {}, // the user can still pick a year
    });
  }

  GetTenderlist(event: any) {
    this.contractData.TenderId = null;
    this.Tenderlist = [];
    this.GetSuppliersByTenderId(null);
    this.yearId = event?.financial_year_id;
    this.year = event?.year;
    if (!event) return;

    const yearId = event.financial_year_id;
    this.api.get(`BME/GetTenderlist/${yearId}`).subscribe({
      next: (res: any) => {
        if (this.yearId === yearId) this.Tenderlist = res;
      },
      error: () => this.toastr.error('Failed to load tenders.', 'Error'),
    });
  }

  OnselectSupplierrlist(event: any) {
    this.suppId = event?.sId;
    this.sName = event?.sName;
  }
  Onselectstatus(event: any) {
    // debugger;
    this.statusvalue = event.value;
    console.log('staus', this.statusvalue);
  }

// https://localhost:7036/api/BME/GetTenderItemDetails/450/180/2441
 GetTenderItemDetails(tid:any,suid:any,selectedItemId:any) {
//  debugger
    this.api.get(`BME/GetTenderItemDetails/${tid}/${suid}/${selectedItemId}`).subscribe({
    // this.api.get(`BME/GetTenderItemDetails/${this.contractData.TenderId}/${this.contractData.SupplierId}/${selectedItemId}`).subscribe({
      next: (res: any) => {
        this.TenderItem = res;
        console.log('this.TenderItem',this.TenderItem)
      },
      error: (err: any) => {
        console.log('Error fetching mapped items:', err);
      },
    });
  }
  /** Fills basic rate, GST % and unit price from the accepted tender rate (legacy SetBasicGST). */
  onSelectItem(event: any) {
    this.itemData.BasicRate = null;
    this.itemData.Percentage = null;
    this.itemData.SingleUnitPrice = null;
    if (!event) return;

    const itemId = event.ItemId;
    this.api.get(`BME/GetTenderItemDetails/${this.tenderId}/${this.suppId}/${itemId}`).subscribe({
      next: (res: any) => {
        if (this.isEditMode || this.itemData.ItemId !== itemId) return;
        this.itemData.BasicRate = res.BasicRate;
        this.itemData.Percentage = res.Gst;
        this.calculateUnitPrice();
      },
      error: () => this.toastr.error('Failed to load the rate for this item.', 'Error'),
    });
  }

// https://localhost:7036/api/BME/GetTaxlist
   GetTaxlist() {
//  debugger

    this.api.get('BME/GetTaxlist').subscribe({
      next: (res: any) => {
       
        this.Taxlist = res;
        console.log(' this.Taxlist', this.Taxlist)
      },
      error: (err: any) => {
        console.log('Error fetching mapped items:', err);
      },
    });
  }

  // https://localhost:7036/api/BME/GetRCreports?financialYearId=14&tenderId=12&supplierId=0&status=0
getContractItems() {
  this.spinner.show();


  const encodedContractNo = encodeURIComponent(this.contractNumber);

  this.api.get(`BME/GetContractItemsByContractNo?contractNo=${encodedContractNo}`).subscribe({
    next: (res: any) => {
      this.showtable = false;
      this.dispatchData = res.filter((item: any) => item.AwardOfContractId === this.awardOfContractId)
        .map((item: any, index: number) => ({
        ...item,
        sno: index + 1,
      }));
      
      this.cdr.detectChanges();

      this.dataSource.data = this.dispatchData;
      this.dataSource.sort = this.sort;
      this.cdr.detectChanges();
      this.spinner.hide();
    },
    error: (err: any) => {
      this.spinner.hide();
      console.log('Error fetching items data:', err);
      this.toastr.error('Failed to load items.', 'Error');
    },
  });
}

  /** Contract details on top, then every item that matches the search, in the order shown (no Action column). */
  buildItemSheet(): XLSX.WorkSheet {
    const columns: [string, string, number][] = [ // key, heading, width
      ['', 'S.No', 14], ['ItemName', 'Item Name', 45], ['NoOfDaysForSupply', 'Supply Days', 12],
      ['BasicRate', 'Basic Rate (Rs.)', 17], ['TaxTypeName', 'Tax Type', 12], ['Percentage', 'Tax %', 8],
      ['SingleUnitPrice', 'Unit Price (Rs.)', 17], ['LicenceNumber', 'Licence No', 22], ['Make', 'Make', 20],
      ['Model', 'Model', 20], ['SupplyCategory', 'Category', 12],
    ];
    const items = this.dataSource.sortData(this.dataSource.filteredData.slice(), this.sort);
    const top = [
      ['Rate Contract Items'],
      ['Contract No.', this.contractNumber],
      ['Supplier', this.sName || '-'],
      ['Tender', this.Tenderno || '-'],
      ['Financial Year', this.year || '-'],
      ['Contract Date', this.showDate(this.summaryContractDate)],
      ['Status', this.readOnly ? 'Complete' : 'Incomplete'],
      [],
      columns.map(([, heading]) => heading),
    ];
    const sheet = XLSX.utils.aoa_to_sheet([
      ...top,
      ...items.map((item: any, index: number) => columns.map(([key]) => key ? item[key] ?? '' : index + 1)),
    ]);
    sheet['!cols'] = columns.map(([, , wch]) => ({ wch }));
    sheet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 3 } }];
    items.forEach((_: any, index: number) => {
      for (const c of [3, 6]) { // rates stay numbers, shown with two decimals
        const cell = sheet[XLSX.utils.encode_cell({ r: top.length + index, c })];
        if (cell?.t === 'n') cell.z = '#,##0.00';
      }
    });
    return sheet;
  }

  exportExcel() {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, this.buildItemSheet(), 'Contract Items');
    XLSX.writeFile(book, `Contract_Items_${String(this.contractNumber).replace(/[\\/:*?"<>|]+/g, '-')}.xlsx`);
  }

  applyTextFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

 



onSubmit(form: any): void {
  if (form.invalid) {
    this.toastr.warning('Please fill all required fields.', 'Warning');
    return;
  }

  this.spinner.show();

  const payload = {
    TenderId: Number(this.contractData.TenderId),
    SupplierId: Number(this.contractData.SupplierId),
    FinancialYearId: Number(this.contractData.FinancialYearId),
    ContractDate: this.contractData.ContractDate
  };

  // API Call
  this.api.post2('BME/GenerateContract', payload).subscribe({
    next: (response: any) => {
      this.spinner.hide();
      // The new contract is the first row there; its Incomplete link opens the item page.
      this.showSuccessThenDashboard(response.message || 'Contract Generated Successfully!');
    },
    error: (err: any) => {
      this.spinner.hide();
      console.error('API Error:', err);
      if (err.status === 409 && err.error?.awardOfContractId) {
        this.toastr.warning(err.error.message, 'Already saved');
        this.router.navigate(['/contracts/status', err.error.awardOfContractId]);
        return;
      }
      this.toastr.error(err.error?.message || 'Something went wrong.', 'Error');
    }
  });
}

onReset(form: any): void {
  form.resetForm();
  this.contractData = { FinancialYearId: null, TenderId: null, SupplierId: null, ContractDate: '' };
  this.GetTenderlist(null);
  this.selectCurrentYear();
}


calculateUnitPrice() {
  const basicRate = Number(this.itemData.BasicRate) || 0;
  const percentage = Number(this.itemData.Percentage) || 0;
  
  if (basicRate > 0) {
    const calculatedPrice = basicRate + (basicRate * percentage / 100);
    this.itemData.SingleUnitPrice = parseFloat(calculatedPrice.toFixed(2)); 
  } else {
    this.itemData.SingleUnitPrice = null;
  }
}
onSubmitItem(form: any): void {
  if (form.invalid) {
    this.toastr.warning('Please fill all required fields.', 'Warning');
    return;
  }

  this.spinner.show();

  const payload = {
    AwardOfContractId: Number(this.awardOfContractId), 
    ItemId: Number(this.itemData.ItemId),
    NoOfDaysForSupply: Number(this.itemData.NoOfDaysForSupply),
    BasicRate: Number(this.itemData.BasicRate),
    TaxTypeId: Number(this.itemData.TaxTypeId),
    Percentage: Number(this.itemData.Percentage),
    SingleUnitPrice: Number(this.itemData.SingleUnitPrice),
    LicenceNumber: this.itemData.LicenceNumber,
    Make: this.itemData.Make,
    Model: this.itemData.Model,
    DomesticImported: this.itemData.DomesticImported
  };

  // API Call
  this.api.post2('BME/AddContractItem', payload).subscribe({
    next: (response: any) => {
      this.spinner.hide();
      showSuccess('Item Added Successfully');
      this.itemDialogRef?.close();
      this.getContractItems();
      this.GetTenderItemDetails(this.tenderId, this.suppId, 0);
    },
    error: (err: any) => {
      this.spinner.hide();
      console.error('API Error:', err);
      this.toastr.error(err.error?.message || 'Something went wrong.', 'Error');
    }
  });
}


finalizeData: any = {
  ContractDuration: 24, 
  ContractSignDate: '' 
};

calculatedEndDate: Date | null = null; 

/** API dates are dd/MM/yyyy; the page shows dd-MM-yyyy like the date boxes. */
showDate(value?: string): string {
  return value ? value.replace(/\//g, '-') : '-';
}

calculateEndDate() {
  if (this.finalizeData.ContractSignDate && this.finalizeData.ContractDuration) {
    const startDate = new Date(this.finalizeData.ContractSignDate);
    const durationMonths = Number(this.finalizeData.ContractDuration);

    if (!isNaN(startDate.getTime()) && !isNaN(durationMonths)) {
      startDate.setMonth(startDate.getMonth() + durationMonths);
      this.calculatedEndDate = startDate;
    } else {
      this.calculatedEndDate = null;
    }
  } else {
    this.calculatedEndDate = null;
  }
}

async onFinalizeRC(form: any): Promise<void> {
  if (form.invalid) {
    this.toastr.warning('Please provide a valid Start Date and Duration.', 'Warning');
    return;
  }

  if (!this.awardOfContractId) {
    this.toastr.error('Contract ID is missing. Please generate the contract first.', 'Error');
    return;
  }

  const count = this.dataSource.data.length;
  const { isConfirmed } = await Swal.fire({
    title: 'Finalize this contract?',
    text: `${this.contractNumber} with ${count} item${count === 1 ? '' : 's'} will be valid from `
      + `${formatDate(this.finalizeData.ContractSignDate, 'dd-MM-yyyy', 'en-US')} to ${this.calculatedEndDate ? formatDate(this.calculatedEndDate, 'dd-MM-yyyy', 'en-US') : '-'}. `
      + 'You cannot add or edit items after this.',
    showCancelButton: true,
    confirmButtonText: 'Yes, Finalize',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#15803d',
    cancelButtonColor: '#64748b',
    reverseButtons: true,
    focusCancel: true,
    customClass: { cancelButton: 'rounded-pill' },
  });
  if (!isConfirmed) return;

  this.spinner.show();

  const payload = {
    AwardOfContractId: Number(this.awardOfContractId),
    ContractDuration: Number(this.finalizeData.ContractDuration),
    ContractSignDate: this.finalizeData.ContractSignDate 
  };

  this.api.put('BME/FinalizeContract', payload).subscribe({
    next: (res: any) => {
      this.spinner.hide();
      this.showSuccessThenDashboard(res.message || 'RC Finalized Successfully!');
    },
    error: (err: any) => {
      this.spinner.hide();
      console.error('API Error:', err);
      this.toastr.error(err.error?.message || 'Something went wrong.', 'Error');
    }
  });
}






addItem() {
  this.isEditMode = false;
  this.itemData = { DomesticImported: '0' };
  this.openItemDialog();
}

/** The popup is outside the page wrapper, so it needs Bootstrap's own dark theme. */
darkTheme = false;

/** The form is created on each open, so it never keeps values from the previous item. */
private openItemDialog() {
  this.darkTheme = document.documentElement.dataset['theme'] === 'dark';
  this.itemDialogRef = this.dialog.open(this.itemDialog, {
    width: '960px', maxWidth: '95vw', maxHeight: '90vh',
    disableClose: true, // an outside click must not lose typed data; Cancel closes it
    ariaLabelledBy: 'item-dialog-title',
  });
}

private destroyed = false;

/** The page changes only after the success animation has finished. */
private async showSuccessThenDashboard(message: string): Promise<void> {
  await showSuccess(message, true);
  if (!this.destroyed) this.router.navigate(['/contracts/dashboard']);
}

ngOnDestroy() {
  this.destroyed = true;
  this.itemDialogRef?.close();
}

editItem(rowData: any) {
  this.isEditMode = true;

  this.itemData = {
    ContractItemId: rowData.ContractItemId, 
    AwardOfContractId: rowData.AwardOfContractId,
    ItemId: rowData.ItemId,
    ItemName: rowData.ItemName,
    NoOfDaysForSupply: rowData.NoOfDaysForSupply,
    BasicRate: rowData.BasicRate,
    TaxTypeId: rowData.TaxTypeId,
    Percentage: rowData.Percentage,
    SingleUnitPrice: rowData.SingleUnitPrice,
    LicenceNumber: rowData.LicenceNumber,
    Make: rowData.Make,
    Model: rowData.Model,
    DomesticImported: rowData.SupplyCategory === 'Imported' ? '1' : '0' 
  };

  this.openItemDialog();
}

onUpdateContractItem(form: any): void {
  if (form.invalid) {
    this.toastr.warning('Please fill all required fields.', 'Warning');
    return;
  }

  this.spinner.show();

  const updatePayload = {
    ContractItemId: Number(this.itemData.ContractItemId),
    NoOfDaysForSupply: Number(this.itemData.NoOfDaysForSupply),
    BasicRate: Number(this.itemData.BasicRate),
    TaxTypeId: Number(this.itemData.TaxTypeId),
    Percentage: Number(this.itemData.Percentage),
    SingleUnitPrice: Number(this.itemData.SingleUnitPrice),
    LicenceNumber: this.itemData.LicenceNumber,
    Make: this.itemData.Make,
    Model: this.itemData.Model,
    DomesticImported: this.itemData.DomesticImported
  };

  // PUT API Call
  this.api.put('BME/UpdateContractItems', updatePayload).subscribe({
    next: (res: any) => {
      this.spinner.hide();
      showSuccess(res.message || 'Item Updated Successfully!');
      this.itemDialogRef?.close();
      this.getContractItems();
    },
    error: (err: any) => {
      this.spinner.hide();
      console.error('Update API Error:', err);
      this.toastr.error(err.error?.message || 'Failed to update item.', 'Error');
    }
  });
}

onSubmitItem1(form: any): void {
  if (this.isEditMode) {
    this.onUpdateContractItem(form);
  } else {
    this.onSubmitItem(form); 
  }
}

  // https://localhost:7036/api/BME/GenerateContract
  // {
  // "message": "Contract Generated Successfully",
  // "awardOfContractId": 671,
  // "contractNumber": "Cont/150/1/2021-2022"

  // https://localhost:7036/api/BME/GetTaxlist
  // {
  //   "TaxId": 1,
  //   "Taxname": "GST"
  // },
  // https://localhost:7036/api/BME/GetItemRateDetails/450/180/2441
  	
// Response body
// Download
// {
//   "ItemId": 2441,
//   "ItemName": "Repeater-EQP0018",
//   "BasicRate": 44000,
//   "Gst": 18,
//   "SupplierId": 180,
//   "TenderId": 450
// }

// https://localhost:7036/api/BME/GetTenderItemDetails/450/180/2441
// esponse body
// Download
// {
//   "ItemId": 2441,
//   "ItemName": "Repeater-EQP0018",
//   "BasicRate": 44000,
//   "Gst": 18,
//   "SupplierId": 180,
//   "TenderId": 450
// }


}
