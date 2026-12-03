import { TPipe } from '../../shared/preferences/traduction';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';


@Component({
  selector: 'app-notfound',
  imports: [TPipe, RouterLink],
  templateUrl: './notfound.html',
  styleUrl: './notfound.css'
})
export class Notfound {

}
