import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import * as tf from '@tensorflow/tfjs';
import { createWorker } from 'tesseract.js';
import html2canvas from 'html2canvas';

export interface DetectedObject {
  type: 'extension' | 'app' | 'webapp' | 'suspicious-element';
  name: string;
  confidence: number;
  location: { x: number; y: number; width: number; height: number };
  riskLevel: 'low' | 'medium' | 'high';
  description: string;
}

export interface TextAnalysis {
  suspiciousTexts: string[];
  extensionNames: string[];
  appNames: string[];
  urls: string[];
  riskIndicators: string[];
}

export interface ContentAnalysisResult {
  detectedObjects: DetectedObject[];
  textAnalysis: TextAnalysis;
  overallRisk: 'low' | 'medium' | 'high';
  timestamp: Date;
}

@Injectable({
  providedIn: 'root'
})
export class ContentDetectionService {
  private model: tf.LayersModel | null = null;
  private tesseractWorker: any = null;
  private isInitialized = false;
  private analysisResults$ = new BehaviorSubject<ContentAnalysisResult | null>(null);

  constructor() {
    this.initializeServices();
  }

  private async initializeServices(): Promise<void> {
    try {
      // Initialize TensorFlow.js
      await tf.ready();
      
      // Load a pre-trained model for object detection (using MobileNet as example)
      // In a real implementation, you'd use a custom model trained for detecting
      // browser extensions, suspicious apps, etc.
      this.model = await tf.loadLayersModel('/assets/models/content-detection-model.json').catch(() => {
        console.warn('Custom model not found, using basic detection');
        return null;
      });

      // Initialize Tesseract.js worker
      this.tesseractWorker = await createWorker('eng');
      
      this.isInitialized = true;
      console.log('Content detection services initialized');
    } catch (error) {
      console.error('Failed to initialize content detection services:', error);
    }
  }

  async analyzeScreenContent(canvas?: HTMLCanvasElement): Promise<ContentAnalysisResult> {
    if (!this.isInitialized) {
      await this.initializeServices();
    }

    const result: ContentAnalysisResult = {
      detectedObjects: [],
      textAnalysis: {
        suspiciousTexts: [],
        extensionNames: [],
        appNames: [],
        urls: [],
        riskIndicators: []
      },
      overallRisk: 'low',
      timestamp: new Date()
    };

    try {
      // Capture screen content if canvas not provided
      const screenCanvas = canvas || await this.captureScreenContent();
      
      // Perform object detection
      const objects = await this.detectObjects(screenCanvas);
      result.detectedObjects = objects;

      // Perform text analysis
      const textAnalysis = await this.analyzeText(screenCanvas);
      result.textAnalysis = textAnalysis;

      // Calculate overall risk
      result.overallRisk = this.calculateOverallRisk(objects, textAnalysis);

      this.analysisResults$.next(result);
    } catch (error) {
      console.error('Content analysis error:', error);
    }

    return result;
  }

  private async captureScreenContent(): Promise<HTMLCanvasElement> {
    try {
      // Capture the current page content
      const canvas = await html2canvas(document.body, {
        allowTaint: true,
        useCORS: true,
        scale: 0.5, // Reduce scale for performance
        width: window.innerWidth,
        height: window.innerHeight
      });
      
      return canvas;
    } catch (error) {
      console.error('Failed to capture screen content:', error);
      // Return empty canvas as fallback
      const canvas = document.createElement('canvas');
      canvas.width = 800;
      canvas.height = 600;
      return canvas;
    }
  }

  private async detectObjects(canvas: HTMLCanvasElement): Promise<DetectedObject[]> {
    const objects: DetectedObject[] = [];

    try {
      // Convert canvas to tensor for TensorFlow.js processing
      const tensor = tf.browser.fromPixels(canvas)
        .resizeNearestNeighbor([224, 224])
        .expandDims(0)
        .div(255.0);

      // Use basic image analysis if custom model is not available
      if (!this.model) {
        return await this.performBasicObjectDetection(canvas);
      }

      // Run inference with custom model
      const predictions = this.model.predict(tensor) as tf.Tensor;
      const predictionData = await predictions.data();

      // Process predictions (this would be specific to your trained model)
      // For demonstration, we'll simulate detection results
      const simulatedDetections = await this.simulateObjectDetection(canvas);
      objects.push(...simulatedDetections);

      tensor.dispose();
      predictions.dispose();

    } catch (error) {
      console.error('Object detection error:', error);
      // Fallback to basic detection
      const basicDetections = await this.performBasicObjectDetection(canvas);
      objects.push(...basicDetections);
    }

    return objects;
  }

