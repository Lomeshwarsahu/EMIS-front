import { TestBed } from '@angular/core/testing';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ToastrService } from 'ngx-toastr';
import { of, Subject } from 'rxjs';
import { ApiService } from 'src/app/service/api.service';
import { EquipmentTagReportComponent } from './equipment-tag-report/equipment-tag-report.component';
import { PaymentReportComponent } from './payment-report/payment-report.component';
import { connectSort, dateRange, latestFirst } from './report-grid';

describe('report-grid helpers', () => {
  it('puts the newest date first and impossible or missing dates last', () => {
    const rows = [{ d: '24/12/2917' }, { d: '' }, { d: '01-02-2024' }, { d: '2025-09-03T00:00:00' }, { d: '31/12/2024' }];
    expect(latestFirst(rows, 'd').map((r: any) => r.d)).toEqual(['2025-09-03T00:00:00', '31/12/2024', '01-02-2024', '24/12/2917', '']);
    expect(latestFirst(null, 'd')).toEqual([]);
  });

  it('sends the whole period when the dates are blank', () => {
    expect(dateRange('', '').fromDate).toBe('2000-01-01');
    expect(dateRange('', '').toDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(dateRange('2025-01-02', '2025-03-04')).toEqual({ fromDate: '2025-01-02', toDate: '2025-03-04' });
  });

  it('sorts date text by date', () => {
    const source = new MatTableDataSource<any>([]);
    connectSort(source, undefined);
    const key = (d: string) => source.sortingDataAccessor({ d }, 'd');
    expect(key('30/01/2024') < key('01/09/2025')).toBeTrue();
    expect(key('9') < key('10')).toBeTrue();
  });
});

describe('report pages', () => {
  let api: jasmine.SpyObj<ApiService>;
  beforeEach(() => {
    api = jasmine.createSpyObj('ApiService', ['get']);
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        { provide: ApiService, useValue: api },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['error', 'warning']) },
        { provide: Router, useValue: jasmine.createSpyObj('Router', ['navigate']) },
      ],
    });
  });

  it('client-paged report: loads on open, latest first, 50 rows, S.No continues on page 2', async () => {
    api.get.and.returnValue(of(Array.from({ length: 60 }, (_, i) => ({ po_no: `PO${i}`, cheque_date: `01/01/${1960 + i}` }))) as any);
    const fixture = TestBed.createComponent(PaymentReportComponent);
    fixture.detectChanges();
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const rows = () => el.querySelectorAll('tr.mat-mdc-row');
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(el.querySelector('.show-btn')).toBeNull();
    expect(rows().length).toBe(50);
    expect(rows()[0].textContent).toContain('PO59');
    await fixture.whenStable();
    fixture.componentInstance.dataSource.paginator!.nextPage();
    fixture.detectChanges();
    expect(rows().length).toBe(10);
    expect(rows()[0].querySelector('td')!.textContent!.trim()).toBe('51');
  });

  it('server-paged report: asks for one page, a new filter goes back to page 1 and drops the old request', () => {
    const replies: Subject<any>[] = [];
    api.get.and.callFake((() => { const s = new Subject<any>(); replies.push(s); return s; }) as any);
    const fixture = TestBed.createComponent(EquipmentTagReportComponent);
    const page = fixture.componentInstance;
    const sent = () => (api.get.calls.mostRecent().args as any[])[1].params;
    fixture.detectChanges();
    expect(sent()).toEqual(jasmine.objectContaining({ page: 1, rows: 50, poType: 'All' }));

    page.onPage({ pageIndex: 2, pageSize: 50, length: 500 });
    expect(sent().page).toBe(3);
    page.poType = 'NP';
    page.loadData();
    expect(sent()).toEqual(jasmine.objectContaining({ page: 1, poType: 'NP' }));

    replies[1].next({ TotalCount: 500, Items: [{ itemCode: 'OLD' }] });
    expect(page.dataSource.data).toEqual([]);
    replies[2].next({ TotalCount: 70, Items: [{ itemCode: 'NEW' }] });
    expect(page.totalCount).toBe(70);
    expect(page.dataSource.data[0]).toEqual(jasmine.objectContaining({ itemCode: 'NEW', sno: 1 }));
  });
});
