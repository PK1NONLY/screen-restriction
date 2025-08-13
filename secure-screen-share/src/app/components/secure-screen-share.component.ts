import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription, interval } from 'rxjs';
import { ScreenShareService, ScreenShareValidation, DetectedContent } from '../services/screen-share.service';
import { ContentDetectionService, ContentAnalysisResult, DetectedObject } from '../services/content-detection.service';

@Component({
  selector: 'app-secure-screen-share',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="secure-screen-share">
      <div class="header">
        <h1>Secure Screen Share</h1>
        <p class="subtitle">Advanced security monitoring for screen sharing</p>
      </div>

      <!-- Pre-share validation -->
      <div class="validation-section" *ngIf="!isSharing">
        <div class="card">
          <h2>Screen Share Security Check</h2>
          <p>Before starting screen share, we need to validate your setup:</p>
          
          <div class="requirements">
            <div class="requirement">
              <span class="icon">🖥️</span>
              <span>Must share entire screen only</span>
            </div>
            <div class="requirement">
              <span class="icon">🔒</span>
              <span>No conflicting screen sharing applications</span>
            </div>
            <div class="requirement">
              <span class="icon">🛡️</span>
              <span>Continuous security monitoring</span>
            </div>
          </div>

          <button 
            class="start-button" 
            (click)="startScreenShare()"
            [disabled]="isValidating">
            {{ isValidating ? 'Validating...' : 'Start Secure Screen Share' }}
          </button>
        </div>
      </div>

      <!-- Validation results -->
      <div class="validation-results" *ngIf="validationResult && !validationResult.isSecure">
        <div class="card error">
          <h3>❌ Validation Failed</h3>
          
          <div class="errors" *ngIf="validationResult.errors.length > 0">
            <h4>Errors:</h4>
            <ul>
              <li *ngFor="let error of validationResult.errors" class="error-item">
                {{ error }}
              </li>
            </ul>
          </div>

          <div class="warnings" *ngIf="validationResult.warnings.length > 0">
            <h4>Warnings:</h4>
            <ul>
              <li *ngFor="let warning of validationResult.warnings" class="warning-item">
                {{ warning }}
              </li>
            </ul>
          </div>

          <button class="retry-button" (click)="startScreenShare()">
            Try Again
          </button>
        </div>
      </div>

      <!-- Active screen sharing -->
      <div class="sharing-section" *ngIf="isSharing">
        <div class="card success">
          <h2>✅ Screen Share Active</h2>
          <p>Your screen is being shared securely. Monitoring for threats...</p>
          
          <div class="sharing-controls">
            <button class="stop-button" (click)="stopScreenShare()">
              Stop Screen Share
            </button>
            <button class="analyze-button" (click)="analyzeContent()">
              Analyze Current Content
            </button>
          </div>

          <!-- Screen preview -->
          <div class="screen-preview">
            <video #screenVideo autoplay muted playsinline></video>
          </div>
        </div>

        <!-- Real-time monitoring -->
        <div class="monitoring-section">
          <div class="card">
            <h3>🔍 Real-time Security Monitoring</h3>
            
            <div class="monitoring-stats">
              <div class="stat">
                <span class="stat-label">Risk Level:</span>
                <span class="stat-value" [class]="'risk-' + (detectedContent?.riskLevel || 'low')">
                  {{ (detectedContent?.riskLevel || 'low').toUpperCase() }}
                </span>
              </div>
              <div class="stat">
                <span class="stat-label">Content Reading Attempts:</span>
                <span class="stat-value">{{ detectedContent?.contentReadingAttempts || 0 }}</span>
              </div>
              <div class="stat">
                <span class="stat-label">Monitoring Duration:</span>
                <span class="stat-value">{{ formatDuration(monitoringDuration) }}</span>
              </div>
            </div>

            <!-- Detected threats -->
            <div class="threats" *ngIf="detectedContent">
              <div class="threat-category" *ngIf="detectedContent.suspiciousExtensions.length > 0">
                <h4>🧩 Suspicious Extensions:</h4>
                <ul>
                  <li *ngFor="let ext of detectedContent.suspiciousExtensions">{{ ext }}</li>
                </ul>
              </div>

              <div class="threat-category" *ngIf="detectedContent.suspiciousApps.length > 0">
                <h4>💻 Suspicious Applications:</h4>
                <ul>
                  <li *ngFor="let app of detectedContent.suspiciousApps">{{ app }}</li>
                </ul>
              </div>

              <div class="threat-category" *ngIf="detectedContent.suspiciousWebApps.length > 0">
                <h4>🌐 Suspicious Web Apps:</h4>
                <ul>
                  <li *ngFor="let webapp of detectedContent.suspiciousWebApps">{{ webapp }}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <!-- Content analysis results -->
        <div class="analysis-section" *ngIf="analysisResult">
          <div class="card">
            <h3>🔬 Content Analysis Results</h3>
            <p class="analysis-timestamp">
              Last analyzed: {{ analysisResult.timestamp | date:'medium' }}
            </p>

            <div class="analysis-summary">
              <div class="summary-item">
                <span class="label">Overall Risk:</span>
                <span class="value" [class]="'risk-' + analysisResult.overallRisk">
                  {{ analysisResult.overallRisk.toUpperCase() }}
                </span>
              </div>
              <div class="summary-item">
                <span class="label">Objects Detected:</span>
                <span class="value">{{ analysisResult.detectedObjects.length }}</span>
              </div>
            </div>

            <!-- Detected objects -->
            <div class="detected-objects" *ngIf="analysisResult.detectedObjects.length > 0">
              <h4>Detected Objects:</h4>
              <div class="object-list">
                <div 
                  class="object-item" 
                  *ngFor="let obj of analysisResult.detectedObjects"
                  [class]="'risk-' + obj.riskLevel">
                  <div class="object-header">
                    <span class="object-type">{{ obj.type.toUpperCase() }}</span>
                    <span class="object-name">{{ obj.name }}</span>
                    <span class="object-confidence">{{ (obj.confidence * 100).toFixed(1) }}%</span>
                  </div>
                  <div class="object-description">{{ obj.description }}</div>
                  <div class="object-location" *ngIf="obj.location.width > 0">
                    Location: ({{ obj.location.x }}, {{ obj.location.y }}) 
                    Size: {{ obj.location.width }}x{{ obj.location.height }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Text analysis -->
            <div class="text-analysis" *ngIf="analysisResult.textAnalysis">
              <h4>Text Analysis:</h4>
              
              <div class="text-category" *ngIf="analysisResult.textAnalysis.suspiciousTexts.length > 0">
                <h5>⚠️ Suspicious Texts:</h5>
                <ul>
                  <li *ngFor="let text of analysisResult.textAnalysis.suspiciousTexts">{{ text }}</li>
                </ul>
              </div>

              <div class="text-category" *ngIf="analysisResult.textAnalysis.extensionNames.length > 0">
                <h5>🧩 Extension Names:</h5>
                <ul>
                  <li *ngFor="let name of analysisResult.textAnalysis.extensionNames">{{ name }}</li>
                </ul>
              </div>

              <div class="text-category" *ngIf="analysisResult.textAnalysis.riskIndicators.length > 0">
                <h5>🚨 Risk Indicators:</h5>
                <ul>
                  <li *ngFor="let indicator of analysisResult.textAnalysis.riskIndicators">{{ indicator }}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Security alerts -->
      <div class="alerts" *ngIf="securityAlerts.length > 0">
        <div class="card alert">
          <h3>🚨 Security Alerts</h3>
          <div class="alert-list">
            <div 
              class="alert-item" 
              *ngFor="let alert of securityAlerts; trackBy: trackAlert"
              [class]="'alert-' + alert.severity">
              <div class="alert-header">
                <span class="alert-time">{{ alert.timestamp | date:'short' }}</span>
                <span class="alert-severity">{{ alert.severity.toUpperCase() }}</span>
              </div>
              <div class="alert-message">{{ alert.message }}</div>
            </div>
          </div>
          <button class="clear-alerts-button" (click)="clearAlerts()">
            Clear Alerts
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .secure-screen-share {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    .header {
      text-align: center;
      margin-bottom: 30px;
    }

    .header h1 {
      color: #2c3e50;
      margin-bottom: 10px;
    }

    .subtitle {
      color: #7f8c8d;
      font-size: 16px;
    }

    .card {
      background: white;
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 20px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      border: 1px solid #e1e8ed;
    }

    .card.success {
      border-left: 4px solid #27ae60;
    }

    .card.error {
      border-left: 4px solid #e74c3c;
    }

    .card.alert {
      border-left: 4px solid #f39c12;
    }

    .requirements {
      margin: 20px 0;
    }

    .requirement {
      display: flex;
      align-items: center;
      margin-bottom: 12px;
      font-size: 16px;
    }

    .requirement .icon {
      margin-right: 12px;
      font-size: 20px;
    }

    .start-button, .stop-button, .retry-button, .analyze-button {
      background: #3498db;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 8px;
      font-size: 16px;
      cursor: pointer;
      transition: background-color 0.3s;
    }

    .start-button:hover, .analyze-button:hover {
      background: #2980b9;
    }

    .stop-button {
      background: #e74c3c;
      margin-right: 12px;
    }

    .stop-button:hover {
      background: #c0392b;
    }

    .retry-button {
      background: #f39c12;
    }

    .retry-button:hover {
      background: #e67e22;
    }

    .start-button:disabled {
      background: #bdc3c7;
      cursor: not-allowed;
    }

    .sharing-controls {
      margin-bottom: 20px;
    }

    .screen-preview {
      margin-top: 20px;
    }

    .screen-preview video {
      width: 100%;
      max-width: 600px;
      height: auto;
      border-radius: 8px;
      border: 2px solid #ecf0f1;
    }

    .monitoring-stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      margin-bottom: 20px;
    }

    .stat {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px;
      background: #f8f9fa;
      border-radius: 8px;
    }

    .stat-label {
      font-weight: 600;
      color: #2c3e50;
    }

    .stat-value {
      font-weight: bold;
    }

    .risk-low { color: #27ae60; }
    .risk-medium { color: #f39c12; }
    .risk-high { color: #e74c3c; }

    .threats {
      margin-top: 20px;
    }

    .threat-category {
      margin-bottom: 16px;
    }

    .threat-category h4 {
      margin-bottom: 8px;
      color: #2c3e50;
    }

    .threat-category ul {
      margin: 0;
      padding-left: 20px;
    }

    .threat-category li {
      margin-bottom: 4px;
      color: #e74c3c;
    }

    .analysis-summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      margin-bottom: 20px;
    }

    .summary-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px;
      background: #f8f9fa;
      border-radius: 8px;
    }

    .object-list {
      margin-top: 12px;
    }

    .object-item {
      border: 1px solid #e1e8ed;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 12px;
    }

    .object-item.risk-high {
      border-color: #e74c3c;
      background: #fdf2f2;
    }

    .object-item.risk-medium {
      border-color: #f39c12;
      background: #fef9e7;
    }

    .object-item.risk-low {
      border-color: #27ae60;
      background: #f0f9f0;
    }

    .object-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }

    .object-type {
      background: #3498db;
      color: white;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: bold;
    }

    .object-name {
      font-weight: 600;
      color: #2c3e50;
    }

    .object-confidence {
      font-size: 14px;
      color: #7f8c8d;
    }

    .object-description {
      color: #5d6d7e;
      margin-bottom: 4px;
    }

    .object-location {
      font-size: 12px;
      color: #95a5a6;
    }

    .text-analysis {
      margin-top: 20px;
    }

    .text-category {
      margin-bottom: 16px;
    }

    .text-category h5 {
      margin-bottom: 8px;
      color: #2c3e50;
    }

    .alert-list {
      margin-bottom: 16px;
    }

    .alert-item {
      border-radius: 8px;
      padding: 12px;
      margin-bottom: 8px;
    }

    .alert-item.alert-high {
      background: #fdf2f2;
      border: 1px solid #e74c3c;
    }

    .alert-item.alert-medium {
      background: #fef9e7;
      border: 1px solid #f39c12;
    }

    .alert-item.alert-low {
      background: #f0f9f0;
      border: 1px solid #27ae60;
    }

    .alert-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
    }

    .alert-time {
      font-size: 12px;
      color: #7f8c8d;
    }

    .alert-severity {
      font-size: 12px;
      font-weight: bold;
      padding: 2px 6px;
      border-radius: 4px;
      background: #ecf0f1;
    }

    .alert-message {
      color: #2c3e50;
    }

    .clear-alerts-button {
      background: #95a5a6;
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
    }

    .clear-alerts-button:hover {
      background: #7f8c8d;
    }

    .errors, .warnings {
      margin-bottom: 16px;
    }

    .errors h4 {
      color: #e74c3c;
      margin-bottom: 8px;
    }

    .warnings h4 {
      color: #f39c12;
      margin-bottom: 8px;
    }

    .error-item {
      color: #e74c3c;
      margin-bottom: 4px;
    }

    .warning-item {
      color: #f39c12;
      margin-bottom: 4px;
    }

    .analysis-timestamp {
      color: #7f8c8d;
      font-size: 14px;
      margin-bottom: 16px;
    }
  `]
})
export class SecureScreenShareComponent implements OnInit, OnDestroy {
  @ViewChild('screenVideo', { static: false }) screenVideo!: ElementRef<HTMLVideoElement>;

  isSharing = false;
  isValidating = false;
  validationResult: ScreenShareValidation | null = null;
  detectedContent: DetectedContent | null = null;
  analysisResult: ContentAnalysisResult | null = null;
  monitoringDuration = 0;
  securityAlerts: SecurityAlert[] = [];

  private subscriptions: Subscription[] = [];
  private monitoringStartTime: Date | null = null;
  private durationInterval: any;

  constructor(
    private screenShareService: ScreenShareService,
    private contentDetectionService: ContentDetectionService
  ) {}

  ngOnInit(): void {
    this.subscribeToServices();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.stopScreenShare();
    this.contentDetectionService.cleanup();
    
    if (this.durationInterval) {
      clearInterval(this.durationInterval);
    }
  }

  private subscribeToServices(): void {
    // Subscribe to screen sharing status
    this.subscriptions.push(
      this.screenShareService.isSharing().subscribe(sharing => {
        this.isSharing = sharing;
        if (sharing) {
          this.startMonitoringDuration();
          this.setupVideoStream();
        } else {
          this.stopMonitoringDuration();
        }
      })
    );

    // Subscribe to validation results
    this.subscriptions.push(
      this.screenShareService.getValidationResult().subscribe(result => {
        this.validationResult = result;
        this.isValidating = false;
        
        if (result && !result.isSecure) {
          this.addSecurityAlert('high', 'Screen share validation failed');
        }
      })
    );

    // Subscribe to detected content
    this.subscriptions.push(
      this.screenShareService.getDetectedContent().subscribe(content => {
        this.detectedContent = content;
        
        if (content && content.riskLevel === 'high') {
          this.addSecurityAlert('high', `High risk content detected: ${content.contentReadingAttempts} reading attempts`);
        } else if (content && content.riskLevel === 'medium') {
          this.addSecurityAlert('medium', 'Medium risk content detected');
        }
      })
    );

    // Subscribe to content analysis results
    this.subscriptions.push(
      this.contentDetectionService.getAnalysisResults().subscribe(result => {
        this.analysisResult = result;
        
        if (result && result.overallRisk === 'high') {
          this.addSecurityAlert('high', `Content analysis detected high risk: ${result.detectedObjects.length} suspicious objects`);
        }
      })
    );
  }

  async startScreenShare(): Promise<void> {
    this.isValidating = true;
    
    try {
      const validation = await this.screenShareService.requestScreenShare();
      
      if (validation.isSecure) {
        this.addSecurityAlert('low', 'Screen share started successfully');
      }
    } catch (error) {
      console.error('Failed to start screen share:', error);
      this.addSecurityAlert('high', `Failed to start screen share: ${error}`);
      this.isValidating = false;
    }
  }

  stopScreenShare(): void {
    this.screenShareService.stopScreenShare();
    this.addSecurityAlert('low', 'Screen share stopped');
  }

  async analyzeContent(): Promise<void> {
    try {
      const result = await this.contentDetectionService.analyzeScreenContent();
      this.addSecurityAlert('low', 'Content analysis completed');
    } catch (error) {
      console.error('Content analysis failed:', error);
      this.addSecurityAlert('medium', `Content analysis failed: ${error}`);
    }
  }

  private setupVideoStream(): void {
    setTimeout(() => {
      if (this.screenVideo && this.screenVideo.nativeElement) {
        const stream = this.screenShareService.getScreenStream();
        if (stream) {
          this.screenVideo.nativeElement.srcObject = stream;
        }
      }
    }, 100);
  }

  private startMonitoringDuration(): void {
    this.monitoringStartTime = new Date();
    this.monitoringDuration = 0;
    
    this.durationInterval = setInterval(() => {
      if (this.monitoringStartTime) {
        this.monitoringDuration = Math.floor((Date.now() - this.monitoringStartTime.getTime()) / 1000);
      }
    }, 1000);
  }

  private stopMonitoringDuration(): void {
    if (this.durationInterval) {
      clearInterval(this.durationInterval);
      this.durationInterval = null;
    }
    this.monitoringStartTime = null;
  }

  formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  }

  private addSecurityAlert(severity: 'low' | 'medium' | 'high', message: string): void {
    const alert: SecurityAlert = {
      id: Date.now().toString(),
      severity,
      message,
      timestamp: new Date()
    };
    
    this.securityAlerts.unshift(alert);
    
    // Keep only the last 10 alerts
    if (this.securityAlerts.length > 10) {
      this.securityAlerts = this.securityAlerts.slice(0, 10);
    }
  }

  clearAlerts(): void {
    this.securityAlerts = [];
  }

  trackAlert(index: number, alert: SecurityAlert): string {
    return alert.id;
  }
}

interface SecurityAlert {
  id: string;
  severity: 'low' | 'medium' | 'high';
  message: string;
  timestamp: Date;
}