import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';
import { IndentPoTenderSummaryDrilldownComponent } from './indent-po-tender-summary-drilldown.component';

describe('IndentPoTenderSummaryDrilldownComponent', () => {
  let component: IndentPoTenderSummaryDrilldownComponent;
  let fixture: ComponentFixture<IndentPoTenderSummaryDrilldownComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IndentPoTenderSummaryDrilldownComponent, ToastrModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(), DatePipe]
    }).compileComponents();

    fixture = TestBed.createComponent(IndentPoTenderSummaryDrilldownComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
