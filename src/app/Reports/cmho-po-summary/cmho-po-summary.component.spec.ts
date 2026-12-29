import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';

import { CmhoPoSummaryComponent } from './cmho-po-summary.component';

describe('CmhoPoSummaryComponent', () => {
  let component: CmhoPoSummaryComponent;
  let fixture: ComponentFixture<CmhoPoSummaryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CmhoPoSummaryComponent, ToastrModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(), DatePipe]
    }).compileComponents();

    fixture = TestBed.createComponent(CmhoPoSummaryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
