import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SecureScreenShareComponent } from './components/secure-screen-share.component';
import { DemoPageComponent } from './components/demo-page.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SecureScreenShareComponent, DemoPageComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('secure-screen-share');
}
