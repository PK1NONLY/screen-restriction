import { TestBed } from '@angular/core/testing';
import { ContentDetectionService, DetectedObject, TextAnalysis, ContentAnalysisResult } from './content-detection.service';

// Mock TensorFlow.js
const mockTensorFlow = {
  ready: jasmine.createSpy('ready').and.returnValue(Promise.resolve()),
  loadLayersModel: jasmine.createSpy('loadLayersModel').and.returnValue(Promise.resolve(null)),
  browser: {
    fromPixels: jasmine.createSpy('fromPixels').and.returnValue({
      resizeNearestNeighbor: jasmine.createSpy('resizeNearestNeighbor').and.returnValue({
        expandDims: jasmine.createSpy('expandDims').and.returnValue({
          div: jasmine.createSpy('div').and.returnValue({
            dispose: jasmine.createSpy('dispose')
          })
        })
      })
    })
  }
};

// Mock Tesseract.js
const mockTesseract = {
  createWorker: jasmine.createSpy('createWorker').and.returnValue(Promise.resolve({
    recognize: jasmine.createSpy('recognize').and.returnValue(Promise.resolve({
      data: { text: 'Sample extracted text with extension and suspicious content' }
    })),
    terminate: jasmine.createSpy('terminate').and.returnValue(Promise.resolve())
  }))
};

// Mock html2canvas
const mockHtml2Canvas = jasmine.createSpy('html2canvas').and.returnValue(Promise.resolve({
  toDataURL: jasmine.createSpy('toDataURL').and.returnValue('data:image/png;base64,test')
}));

