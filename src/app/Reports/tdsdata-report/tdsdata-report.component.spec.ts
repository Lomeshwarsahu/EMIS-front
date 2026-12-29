import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';

import { TDSdataReportComponent } from './tdsdata-report.component';

describe('TDSdataReportComponent', () => {
  let component: TDSdataReportComponent;
  let fixture: ComponentFixture<TDSdataReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TDSdataReportComponent, ToastrModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(), DatePipe]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TDSdataReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
