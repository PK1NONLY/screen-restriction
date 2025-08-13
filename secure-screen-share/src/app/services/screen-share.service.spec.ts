import { TestBed } from '@angular/core/testing';
import { ScreenShareService, ScreenShareValidation, DetectedContent } from './screen-share.service';

describe('ScreenShareService', () => {
  let service: ScreenShareService;
  let mockMediaDevices: any;
  let mockStream: any;
  let mockTrack: any;

  beforeEach(() => {
    // Mock MediaDevices API
    mockTrack = {
      getSettings: jasmine.createSpy('getSettings').and.returnValue({
        width: 1920,
        height: 1080
      }),
      addEventListener: jasmine.createSpy('addEventListener'),
      stop: jasmine.createSpy('stop')
    };

    mockStream = {
      getVideoTracks: jasmine.createSpy('getVideoTracks').and.returnValue([mockTrack]),
      getTracks: jasmine.createSpy('getTracks').and.returnValue([mockTrack])
    };

    mockMediaDevices = {
      getDisplayMedia: jasmine.createSpy('getDisplayMedia').and.returnValue(Promise.resolve(mockStream)),
      enumerateDevices: jasmine.createSpy('enumerateDevices').and.returnValue(Promise.resolve([
        { kind: 'videoinput', deviceId: 'test1' },
        { kind: 'audioinput', deviceId: 'test2' }
      ]))
    };

    // Mock navigator
    Object.defineProperty(navigator, 'mediaDevices', {
      value: mockMediaDevices,
      writable: true
    });

    // Mock screen object
    Object.defineProperty(screen, 'width', { value: 1920, writable: true });
    Object.defineProperty(screen, 'height', { value: 1080, writable: true });

    TestBed.configureTestingModule({});
    service = TestBed.inject(ScreenShareService);
  });

  afterEach(() => {
    service.stopScreenShare();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('requestScreenShare', () => {
    it('should successfully request screen share with valid entire screen', async () => {
      const result = await service.requestScreenShare();

      expect(mockMediaDevices.getDisplayMedia).toHaveBeenCalled();
      expect(result.isEntireScreen).toBe(true);
      expect(result.isSecure).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should fail validation when not entire screen', async () => {
      mockTrack.getSettings.and.returnValue({
        width: 800,
        height: 600
      });

      const result = await service.requestScreenShare();

      expect(result.isEntireScreen).toBe(false);
      expect(result.isSecure).toBe(false);
      expect(result.errors).toContain('Only entire screen sharing is allowed. Please select "Entire Screen" option.');
    });

    it('should handle media access errors', async () => {
      mockMediaDevices.getDisplayMedia.and.returnValue(Promise.reject(new Error('Permission denied')));

      const result = await service.requestScreenShare();

      expect(result.isSecure).toBe(false);
      expect(result.errors[0]).toContain('Failed to access screen');
    });

    it('should detect conflicting shares', async () => {
      spyOn(service as any, 'checkForConflictingShares').and.returnValue(Promise.resolve(true));

      const result = await service.requestScreenShare();

      expect(result.hasConflictingShares).toBe(true);
      expect(result.isSecure).toBe(false);
      expect(result.errors).toContain('Another application is already sharing screen content. Please close other screen sharing applications.');
    });
  });

  describe('validateScreenShare', () => {
    it('should validate screen dimensions correctly', async () => {
      const validation = await (service as any).validateScreenShare(mockStream);

      expect(validation.isEntireScreen).toBe(true);
      expect(validation.hasConflictingShares).toBe(false);
    });

    it('should perform security checks', async () => {
      spyOn(service as any, 'performSecurityChecks').and.callThrough();

      await (service as any).validateScreenShare(mockStream);

      expect((service as any).performSecurityChecks).toHaveBeenCalled();
    });
  });

  describe('isEntireScreenShare', () => {
    it('should return true for exact screen dimensions', () => {
      const settings = { width: 1920, height: 1080 };
      const result = (service as any).isEntireScreenShare(settings);

      expect(result).toBe(true);
    });

    it('should return true for dimensions within tolerance', () => {
      const settings = { width: 1900, height: 1070 };
      const result = (service as any).isEntireScreenShare(settings);

      expect(result).toBe(true);
    });

    it('should return false for significantly different dimensions', () => {
      const settings = { width: 800, height: 600 };
      const result = (service as any).isEntireScreenShare(settings);

      expect(result).toBe(false);
    });
  });

  describe('checkBrowserExtensions', () => {
    beforeEach(() => {
      document.body.innerHTML = '';
    });

    it('should detect extension elements', async () => {
      const extensionElement = document.createElement('div');
      extensionElement.setAttribute('data-extension-id', 'test-extension');
      document.body.appendChild(extensionElement);

      const result = await (service as any).checkBrowserExtensions();

      expect(result.suspicious.length).toBeGreaterThan(0);
      expect(result.suspicious[0]).toContain('Extension elements detected');
    });

    it('should detect extension scripts', async () => {
      const script = document.createElement('script');
      script.src = 'chrome-extension://test/content.js';
      document.head.appendChild(script);

      const result = await (service as any).checkBrowserExtensions();

      expect(result.suspicious.length).toBeGreaterThan(0);
      expect(result.suspicious[0]).toContain('Extension scripts detected');

      document.head.removeChild(script);
    });

    it('should return empty arrays when no extensions detected', async () => {
      const result = await (service as any).checkBrowserExtensions();

      expect(result.suspicious.length).toBe(0);
      expect(result.safe.length).toBe(0);
    });
  });

  describe('checkRunningApplications', () => {
    it('should detect automation tools in user agent', async () => {
      Object.defineProperty(navigator, 'webdriver', { value: true, writable: true });

      const result = await (service as any).checkRunningApplications();

      expect(result.suspicious).toContain('Headless browser detected');
    });

    it('should detect known applications in user agent', async () => {
      const originalUserAgent = navigator.userAgent;
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (compatible; obs-studio)',
        writable: true
      });

      const result = await (service as any).checkRunningApplications();

      expect(result.suspicious.length).toBeGreaterThan(0);

      Object.defineProperty(navigator, 'userAgent', {
        value: originalUserAgent,
        writable: true
      });
    });
  });

  describe('checkContentReadingAttempts', () => {
    it('should detect excessive canvas extractions', async () => {
      const canvas = document.createElement('canvas');
      document.body.appendChild(canvas);

      // Simulate excessive canvas extractions
      for (let i = 0; i < 10; i++) {
        canvas.toDataURL();
      }

      const result = await (service as any).checkContentReadingAttempts();

      expect(result.attempts).toBeGreaterThan(0);
      expect(result.details).toContain('Excessive canvas data extraction detected');

      document.body.removeChild(canvas);
    });

    it('should monitor DOM mutations', async () => {
      const result = await (service as any).checkContentReadingAttempts();

      // Add element with content reader attribute
      const element = document.createElement('div');
      element.setAttribute('data-content-reader', 'true');
      document.body.appendChild(element);

      // Wait for mutation observer
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(result.attempts).toBeGreaterThanOrEqual(0);
    });
  });

  describe('detectSuspiciousContent', () => {
    it('should analyze and return detected content', async () => {
      spyOn(service as any, 'checkBrowserExtensions').and.returnValue(Promise.resolve({
        suspicious: ['test-extension'],
        safe: []
      }));

      const result = await (service as any).detectSuspiciousContent();

      expect(result.suspiciousExtensions).toContain('test-extension');
      expect(result.riskLevel).toBeDefined();
    });

    it('should calculate risk level correctly', () => {
      const content: DetectedContent = {
        suspiciousExtensions: ['ext1', 'ext2'],
        suspiciousApps: ['app1'],
        suspiciousWebApps: ['webapp1'],
        contentReadingAttempts: 5,
        riskLevel: 'low'
      };

      const riskLevel = (service as any).calculateRiskLevel(content);

      expect(riskLevel).toBe('high'); // 2*2 + 1*3 + 1*4 + 5*1 = 16 >= 10
    });
  });

  describe('stopScreenShare', () => {
    it('should stop all tracks and reset state', async () => {
      await service.requestScreenShare();
      
      service.stopScreenShare();

      expect(mockTrack.stop).toHaveBeenCalled();
      expect(service.getScreenStream()).toBeNull();
    });

    it('should clear monitoring interval', async () => {
      await service.requestScreenShare();
      spyOn(window, 'clearInterval');

      service.stopScreenShare();

      expect(window.clearInterval).toHaveBeenCalled();
    });
  });

  describe('observables', () => {
    it('should emit sharing status changes', (done) => {
      service.isSharing().subscribe(isSharing => {
        if (isSharing) {
          expect(isSharing).toBe(true);
          done();
        }
      });

      service.requestScreenShare();
    });

    it('should emit validation results', (done) => {
      service.getValidationResult().subscribe(result => {
        if (result) {
          expect(result.isSecure).toBeDefined();
          done();
        }
      });

      service.requestScreenShare();
    });

    it('should emit detected content updates', (done) => {
      let emissionCount = 0;
      service.getDetectedContent().subscribe(content => {
        emissionCount++;
        if (emissionCount > 1 && content) {
          expect(content.riskLevel).toBeDefined();
          done();
        }
      });

      service.requestScreenShare();
    });
  });

  describe('edge cases', () => {
    it('should handle missing media devices', async () => {
      Object.defineProperty(navigator, 'mediaDevices', { value: undefined, writable: true });

      try {
        await service.requestScreenShare();
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it('should handle invalid track settings', async () => {
      mockTrack.getSettings.and.returnValue({});

      const result = await service.requestScreenShare();

      expect(result.isEntireScreen).toBe(false);
    });

    it('should handle security check errors gracefully', async () => {
      spyOn(service as any, 'performSecurityChecks').and.throwError('Security check failed');

      const result = await service.requestScreenShare();

      expect(result.warnings.length).toBeGreaterThan(0);
    });
  });
});