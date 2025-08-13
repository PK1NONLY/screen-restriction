import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of, BehaviorSubject } from 'rxjs';

import { SecureScreenShareComponent } from './components/secure-screen-share.component';
import { ScreenShareService, ScreenShareValidation, DetectedContent } from './services/screen-share.service';
import { ContentDetectionService, ContentAnalysisResult } from './services/content-detection.service';

describe('SecureScreenShareComponent', () => {
  let component: SecureScreenShareComponent;
  let fixture: ComponentFixture<SecureScreenShareComponent>;
  let mockScreenShareService: jasmine.SpyObj<ScreenShareService>;
  let mockContentDetectionService: jasmine.SpyObj<ContentDetectionService>;

  const mockValidationResult: ScreenShareValidation = {
    isEntireScreen: true,
    isSecure: true,
    hasConflictingShares: false,
    errors: [],
    warnings: []
  };

  const mockDetectedContent: DetectedContent = {
    suspiciousExtensions: ['test-extension'],
    suspiciousApps: ['test-app'],
    suspiciousWebApps: ['test-webapp'],
    contentReadingAttempts: 2,
    riskLevel: 'medium'
  };

  const mockAnalysisResult: ContentAnalysisResult = {
    detectedObjects: [
      {
        type: 'extension',
        name: 'Test Extension',
        confidence: 0.8,
        location: { x: 0, y: 0, width: 100, height: 50 },
        riskLevel: 'medium',
        description: 'Test extension detected'
      }
    ],
    textAnalysis: {
      suspiciousTexts: ['screen record'],
      extensionNames: ['Test Extension'],
      appNames: ['Test App'],
      urls: ['https://example.com'],
      riskIndicators: ['inject script']
    },
    overallRisk: 'medium',
    timestamp: new Date()
  };

  beforeEach(async () => {
    const screenShareSpy = jasmine.createSpyObj('ScreenShareService', [
      'requestScreenShare',
      'stopScreenShare',
      'isSharing',
      'getValidationResult',
      'getDetectedContent'
    ]);

    const contentDetectionSpy = jasmine.createSpyObj('ContentDetectionService', [
      'analyzeScreenContent',
      'getAnalysisResults',
      'cleanup'
    ]);

    // Setup observables
    screenShareSpy.isSharing.and.returnValue(of(false));
    screenShareSpy.getValidationResult.and.returnValue(of(mockValidationResult));
    screenShareSpy.getDetectedContent.and.returnValue(of(mockDetectedContent));
    contentDetectionSpy.getAnalysisResults.and.returnValue(of(mockAnalysisResult));

    await TestBed.configureTestingModule({
      imports: [SecureScreenShareComponent],
      providers: [
        { provide: ScreenShareService, useValue: screenShareSpy },
        { provide: ContentDetectionService, useValue: contentDetectionSpy }
      ]
    }).compileComponents();

    mockScreenShareService = TestBed.inject(ScreenShareService) as jasmine.SpyObj<ScreenShareService>;
    mockContentDetectionService = TestBed.inject(ContentDetectionService) as jasmine.SpyObj<ContentDetectionService>;

    fixture = TestBed.createComponent(SecureScreenShareComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('initialization', () => {
    it('should initialize with default values', () => {
      expect(component.isSharing).toBe(false);
      expect(component.validationResult).toBeNull();
      expect(component.detectedContent).toBeNull();
      expect(component.analysisResult).toBeNull();
    });

    it('should subscribe to service observables on init', () => {
      fixture.detectChanges();

      expect(mockScreenShareService.isSharing).toHaveBeenCalled();
      expect(mockScreenShareService.getValidationResult).toHaveBeenCalled();
      expect(mockScreenShareService.getDetectedContent).toHaveBeenCalled();
      expect(mockContentDetectionService.getAnalysisResults).toHaveBeenCalled();
    });
  });

  describe('startScreenShare', () => {
    it('should call screen share service and handle success', async () => {
      mockScreenShareService.requestScreenShare.and.returnValue(Promise.resolve(mockValidationResult));

      await component.startScreenShare();

      expect(mockScreenShareService.requestScreenShare).toHaveBeenCalled();
    });

    it('should handle screen share errors', async () => {
      const errorResult: ScreenShareValidation = {
        isEntireScreen: false,
        isSecure: false,
        hasConflictingShares: false,
        errors: ['Permission denied'],
        warnings: []
      };

      mockScreenShareService.requestScreenShare.and.returnValue(Promise.resolve(errorResult));

      await component.startScreenShare();

      expect(mockScreenShareService.requestScreenShare).toHaveBeenCalled();
    });
  });

  describe('stopScreenShare', () => {
    it('should call screen share service stop method', () => {
      component.stopScreenShare();

      expect(mockScreenShareService.stopScreenShare).toHaveBeenCalled();
    });
  });

  describe('component lifecycle', () => {
    it('should cleanup on destroy', () => {
      component.ngOnDestroy();

      expect(mockContentDetectionService.cleanup).toHaveBeenCalled();
    });
  });
});