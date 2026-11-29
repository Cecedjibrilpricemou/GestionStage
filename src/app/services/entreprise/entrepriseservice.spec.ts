import { TestBed } from '@angular/core/testing';

import { Entrepriseservice } from './entrepriseservice';

describe('Entrepriseservice', () => {
  let service: Entrepriseservice;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Entrepriseservice);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
