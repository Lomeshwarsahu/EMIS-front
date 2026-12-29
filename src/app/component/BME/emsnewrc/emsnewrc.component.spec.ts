import { ComponentFixture, fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';
import { ApiService } from 'src/app/service/api.service';
import { EMSNEWRCComponent } from './emsnewrc.component';

describe('EMSNEWRCComponent', () => {
  let component: EMSNEWRCComponent;
  let fixture: ComponentFixture<EMSNEWRCComponent>;
  let items: any[];
  let ask: jasmine.Spy;
  let api: { get: jasmine.Spy; post2: jasmine.Spy; put: jasmine.Spy };

  const responses: Record<string, any> = {
    // API order (OrderDP desc): latest first.
    'GenerateNasti/Getyear': [
      { financial_year_id: 21, year: '2027-2028' },
      { financial_year_id: 20, year: '2026-2027' },
      { financial_year_id: 13, year: '2019-2020' },
    ],
    'GenerateNasti/GetCurrentYear': { financial_year_id: 20, year: '2026-2027' },
    'BME/GetTenderlist/20': [{ Tenderid: 5, Tenderno: '150/EQP' }],
    'BME/GetAcceptedSuppliersByTenderId/5': [{ sId: 7, sName: 'Sample supplier' }],
    'BME/GetTenderItemDetails/5/7/0': [{ ItemId: 9, ItemName: 'Repeater' }],
    'BME/GetTenderItemDetails/5/7/9': { ItemId: 9, BasicRate: 44000, Gst: 18 },
    'BME/GetRCreports': [{ AwardOfContractId: 84, ContractNumber: 'Cont/150/1/2026-2027', ContractDate: '29/12/2026',
      TenderId: 5, SupplierId: 7, Status: 'I' }],
    'BME/GetTaxlist': [{ TaxId: 1, Taxname: 'GST' }],
  };
  const text = () => (fixture.nativeElement as HTMLElement).textContent!;
  const has = (selector: string) => !!fixture.nativeElement.querySelector(selector);
  const settle = () => { fixture.detectChanges(); tick(); fixture.detectChanges(); };
  const popup = () => document.querySelector<HTMLElement>('mat-dialog-container');
  const saveButton = () => popup()!.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const openStatusPage = () => {
    spyOn(TestBed.inject(ActivatedRoute).snapshot.paramMap, 'get').and.returnValue('84');
    settle();
  };

  const generate = () => {
    component.GetSuppliersByTenderId({ Tenderid: 5, Tenderno: '150/EQP' });
    component.contractData = { FinancialYearId: 20, TenderId: 5, SupplierId: 7, ContractDate: '2026-12-29' };
    component.OnselectSupplierrlist({ sId: 7, sName: 'Sample supplier' });
    settle();
    component.onSubmit({ invalid: false, resetForm() {} });
    settle();
  };

  beforeEach(async () => {
    items = [];
    ask = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);
    api = {
      get: jasmine.createSpy('get').and.callFake((url: string) =>
        of(url.startsWith('BME/GetContractItemsByContractNo') ? items : responses[url] ?? [])),
      post2: jasmine.createSpy('post2').and.callFake((url: string) => {
        if (url === 'BME/AddContractItem') {
          items = [{ AwardOfContractId: 84, ContractItemId: 6, ItemId: 9, ItemName: 'Repeater', NoOfDaysForSupply: 30,
            BasicRate: 44000, TaxTypeId: 1, Percentage: 18, SingleUnitPrice: 51920, LicenceNumber: 'L1', Make: 'M',
            Model: '', SupplyCategory: 'Imported' }];
        }
        return of({ awardOfContractId: 84, contractNumber: 'Cont/150/1/2026-2027' });
      }),
      put: jasmine.createSpy('put').and.returnValue(of({})),
    };
    await TestBed.configureTestingModule({
      imports: [EMSNEWRCComponent],
      providers: [provideRouter([]), provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}) } } },
        { provide: ApiService, useValue: api },
        { provide: ToastrService, useValue: { success() {}, warning() {}, error() {} } },
        { provide: NgxSpinnerService, useValue: { show() {}, hide() {} } }],
    }).compileComponents();
    fixture = TestBed.createComponent(EMSNEWRCComponent);
    component = fixture.componentInstance;
  });

  it('lists the latest year first, selects the current one and loads its tenders', fakeAsync(() => {
    settle();
    expect(component.yearlist.map(y => y.financial_year_id)).toEqual([21, 20]);
    expect(component.contractData.FinancialYearId).toBe(20);
    expect(component.Tenderlist.length).toBe(1);
    expect(text()).not.toContain('Filter Contracts');
    expect(has('#equipments')).toBeFalse();
  }));

  it('lists suppliers with accepted rates, not suppliers that already have a contract', fakeAsync(() => {
    settle();
    component.GetSuppliersByTenderId({ Tenderid: 5, Tenderno: '150/EQP' });
    expect(component.Supplierrlist).toEqual([{ sId: 7, sName: 'Sample supplier' }]);
  }));

  it('returns to the dashboard only after the success animation has closed', fakeAsync(() => {
    settle();
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    let close!: (result: any) => void;
    ask.and.returnValue(new Promise(resolve => close = resolve));
    generate();
    expect(ask).toHaveBeenCalledOnceWith(jasmine.objectContaining({ backdrop: 'transparent', allowOutsideClick: false }));
    expect(navigate).withContext('animation still playing').not.toHaveBeenCalled();
    close({});
    settle();
    expect(navigate).toHaveBeenCalledOnceWith(['/contracts/dashboard']);
  }));

  it('opens the existing contract when the API reports a duplicate', fakeAsync(() => {
    settle();
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    api.post2.and.returnValue(throwError(() => ({ status: 409, error: { awardOfContractId: 77, message: 'exists' } })));
    generate();
    expect(navigate).toHaveBeenCalledWith(['/contracts/status', 77]);
  }));

  it('adds and edits items in a popup on the status page, then shows finalization', fakeAsync(() => {
    openStatusPage();
    expect(text()).toContain('No items added to this contract yet.');
    expect(has('#finalization')).toBeFalse();
    expect(popup()).toBeNull();

    expect(fixture.nativeElement.querySelectorAll('.add-btn').length).toBe(1);
    fixture.nativeElement.querySelector('.empty-items .add-btn').click();
    settle();
    expect(popup()).not.toBeNull();
    component.itemData.ItemId = 9;
    component.onSelectItem({ ItemId: 9 });
    expect(component.itemData).toEqual(jasmine.objectContaining({ BasicRate: 44000, Percentage: 18, SingleUnitPrice: 51920 }));
    Object.assign(component.itemData, { NoOfDaysForSupply: 30, TaxTypeId: 1, LicenceNumber: 'L1', Make: 'M' });
    settle();
    expect(saveButton().disabled).withContext('Model is optional').toBeFalse();
    saveButton().click();
    settle(); flush();
    expect(api.post2).toHaveBeenCalledWith('BME/AddContractItem', jasmine.objectContaining({ AwardOfContractId: 84, ItemId: 9 }));
    expect(ask).toHaveBeenCalledOnceWith(jasmine.objectContaining({ titleText: 'Item Added Successfully' }));
    expect(popup()).toBeNull();
    expect(text()).toContain('Repeater');
    expect(has('.empty-items')).toBeFalse();
    expect(has('mat-paginator')).toBeFalse();
    expect(has('.item-actions .add-btn')).toBeTrue();
    expect(has('#finalization')).toBeTrue();

    const sheet = component.buildItemSheet();
    expect(sheet['B2'].v).toBe('Cont/150/1/2026-2027');
    expect(sheet['!ref']).withContext('11 columns, no Action').toBe('A1:K10');
    expect(sheet['K9'].v).toBe('Category');
    expect(sheet['B10'].v).toBe('Repeater');
    expect(sheet['D10']).toEqual(jasmine.objectContaining({ t: 'n', v: 44000, z: '#,##0.00' }));

    component.editItem(component.dispatchData[0]);
    settle();
    component.itemData.DomesticImported = '0';
    settle();
    saveButton().click();
    settle(); flush();
    expect(api.put).toHaveBeenCalledWith('BME/UpdateContractItems',
      jasmine.objectContaining({ ContractItemId: 6, BasicRate: 44000, DomesticImported: '0' }));
    expect(popup()).toBeNull();

    component.addItem();
    settle();
    expect(component.itemData.ItemId).withContext('second item starts blank').toBeUndefined();
    expect(popup()!.textContent).toContain('Add Equipments');
    fixture.destroy(); flush();
  }));

  it('finalizes only after the user confirms', async () => {
    spyOn(TestBed.inject(ActivatedRoute).snapshot.paramMap, 'get').and.returnValue('84');
    fixture.detectChanges();
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    await component.onFinalizeRC({ invalid: false });
    expect((ask.calls.mostRecent().args[0] as any).text).toContain('from 29-12-2026 to 29-12-2028');
    expect(api.put).not.toHaveBeenCalled();

    ask.and.resolveTo({ isConfirmed: true } as any);
    await component.onFinalizeRC({ invalid: false });
    expect(api.put).toHaveBeenCalledOnceWith('BME/FinalizeContract',
      { AwardOfContractId: 84, ContractDuration: 24, ContractSignDate: '2026-12-29' });
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledWith(['/contracts/dashboard']);
  });

  it('keeps the popup open when saving fails', fakeAsync(() => {
    openStatusPage();
    api.post2.and.returnValue(throwError(() => ({ status: 500, error: {} })));
    component.addItem();
    settle();
    component.onSubmitItem1({ invalid: false });
    settle();
    expect(ask).withContext('no success message').not.toHaveBeenCalled();
    expect(popup()).not.toBeNull();
    fixture.destroy(); flush();
  }));
});
