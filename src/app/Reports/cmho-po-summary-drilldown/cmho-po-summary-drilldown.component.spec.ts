import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';

import { CmhoPoSummaryDrilldownComponent } from './cmho-po-summary-drilldown.component';

describe('CmhoPoSummaryDrilldownComponent', () => {
  let component: CmhoPoSummaryDrilldownComponent;
  let fixture: ComponentFixture<CmhoPoSummaryDrilldownComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CmhoPoSummaryDrilldownComponent, ToastrModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(), DatePipe]
    }).compileComponents();

    fixture = TestBed.createComponent(CmhoPoSummaryDrilldownComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
