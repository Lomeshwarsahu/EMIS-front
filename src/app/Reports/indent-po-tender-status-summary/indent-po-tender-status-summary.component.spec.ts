import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';

import { IndentPoTenderStatusSummaryComponent } from './indent-po-tender-status-summary.component';

describe('IndentPoTenderStatusSummaryComponent', () => {
  let component: IndentPoTenderStatusSummaryComponent;
  let fixture: ComponentFixture<IndentPoTenderStatusSummaryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IndentPoTenderStatusSummaryComponent, ToastrModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(), DatePipe]
    }).compileComponents();

    fixture = TestBed.createComponent(IndentPoTenderStatusSummaryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
