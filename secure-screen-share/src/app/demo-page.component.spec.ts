import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { DemoPageComponent } from './components/demo-page.component';

describe('DemoPageComponent', () => {
  let component: DemoPageComponent;
  let fixture: ComponentFixture<DemoPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DemoPageComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(DemoPageComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    // Clean up any dynamic elements
    document.querySelectorAll('.dynamic-extension-element').forEach(el => el.remove());
    const testContainer = document.getElementById('dynamic-test-elements');
    if (testContainer) {
      testContainer.remove();
    }
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('initialization', () => {
    it('should render demo content', () => {
      fixture.detectChanges();

      const demoPage = fixture.debugElement.query(By.css('.demo-page'));
      expect(demoPage).toBeTruthy();
    });

    it('should render test sections', () => {
      fixture.detectChanges();

      const testSections = fixture.debugElement.queryAll(By.css('.test-section'));
      expect(testSections.length).toBeGreaterThan(0);
    });
  });

  describe('DOM elements', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should render extension simulation elements', () => {
      const extensionElements = fixture.debugElement.queryAll(By.css('[data-extension-id]'));
      expect(extensionElements.length).toBeGreaterThan(0);
    });

    it('should render app simulation elements', () => {
      const appElements = fixture.debugElement.queryAll(By.css('.app-indicator'));
      expect(appElements.length).toBeGreaterThan(0);
    });

    it('should render suspicious content elements', () => {
      const suspiciousElements = fixture.debugElement.queryAll(By.css('[data-extract]'));
      expect(suspiciousElements.length).toBeGreaterThan(0);
    });

    it('should have hidden canvas element', () => {
      const canvas = fixture.debugElement.query(By.css('#hidden-canvas'));
      expect(canvas).toBeTruthy();
      expect(canvas.nativeElement.style.display).toBe('none');
    });
  });

  describe('component methods', () => {
    it('should have addExtensionElement method', () => {
      expect(typeof component.addExtensionElement).toBe('function');
    });

    it('should add extension element to DOM', () => {
      const initialCount = document.querySelectorAll('.dynamic-extension-element').length;
      
      component.addExtensionElement();
      
      const finalCount = document.querySelectorAll('.dynamic-extension-element').length;
      expect(finalCount).toBe(initialCount + 1);
    });
  });

  describe('accessibility', () => {
    it('should have proper heading structure', () => {
      fixture.detectChanges();

      const h1 = fixture.debugElement.query(By.css('h1'));
      const h2Elements = fixture.debugElement.queryAll(By.css('h2'));

      expect(h1).toBeTruthy();
      expect(h2Elements.length).toBeGreaterThan(0);
    });

    it('should have descriptive text content', () => {
      fixture.detectChanges();

      const textContent = fixture.debugElement.nativeElement.textContent;
      expect(textContent).toContain('Security Testing Demo');
      expect(textContent).toContain('Browser Extension Simulation');
      expect(textContent).toContain('Application Simulation');
    });
  });

  describe('component lifecycle', () => {
    it('should handle component destruction', () => {
      fixture.detectChanges();

      expect(() => {
        fixture.destroy();
      }).not.toThrow();
    });

    it('should create test elements container', () => {
      // Component creates container in constructor
      const testContainer = document.getElementById('dynamic-test-elements');
      expect(testContainer).toBeTruthy();
      if (testContainer) {
        expect(testContainer.style.display).toBe('none');
      }
    });
  });

  describe('DOM manipulation', () => {
    it('should add dynamic extension elements with proper attributes', () => {
      component.addExtensionElement();

      const dynamicElement = document.querySelector('.dynamic-extension-element');
      expect(dynamicElement).toBeTruthy();
      expect(dynamicElement?.getAttribute('data-extension-id')).toBe('dynamic-test-extension');
      expect(dynamicElement?.innerHTML).toContain('Dynamic Extension Element');
    });

    it('should style dynamic elements properly', () => {
      component.addExtensionElement();

      const dynamicElement = document.querySelector('.dynamic-extension-element') as HTMLElement;
      expect(dynamicElement).toBeTruthy();
      expect(dynamicElement.style.position).toBe('fixed');
      expect(dynamicElement.style.zIndex).toBe('9999');
    });
  });

  describe('content validation', () => {
    it('should contain expected extension simulation content', () => {
      fixture.detectChanges();

      const extensionPopup = fixture.debugElement.query(By.css('.extension-popup'));
      expect(extensionPopup).toBeTruthy();
      expect(extensionPopup.nativeElement.textContent).toContain('AdBlock Plus');
    });

    it('should contain expected app simulation content', () => {
      fixture.detectChanges();

      const appIndicators = fixture.debugElement.queryAll(By.css('.app-indicator'));
      const textContents = appIndicators.map(el => el.nativeElement.textContent);
      
      expect(textContents.some(text => text.includes('OBS Studio'))).toBe(true);
      expect(textContents.some(text => text.includes('Zoom'))).toBe(true);
      expect(textContents.some(text => text.includes('Discord'))).toBe(true);
    });

    it('should contain suspicious content elements', () => {
      fixture.detectChanges();

      const extractElement = fixture.debugElement.query(By.css('[data-extract="true"]'));
      const scrapeElement = fixture.debugElement.query(By.css('[data-scrape="content"]'));
      const captureElement = fixture.debugElement.query(By.css('[data-capture="screen"]'));

      expect(extractElement).toBeTruthy();
      expect(scrapeElement).toBeTruthy();
      expect(captureElement).toBeTruthy();
    });
  });
});