import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Entrepriseliste } from './entrepriseliste';

describe('Entrepriseliste', () => {
  let component: Entrepriseliste;
  let fixture: ComponentFixture<Entrepriseliste>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Entrepriseliste]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Entrepriseliste);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
