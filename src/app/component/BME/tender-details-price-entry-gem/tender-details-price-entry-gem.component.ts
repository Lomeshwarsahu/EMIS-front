import { CommonModule, Location } from '@angular/common';
import { Component } from '@angular/core';
import { ChangeDetectorRef, ViewChild } from '@angular/core';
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
import { MatTableExporterModule } from 'mat-table-exporter';
import { MaterialModule } from 'src/app/material-module';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { ActivatedRoute, Router } from '@angular/router';
declare var bootstrap: any;
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { MatOptionModule } from '@angular/material/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import {
  TenderLinkedItemDto,
  TenderSupplierParticipationDto,
} from 'src/app/Model/models';
import { animate, state, style, transition, trigger } from '@angular/animations';
import { DateInputDirective } from '../../../directives/date-input.directive';
import { PaperSaveButtonComponent } from '../../paper-save-button/paper-save-button.component';

@Component({
  selector: 'app-tender-details-price-entry-gem',
   standalone: true,
  imports: [PaperSaveButtonComponent, DateInputDirective, 
    NgSelectModule,
    CommonModule,
    FormsModule,
    CollapseModule,
    NgbCollapseModule,
    ReactiveFormsModule,
    MatTabsModule,
    MaterialModule,
    MatSortModule,
    MatPaginatorModule,
    MatTableModule,
    MatDialogModule,
    MatSelectModule,
    MatOptionModule,
    MatTableExporterModule,
  ],
  templateUrl: './tender-details-price-entry-gem.component.html',
  styleUrls: ['../../Suppliers/supplier-po-pages.shared.css', '../tender-subpage.shared.css', './tender-details-price-entry-gem.component.css'],
  animations: [
    trigger('detailExpand', [
      state('collapsed', style({ height: '0px', opacity: 0, padding: '0' })),
      state('expanded', style({ height: '*', opacity: 1 })),
      transition('expanded <=> collapsed', animate('250ms ease-in-out')),
    ])
  ],
})
export class TenderDetailsPriceEntryGEMComponent {

  //#region  lomesh
  TenderList: any[] = [];
  Eligiblitylist: any[] = [];
  selectedTenderId: any;
  show: boolean = false;
  selectedStatus: any;
  Remarks: any;
  IsEligibleB: any;
  expandedElement: any | null = null;
  tenderNo: string | null = null;
  TenderDetails: any = {};
  itemsDtails: any;
rejectdate:any;
  item_id: any;

  dispatchData: TenderSupplierParticipationDto[] = [];
  dataSource!: MatTableDataSource<TenderSupplierParticipationDto>;
  @ViewChild('paginator') paginator!: MatPaginator;
  @ViewChild('sort') sort!: MatSort;
  displayedColumns: string[] = [
    'sno',
    'ItemName',
    'ItemCodeAsPerTender',
    // 'rejectdate',
    'PriceDetails',
    // 'Action',
   
  ];
  constructor(
    private spinner: NgxSpinnerService,
    private api: ApiService,
    public toastr: ToastrService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute,
    private location: Location,
  ) {
    this.dataSource = new MatTableDataSource<TenderSupplierParticipationDto>(
      [],
    );
  }
  ngOnInit(): void {
    this.GetTenderList1();
    this.GetItemEligibility1();

    //  this.GETMASDOCUMENTTYPEList();
  }