  private async performBasicObjectDetection(canvas: HTMLCanvasElement): Promise<DetectedObject[]> {
    const objects: DetectedObject[] = [];

    try {
      // Analyze DOM elements for suspicious patterns
      const suspiciousElements = this.findSuspiciousElements();
      
      for (const element of suspiciousElements) {
        const rect = element.getBoundingClientRect();
        
        objects.push({
          type: this.classifyElementType(element),
          name: this.getElementName(element),
          confidence: this.calculateElementConfidence(element),
          location: {
            x: rect.left,
            y: rect.top,
            width: rect.width,
            height: rect.height
          },
          riskLevel: this.assessElementRisk(element),
          description: this.getElementDescription(element)
        });
      }

      // Check for browser extension indicators
      const extensionIndicators = this.detectExtensionIndicators();
      objects.push(...extensionIndicators);

      // Check for suspicious applications
      const appIndicators = this.detectApplicationIndicators();
      objects.push(...appIndicators);

    } catch (error) {
      console.error('Basic object detection error:', error);
    }

    return objects;
  }

  private async simulateObjectDetection(canvas: HTMLCanvasElement): Promise<DetectedObject[]> {
    // This simulates what a trained model might detect
    const objects: DetectedObject[] = [];

    // Simulate detection of common browser extension UI elements
    const extensionPatterns = [
      { name: 'AdBlock', pattern: /adblock|ad-block/i, risk: 'low' as const },
      { name: 'Screen Recorder', pattern: /record|capture|screen/i, risk: 'high' as const },
      { name: 'Password Manager', pattern: /password|1password|lastpass/i, risk: 'medium' as const },
      { name: 'Developer Tools', pattern: /devtools|inspect|console/i, risk: 'medium' as const }
    ];

    // Check page content for extension patterns
    const pageText = document.body.innerText.toLowerCase();
    
    for (const pattern of extensionPatterns) {
      if (pattern.pattern.test(pageText)) {
        objects.push({
          type: 'extension',
          name: pattern.name,
          confidence: 0.7 + Math.random() * 0.3,
          location: { x: 0, y: 0, width: 100, height: 50 },
          riskLevel: pattern.risk,
          description: `Detected ${pattern.name} extension indicators`
        });
      }
    }

    return objects;
  }

  private findSuspiciousElements(): Element[] {
    const suspicious: Element[] = [];

    // Look for elements with suspicious attributes or classes
    const suspiciousSelectors = [
      '[data-extension-id]',
      '[class*="extension"]',
      '[id*="extension"]',
      '[class*="chrome-extension"]',
      '[class*="firefox-addon"]',
      '[data-testid*="extension"]',
      '.extension-popup',
      '.extension-toolbar',
      '[role="toolbar"][class*="extension"]',
      'iframe[src*="extension"]',
      'iframe[src*="chrome-extension"]',
      'iframe[src*="moz-extension"]'
    ];

    for (const selector of suspiciousSelectors) {
      const elements = document.querySelectorAll(selector);
      suspicious.push(...Array.from(elements));
    }

    // Look for elements with suspicious content
    const allElements = document.querySelectorAll('*');
    for (const element of allElements) {
      if (this.hasExtensionIndicators(element)) {
        suspicious.push(element);
      }
    }

    return suspicious;
  }

  private hasExtensionIndicators(element: Element): boolean {
    const text = element.textContent?.toLowerCase() || '';
    const className = element.className?.toLowerCase() || '';
    const id = element.id?.toLowerCase() || '';

    const indicators = [
      'extension', 'addon', 'plugin', 'chrome-extension',
      'firefox-addon', 'browser-extension', 'web-extension'
    ];

    return indicators.some(indicator => 
      text.includes(indicator) || 
      className.includes(indicator) || 
      id.includes(indicator)
    );
  }