describe('ContentDetectionService', () => {
  let service: ContentDetectionService;

  beforeEach(() => {
    // Mock global dependencies
    (window as any).tf = mockTensorFlow;
    (window as any).createWorker = mockTesseract.createWorker;
    (window as any).html2canvas = mockHtml2Canvas;

    TestBed.configureTestingModule({});
    service = TestBed.inject(ContentDetectionService);
  });

  afterEach(() => {
    service.cleanup();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('initialization', () => {
    it('should initialize TensorFlow.js', async () => {
      await (service as any).initializeServices();

      expect(mockTensorFlow.ready).toHaveBeenCalled();
    });

    it('should initialize Tesseract worker', async () => {
      await (service as any).initializeServices();

      expect(mockTesseract.createWorker).toHaveBeenCalledWith('eng');
    });

    it('should handle initialization errors gracefully', async () => {
      mockTensorFlow.ready.and.returnValue(Promise.reject(new Error('TF init failed')));

      await (service as any).initializeServices();

      expect((service as any).isInitialized).toBe(false);
    });
  });

  describe('analyzeScreenContent', () => {
    beforeEach(() => {
      document.body.innerHTML = '';
    });

    it('should analyze screen content and return results', async () => {
      const mockCanvas = document.createElement('canvas');
      mockCanvas.width = 800;
      mockCanvas.height = 600;

      const result = await service.analyzeScreenContent(mockCanvas);

      expect(result).toBeDefined();
      expect(result.detectedObjects).toBeDefined();
      expect(result.textAnalysis).toBeDefined();
      expect(result.overallRisk).toBeDefined();
      expect(result.timestamp).toBeDefined();
    });

    it('should capture screen content when no canvas provided', async () => {
      spyOn(service as any, 'captureScreenContent').and.returnValue(Promise.resolve(document.createElement('canvas')));

      await service.analyzeScreenContent();

      expect((service as any).captureScreenContent).toHaveBeenCalled();
    });

    it('should handle analysis errors gracefully', async () => {
      spyOn(service as any, 'detectObjects').and.throwError('Detection failed');

      const result = await service.analyzeScreenContent();

      expect(result.detectedObjects.length).toBe(0);
      expect(result.overallRisk).toBe('low');
    });
  });

  describe('detectObjects', () => {
    let mockCanvas: HTMLCanvasElement;

    beforeEach(() => {
      mockCanvas = document.createElement('canvas');
      mockCanvas.width = 224;
      mockCanvas.height = 224;
    });

    it('should perform basic object detection when no model available', async () => {
      spyOn(service as any, 'performBasicObjectDetection').and.returnValue(Promise.resolve([
        {
          type: 'extension',
          name: 'Test Extension',
          confidence: 0.8,
          location: { x: 0, y: 0, width: 100, height: 50 },
          riskLevel: 'medium',
          description: 'Test extension detected'
        }
      ]));

      const result = await (service as any).detectObjects(mockCanvas);

      expect(result.length).toBeGreaterThan(0);
      expect(result[0].type).toBe('extension');
    });

    it('should use TensorFlow model when available', async () => {
      const mockModel = {
        predict: jasmine.createSpy('predict').and.returnValue({
          data: jasmine.createSpy('data').and.returnValue(Promise.resolve(new Float32Array([0.8, 0.2]))),
          dispose: jasmine.createSpy('dispose')
        })
      };
      (service as any).model = mockModel;

      const result = await (service as any).detectObjects(mockCanvas);

      expect(mockModel.predict).toHaveBeenCalled();
    });

    it('should handle detection errors and fallback to basic detection', async () => {
      const mockModel = {
        predict: jasmine.createSpy('predict').and.throwError('Model error')
      };
      (service as any).model = mockModel;

      spyOn(service as any, 'performBasicObjectDetection').and.returnValue(Promise.resolve([]));

      const result = await (service as any).detectObjects(mockCanvas);

      expect((service as any).performBasicObjectDetection).toHaveBeenCalled();
    });
  });

  describe('performBasicObjectDetection', () => {
    beforeEach(() => {
      document.body.innerHTML = '';
    });

    it('should find suspicious elements in DOM', async () => {
      const extensionElement = document.createElement('div');
      extensionElement.setAttribute('data-extension-id', 'test-extension');
      extensionElement.className = 'extension-popup';
      document.body.appendChild(extensionElement);

      const result = await (service as any).performBasicObjectDetection(document.createElement('canvas'));

      expect(result.length).toBeGreaterThan(0);
      expect(result[0].type).toBe('extension');
    });

    it('should detect extension indicators', async () => {
      spyOn(service as any, 'detectExtensionIndicators').and.returnValue([
        {
          type: 'extension',
          name: 'Extension Scripts',
          confidence: 0.9,
          location: { x: 0, y: 0, width: 0, height: 0 },
          riskLevel: 'high',
          description: '1 extension scripts detected'
        }
      ]);

      const result = await (service as any).performBasicObjectDetection(document.createElement('canvas'));

      expect(result.length).toBeGreaterThan(0);
    });

    it('should detect application indicators', async () => {
      spyOn(service as any, 'detectApplicationIndicators').and.returnValue([
        {
          type: 'app',
          name: 'Automation Tool',
          confidence: 0.9,
          location: { x: 0, y: 0, width: 0, height: 0 },
          riskLevel: 'high',
          description: 'Automation Tool application detected in user agent'
        }
      ]);

      const result = await (service as any).performBasicObjectDetection(document.createElement('canvas'));

      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('findSuspiciousElements', () => {
    beforeEach(() => {
      document.body.innerHTML = '';
    });

    it('should find elements with suspicious selectors', () => {
      const element1 = document.createElement('div');
      element1.setAttribute('data-extension-id', 'test');
      document.body.appendChild(element1);

      const element2 = document.createElement('div');
      element2.className = 'chrome-extension-toolbar';
      document.body.appendChild(element2);

      const result = (service as any).findSuspiciousElements();

      expect(result.length).toBe(2);
    });

    it('should find elements with extension indicators', () => {
      const element = document.createElement('div');
      element.textContent = 'Chrome Extension Manager';
      document.body.appendChild(element);

      spyOn(service as any, 'hasExtensionIndicators').and.returnValue(true);

      const result = (service as any).findSuspiciousElements();

      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('element classification', () => {
    it('should classify extension elements correctly', () => {
      const element = document.createElement('div');
      element.className = 'extension-popup';

      const type = (service as any).classifyElementType(element);

      expect(type).toBe('extension');
    });

    it('should classify iframe elements as webapp', () => {
      const element = document.createElement('iframe');

      const type = (service as any).classifyElementType(element);

      expect(type).toBe('webapp');
    });

    it('should assess element risk correctly', () => {
      const element = document.createElement('div');
      element.textContent = 'Screen Record Tool';

      const risk = (service as any).assessElementRisk(element);

      expect(risk).toBe('high');
    });

    it('should calculate element confidence', () => {
      const element = document.createElement('div');
      element.setAttribute('data-extension-id', 'test');
      element.className = 'extension-popup';

      const confidence = (service as any).calculateElementConfidence(element);

      expect(confidence).toBeGreaterThan(0.5);
    });
  });

  describe('text analysis', () => {
    beforeEach(() => {
      document.body.innerHTML = '';
    });

    it('should analyze text using OCR when worker available', async () => {
      const mockCanvas = document.createElement('canvas');
      (service as any).tesseractWorker = {
        recognize: jasmine.createSpy('recognize').and.returnValue(Promise.resolve({
          data: { text: 'AdBlock Plus extension detected' }
        }))
      };

      const result = await (service as any).analyzeText(mockCanvas);

      expect(result.extensionNames.length).toBeGreaterThan(0);
    });

    it('should fallback to DOM text analysis when OCR unavailable', async () => {
      (service as any).tesseractWorker = null;
      document.body.innerHTML = '<div>Screen recording software</div>';

      const result = await (service as any).analyzeText(document.createElement('canvas'));

      expect(result.suspiciousTexts.length).toBeGreaterThan(0);
    });

    it('should find suspicious text patterns', () => {
      const text = 'Screen record automation tool content capture';

      const result = (service as any).findSuspiciousTexts(text);

      expect(result.length).toBeGreaterThan(0);
      expect(result).toContain('Screen record');
    });

    it('should extract extension names', () => {
      const text = 'AdBlock Plus uBlock Origin LastPass installed';

      const result = (service as any).extractExtensionNames(text);

      expect(result.length).toBeGreaterThan(0);
      expect(result).toContain('AdBlock Plus');
    });

    it('should extract URLs', () => {
      const text = 'Visit https://example.com and http://test.org';

      const result = (service as any).extractUrls(text);

      expect(result.length).toBe(2);
      expect(result).toContain('https://example.com');
    });

    it('should find risk indicators', () => {
      const text = 'Inject script bypass security malicious code';

      const result = (service as any).findRiskIndicators(text);

      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('risk calculation', () => {
    it('should calculate low risk correctly', () => {
      const objects: DetectedObject[] = [
        {
          type: 'extension',
          name: 'Safe Extension',
          confidence: 0.5,
          location: { x: 0, y: 0, width: 0, height: 0 },
          riskLevel: 'low',
          description: 'Low risk extension'
        }
      ];

      const textAnalysis: TextAnalysis = {
        suspiciousTexts: [],
        extensionNames: ['Safe Extension'],
        appNames: [],
        urls: [],
        riskIndicators: []
      };

      const risk = (service as any).calculateOverallRisk(objects, textAnalysis);

      expect(risk).toBe('low');
    });

    it('should calculate high risk correctly', () => {
      const objects: DetectedObject[] = [
        {
          type: 'app',
          name: 'Screen Recorder',
          confidence: 0.9,
          location: { x: 0, y: 0, width: 0, height: 0 },
          riskLevel: 'high',
          description: 'High risk application'
        }
      ];

      const textAnalysis: TextAnalysis = {
        suspiciousTexts: ['screen record', 'content capture'],
        extensionNames: [],
        appNames: ['OBS Studio'],
        urls: [],
        riskIndicators: ['inject script', 'bypass security']
      };

      const risk = (service as any).calculateOverallRisk(objects, textAnalysis);

      expect(risk).toBe('high');
    });
  });

  describe('cleanup', () => {
    it('should terminate tesseract worker', async () => {
      const mockWorker = {
        terminate: jasmine.createSpy('terminate').and.returnValue(Promise.resolve())
      };
      (service as any).tesseractWorker = mockWorker;

      await service.cleanup();

      expect(mockWorker.terminate).toHaveBeenCalled();
      expect((service as any).tesseractWorker).toBeNull();
    });

    it('should dispose TensorFlow model', async () => {
      const mockModel = {
        dispose: jasmine.createSpy('dispose')
      };
      (service as any).model = mockModel;

      await service.cleanup();

      expect(mockModel.dispose).toHaveBeenCalled();
      expect((service as any).model).toBeNull();
    });
  });

  describe('observables', () => {
    it('should emit analysis results', (done) => {
      service.getAnalysisResults().subscribe(result => {
        if (result) {
          expect(result.overallRisk).toBeDefined();
          done();
        }
      });

      // Trigger analysis
      service.analyzeScreenContent();
    });
  });

  describe('edge cases', () => {
    it('should handle canvas creation errors', async () => {
      spyOn(service as any, 'captureScreenContent').and.throwError('Canvas error');

      const result = await service.analyzeScreenContent();

      expect(result.overallRisk).toBe('low');
    });

    it('should handle OCR errors gracefully', async () => {
      const mockWorker = {
        recognize: jasmine.createSpy('recognize').and.throwError('OCR failed')
      };
      (service as any).tesseractWorker = mockWorker;

      const result = await (service as any).analyzeText(document.createElement('canvas'));

      expect(result).toBeDefined();
    });

    it('should handle missing DOM elements', () => {
      document.body.innerHTML = '';

      const result = (service as any).findSuspiciousElements();

      expect(result.length).toBe(0);
    });
  });
});