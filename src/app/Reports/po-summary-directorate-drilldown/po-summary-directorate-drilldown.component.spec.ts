import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';

import { PoSummaryDirectorateDrilldownComponent } from './po-summary-directorate-drilldown.component';

describe('PoSummaryDirectorateDrilldownComponent', () => {
  let component: PoSummaryDirectorateDrilldownComponent;
  let fixture: ComponentFixture<PoSummaryDirectorateDrilldownComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoSummaryDirectorateDrilldownComponent, ToastrModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(), DatePipe]
    }).compileComponents();

    fixture = TestBed.createComponent(PoSummaryDirectorateDrilldownComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