  private classifyElementType(element: Element): 'extension' | 'app' | 'webapp' | 'suspicious-element' {
    const text = element.textContent?.toLowerCase() || '';
    const className = element.className?.toLowerCase() || '';

    if (className.includes('extension') || text.includes('extension')) {
      return 'extension';
    }
    if (element.tagName === 'IFRAME' && element.getAttribute('src')?.includes('extension')) {
      return 'extension';
    }
    if (text.includes('app') && !text.includes('webapp')) {
      return 'app';
    }
    if (text.includes('webapp') || element.tagName === 'IFRAME') {
      return 'webapp';
    }
    
    return 'suspicious-element';
  }

  private getElementName(element: Element): string {
    return element.getAttribute('data-extension-name') ||
           element.getAttribute('title') ||
           element.textContent?.trim().substring(0, 50) ||
           element.tagName.toLowerCase();
  }

  private calculateElementConfidence(element: Element): number {
    let confidence = 0.5;

    // Higher confidence for elements with extension-specific attributes
    if (element.getAttribute('data-extension-id')) confidence += 0.3;
    if (element.className.includes('extension')) confidence += 0.2;
    if (element.id.includes('extension')) confidence += 0.2;

    return Math.min(confidence, 1.0);
  }

  private assessElementRisk(element: Element): 'low' | 'medium' | 'high' {
    const text = element.textContent?.toLowerCase() || '';
    const src = element.getAttribute('src')?.toLowerCase() || '';

    // High risk indicators
    if (text.includes('record') || text.includes('capture') || text.includes('screen')) {
      return 'high';
    }
    if (src.includes('record') || src.includes('capture')) {
      return 'high';
    }

    // Medium risk indicators
    if (text.includes('password') || text.includes('login') || text.includes('auth')) {
      return 'medium';
    }
    if (element.tagName === 'IFRAME') {
      return 'medium';
    }

    return 'low';
  }

  private getElementDescription(element: Element): string {
    const type = this.classifyElementType(element);
    const name = this.getElementName(element);
    
    return `${type.charAt(0).toUpperCase() + type.slice(1)} detected: ${name}`;
  }

  private detectExtensionIndicators(): DetectedObject[] {
    const indicators: DetectedObject[] = [];

    // Check for extension-injected stylesheets
    const stylesheets = document.querySelectorAll('link[href*="extension"]');
    if (stylesheets.length > 0) {
      indicators.push({
        type: 'extension',
        name: 'Extension Stylesheets',
        confidence: 0.8,
        location: { x: 0, y: 0, width: 0, height: 0 },
        riskLevel: 'medium',
        description: `${stylesheets.length} extension stylesheets detected`
      });
    }

    // Check for extension-injected scripts
    const scripts = document.querySelectorAll('script[src*="extension"]');
    if (scripts.length > 0) {
      indicators.push({
        type: 'extension',
        name: 'Extension Scripts',
        confidence: 0.9,
        location: { x: 0, y: 0, width: 0, height: 0 },
        riskLevel: 'high',
        description: `${scripts.length} extension scripts detected`
      });
    }

    return indicators;
  }

  private detectApplicationIndicators(): DetectedObject[] {
    const indicators: DetectedObject[] = [];

    // Check user agent for application signatures
    const userAgent = navigator.userAgent.toLowerCase();
    const knownApps = [
      { name: 'Electron', pattern: /electron/i, risk: 'medium' as const },
      { name: 'WebView', pattern: /webview/i, risk: 'medium' as const },
      { name: 'Automation Tool', pattern: /selenium|webdriver|phantom/i, risk: 'high' as const }
    ];

    for (const app of knownApps) {
      if (app.pattern.test(userAgent)) {
        indicators.push({
          type: 'app',
          name: app.name,
          confidence: 0.9,
          location: { x: 0, y: 0, width: 0, height: 0 },
          riskLevel: app.risk,
          description: `${app.name} application detected in user agent`
        });
      }
    }

    return indicators;
  }

