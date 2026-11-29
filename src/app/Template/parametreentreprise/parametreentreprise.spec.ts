import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Parametreentreprise } from './parametreentreprise';

describe('Parametreentreprise', () => {
  let component: Parametreentreprise;
  let fixture: ComponentFixture<Parametreentreprise>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Parametreentreprise]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Parametreentreprise);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
