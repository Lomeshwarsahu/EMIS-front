import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { ApiService } from 'src/app/service/api.service';
import { PoSummaryConsigneeHoComponent } from './po-summary-consignee-ho.component';

describe('PoSummaryConsigneeHoComponent', () => {
  let fixture: ComponentFixture<PoSummaryConsigneeHoComponent>;
  let component: PoSummaryConsigneeHoComponent;
  let calls: any[];
  const row = { outward_no: 'OUT-1', podate: '29/12/2026', name: 'Sample supplier', received_qty: 3, Install_qty: 2, Eqp_Type: 'Equipment' };
  const element = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    calls = [];
    const get = (url: string, options?: any) => {
      if (url === 'Reports/GetFinancialYear') return of([{ financial_year_id: 19, year: '2025-2026' }]);
      if (url === 'Reports/GetDiectorate') return of([{ facility_aut_id: 5, facility_aut_name: 'DHS' }]);
      calls.push(options.params);
      return of({ Items: [row], TotalCount: 120 });
    };
    await TestBed.configureTestingModule({
      imports: [PoSummaryConsigneeHoComponent],
      providers: [provideNoopAnimations(), { provide: ApiService, useValue: { get } },
        { provide: ToastrService, useValue: { error() {} } }],
    }).compileComponents();
    fixture = TestBed.createComponent(PoSummaryConsigneeHoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads one page at a time and applies filters without a Show button', () => {
    expect(calls).toEqual([jasmine.objectContaining({ page: 1, pageSize: 50, financialYearId: 0 })]);
    expect(element().querySelector('.show-btn')).toBeNull();
    expect(element().querySelector('mat-paginator')!.textContent).toContain('120');
    for (const value of ['OUT-1', '29/12/2026', 'Sample supplier', 'Equipment']) expect(element().textContent).toContain(value);

    element().querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')!.click();
    fixture.detectChanges();
    expect(calls[1]).toEqual(jasmine.objectContaining({ page: 2 }));
    expect(element().querySelector('td.mat-column-sno')!.textContent!.trim()).toBe('51');

    const year = element().querySelector<HTMLSelectElement>('select[name=selectedYear]')!;
    year.selectedIndex = 1;
    year.dispatchEvent(new Event('change'));
    expect(calls[2]).toEqual(jasmine.objectContaining({ page: 1, financialYearId: 19 }));

    element().querySelector<HTMLElement>('th.mat-column-name')!.click();
    expect(calls[3]).toEqual(jasmine.objectContaining({ page: 1, sortBy: 'name', sortDir: 'asc' }));
    expect(calls.length).toBe(4);
  });

  it('searches once after typing stops', fakeAsync(() => {
    const box = element().querySelector<HTMLInputElement>('.toolbar-search')!;
    for (const text of ['o', 'ou', 'out']) { box.value = text; box.dispatchEvent(new Event('input')); tick(100); }
    tick(400);
    expect(calls.length).toBe(2);
    expect(calls[1]).toEqual(jasmine.objectContaining({ search: 'out', page: 1 }));
  }));

  it('exports the same columns as the grid', () => {
    const sheet = component.buildSheet([row as any]);
    expect(sheet['B2'].v).toBe('OUT-1');
    expect(sheet['M2']).toEqual(jasmine.objectContaining({ t: 'n', v: 3 }));
    expect(sheet['O1'].v).toBe('Eqp Type');
  });
});
