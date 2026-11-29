import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Messagecomponent } from './messagecomponent';

describe('Messagecomponent', () => {
  let component: Messagecomponent;
  let fixture: ComponentFixture<Messagecomponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Messagecomponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Messagecomponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
