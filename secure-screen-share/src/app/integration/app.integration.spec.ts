import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ScreenShareService } from '../services/screen-share.service';
import { ContentDetectionService } from '../services/content-detection.service';
import { SecureScreenShareComponent } from '../components/secure-screen-share.component';
import { DemoPageComponent } from '../components/demo-page.component';
import { TestHelpers } from '../test-utils/test-helpers';

describe('Application Integration Tests', () => {
  let screenShareService: ScreenShareService;
  let contentDetectionService: ContentDetectionService;

  beforeEach(async () => {
    TestHelpers.setupMockBrowserAPIs();

    await TestBed.configureTestingModule({
      imports: [SecureScreenShareComponent, DemoPageComponent],
      providers: [ScreenShareService, ContentDetectionService]
    }).compileComponents();

    screenShareService = TestBed.inject(ScreenShareService);
    contentDetectionService = TestBed.inject(ContentDetectionService);
  });

  afterEach(() => {
    TestHelpers.cleanupMockDOMElements();
    screenShareService.stopScreenShare();
    contentDetectionService.cleanup();
  });

  describe('End-to-End Screen Share Flow', () => {
    it('should complete full secure screen share workflow', async () => {
      const validation = await screenShareService.requestScreenShare();
      
      expect(validation.isSecure).toBe(true);
      expect(validation.isEntireScreen).toBe(true);
      expect(validation.errors.length).toBe(0);

      let isSharing = false;
      screenShareService.isSharing().subscribe(sharing => {
        isSharing = sharing;
      });
      
      expect(isSharing).toBe(true);

      const canvas = document.createElement('canvas');
      canvas.width = 800;
      canvas.height = 600;
      
      const analysisResult = await contentDetectionService.analyzeScreenContent(canvas);
      
      expect(analysisResult).toBeDefined();
      expect(analysisResult.overallRisk).toBeDefined();

      screenShareService.stopScreenShare();
      expect(isSharing).toBe(false);
    });

    it('should handle security threats during screen sharing', async () => {
      await screenShareService.requestScreenShare();

      const extensionElement = document.createElement('div');
      extensionElement.setAttribute('data-extension-id', 'malicious-extension');
      extensionElement.className = 'extension-popup';
      document.body.appendChild(extensionElement);

      await new Promise(resolve => setTimeout(resolve, 100));

      let detectedContent: any = null;
      screenShareService.getDetectedContent().subscribe(content => {
        detectedContent = content;
      });

      expect(detectedContent).toBeTruthy();

      document.body.removeChild(extensionElement);
    });
  });

  describe('Component Integration', () => {
    it('should integrate SecureScreenShareComponent with services', async () => {
      const fixture = TestBed.createComponent(SecureScreenShareComponent);
      const component = fixture.componentInstance;

      fixture.detectChanges();

      await component.startScreenShare();

      expect(component.isSharing).toBe(true);
      expect(component.validationResult).toBeTruthy();

      component.stopScreenShare();
      expect(component.isSharing).toBe(false);
    });

    it('should integrate DemoPageComponent with DOM elements', () => {
      const fixture = TestBed.createComponent(DemoPageComponent);
      const component = fixture.componentInstance;

      fixture.detectChanges();

      // Test that demo page renders properly
      const demoPage = fixture.debugElement.query(By.css('.demo-page'));
      expect(demoPage).toBeTruthy();

      // Test dynamic element addition
      component.addExtensionElement();
      const dynamicElement = document.querySelector('.dynamic-extension-element');
      expect(dynamicElement).toBeTruthy();

      // Cleanup
      document.querySelectorAll('.dynamic-extension-element').forEach(el => el.remove());
    });
  });
});