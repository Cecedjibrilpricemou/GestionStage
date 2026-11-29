import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Etudiantliste } from './etudiantliste';

describe('Etudiantliste', () => {
  let component: Etudiantliste;
  let fixture: ComponentFixture<Etudiantliste>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Etudiantliste]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Etudiantliste);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
