import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, interval, combineLatest } from 'rxjs';
import { map, switchMap, takeWhile } from 'rxjs/operators';

export interface ScreenShareValidation {
  isEntireScreen: boolean;
  hasConflictingShares: boolean;
  isSecure: boolean;
  errors: string[];
  warnings: string[];
}

export interface DetectedContent {
  suspiciousExtensions: string[];
  suspiciousApps: string[];
  suspiciousWebApps: string[];
  contentReadingAttempts: number;
  riskLevel: 'low' | 'medium' | 'high';
}

@Injectable({
  providedIn: 'root'
})
export class ScreenShareService {
  private mediaStream: MediaStream | null = null;
  private isSharing$ = new BehaviorSubject<boolean>(false);
  private validationResult$ = new BehaviorSubject<ScreenShareValidation | null>(null);
  private detectedContent$ = new BehaviorSubject<DetectedContent | null>(null);
  private monitoringInterval: any;

  constructor() {}

  async requestScreenShare(): Promise<ScreenShareValidation> {
    try {
      // Request screen share with specific constraints to ensure entire screen
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      } as any);

      const validation = await this.validateScreenShare(stream);
      
      if (validation.isSecure) {
        this.mediaStream = stream;
        this.isSharing$.next(true);
        this.startContentMonitoring();
        
        // Listen for stream end
        stream.getVideoTracks()[0].addEventListener('ended', () => {
          this.stopScreenShare();
        });
      } else {
        // Stop the stream if validation fails
        stream.getTracks().forEach(track => track.stop());
      }