  private async analyzeText(canvas: HTMLCanvasElement): Promise<TextAnalysis> {
    const analysis: TextAnalysis = {
      suspiciousTexts: [],
      extensionNames: [],
      appNames: [],
      urls: [],
      riskIndicators: []
    };

    try {
      if (!this.tesseractWorker) {
        console.warn('Tesseract worker not initialized, using DOM text analysis');
        return this.analyzeDOMText();
      }

      // Convert canvas to image data for OCR
      const imageData = canvas.toDataURL('image/png');
      
      // Perform OCR
      const { data: { text } } = await this.tesseractWorker.recognize(imageData);
      
      // Analyze extracted text
      analysis.suspiciousTexts = this.findSuspiciousTexts(text);
      analysis.extensionNames = this.extractExtensionNames(text);
      analysis.appNames = this.extractAppNames(text);
      analysis.urls = this.extractUrls(text);
      analysis.riskIndicators = this.findRiskIndicators(text);

    } catch (error) {
      console.error('Text analysis error:', error);
      // Fallback to DOM text analysis
      return this.analyzeDOMText();
    }

    return analysis;
  }

  private analyzeDOMText(): TextAnalysis {
    const text = document.body.innerText;
    
    return {
      suspiciousTexts: this.findSuspiciousTexts(text),
      extensionNames: this.extractExtensionNames(text),
      appNames: this.extractAppNames(text),
      urls: this.extractUrls(text),
      riskIndicators: this.findRiskIndicators(text)
    };
  }

  private findSuspiciousTexts(text: string): string[] {
    const suspicious: string[] = [];
    const suspiciousPatterns = [
      /screen\s*record/gi,
      /content\s*capture/gi,
      /data\s*extract/gi,
      /automation\s*tool/gi,
      /bot\s*framework/gi,
      /scrape\s*data/gi,
      /harvest\s*content/gi
    ];

    for (const pattern of suspiciousPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        suspicious.push(...matches);
      }
    }

    return [...new Set(suspicious)]; // Remove duplicates
  }

  private extractExtensionNames(text: string): string[] {
    const extensions: string[] = [];
    const extensionPatterns = [
      /adblock\s*plus/gi,
      /ublock\s*origin/gi,
      /lastpass/gi,
      /1password/gi,
      /grammarly/gi,
      /honey/gi,
      /metamask/gi,
      /chrome\s*extension/gi,
      /firefox\s*addon/gi
    ];

    for (const pattern of extensionPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        extensions.push(...matches);
      }
    }

    return [...new Set(extensions)];
  }

  private extractAppNames(text: string): string[] {
    const apps: string[] = [];
    const appPatterns = [
      /obs\s*studio/gi,
      /streamlabs/gi,
      /xsplit/gi,
      /bandicam/gi,
      /camtasia/gi,
      /zoom/gi,
      /microsoft\s*teams/gi,
      /discord/gi,
      /slack/gi
    ];

    for (const pattern of appPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        apps.push(...matches);
      }
    }

    return [...new Set(apps)];
  }

  private extractUrls(text: string): string[] {
    const urlPattern = /https?:\/\/[^\s]+/gi;
    const matches = text.match(urlPattern) || [];
    return [...new Set(matches)];
  }

  private findRiskIndicators(text: string): string[] {
    const indicators: string[] = [];
    const riskPatterns = [
      /inject\s*script/gi,
      /modify\s*dom/gi,
      /steal\s*data/gi,
      /bypass\s*security/gi,
      /unauthorized\s*access/gi,
      /malicious\s*code/gi
    ];

    for (const pattern of riskPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        indicators.push(...matches);
      }
    }

    return [...new Set(indicators)];
  }

  private calculateOverallRisk(objects: DetectedObject[], textAnalysis: TextAnalysis): 'low' | 'medium' | 'high' {
    let riskScore = 0;

    // Score based on detected objects
    for (const obj of objects) {
      switch (obj.riskLevel) {
        case 'high': riskScore += 3; break;
        case 'medium': riskScore += 2; break;
        case 'low': riskScore += 1; break;
      }
    }

    // Score based on text analysis
    riskScore += textAnalysis.suspiciousTexts.length * 2;
    riskScore += textAnalysis.riskIndicators.length * 3;
    riskScore += textAnalysis.extensionNames.length * 1;
    riskScore += textAnalysis.appNames.length * 1;

    if (riskScore >= 15) return 'high';
    if (riskScore >= 8) return 'medium';
    return 'low';
  }

  getAnalysisResults(): Observable<ContentAnalysisResult | null> {
    return this.analysisResults$.asObservable();
  }

  async cleanup(): Promise<void> {
    if (this.tesseractWorker) {
      await this.tesseractWorker.terminate();
      this.tesseractWorker = null;
    }
    
    if (this.model) {
      this.model.dispose();
      this.model = null;
    }
  }
}