  GetTenderList1() {
    this.spinner.show();
    // Legacy FillCovCTender(): tender_details_PriceEntry(Only).aspx -> Get_TendersStatus("3", "COVERC") (csid 3/4/5);
    // tender_details_PriceEntryGEM.aspx -> Get_TendersStatus("3", "GEM") (csid 2, GeM) = BME/GetTenderList1/4
    const coverC = this.route.snapshot.data['mode'] === 'COVERC';
    const url = coverC ? 'Tendercell/GetTendersStatus?stid=3&undOBClaim=COVERC' : 'BME/GetTenderList1/4';
    this.api.get(url).subscribe({
      next: (res: any) => {
        this.TenderList = coverC
          ? (res || []).map((t: any) => ({ Tenderid: t.TenderId, Tenderno: t.Name }))
          : res;
        this.spinner.hide();
        // console.log('Tenders Loaded:', this.TenderList);
      },
      error: (err: any) => {
        this.spinner.hide();
        console.error('Error:', err);
      },
    });
  }
  onTenderChange(values: any) {
  if (values && values.Tenderid) {
    this.show = true; // Set view visible condition
    this.fetchTenderDetails(values.Tenderid);
  }
}
  // onTenderChange(values: any) {
  //   // debugger;
  //   //  "Tenderid": 680,
  //   // "Tenderno": "GEM/2025/B/6375542 (FOR DH GPM) ,OpenDT-29/04/2026"
  //   const tid = values.Tenderid;
  //   this.fetchTenderDetails(tid);
  // }
  // https://localhost:7036/api/BME/GetTenderDetails/680
  fetchTenderDetails(tenderNo: any) {
    this.show = true;
    this.api.get(`BME/GetTenderDetails/${tenderNo}`).subscribe({
      next: (res: any) => {
        const data = Array.isArray(res) ? res[0] : res;
        if (data) {
          this.TenderDetails = {
            ...data,
            TenderDate: this.formatDate(data.TenderDate),
            EndDate: this.formatDate(data.CoverA),
CoverB:this.formatDate(data.CoverB),
  //           "CoverA": "26/11/2024",
  // "CoverB": "",
  // "CoverDemo": "",
  // "CoverC": ""
            // cover_a: this.formatDate(data.cover_a),
            // cover_b: this.formatDate(data.cover_b),
            // cover_c: this.formatDate(data.cover_c),
            // cover_Demo: this.formatDate(data.cover_Demo),
            // cover_Demo2: this.formatDate(data.cover_Demo2),
            // cover_Demo3: this.formatDate(data.cover_Demo3),
          };
          console.log('Final Mapped Data:', this.TenderDetails);
          this.GetLinkedItems(tenderNo);
        }
      },
      error: (err: any) => console.log('Error:', err),
    });
  }
  goBack() {
    this.location.back();
  }
  formatDate(dateStr: string) {
    if (!dateStr || dateStr.includes('-')) return dateStr;
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return '';
  }

  GetLinkedItems(tid: any) {
    // https://localhost:7036/api/BME/GetSupplierParticipationDetails/680/0
    // https://localhost:7036/api/BME/GetSupplierParticipationDetails/680/2
    this.expandedElement = null;
    // Legacy PopulatePriceFound(): COVERC lists only items with a bidder cleared in Cover B and demo; GeM lists the tender's items
    const url = this.isCoverC ? `BME/GetPriceEntryItems/${tid}` : `BME/GetSupplierParticipationDetails/${tid}/2`;
    try {
      this.spinner.show();
      this.api.get(url).subscribe(
        (res: any) => {
          this.dispatchData = res.map(
            (item: TenderSupplierParticipationDto, index: number) => ({
              ...item,
              ItemCodeAsPerTender: item.ItemCodeAsPerTender ?? item.ItemCode,
              sno: index + 1,
            }),
          );
          console.log('itemwisedetail=:', this.dispatchData);
          this.dataSource.data = this.dispatchData;
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort = this.sort;
          this.cdr.detectChanges();
          this.spinner.hide();
        },
        (error: { message: any }) => {
          this.spinner.hide();
          console.log('Error fetching data:', JSON.stringify(error.message));
          // alert(`Error fetching data: ${JSON.stringify(error.message)}`);
        },
      );
    } catch (err: any) {
      this.spinner.hide();

      console.log(err);
      // throw err;
    }
  }

  applyTextFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  GetItemEligibility1() {
    // https://localhost:7036/api/BME/GetEligiblity
    this.api.get(`BME/GetEligiblity`).subscribe({
      next: (res: any) => {
        this.Eligiblitylist = res;
        console.log('Final Mapped Data:', this.Eligiblitylist);
      },
      error: (err: any) => console.log('Error:', err),
    });
  }
  onStatusChange(item: any) {
    this.item_id = item.item_id;
    // console.log(item.item_id);
    // console.log(item.item_name);
  }

