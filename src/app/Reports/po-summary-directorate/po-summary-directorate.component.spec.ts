import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';

import { PoSummaryDirectorateComponent } from './po-summary-directorate.component';

describe('PoSummaryDirectorateComponent', () => {
  let component: PoSummaryDirectorateComponent;
  let fixture: ComponentFixture<PoSummaryDirectorateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoSummaryDirectorateComponent, ToastrModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(), DatePipe]
    }).compileComponents();

    fixture = TestBed.createComponent(PoSummaryDirectorateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