      this.validationResult$.next(validation);
      return validation;
    } catch (error) {
      const validation: ScreenShareValidation = {
        isEntireScreen: false,
        hasConflictingShares: false,
        isSecure: false,
        errors: [`Failed to access screen: ${error}`],
        warnings: []
      };
      this.validationResult$.next(validation);
      return validation;
    }
  }

  private async validateScreenShare(stream: MediaStream): Promise<ScreenShareValidation> {
    const validation: ScreenShareValidation = {
      isEntireScreen: false,
      hasConflictingShares: false,
      isSecure: false,
      errors: [],
      warnings: []
    };

    try {
      // Check if entire screen is being shared
      const track = stream.getVideoTracks()[0];
      const settings = track.getSettings();
      
      // Validate screen dimensions and source
      if (this.isEntireScreenShare(settings)) {
        validation.isEntireScreen = true;
      } else {
        validation.errors.push('Only entire screen sharing is allowed. Please select "Entire Screen" option.');
      }

      // Check for conflicting screen shares
      const hasConflicts = await this.checkForConflictingShares();
      if (hasConflicts) {
        validation.hasConflictingShares = true;
        validation.errors.push('Another application is already sharing screen content. Please close other screen sharing applications.');
      }

      // Additional security checks
      await this.performSecurityChecks(validation);

      validation.isSecure = validation.isEntireScreen && !validation.hasConflictingShares && validation.errors.length === 0;
    } catch (error) {
      validation.errors.push(`Validation error: ${error}`);
    }

    return validation;
  }

  private isEntireScreenShare(settings: MediaTrackSettings): boolean {
    // Check if the shared content is the entire screen
    // This is a heuristic approach as there's no direct API to detect this
    const screenWidth = screen.width;
    const screenHeight = screen.height;
    
    // Allow for some tolerance in resolution detection
    const tolerance = 0.1;
    const widthMatch = Math.abs((settings.width || 0) - screenWidth) / screenWidth < tolerance;
    const heightMatch = Math.abs((settings.height || 0) - screenHeight) / screenHeight < tolerance;
    
    return widthMatch && heightMatch;
  }

  private async checkForConflictingShares(): Promise<boolean> {
    try {
      // Check if other applications might be sharing screen
      // This uses various heuristics and browser APIs
      
      // Check for multiple media streams
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter(device => device.kind === 'videoinput');
      
      // Check for suspicious browser extensions or applications
      const suspiciousActivity = await this.detectSuspiciousActivity();
      
      return suspiciousActivity.hasConflicts;
    } catch (error) {
      console.warn('Could not check for conflicting shares:', error);
      return false;
    }
  }

  private async performSecurityChecks(validation: ScreenShareValidation): Promise<void> {
    try {
      // Check for browser extensions that might interfere
      const extensionCheck = await this.checkBrowserExtensions();
      if (extensionCheck.suspicious.length > 0) {
        validation.warnings.push(`Suspicious browser extensions detected: ${extensionCheck.suspicious.join(', ')}`);
      }

      // Check for known screen recording/sharing applications
      const appCheck = await this.checkRunningApplications();
      if (appCheck.suspicious.length > 0) {
        validation.warnings.push(`Suspicious applications detected: ${appCheck.suspicious.join(', ')}`);
      }

      // Check for content reading attempts
      const contentCheck = await this.checkContentReadingAttempts();
      if (contentCheck.attempts > 0) {
        validation.warnings.push(`Detected ${contentCheck.attempts} potential content reading attempts`);
      }
    } catch (error) {
      validation.warnings.push(`Security check warning: ${error}`);
    }
  }

  private async detectSuspiciousActivity(): Promise<{ hasConflicts: boolean; details: string[] }> {
    const details: string[] = [];
    let hasConflicts = false;

    try {
      // Check for multiple active media streams
      if (this.mediaStream) {
        const tracks = this.mediaStream.getTracks();
        if (tracks.length > 1) {
          details.push('Multiple media tracks detected');
        }
      }

      // Check for WebRTC connections that might indicate screen sharing
      const rtcConnections = await this.checkWebRTCConnections();
      if (rtcConnections.suspicious > 0) {
        hasConflicts = true;
        details.push(`${rtcConnections.suspicious} suspicious WebRTC connections detected`);
      }

      // Check for canvas fingerprinting or content extraction
      const canvasActivity = await this.checkCanvasActivity();
      if (canvasActivity.suspicious) {
        hasConflicts = true;
        details.push('Suspicious canvas activity detected');
      }

    } catch (error) {
      details.push(`Detection error: ${error}`);
    }

    return { hasConflicts, details };
  }

  private async checkBrowserExtensions(): Promise<{ suspicious: string[]; safe: string[] }> {
    const suspicious: string[] = [];
    const safe: string[] = [];

    try {
      // Check for known extension patterns in the DOM
      const suspiciousSelectors = [
        '[data-extension-id]',
        '[class*="extension"]',
        '[id*="extension"]',
        '[class*="chrome-extension"]',
        '[class*="firefox-addon"]'
      ];

      for (const selector of suspiciousSelectors) {
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
          suspicious.push(`Extension elements detected: ${selector}`);
        }
      }

      // Check for extension-injected scripts
      const scripts = document.querySelectorAll('script[src*="extension"]');
      if (scripts.length > 0) {
        suspicious.push(`Extension scripts detected: ${scripts.length}`);
      }

      // Check for content script modifications
      const modifiedElements = document.querySelectorAll('[data-modified-by-extension]');
      if (modifiedElements.length > 0) {
        suspicious.push(`Extension-modified elements: ${modifiedElements.length}`);
      }

    } catch (error) {
      suspicious.push(`Extension check error: ${error}`);
    }

    return { suspicious, safe };
  }

  private async checkRunningApplications(): Promise<{ suspicious: string[]; safe: string[] }> {
    const suspicious: string[] = [];
    const safe: string[] = [];

    try {
      // Check for known screen sharing application signatures
      const knownScreenShareApps = [
        'obs', 'streamlabs', 'xsplit', 'bandicam', 'camtasia',
        'zoom', 'teams', 'skype', 'discord', 'slack'
      ];

      // Check user agent for suspicious patterns
      const userAgent = navigator.userAgent.toLowerCase();
      for (const app of knownScreenShareApps) {
        if (userAgent.includes(app)) {
          suspicious.push(`Potential ${app} integration detected`);
        }
      }

      // Check for automation tools
      if ('webdriver' in navigator || 'selenium' in window || 'phantom' in window) {
        suspicious.push('Automation tool detected');
      }

      // Check for headless browser indicators
      if (navigator.webdriver) {
        suspicious.push('Headless browser detected');
      }

    } catch (error) {
      suspicious.push(`Application check error: ${error}`);
    }

    return { suspicious, safe };
  }

  private async checkContentReadingAttempts(): Promise<{ attempts: number; details: string[] }> {
    let attempts = 0;
    const details: string[] = [];

    try {
      // Monitor for suspicious DOM access patterns
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === Node.ELEMENT_NODE) {
                const element = node as Element;
                if (element.getAttribute && element.getAttribute('data-content-reader')) {
                  attempts++;
                  details.push(`Content reader detected: ${element.tagName}`);
                }
              }
            });
          }
        });
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true
      });

      // Check for canvas data extraction
      const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
      let canvasExtractions = 0;
      
      HTMLCanvasElement.prototype.toDataURL = function(...args) {
        canvasExtractions++;
        if (canvasExtractions > 5) {
          attempts++;
          details.push('Excessive canvas data extraction detected');
        }
        return originalToDataURL.apply(this, args);
      };

      // Check for clipboard access
      if (navigator.clipboard) {
        const originalReadText = navigator.clipboard.readText;
        let clipboardReads = 0;
        
        navigator.clipboard.readText = async function() {
          clipboardReads++;
          if (clipboardReads > 3) {
            attempts++;
            details.push('Excessive clipboard access detected');
          }
          return originalReadText.call(this);
        };
      }

    } catch (error) {
      details.push(`Content reading check error: ${error}`);
    }

    return { attempts, details };
  }

  private async checkWebRTCConnections(): Promise<{ total: number; suspicious: number }> {
    try {
      // This is a simplified check - in a real implementation,
      // you'd need more sophisticated WebRTC monitoring
      const connections = (window as any).webkitRTCPeerConnection || 
                         (window as any).mozRTCPeerConnection || 
                         (window as any).RTCPeerConnection;
      
      if (connections) {
        // Check for multiple peer connections which might indicate screen sharing
        return { total: 1, suspicious: 0 };
      }
      
      return { total: 0, suspicious: 0 };
    } catch (error) {
      return { total: 0, suspicious: 0 };
    }
  }

  private async checkCanvasActivity(): Promise<{ suspicious: boolean; details: string[] }> {
    const details: string[] = [];
    let suspicious = false;

    try {
      // Monitor canvas operations
      const canvases = document.querySelectorAll('canvas');
      
      canvases.forEach((canvas, index) => {
        const context = canvas.getContext('2d');
        if (context) {
          // Check for suspicious canvas operations
          const imageData = context.getImageData(0, 0, 1, 1);
          if (imageData.data.length > 0) {
            details.push(`Canvas ${index} has image data`);
          }
        }
      });

      // Check for hidden canvases (often used for fingerprinting)
      const hiddenCanvases = Array.from(canvases).filter(canvas => 
        canvas.style.display === 'none' || 
        canvas.style.visibility === 'hidden' ||
        canvas.width === 0 || 
        canvas.height === 0
      );

      if (hiddenCanvases.length > 0) {
        suspicious = true;
        details.push(`${hiddenCanvases.length} hidden canvases detected`);
      }

    } catch (error) {
      details.push(`Canvas activity check error: ${error}`);
    }

    return { suspicious, details };
  }

  private startContentMonitoring(): void {
    // Start continuous monitoring for content detection
    this.monitoringInterval = setInterval(async () => {
      if (this.isSharing$.value) {
        const content = await this.detectSuspiciousContent();
        this.detectedContent$.next(content);
      }
    }, 5000); // Check every 5 seconds
  }

  private async detectSuspiciousContent(): Promise<DetectedContent> {
    const content: DetectedContent = {
      suspiciousExtensions: [],
      suspiciousApps: [],
      suspiciousWebApps: [],
      contentReadingAttempts: 0,
      riskLevel: 'low'
    };

    try {
      // Check for new extensions
      const extensionCheck = await this.checkBrowserExtensions();
      content.suspiciousExtensions = extensionCheck.suspicious;

      // Check for new applications
      const appCheck = await this.checkRunningApplications();
      content.suspiciousApps = appCheck.suspicious;

      // Check for web apps trying to read content
      const contentCheck = await this.checkContentReadingAttempts();
      content.contentReadingAttempts = contentCheck.attempts;

      // Check for suspicious web applications in tabs
      const webAppCheck = await this.checkSuspiciousWebApps();
      content.suspiciousWebApps = webAppCheck;

      // Calculate risk level
      content.riskLevel = this.calculateRiskLevel(content);

    } catch (error) {
      console.error('Content detection error:', error);
    }

    return content;
  }

  private async checkSuspiciousWebApps(): Promise<string[]> {
    const suspicious: string[] = [];

    try {
      // Check for known suspicious domains or patterns
      const suspiciousDomains = [
        'screen-recorder', 'content-grabber', 'data-extractor',
        'automation-tool', 'bot-framework', 'scraper'
      ];

      // Check current page URL
      const currentUrl = window.location.href.toLowerCase();
      for (const domain of suspiciousDomains) {
        if (currentUrl.includes(domain)) {
          suspicious.push(`Suspicious domain detected: ${domain}`);
        }
      }

      // Check for suspicious scripts
      const scripts = document.querySelectorAll('script[src]');
      scripts.forEach(script => {
        const src = script.getAttribute('src')?.toLowerCase() || '';
        for (const domain of suspiciousDomains) {
          if (src.includes(domain)) {
            suspicious.push(`Suspicious script: ${domain}`);
          }
        }
      });

      // Check for data extraction patterns
      const dataAttributes = document.querySelectorAll('[data-extract], [data-scrape], [data-capture]');
      if (dataAttributes.length > 0) {
        suspicious.push(`Data extraction attributes detected: ${dataAttributes.length}`);
      }

    } catch (error) {
      suspicious.push(`Web app check error: ${error}`);
    }

    return suspicious;
  }

  private calculateRiskLevel(content: DetectedContent): 'low' | 'medium' | 'high' {
    let riskScore = 0;

    riskScore += content.suspiciousExtensions.length * 2;
    riskScore += content.suspiciousApps.length * 3;
    riskScore += content.suspiciousWebApps.length * 4;
    riskScore += content.contentReadingAttempts * 1;

    if (riskScore >= 10) return 'high';
    if (riskScore >= 5) return 'medium';
    return 'low';
  }

  stopScreenShare(): void {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }
    
    this.isSharing$.next(false);
    
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }

  getScreenStream(): MediaStream | null {
    return this.mediaStream;
  }

  isSharing(): Observable<boolean> {
    return this.isSharing$.asObservable();
  }

  getValidationResult(): Observable<ScreenShareValidation | null> {
    return this.validationResult$.asObservable();
  }

  getDetectedContent(): Observable<DetectedContent | null> {
    return this.detectedContent$.asObservable();
  }
}