  updateRowStatus(element: any) {
    //  debugger;
    const data = localStorage.getItem('loginData');
    if (data) {
      const user = JSON.parse(data);
      var roleid = user.roleid;
      var user_id = user.user_id;
      // console.log(user.username);
      // console.log(user.roleid);
      // console.log(user.user_id);
    }

    if (element.IsEligibleB === 'N' && !element.Remark) {
      alert('Please Enter Rejection Remark');
      return;
    }

    const payload = {
      SchStatusDid: element.SchStatusDid,
      SchemeId: element.TenderId,
      Eligibility: this.IsEligibleB,
      Remarks: this.Remarks,
      RoleId: roleid,
      UserId: user_id,
    };

    this.api.post1('BME/UpdateEligibility', payload).subscribe({
      next: (res: any) => {
        // alert(res.message);
        this.toastr.success(res.message);
      },
      error: (err) => {
        alert(err.error?.message || 'Error updating status');
      },
    });
  }

  addItemToTender(element: any) {
    const supplierId = element.SupplierId;
    const tenderId = element.TenderId;
    const SchStatusDid = element.SchStatusDid;
    const SupplierName = element.SupplierName;
    this.router.navigate(['/TenderCoverAitems'], {
      queryParams: {
        sid: supplierId,
        tid: tenderId,
        ssdid: SchStatusDid,
        Sname: SupplierName,
      },
    });

  }

liveTenderPrices: any[] = []; 
isExpansionDetailRow = (i: number, row: any) => true; 
toggleDetails(element: any) {

  this.expandedElement = this.expandedElement === element ? null : element;
  
  if (this.expandedElement) {
  
    this.GetLiveTenderPriceDetails(element.TenderItemId); 
  }
}

GetLiveTenderPriceDetails(tenderItemId: any) {
  this.liveTenderPrices = [];
  this.bidSuppliers = [];
  this.resetPriceForm();
  this.loadPrices(tenderItemId);
  // Legacy ddlsupplier: only the bidders of this item
  this.api.get(`BME/GetPriceBidSuppliers/${tenderItemId}`).subscribe({
    next: (res: any) => {
      if (this.expandedElement?.TenderItemId === tenderItemId) this.bidSuppliers = res || [];
    },
    error: (err: any) => this.toastr.error(err?.error?.message || 'Failed to load suppliers'),
  });
}

private loadPrices(tenderItemId: any, showLoader = true, selectNext = false) {
  if (showLoader) this.spinner.show();
  this.api.get(`BME/GetLiveTenderPrice/${tenderItemId}`).subscribe({
    next: (res: any) => {
      this.spinner.hide();
      // Ignore a late answer for a row that is no longer open
      if (this.expandedElement?.TenderItemId !== tenderItemId) return;
      this.liveTenderPrices = res || [];
      // After an add: the next supplier without a price is ready in the add row
      if (selectNext && !this.form.TPriceId && !this.form.SupplierId) {
        this.form.SupplierId = this.availableSuppliers[0]?.SupplierId ?? null;
      }
    },
    error: (err: any) => {
      this.spinner.hide();
      this.toastr.error(err?.error?.message || 'Failed to load prices');
    },
  });
}

// Legacy gvBatches add / edit row. CMC and PDFs exist only on tender_details_PriceEntry (COVERC), not on the GeM page.
readonly gstOptions = [0, 5, 12, 18, 28];
readonly cmcYears = ['1st', '2nd', '3rd', '4th', '5th'];
bidSuppliers: any[] = [];
form: any = this.emptyForm();

get isCoverC() {
  return this.route.snapshot.data['mode'] === 'COVERC';
}

// Suppliers who already have a price for this item are not offered again
// (by name too: the supplier master can hold the same firm under two ids)
get availableSuppliers() {
  const key = (name: string) => (name || '').trim().toLowerCase();
  return this.bidSuppliers.filter(
    (s) => !this.liveTenderPrices.some((p) => p.SupplierId === s.SupplierId || key(p.SupplierName) === key(s.SupplierName)),
  );
}

private emptyForm() {
  return { TPriceId: 0, SupplierId: null, BasicRate: null, Gst: null, cmc: [null, null, null, null, null], reagentFile: null, accFile: null, saving: false };
}

resetPriceForm() {
  this.form = this.emptyForm();
}

// Legacy edit: supplier, rate and GST stay locked; only CMC and PDFs change
editPrice(p: any) {
  this.form = {
    ...this.emptyForm(),
    TPriceId: p.TPriceId,
    cmc: [p.Cmc1, p.Cmc2, p.Cmc3, p.Cmc4, p.Cmc5],
  };
}

onPriceFile(kind: 'reagentFile' | 'accFile', event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] || null;
  const problem = !file ? '' : !/\.pdf$/i.test(file.name) ? 'Please upload pdf file only.' : file.size > 3000000 ? "You can't upload a file of more than 3 MB." : '';
  if (problem) {
    this.toastr.warning(problem);
    input.value = '';
  }
  this.form[kind] = problem ? null : file;
}

