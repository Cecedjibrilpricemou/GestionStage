import { TPipe } from '../../shared/preferences/traduction';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/Auth/auth-service';

@Component({
  selector: 'app-unauthorized',
  imports: [TPipe, RouterLink],
  templateUrl: './unauthorized.html',
  styles: ``
})
export class Unauthorized {
  private auth = inject(AuthService);

  /** Ferme la session actuelle puis ouvre la page de connexion. */
  changerCompte(): void {
    this.auth.terminerSession();
  }
}
