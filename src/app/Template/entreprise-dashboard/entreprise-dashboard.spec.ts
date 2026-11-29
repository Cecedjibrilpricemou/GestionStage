import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EntrepriseDashboard } from './entreprise-dashboard';

describe('EntrepriseDashboard', () => {
  let component: EntrepriseDashboard;
  let fixture: ComponentFixture<EntrepriseDashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EntrepriseDashboard]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EntrepriseDashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