savePrice(element: any, btn: PaperSaveButtonComponent) {
  const f = this.form;
  if (!f.TPriceId) {
    if (!f.SupplierId) return void this.toastr.warning('Select Supplier');
    if (!f.BasicRate || Number(f.BasicRate) <= 0) return void this.toastr.warning('Enter Basic Rate');
    if (f.Gst === null) return void this.toastr.warning('Select GST %');
  }
  if (f.cmc.some((v: any) => Number(v) < 0)) return void this.toastr.warning('CMC cannot be negative');

  const fd = new FormData();
  fd.append('TPriceId', String(f.TPriceId));
  fd.append('TenderItemId', String(element.TenderItemId));
  if (!f.TPriceId) {
    fd.append('SupplierId', String(f.SupplierId));
    fd.append('BasicRate', String(f.BasicRate));
    fd.append('Gst', String(f.Gst));
  }
  // Blank CMC year is saved as 0
  f.cmc.forEach((v: any, i: number) => fd.append(`Cmc${i + 1}`, String(Number(v))));
  if (f.reagentFile) fd.append('FileUploadReagent', f.reagentFile);
  if (f.accFile) fd.append('FileUploadAccessories', f.accFile);

  // The button itself shows "Saved" (paper plane) once the API has confirmed; the row is locked meanwhile
  f.saving = true;
  btn.run(this.api.post1('BME/SavePriceBid', fd)).then(
    () => {
      if (this.form === f) this.resetPriceForm();
      if (this.expandedElement === element) this.loadPrices(element.TenderItemId, false, !f.TPriceId);
    },
    (err: any) => {
      f.saving = false;
      this.toastr.error(err?.error?.message || 'Failed to save price');
    },
  );
}

// Accepting needs CMC years, negotiation price/date and PDFs; that form lives on the Price Accept page (legacy btnaccepted_Click).
Acepted(element:any){
  // COVERC tenders (csid 3/4/5) are listed on Price Accept / Reject, GeM (csid 2) on Gem-Price Entry Acceptance
  const target = this.route.snapshot.data['mode'] === 'COVERC' ? '/TenderItemsPriceAR' : '/TenderItemsPriceGEM';
  this.router.navigate([target], { queryParams: { tenderId: this.selectedTenderId } });
}
rejectItem(element: any) {
  // 1. Row se safely date pick karein
  const targetDate = element.rejectdate; 
  
  if (!targetDate) {
    this.toastr.warning("Please select a Rejection Date first!");
    return;
  }

  // 2. Safe Fallback Mapping (TenderItemId ya tender_item_id jo bhi backend se aaye)
  const targetItemId = element.TenderItemId || element.tender_item_id;

  if (!targetItemId) {
    this.toastr.error("Tender Item ID not found in this row!");
    return;
  }

  // 3. Payload allocation with explicit Number casting
  const payload = {
    TenderItemId: Number(targetItemId), // String to strict Integer typecast
    RejectDate: targetDate              // Format: "YYYY-MM-DD"
  };

  console.log('Sending Validated Payload to API:', payload);

  this.spinner.show();
  this.api.post1('BME/RejectTenderItem', payload).subscribe({
    next: (res: any) => {
      this.spinner.hide();
      this.toastr.success(res.message || "Item Rejected Successfully");
      
      // Dynamic grid reload operation
      if (this.selectedTenderId) {
        this.GetLinkedItems(this.selectedTenderId);
      }
    },
    error: (err) => {
      this.spinner.hide();
      console.error('Validation Failure:', err.error?.errors);
      this.toastr.error(err.error?.message || "Validation Error occurred on Server.");
    }
  });
}

  //#endregion
}




